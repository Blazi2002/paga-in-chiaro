import { test } from 'node:test';
import assert from 'node:assert/strict';
import { causaUscita, riepilogoUsciti, rigaUsciti } from '../scripts/usciti.mjs';

test('usciti oggi, per causa: motivo registrato dal giro, poi stato della fonte', () => {
  const motivi = new Map([['a1', 'sospeso dal controllo delle cifre'], ['a2', 'tetto alle agenzie'], ['a3', 'scartato: senza RAL']]);
  const fonti = [{ nome: 'Capgemini', letti: 0, bloccata: 'HTTP 403' }, { nome: 'Ferrero', letti: 120 }, { nome: 'Acme', letti: 0, errore: 'timeout' }, { nome: 'Spenta', letti: 0, saltata: 'vietata_tos' }];
  assert.equal(causaUscita({ id: 'a1', azienda: 'Ferrero' }, motivi, fonti), 'sospeso dal controllo delle cifre');
  assert.equal(causaUscita({ id: 'a2', azienda: 'Randstad', tramite: 'Randstad' }, motivi, fonti), 'tetto alle agenzie');
  assert.equal(causaUscita({ id: 'x', azienda: 'Capgemini' }, motivi, fonti), 'fonte bloccata (403, verifica anti-bot o CAPTCHA)');
  assert.equal(causaUscita({ id: 'y', azienda: 'Ferrero' }, motivi, fonti), "non più alla fonte (scaduto o chiuso dall'azienda)");
  assert.equal(causaUscita({ id: 'z', azienda: 'Acme' }, motivi, fonti), 'fonte in errore stanotte');
  assert.equal(causaUscita({ id: 'w', azienda: 'Spenta' }, motivi, fonti), 'fonte spenta nel registro (vietata_tos)');
  assert.equal(causaUscita({ id: 'v', azienda: 'Nessuna' }, motivi, fonti), 'fonte non letta stanotte');
  const r = riepilogoUsciti([{ id: 'a1', fonte: 'Ferrero', causa: 'sospeso dal controllo delle cifre' }, { id: 'x', fonte: 'Capgemini', causa: 'fonte bloccata (403, verifica anti-bot o CAPTCHA)' }, { id: 'x2', fonte: 'Capgemini', causa: 'fonte bloccata (403, verifica anti-bot o CAPTCHA)' }], { data: '2026-12-22', prima: 10, ora: 8, nuovi: 1 });
  assert.equal(r.usciti, 3);
  assert.deepEqual(Object.keys(r.perCausa)[0], 'fonte bloccata (403, verifica anti-bot o CAPTCHA)');
  assert.match(rigaUsciti(r), /^Usciti oggi: 3, per causa: fonte bloccata .* 2; sospeso dal controllo delle cifre 1\.$/);
  assert.equal(rigaUsciti(null), 'Usciti oggi: non disponibile');
});
