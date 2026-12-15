import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trovaLuogo, luogoDalTesto } from '../src/geo.js';

const c = (t) => trovaLuogo(t)?.comune ?? null;

test('comuni, nomi inglesi e province', () => {
  assert.equal(c('Milan, Metropolitan City of Milan, Italy'), 'Milano');
  assert.equal(c('Turin, Piedmont, Italy'), 'Torino');
  assert.equal(c('Schio (VI)'), 'Schio');
  assert.equal(trovaLuogo('Schio (VI)').regione, 'Veneto');
  assert.equal(c('Albenga | Province of Savona | Italy'), 'Albenga');
  assert.equal(c('Torre Maura, Roma'), 'Roma');
  assert.equal(c('Sesto San Giovanni'), 'Sesto San Giovanni');
  assert.equal(trovaLuogo('Lombardy, Italy').regione, 'Lombardia');
  assert.equal(trovaLuogo('Villese (GO)').provincia, 'Gorizia');
});

test('luoghi stranieri o generici', () => {
  assert.equal(trovaLuogo('Berlin, Germany'), null);
  assert.equal(trovaLuogo('London'), null);
  assert.equal(trovaLuogo('Remote - Italy'), null);
});

test('sede scritta nel testo', () => {
  assert.equal(luogoDalTesto('Luogo di Lavoro: Cornedo Vicentino RAL di Riferimento').comune, 'Cornedo Vicentino');
  assert.equal(luogoDalTesto('Sede di lavoro: Arco, Trento - POSIZIONE').comune, 'Arco');
});
