// Set di riferimento dei settori (300 annunci etichettati a mano il 20/12): il file è valido e coerente con le definizioni.
// La misura dei metodi è in scripts/verifica/misura-settori.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ORDINE_SETTORI } from '../src/settori.js';

const { annunci } = JSON.parse(readFileSync(new URL('./dati/settori-riferimento.json', import.meta.url), 'utf8'));

test('set di riferimento: ogni annuncio ha un settore valido, id unici, i 28 del CSV di Christian ancora pubblicati inclusi', () => {
  assert.ok(annunci.length >= 298);
  assert.equal(new Set(annunci.map((a) => a.id)).size, annunci.length);
  for (const a of annunci) for (const s of [a.settore, ...a.anche]) assert.ok(ORDINE_SETTORI.includes(s), `${a.n} ${s}`);
  assert.equal(annunci.filter((a) => a.dalCsv).length, 28);
});
