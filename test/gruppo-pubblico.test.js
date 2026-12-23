// Il gruppo escluso per conflitto di interessi non compare in nessun file pubblico, nemmeno come azienda da esplorare (23/12)
import test from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { delGruppoEscluso } from '../src/gruppo-escluso.js';

test('nessun file pubblico nomina il gruppo escluso', () => {
  const file = execSync('git ls-files', { encoding: 'utf8', maxBuffer: 1e8 }).split('\n').filter((f) => /\.(json|md|js|mjs|yml|html|txt|py|csv|svg)$/.test(f));
  assert.ok(file.length > 100);
  const righe = [];
  for (const f of file) { let t; try { t = readFileSync(f, 'utf8'); } catch { continue; } t.split('\n').forEach((r, i) => { if (delGruppoEscluso(r)) righe.push(`${f}:${i + 1}`); }); }
  assert.deepEqual(righe, []);
});
test('l\'esploratore non apre le pagine del gruppo escluso', () => {
  const s = readFileSync('scripts/esplora-aziende.mjs', 'utf8');
  assert.match(s, /filter\(\(a\) => !delGruppoEscluso\(a\.nome, \.\.\.a\.partenza\)\)/);
  assert.match(s, /if \(delGruppoEscluso\(url\)\) return/);
});
