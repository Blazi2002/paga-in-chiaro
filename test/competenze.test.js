import test from 'node:test';
import assert from 'node:assert/strict';
import { trovaCompetenze, livelloRichiesto, anniRichiesti, studioRichiesto } from '../src/competenze.js';
import { codifica, decodifica } from '../src/formato.js';

test('competenze di un annuncio, senza farsi ingannare da privacy, banca ore, CCNL', () => {
  const ad = 'Ricerchiamo Data Analyst. Ottima conoscenza di SQL e Python, Power BI, inglese. Offriamo formazione, buoni pasto, banca ore. CCNL Commercio. Informativa privacy GDPR.';
  assert.deepEqual(trovaCompetenze(ad, { titolo: 'Data Analyst' }).sort(), ['inglese', 'powerbi', 'python', 'sql'].sort());
  assert.deepEqual(trovaCompetenze('Magazziniere con patentino del muletto, picking e carico e scarico merci, patente B').sort(), ['magazzino', 'muletto', 'patente-b', 'picking'].sort());
  assert.ok(!trovaCompetenze('Il lavoro si svolge in sala riunioni e al bar aziendale').includes('sala'));
  assert.ok(trovaCompetenze('', { titolo: 'Cameriere di sala' }).includes('sala'));
  assert.ok(trovaCompetenze('Sviluppatore C# e .NET, esperienza con C++').includes('csharp'));
  assert.ok(trovaCompetenze('Sviluppatore C# e .NET, esperienza con C++').includes('cpp'));
});

test('livello, anni e studio richiesti', () => {
  assert.equal(livelloRichiesto('Stage Marketing'), 'stage');
  assert.equal(livelloRichiesto('Senior Backend Engineer'), 'senior');
  assert.equal(livelloRichiesto('Junior Accountant'), 'junior');
  assert.equal(livelloRichiesto('Head of Sales'), 'dirigente');
  assert.equal(anniRichiesti('Richiesta esperienza di almeno 3 anni nel ruolo'), 3);
  assert.equal(anniRichiesti('Minimum 5 years of experience in a similar role'), 5);
  assert.equal(anniRichiesti('Hai maturato 2-3 anni di esperienza'), 2);
  assert.equal(anniRichiesti('Contratto di 12 mesi'), null);
  assert.equal(studioRichiesto('Laurea in Ingegneria Meccanica'), 'laurea');
  assert.equal(studioRichiesto('Diploma di perito elettrotecnico'), 'diploma');
});

test('il formato compatto conserva competenze e requisiti', () => {
  const a = { id: 'x', titolo: 'T', azienda: 'A', modalita: 'In sede', area: 'Tech e IT', ral: { da: 30000, a: 40000, periodo: 'anno', tipo: 'lordo' }, ralAnnua: { da: 30000, a: 40000 }, benefit: [], comp: ['python', 'sql'], livello: 'junior', anniMin: 2, studio: 'laurea', url: 'u', fonte: 'f' };
  const [b] = decodifica(JSON.parse(JSON.stringify(codifica([a])))).annunci;
  assert.deepEqual(b.comp, ['python', 'sql']);
  assert.equal(b.livello, 'junior');
  assert.equal(b.anniMin, 2);
  assert.equal(b.studio, 'laurea');
});

test('falsi amici: pulizia dei dati, inventario dei dati, rettifiche contabili, firma delle agenzie', () => {
  const c = trovaCompetenze('Ti occuperai della pulizia dei dati, dell\'inventario dei dati e delle scritture di rettifica di fine anno. Umana S.p.A. Aut. Min. ricerca e selezione del personale.');
  for (const x of ['pulizie', 'magazzino', 'tornio', 'selezione']) assert.ok(!c.includes(x), x);
  assert.ok(trovaCompetenze('Addetto alle pulizie uffici').includes('pulizie'));
  assert.ok(trovaCompetenze('Esperienza su tornio CNC e rettifica cilindri').includes('tornio'));
});
