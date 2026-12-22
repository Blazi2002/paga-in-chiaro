import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { passaFondo, passaProtette, perData, anteprimaDi, composizione, vecchiInFondo } from '../src/filtri.js';

const base = { tipo: 'lavoro', escludiVecchi: false, soloDirette: false, concorsi: 'insieme', protette: '' };

test('conteggi: lavori e stage sommati danno il totale; gli aperti da più di 3 mesi si vedono, in fondo (Christian, 22/12, 19:09 e 19:33)', () => {
  const l = [{ id: 1 }, { id: 2, vecchio: true }, { id: 3 }, { stage: true }, { stage: true, vecchio: true }, { pubblico: {} }];
  const k = composizione(l);
  assert.deepEqual(k, { totale: 5, lavori: 3, recenti: 2, vecchi: 1, stage: 2 });
  assert.equal(k.lavori + k.stage, k.totale);
  // l'elenco in apertura e la composizione usano la stessa regola
  assert.equal(l.filter((a) => !a.pubblico && passaFondo(a, base)).length, k.lavori);
  assert.equal(l.filter((a) => !a.pubblico && passaFondo(a, { ...base, escludiVecchi: true })).length, k.recenti);
  assert.deepEqual(vecchiInFondo(l.slice(0, 3)).map((a) => a.id), [1, 3, 2]);
  // sui dati veri
  const veri = JSON.parse(readFileSync('data/jobs.json', 'utf8')).annunci; const v = composizione(veri);
  assert.equal(v.lavori + v.stage, veri.length);
  assert.equal(veri.filter((a) => passaFondo(a, base)).length, v.lavori);
  const o = { id: 'o', azienda: 'O', vecchio: true };
  assert.deepEqual(anteprimaDi([o, { id: 'n', azienda: 'N' }, { id: 'p', azienda: 'P', protette: true }]).map((a) => a.id), ['n', 'p']);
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
