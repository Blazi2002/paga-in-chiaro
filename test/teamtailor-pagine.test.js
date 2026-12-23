// Il feed di Teamtailor si ferma a 100 annunci se non si chiede la pagina dopo (23/12: Cigierre, Club del Sole, Axpo, SD Worx).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pagineTeamtailor, soloSediItaliane } from '../scripts/fonti.mjs';
const feed = (da, n) => `<rss><channel>${Array.from({ length: n }, (_, i) => `<item><title>Posto ${da + i}</title><guid>${da + i}</guid></item>`).join('')}</channel></rss>`;

test('si leggono tutte le pagine del feed, senza doppioni e senza richieste inutili', async () => {
  const chieste = []; const totale = 450;
  const v = await pagineTeamtailor(async (da) => { chieste.push(da); return feed(da, Math.max(0, Math.min(200, totale - da))); });
  assert.equal(v.length, 450); assert.deepEqual(chieste, [0, 200, 400]);
  const corte = []; const w = await pagineTeamtailor(async (da) => { corte.push(da); return feed(da, 12); });
  assert.equal(w.length, 12); assert.deepEqual(corte, [0]);
});

test('se il sito ignora la pagina chiesta ci si ferma', async () => {
  let n = 0; const v = await pagineTeamtailor(async () => { n++; return feed(0, 200); });
  assert.equal(v.length, 200); assert.equal(n, 2);
});

test('soloItalia tiene solo i posti con tutte le sedi in Italia', () => {
  const sede = (p) => `<tt:location><tt:country>${p}</tt:country></tt:location>`;
  assert.equal(soloSediItaliane(sede('Italy')), true); assert.equal(soloSediItaliane(sede('Italia') + sede('Italy')), true);
  assert.equal(soloSediItaliane(sede('Belgium') + sede('Italy')), false); assert.equal(soloSediItaliane('<title>x</title>'), false);
});
