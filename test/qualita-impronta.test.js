import { test } from 'node:test';
import assert from 'node:assert/strict';
import { impronta, inizioPagina } from '../scripts/controlla-qualita.mjs';
test('l’impronta dell’annuncio non dipende dal pezzo scelto per il modello dei settori (24/12: 600 annunci sembravano cambiati)', () => {
  const a = { titolo: 'Contabile', luogo: 'Milano' }; const p = 'Chi siamo: un gruppo nato nel 1960.';
  assert.equal(impronta(a, inizioPagina({ d: p })), impronta(a, inizioPagina({ d: 'Responsabilità: fatture', p }))); assert.notEqual(impronta(a, inizioPagina({ p })), impronta(a, inizioPagina({ p: 'altro' })));
  assert.equal(inizioPagina('vecchio'), 'vecchio'); assert.equal(inizioPagina(undefined), '');
});
