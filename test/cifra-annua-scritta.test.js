// Aspria (23/12): "€25 – €30 / Annuale" diventava 25-30 €/ora. Se la pagina dice "all'anno" non si indovina un altro periodo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizza } from '../src/normalizza.js';
const leggi = (testo, extra = {}) => normalizza({ fonte: 'breezy', idEsterno: '1', titolo: 'Family Supervisor', azienda: 'X', luogo: 'Roma | Italia | IT', testo, url: 'https://x.it/1', pubblicato: '2026-12-20', ...extra });

test('una cifra scritta come annua ma impossibile non diventa oraria né mensile', () => {
  assert.equal(leggi('Retribuzione: €25 – €30 / Annuale\nAttività per famiglie.').scarto, 'cifra non plausibile');
  assert.equal(leggi('Retribuzione: €25 – €30 / Annuale\nAttività per famiglie.', { tempoParziale: true }).scarto, 'cifra non plausibile');
});

test('"Annuncio valido fino a" dopo la cifra non vuol dire annua', () => {
  const r = leggi('CCNL Pubblici Esercizi, 6° livello, lordo orario 8,67€ Annuncio valido fino a: 31 dicembre');
  assert.equal(r.annuncio.ral.periodo, 'ora'); assert.equal(r.annuncio.ral.da, 8.67);
  const m = leggi('CCNL Multiservizi 3 livello, retribuzione mensile lorda oraria 8,69 euro Annuncio valido fino a: 31 dicembre');
  assert.equal(m.annuncio.ral.periodo, 'ora'); assert.equal(m.annuncio.ral.da, 8.69);
});

test('le cifre annue vere restano annue', () => {
  const r = leggi('RAL 25.000 € / anno. Contratto a tempo indeterminato.');
  assert.equal(r.annuncio.ral.periodo, 'anno'); assert.equal(r.annuncio.ral.da, 25000);
});
