// Due notti bloccate su due (23 e 24/12): gli annunci sbagliati noti si sospendono, il resto si pubblica (Christian, 24/12, 22:35).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ferma, sbagliatiNoti, LIMITI_LANCIO, decidi } from '../scripts/controlla-qualita.mjs';

test('cancello: le due notti bloccate del 23 e 24/12 oggi si pubblicano senza gli annunci sbagliati', () => {
  assert.deepEqual(ferma(['contratto'], { contratto: { errori: 8, annunci: 234, tasso: 0.0342 } }), []);
  assert.deepEqual(ferma(['settori'], { settori: { errori: 11, annunci: 230, tasso: 0.0478 } }), []);
});

test('cancello: blocco totale oltre il limite del lancio e quando peggiorano le cifre', () => {
  assert.deepEqual(ferma(['settori'], { settori: { tasso: 0.0501 } }), ['settori']);
  assert.deepEqual(ferma(['cifre'], { cifre: { tasso: 0.019 } }), ['cifre']); // le cifre fermano sempre
  assert.deepEqual(ferma(['luoghi', 'orario'], { luoghi: { tasso: 0.02 }, orario: { tasso: 0.08 } }), ['orario']);
  assert.deepEqual(ferma(['modalita'], { modalita: { tasso: null } }), []); // nessuna misura: lo decide già decidi()
  assert.ok(LIMITI_LANCIO.cifre <= 0.02); for (const v of Object.values(LIMITI_LANCIO)) assert.ok(v <= 0.05); // non si alzano
});

test('cancello: un indicatore peggiorato non fa scendere né salire le soglie', () => {
  const s = { settori: 0.0191, luoghi: 0.0127 };
  assert.deepEqual(decidi(s, { settori: { errori: 15, annunci: 470, tasso: 0.0319 }, luoghi: { errori: 0, annunci: 236, tasso: 0 } }).nuove, s);
});

test('cancello: si sospendono solo gli annunci online e sbagliati, con il motivo; gli ereditati restano nella misura', () => {
  const annunci = [{ id: 'a', azienda: 'A', titolo: 'x' }, { id: 'b', azienda: 'B', titolo: 'y' }];
  const stato = { settori: { a: { ok: false, tipo: 'Tech invece di Legale' }, b: { ok: true }, c: { ok: false } }, luoghi: { a: { ok: false } } };
  assert.deepEqual(sbagliatiNoti(annunci, stato), [{ id: 'a', azienda: 'A', titolo: 'x', errori: [{ indicatore: 'settori', tipo: 'Tech invece di Legale' }, { indicatore: 'luoghi', tipo: null }] }]);
});

test('cancello: il tasso si scrive prima di sospendere', () => {
  const s = readFileSync('scripts/controlla-qualita.mjs', 'utf8'); const corpo = s.slice(s.indexOf("if (process.argv[1]?.endsWith('controlla-qualita.mjs'))"));
  const sosp = corpo.indexOf('sospendi(noti'); for (const f of ['FILE_STATO, JSON', 'FILE_SOGLIE, JSON', 'storico.json\', JSON', 'sospesi-noti.json']) { const i = corpo.indexOf(f); assert.ok(i > 0 && i < sosp, f); }
});
