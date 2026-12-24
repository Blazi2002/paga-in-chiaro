import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { senzaRitirati, caricaRitirati, CAMPI } from '../scripts/ritirati.mjs';
import { voci } from '../scripts/ritira.mjs';

// Christian, 24/12: "Un annuncio che sappiamo sbagliato non resta mai online fino al giro dopo: rendila una regola."
const a = { id: 'x1', azienda: 'Ente', titolo: 'Mediatore', ral: { da: 20146, a: 20146, periodo: 'anno' }, citta: 'Torino', provincia: 'TO', regione: 'Piemonte', area: 'Altro' };
test('un annuncio ritirato esce subito e rientra solo quando il dato sbagliato è cambiato', () => {
  const r = voci([a], ['x1'], 'cifra', 'compenso di 21 mesi', '2026-12-24');
  assert.deepEqual(senzaRitirati([a, { id: 'y' }], r).map((x) => x.id), ['y']);
  assert.equal(senzaRitirati([{ ...a, titolo: 'Titolo cambiato' }], r).length, 0);
  assert.equal(senzaRitirati([{ ...a, ral: { da: 11512, a: 11512, periodo: 'anno' } }], r).length, 1);
  assert.equal(senzaRitirati([{ ...a, ral: { da: 1, a: 1, periodo: 'anno' }, area: 'Vendite' }], voci([a], ['x1'], 'tutto', 'non è un posto aperto', '2026-12-24')).length, 0);
  assert.throws(() => voci([a], ['x1'], 'prezzo', 'm', '2026-12-24')); assert.throws(() => voci([a], ['x1'], 'cifra', '', '2026-12-24')); assert.throws(() => voci([a], ['zz'], 'cifra', 'm', '2026-12-24'));
});
test('ogni pubblicazione, il giro e il rimedio rispettano i ritirati', () => {
  assert.match(readFileSync('scripts/togli-spente.mjs', 'utf8'), /senzaRitirati\(senzaSpente\(/);
  assert.match(readFileSync('scripts/ingest.mjs', 'utf8'), /senzaRitirati\(tenuti, caricaRitirati\(\)\)/);
  assert.match(readFileSync('scripts/rimedio.sh', 'utf8'), /sources\/ritirati\.json/);
  for (const r of caricaRitirati()) { assert.ok(CAMPI[r.campo], r.id); assert.ok(r.motivo && r.valore && /^\d{4}-\d\d-\d\d$/.test(r.data), r.id); }
});
