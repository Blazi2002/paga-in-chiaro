import { test } from 'node:test';
import assert from 'node:assert/strict';
import { motivoDi } from '../scripts/verifica/sospesi.mjs';
import { normalizza } from '../src/normalizza.js';

test('motivi dei sospesi: ogni motivo del controllo di coerenza ha la sua categoria', () => {
  assert.equal(motivoDi('"ote" vicino alla cifra'), 'ote');
  assert.equal(motivoDi('"on target" vicino alla cifra'), 'ote');
  assert.equal(motivoDi('"provvigioni" vicino alla cifra'), 'provvigioni');
  assert.equal(motivoDi('"commissions" vicino alla cifra'), 'provvigioni');
  assert.equal(motivoDi('"fino a € 35.000" vicino alla cifra'), 'fino_a');
  assert.equal(motivoDi('"up to 40k" vicino alla cifra'), 'fino_a');
  assert.equal(motivoDi('campo stipendio (60000–85000 anno) e testo (60000 anno) diversi'), 'campo_testo');
  assert.equal(motivoDi('bonus o variabile dentro la cifra'), 'variabile_bonus');
  assert.equal(motivoDi('la cifra sembra il bonus o il variabile'), 'variabile_bonus');
  assert.equal(motivoDi('variabile o bonus vicino a una cifra non dichiarata come fissa'), 'variabile_bonus');
});

test('OVS: la scheda dice "Luogo di lavoro: Spagna" anche se il sito è italiano → fuori Italia (22/12)', () => {
  const g = (luogo) => ({ fonte: 'diretto', idEsterno: 'x', url: 'https://careers-ovsgroup.ovs.it/job/view-job.php?id=1-x', titolo: 'Assistant Store Manager', azienda: 'OVS', luogo: 'Italia', testo: `Luogo di lavoro:\n${luogo}\nRAL 22.000 € lordi annui` });
  assert.equal(normalizza(g('Spagna , Catalogna , Hospitalet De Llobregat')).scarto, 'fuori Italia');
  assert.equal(normalizza(g('Italia , Lombardia , Milano')).scarto, undefined);
});
