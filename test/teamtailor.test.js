import { test } from 'node:test';
import assert from 'node:assert/strict';
import { luogoTeamtailor } from '../scripts/fonti.mjs';

test('Teamtailor: il luogo non contiene i tag XML di <tt:locations>', () => {
  const it = `<item><title>Addetto</title><tt:locations>
      <tt:location>
        <tt:name>Leroy Merlin</tt:name>
        <tt:address>Via Roma 1</tt:address>
        <tt:zip>50013</tt:zip>
        <tt:city>Campi Bisenzio</tt:city>
        <tt:country>Italy</tt:country>
      </tt:location>
    </tt:locations></item>`;
  const l = luogoTeamtailor(it);
  assert.ok(!/[<>]/.test(l), l);
  assert.match(l, /Campi Bisenzio/);
  assert.equal(l.split(' | ')[0], 'Leroy Merlin');
});
