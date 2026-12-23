import test from 'node:test';
import assert from 'node:assert/strict';
import { trovaCompetenze, livelloRichiesto, anniRichiesti, studioRichiesto, frasiRicorrenti, senzaFrasi } from '../src/competenze.js';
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

// Christian, 23/12: 186 annunci su 192 con "php" lo prendevano dall'indirizzo della pagina
test('le competenze non si leggono da indirizzi, codice della pagina o firma del robot', () => {
  for (const [t, no] of [
    ["'joburl': 'https://careers-ovsgroup.ovs.it/job/view-job.php?id=9181&source=x' Addetto vendite", 'php'],
    ['User-Agent: PagaInChiaroBot/1.0 (+https://pagainchiaro.it/; contatto: https://github.com/Blazi2002/paga-in-chiaro/issues)', 'git'],
    ['Abilita JavaScript i lettori schermo non sono in grado di leggere la mappa', 'javascript'], ['Please enable JavaScript screen readers cannot read the following map', 'javascript'],
    ['.html().indexOf("Panoramica offerta") pagina.html', 'html'], ['Job Segment: Ophthalmic, Social Media, Healthcare, Marketing', 'social'],
    ['health insurance coverage, ticket restaurants', 'assicurazioni'], ['colloqui di feedback costanti con i propri responsabili', 'selezione'], ['we have embedded sustainability in our bylaws', 'embedded'],
  ]) assert.ok(!trovaCompetenze(t).includes(no), `${no}: ${t}`);
  // quelle vere restano
  for (const [t, si] of [['Sviluppo in PHP e Laravel, versionamento con Git', 'php'], ['Sviluppo in PHP, versionamento con Git', 'git'], ['Ottima conoscenza di JavaScript', 'javascript'], ['HTML e CSS', 'html'], ['Esperienza su sistemi embedded', 'embedded'], ['Gestione dei sinistri e delle polizze', 'assicurazioni'], ['Embedded software developer', 'embedded'], ['Conduzione dei colloqui e screening CV', 'selezione']]) assert.ok(trovaCompetenze(t).includes(si), `${si}: ${t}`);
});

test('la presentazione dell’azienda, uguale in tutti gli annunci, non è una competenza richiesta', () => {
  const chi = 'Ci occupiamo di consulenza direzionale, strategica, legale, tributaria e di revisione contabile';
  const l = ['Sviluppatore', 'Recruiter', 'Grafico', 'Tax Specialist', 'Autista'].map((titolo) => ({ titolo, testo: `${chi}. ${titolo === 'Tax Specialist' ? 'Ti occuperai di liquidazioni IVA e adempimenti fiscali' : `Cerchiamo un ${titolo} esperto`}.` }));
  const r = frasiRicorrenti(l); assert.equal(r.size, 1);
  assert.deepEqual(trovaCompetenze(senzaFrasi(l[0].testo, r)), []); assert.ok(trovaCompetenze(senzaFrasi(l[3].testo, r)).includes('fiscale'));
  // lo stesso mestiere in tante città non fa sparire i suoi requisiti
  const uguali = Array.from({ length: 9 }, (_, i) => ({ titolo: `Magazziniere - Città ${i}`, testo: 'Patentino del muletto e picking con terminalino.' })); assert.equal(frasiRicorrenti(uguali).size, 0);
});
