// La qualità può solo salire (regola di Christian del 21/12/2026, docs/decisioni-operative.md):
// soglie a cricchetto, test che non si cancellano né si indeboliscono.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { decidi } from '../scripts/controlla-qualita.mjs';

const git = (...a) => { try { return execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };
const versioni = (file) => git('log', '--format=%H', '--', file).split('\n').filter(Boolean)
  .map((sha) => { try { return JSON.parse(git('show', `${sha}:${file}`)); } catch { return null; } }).filter(Boolean);

export function contaTest() {
  let test_ = 0; let assert_ = 0;
  for (const f of readdirSync('test').filter((x) => x.endsWith('.test.js'))) {
    const s = readFileSync(`test/${f}`, 'utf8');
    test_ += (s.match(/^\s*test\(/gm) || []).length;
    assert_ += (s.match(/\bassert\.\w+\(/g) || []).length;
  }
  return { test: test_, assert: assert_ };
}

test('i test non si cancellano né si indeboliscono: numero di test e di controlli mai sotto il minimo', () => {
  const minimi = JSON.parse(readFileSync('test/minimi.json', 'utf8'));
  const ora = contaTest();
  assert.ok(ora.test >= minimi.test, `test: ${ora.test} < minimo ${minimi.test}`);
  assert.ok(ora.assert >= minimi.assert, `controlli (assert): ${ora.assert} < minimo ${minimi.assert}`);
});

test('il minimo dei test sale soltanto (cronologia di test/minimi.json)', () => {
  const ora = JSON.parse(readFileSync('test/minimi.json', 'utf8'));
  for (const v of versioni('test/minimi.json')) {
    assert.ok(ora.test >= v.test && ora.assert >= v.assert, `minimi scesi: ora ${JSON.stringify(ora)}, prima ${JSON.stringify({ test: v.test, assert: v.assert })}`);
  }
});

test('le soglie di qualità si stringono soltanto (cronologia di data/qualita/soglie.json)', () => {
  const ora = JSON.parse(readFileSync('data/qualita/soglie.json', 'utf8')).soglie;
  for (const v of versioni('data/qualita/soglie.json')) {
    for (const [k, x] of Object.entries(v.soglie || {})) {
      assert.ok(ora[k] != null, `soglia ${k} tolta`);
      assert.ok(ora[k] <= x + 1e-9, `soglia ${k} allargata: ${ora[k]} > ${x}`);
    }
  }
});

test('cricchetto: un indicatore che peggiora blocca, uno che migliora stringe la soglia', () => {
  const s = { cifre: 0.05, luoghi: 0.08 };
  const meglio = decidi(s, { cifre: { tasso: 0.03 }, luoghi: { tasso: 0.08 } });
  assert.deepEqual(meglio.sopra, []);
  assert.deepEqual(meglio.nuove, { cifre: 0.03, luoghi: 0.08 });
  const peggio = decidi(s, { cifre: { tasso: 0.02 }, luoghi: { tasso: 0.0801 } });
  assert.deepEqual(peggio.sopra, ['luoghi']);
  assert.deepEqual(peggio.nuove, s); // se si blocca, nessuna soglia cambia
  assert.deepEqual(decidi({}, { settori: { tasso: 0.17 } }).nuove, { settori: 0.17 }); // prima misura = prima soglia
  assert.deepEqual(decidi({ modalita: 0 }, { modalita: { tasso: 0.01 } }).sopra, ['modalita']);
});
