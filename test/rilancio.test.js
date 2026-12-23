// Un giro completo al giorno; i rilanci usano i dati già letti (Christian, 23/12, 14:38)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { salvaLetture, lettureDiOggi, fontiNuove, ricomponi } from '../scripts/rilancio.mjs';

test('le letture valgono solo per il giorno in cui sono state fatte', () => {
  const f = join(mkdtempSync(join(tmpdir(), 'ril-')), 'letture.json.gz');
  assert.equal(lettureDiOggi(f, '2026-12-23'), null);
  salvaLetture(f, { grezzi: [{ titolo: 'x' }], perFonte: [{ nome: 'A' }], chiusi: ['k'] }, '2026-12-23');
  assert.deepEqual(lettureDiOggi(f, '2026-12-23').chiusi, ['k']); assert.equal(lettureDiOggi(f, '2026-12-24'), null);
});

test('un rilancio apre solo le fonti che oggi non sono state provate, nemmeno quelle rallentate', () => {
  assert.deepEqual(fontiNuove([{ nome: 'A' }, { nome: 'B' }, { nome: 'C' }], [{ nome: 'A', letti: 3 }, { nome: 'B', letti: 0, rallentata: 'HTTP 429' }]).map((a) => a.nome), ['C']);
});

test('ricomponi: online come sono, sospesi col testo letto oggi, niente doppioni, niente testi di ieri', () => {
  const g = (id) => ({ titolo: id, id }); const idDi = (x) => x.id;
  const cache = new Map([['https://s.it/1', { grezzo: g('1'), visto: '2026-12-23' }], ['https://s.it/2', { grezzo: g('2'), visto: '2026-12-22' }], ['https://z.it/3', { grezzo: g('3'), visto: '2026-12-23' }]]);
  const r = ricomponi({ pubblicati: [{ id: '1', url: 'https://s.it/1', azienda: 'S' }, { id: '9', url: 'https://q.it/9', azienda: 'Q' }], sospesi: [{ id: '3', url: 'https://z.it/3', fonte: 'Z' }, { id: '4', url: 'https://y.it/4', fonte: 'Y' }, { id: '5', url: 'https://y.it/5', fonte: 'Y' }], cache, testi: new Map([['4', g('4')]]), giorno: '2026-12-23', fontiDaTesto: { S: 's.it' }, idDi });
  assert.deepEqual(r.grezzi.map((x) => (x._gia ? `gia ${x._gia.id}` : x.id)), ['1', '3', '4', 'gia 9']); assert.deepEqual(r.sospesiSenzaTesto.map((x) => x.id), ['5']);
});

test('nei flussi: un secondo giro forzato è un rilancio, le letture a mano si fermano se il giro è in corso, Workable a 3 secondi', () => {
  const y = readFileSync('.github/workflows/aggiorna.yml', 'utf8'); assert.match(y, /RILANCIO=true/); assert.match(y, /rilancio != 'true'\n\s+continue-on-error: true\n\s+timeout-minutes: 90/);
  for (const f of ['sonda', 'esplora-aziende']) assert.match(readFileSync(`.github/workflows/${f}.yml`, 'utf8'), /Il giro è in corso: questa lettura si ferma/);
  assert.ok(JSON.parse(readFileSync('sources/regole.json', 'utf8')).intervalliPerHost['apply.workable.com'] >= 3000);
});

test('fonti in osservazione: i primi 10 annunci nuovi, solo fino alla data, senza quelli già letti', async () => {
  const { daLeggere } = await import('../scripts/osservate.mjs'); const a = Array.from({ length: 14 }, (_, i) => ({ id: `n${i}`, azienda: 'GPI', vistoDal: i < 2 ? '2026-12-23' : '2026-12-26' }));
  const o = { fonti: [{ nome: 'GPI', accesa: '2026-12-23', finoAl: '2027-01-06', primi: 10 }], letti: { GPI: ['n2', 'n3', 'n4'] } };
  const [f] = daLeggere(o, a, '2026-12-27'); assert.equal(f.nuovi.length, 7); assert.equal(f.nuovi[0].id, 'n5'); assert.deepEqual(daLeggere(o, a, '2027-01-07'), []);
});
