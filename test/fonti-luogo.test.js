import test from 'node:test';
import assert from 'node:assert/strict';
import { cittaDaUrlSf, luogoJsonLd, luogoDaRileggere } from '../scripts/fonti.mjs';

test('SuccessFactors: il comune all\'inizio dell\'indirizzo dell\'annuncio (EY a Milano, non "Roma, IT, 00187")', () => {
  assert.equal(cittaDaUrlSf('https://careers.ey.com/ey/job/Milano-Junior-Consultant-Technology-Risk-20123/1408496633/'), 'Milano');
  assert.equal(cittaDaUrlSf('https://jobs.ferrero.com/job/Pozzuolo-Martesana-Tecnico-Manutentore-Meccanico-MI/1408308133/'), 'Pozzuolo Martesana');
  assert.equal(cittaDaUrlSf('https://jobs.ferrero.com/job/Sant&apos;Angelo-dei-Lombardi-Health-&-Safety-Specialist/1410188133/'), "Sant'Angelo dei Lombardi");
  assert.equal(cittaDaUrlSf('https://esselungajob.it/job/Trentino-Alto-Adige-Addettoa-alla-Vendita/1274845401/'), '');
  assert.equal(cittaDaUrlSf('https://example.com/careers/123'), '');
});

test('JSON-LD di Manpower: regione in addressLocality e comune in streetAddress', () => {
  assert.equal(luogoJsonLd({ jobLocation: { address: { addressLocality: 'Puglia', addressRegion: 'BA', streetAddress: 'Castellana Grotte', addressCountry: 'IT' } } }), 'Castellana Grotte, Puglia, BA, IT');
  assert.equal(luogoJsonLd({ jobLocation: { address: { addressLocality: 'Lombardia', addressRegion: 'MI', streetAddress: 'Peschiera Borromeo', addressCountry: 'IT' } } }), 'Peschiera Borromeo, Lombardia, MI, IT');
  // una via vera non diventa un comune, e un comune in addressLocality resta com'è
  assert.equal(luogoJsonLd({ jobLocation: { address: { addressLocality: 'Alzate Brianza', addressRegion: 'CO', streetAddress: 'Via XXV Aprile 278', addressCountry: 'IT' } } }), 'Alzate Brianza, CO, IT');
  // le pagine già in cache con un luogo senza comune si rileggono una volta sola
  assert.equal(luogoDaRileggere({ grezzo: { luogo: 'Puglia, BA, IT', scade: '2027-01-01' } }), true);
  assert.equal(luogoDaRileggere({ rl: 1, grezzo: { luogo: 'Puglia, BA, IT' } }), false);
  assert.equal(luogoDaRileggere({ grezzo: { luogo: 'Milano, MI, IT' } }), false);
});
