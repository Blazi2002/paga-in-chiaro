import { test } from 'node:test';
import assert from 'node:assert/strict';
import { titoloSuccessFactors } from '../scripts/fonti.mjs';

test('verifica del 19/12: titolo SuccessFactors con il segnaposto del modello (Engie) → titolo dall\'indirizzo', () => {
  assert.equal(titoloSuccessFactors('${translations[locale].headerString}', 'https://jobs.engie.com/job/Sassari-Manutentore-Elettrico-46346/1380944355/'), 'Manutentore Elettrico');
  assert.equal(titoloSuccessFactors('${translations[locale].headerString}', 'https://jobs.engie.com/job/Roma-Senior-Market-Risk-&-Middle-Office-40966/1381182055/'), 'Senior Market Risk & Middle Office');
  assert.equal(titoloSuccessFactors('Ingegnere di processo', 'https://x/job/Milano-Ingegnere/1/'), 'Ingegnere di processo');
});
