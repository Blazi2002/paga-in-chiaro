import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { passaFondo, passaProtette, perData, anteprimaDi, composizione } from '../src/filtri.js';

const base = { tipo: 'lavoro', nascondiVecchi: true, soloDirette: false, concorsi: 'insieme', protette: '' };

test('conteggi: lavori visibili, aperti da più di 3 mesi e stage sommati danno il totale (Christian, 22/12, 19:09)', () => {
  const l = [{}, {}, { vecchio: true }, { stage: true }, { stage: true, vecchio: true }, { pubblico: {} }];
  const k = composizione(l);
  assert.deepEqual(k, { totale: 5, visibili: 2, vecchi: 1, stage: 2 });
  assert.equal(k.visibili + k.vecchi + k.stage, k.totale);
  // l'elenco in apertura e la composizione usano la stessa regola
  assert.equal(l.filter((a) => !a.pubblico && passaFondo(a, base)).length, k.visibili);
  // sui dati veri
  const veri = JSON.parse(readFileSync('data/jobs.json', 'utf8')).annunci; const v = composizione(veri);
  assert.equal(v.visibili + v.vecchi + v.stage, veri.length);
  assert.equal(veri.filter((a) => passaFondo(a, base)).length, v.visibili);
});

test('categorie protette: filtro, ordine nello stesso giorno, mai prime in apertura se c’è altro', () => {
  const p = { id: 'p', azienda: 'A', protette: true, pubblicato: '2026-12-22' }; const n = { id: 'n', azienda: 'B', pubblicato: '2026-12-22' }; const v = { id: 'v', azienda: 'C', pubblicato: '2026-12-20' }; const n2 = { id: 'n2', azienda: 'B', pubblicato: '2026-12-21' };
  assert.deepEqual([p, n].map((a) => passaProtette(a, { protette: '' })), [true, true]);
  assert.deepEqual([p, n].map((a) => passaProtette(a, { protette: 'solo' })), [true, false]);
  assert.deepEqual([p, n].map((a) => passaProtette(a, { protette: 'escludi' })), [false, true]);
  assert.deepEqual([v, p, n].sort(perData).map((a) => a.id), ['n', 'p', 'v']);
  const ids = (l) => anteprimaDi(l).map((a) => a.id);
  assert.deepEqual(ids([p, n, v]), ['n', 'v']);
  assert.deepEqual(ids([p, n, n2]), ['n', 'n2']); // meglio due della stessa azienda che una categoria protetta
  assert.deepEqual(ids([p, n]), ['n', 'p']);
  assert.deepEqual(ids([p]), ['p']);
});
