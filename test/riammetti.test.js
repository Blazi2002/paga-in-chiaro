import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { riammetti } from '../scripts/riammetti-nel-riferimento.mjs';
import { congela } from '../scripts/controlla-qualita.mjs';
import { caricaRegistro, caricaDecisioni, voceRegistro, spenta } from '../scripts/registro.mjs';

test('fonte riaccesa: tornano nel riferimento solo gli annunci ancora presenti (22/12)', () => {
  const e = { nota: '', fonti: { A: '2026-12-22', B: '2026-12-22' }, annunci: { settori: { 1: { fonte: 'A', ok: false }, 2: { fonte: 'A', ok: true }, 3: { fonte: 'B', ok: true } } } };
  const r = riammetti(e, ['A'], new Set(['1', '3']));
  assert.deepEqual(Object.keys(r.esclusi.annunci.settori), ['2', '3']);
  assert.deepEqual(r.rientrati, { settori: 1 });
  assert.deepEqual(r.fuori, { settori: 1 });
  assert.deepEqual(r.esclusi.fonti, { B: '2026-12-22' });
  assert.deepEqual(congela(r.esclusi.annunci).settori, { annunci: 2, errori: 0 });
  assert.equal(Object.keys(e.annunci.settori).length, 3);
});
test('nei set esclusi non restano fonti accese', () => {
  const reg = caricaRegistro(); const dec = caricaDecisioni();
  for (const n of Object.keys(JSON.parse(readFileSync('data/qualita/esclusi.json', 'utf8')).fonti)) assert.ok(spenta(voceRegistro(reg, n), dec), `${n} è accesa ma i suoi annunci sono fuori dal riferimento`);
});
