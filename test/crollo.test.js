import test from 'node:test';
import assert from 'node:assert/strict';
import { crollo } from '../scripts/crollo.mjs';
const ann = (azienda, n) => Array.from({ length: n }, () => ({ azienda, fonte: 'agenzia' }));

test('spegnere le fonti più grosse per decisione non è un crollo (Randstad e Manpower, 22/12)', () => {
  const base = { fontiIeri: [{ nome: 'Randstad', letti: 9489 }, { nome: 'Manpower', letti: 7990 }, { nome: 'Synergie', letti: 1500 }], annunciIeri: [...ann('Randstad', 400), ...ann('Synergie', 300)] };
  const oggi = { fontiOggi: [{ nome: 'Synergie', letti: 1480 }], pubblicatiOggi: 290 };
  assert.equal(crollo({ ...base, ...oggi, spenta: (n) => n !== 'Synergie' }), null);
  assert.match(crollo({ ...base, ...oggi }), /da 18979 a 1480/, 'se sono ancora accese e non rispondono, il giro si ferma');
});

test('una fonte accesa che non risponde ferma il giro, e così un crollo dei soli pubblicati', () => {
  const fontiIeri = [{ nome: 'A', letti: 800 }, { nome: 'B', letti: 200 }];
  assert.match(crollo({ fontiIeri, fontiOggi: [{ nome: 'A', letti: 0, errore: 'x' }, { nome: 'B', letti: 210 }], annunciIeri: ann('A', 10), pubblicatiOggi: 10 }), /letti dalle stesse fonti/);
  assert.match(crollo({ fontiIeri, fontiOggi: fontiIeri, annunciIeri: ann('A', 500), pubblicatiOggi: 100 }), /pubblicati dalle stesse fonti: da 500 a 100/);
  assert.equal(crollo({ fontiIeri, fontiOggi: [...fontiIeri, { nome: 'Nuova', letti: 5 }], annunciIeri: ann('A', 500), pubblicatiOggi: 480 }), null);
});

test('una fonte nuova non nasconde il crollo di quelle vecchie', () => {
  assert.match(crollo({ fontiIeri: [{ nome: 'A', letti: 1000 }], fontiOggi: [{ nome: 'A', letti: 100 }, { nome: 'Nuova', letti: 5000 }], pubblicatiOggi: 900 }), /da 1000 a 100/);
});
