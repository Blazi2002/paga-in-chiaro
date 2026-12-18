import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { passaDirette } from '../src/cerca.js';

test('filtro "Solo aziende dirette": acceso toglie gli annunci tramite agenzia, spento li tiene', () => {
  const diretta = { azienda: 'Lexroom', tramite: null };
  const agenzia = { azienda: 'Randstad', tramite: 'Randstad' };
  assert.equal(passaDirette(diretta, { soloDirette: true }), true);
  assert.equal(passaDirette(agenzia, { soloDirette: true }), false);
  assert.equal(passaDirette(agenzia, { soloDirette: false }), true);
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="f-dirette"/);
  assert.match(html, /Solo aziende dirette/);
});
