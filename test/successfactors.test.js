import { test } from 'node:test';
import assert from 'node:assert/strict';
import { titoloSuccessFactors } from '../scripts/fonti.mjs';

test('verifica del 19/12: titolo SuccessFactors con il segnaposto del modello (Engie) → titolo dall\'indirizzo', () => {
  assert.equal(titoloSuccessFactors('${translations[locale].headerString}', 'https://jobs.engie.com/job/Sassari-Manutentore-Elettrico-46346/1380944355/'), 'Manutentore Elettrico');
  assert.equal(titoloSuccessFactors('${translations[locale].headerString}', 'https://jobs.engie.com/job/Roma-Senior-Market-Risk-&-Middle-Office-40966/1381182055/'), 'Senior Market Risk & Middle Office');
  assert.equal(titoloSuccessFactors('Ingegnere di processo', 'https://x/job/Milano-Ingegnere/1/'), 'Ingegnere di processo');
});

test('verifica del 20/12: il titolo segnaposto si corregge in normalizza(), per qualunque lettore (Engie viene dal lettore sitemap)', async () => {
  const { normalizza } = await import('../src/normalizza.js');
  const r = normalizza({ fonte: 'successfactors', titolo: '${translations[locale].headerString}', azienda: 'Engie Italia', luogo: 'Sassari, Italia', url: 'https://jobs.engie.com/job/Sassari-Manutentore-Elettrico-46346/1380944355/', testo: 'Retribuzione: RAL 28.000 - 36.000 € lordi annui' });
  assert.equal(r.annuncio.titolo, 'Manutentore Elettrico');
});

test('verifica del 20/12: Ashby con OTE solo nel testo (Lexroom) → il campo ufficiale non vale come RAL', async () => {
  const { oteNelTesto } = await import('../scripts/fonti.mjs');
  assert.equal(oteNelTesto('- Annual Salary Range: €40.000 - 65.000 OTE (uncapped)'), true);
  assert.equal(oteNelTesto('Competitive compensation: OTE €70,000 – €90,000 gross annual base salary'), true);
  assert.equal(oteNelTesto('Annual Salary Range: 30,000 OTE (€25,000 RAL + €5,000 bonus)'), true);
  assert.equal(oteNelTesto('RAL 45.000 € e buoni pasto'), false);
});
