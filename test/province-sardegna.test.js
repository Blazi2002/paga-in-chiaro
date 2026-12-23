// Le province della Sardegna dal 2025, con le sigle del D.P.R. 183/2026 (terzo controllo concorsi, 23/12: Budoni usciva in provincia di Sassari)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COMUNI, PROVINCE } from '../src/geo-dati.js';
import { trovaLuogo } from '../src/geo.js';

test('ogni comune sardo ha la sigla dell\'elenco del Ministero delle Finanze', () => {
  const n = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
  const sarde = new Set(Object.keys(PROVINCE).filter((s) => PROVINCE[s][1] === 'Sardegna')); assert.equal(sarde.size, 8);
  const ufficiali = new Map(JSON.parse(readFileSync('data/netto/comuni.json', 'utf8')).comuni.filter((c) => sarde.has(c[1])).map((c) => [n(c[0]), c[1]]));
  const nostri = COMUNI.filter(([, s]) => sarde.has(s)); assert.equal(nostri.length, 377);
  assert.deepEqual(nostri.filter(([c, s]) => ufficiali.get(n(c)) !== s), []);
});
test('Olbia, Budoni e gli annunci con la sigla vecchia', () => {
  assert.equal(trovaLuogo('Olbia, Italia').sigla, 'OT'); assert.equal(trovaLuogo('Budoni (OT)').comune, 'Budoni');
  assert.deepEqual([trovaLuogo('Olbia (SS), Italia').comune, trovaLuogo('Olbia (SS), Italia').sigla], ['Olbia', 'OT']);
  assert.equal(trovaLuogo('Villacidro (SU)').comune, 'Villacidro');
});
