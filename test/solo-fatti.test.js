// Modalità "solo_fatti": per le fonti con solo_fatti: true la scheda mostra solo dati di fatto e il link,
// mai la frase citata dall'annuncio, né nei dati pubblicati né nei dettagli.
import test from 'node:test';
import assert from 'node:assert/strict';
import { codifica, decodifica, dettagli } from '../src/formato.js';
import { soloFatti, soloFattiAnnuncio, caricaRegistro } from '../scripts/registro.mjs';

const annuncio = {
  id: 'a1', titolo: 'Audioprotesista', azienda: 'Amplifon', citta: 'Milano', provincia: 'MI', regione: 'Lombardia', modalita: 'In sede', area: 'Sanità e assistenza',
  contratto: 'Tempo indeterminato', fonte: 'oracle', url: 'https://efuf.fa.em2.oraclecloud.com/job/1', pubblicato: '2026-12-17',
  ral: { da: 25000, a: 28000, periodo: 'anno', tipo: 'lordo', dichiarata: 'testo dell’annuncio' }, ralAnnua: { da: 25000, a: 28000 },
  benefit: ['Buoni pasto'], comp: [], dove: '…Pacchetto retributivo: RAL da 25.000€ a 28.000€, in base ad esperienza…',
};

test('solo_fatti: la frase dell’annuncio sparisce, restano i fatti', () => {
  const a = soloFattiAnnuncio(annuncio);
  assert.equal(a.dove, null);
  assert.equal(a.soloFatti, true);
  for (const k of ['titolo', 'azienda', 'citta', 'modalita', 'contratto', 'url', 'benefit']) assert.deepEqual(a[k], annuncio[k]);
  assert.deepEqual(a.ral.da, 25000);
  // dati pubblicati: il segno solo_fatti resta, la frase non c'è da nessuna parte
  const dati = decodifica(codifica([a]));
  assert.equal(dati.annunci[0].soloFatti, true);
  assert.ok(!JSON.stringify(codifica([a])).includes('Pacchetto retributivo'));
  const det = dettagli([a]);
  assert.equal(Object.values(det)[0].a1.dove, null);
  // una fonte normale tiene la frase
  assert.equal(Object.values(dettagli([annuncio]))[0].a1.dove, annuncio.dove);
  assert.equal(decodifica(codifica([annuncio])).annunci[0].soloFatti, false);
});

test('solo_fatti: la scheda dice "Cifra letta dall’annuncio ufficiale" e non cita il testo', async () => {
  globalThis.document ??= { querySelector: () => null, querySelectorAll: () => [], addEventListener: () => {}, getElementById: () => null };
  globalThis.window ??= globalThis;
  let scheda, SOLO_FATTI;
  try { ({ scheda, SOLO_FATTI } = await import('../src/cerca.js')); } catch (e) { return test.skip?.(`cerca.js non caricabile fuori dal browser: ${e.message}`); }
  const a = { ...decodifica(codifica([soloFattiAnnuncio(annuncio)])).annunci[0], dettagliCaricati: true };
  const html = scheda(a);
  assert.ok(html.includes('Cifra letta dall’annuncio ufficiale, apri il link per il testo completo'), html);
  assert.ok(!html.includes('Pacchetto retributivo'));
  assert.equal(SOLO_FATTI, 'Cifra letta dall’annuncio ufficiale, apri il link per il testo completo.');
});

test('regola definitiva del 22/12: ogni fonte mostra solo fatti e link, anche una nuova', () => {
  const r = caricaRegistro();
  assert.equal(soloFatti(r, 'Amplifon'), true);
  assert.equal(soloFatti(r, 'Nebuly'), true);
  assert.equal(soloFatti(r, 'Lexroom'), true);
  assert.equal(soloFatti(r, 'Azienda mai vista'), true);
  assert.deepEqual(r.filter((v) => v.stato === 'collegata' && !soloFatti(r, v.azienda)).map((v) => v.azienda), []);
});

test('condizioni con limiti: ogni fonte accesa con una clausola che limita uso o copia mostra solo fatti (decisione del 22/12)', async () => {
  const { CONDIZIONI } = await import('../scripts/registro.mjs');
  const r = caricaRegistro().filter((v) => v.stato === 'collegata');
  const limiti = r.filter((v) => v.condizioni === 'limiti');
  assert.ok(limiti.length > 0);
  assert.deepEqual(limiti.filter((v) => v.solo_fatti !== true).map((v) => v.azienda), []);
  assert.deepEqual(r.filter((v) => v.condizioni && !CONDIZIONI.includes(v.condizioni)).map((v) => v.azienda), []);
});
