// Casi letti a mano il 23/12 accendendo studi legali e aziende di servizi HR (Gruppo Pirola, SD Worx).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizza } from '../src/normalizza.js';
const leggi = (titolo, testo) => normalizza({ fonte: 'sitemap', idEsterno: '1', titolo, azienda: 'X', luogo: 'Milano, IT', testo, url: 'https://x.it/1', pubblicato: '2026-12-20' });

test('"parte da una RAL di" e "starting base of" sono minimi, non cifre esatte', () => {
  for (const t of ['Il pacchetto retributivo previsto per questa posizione parte da una RAL di € 35000 , che sarà definita in funzione delle competenze.', 'The compensation package provides a starting base of approximately €35.000 gross per year , with the overall offer defined later.']) {
    const { ral } = leggi('Payroll Specialist', t).annuncio; assert.equal(ral.da, 35000); assert.equal(ral.a, null);
  }
  const { ral } = leggi('Payroll Specialist', 'La Retribuzione Annua Lorda (RAL) prevista è di € 35.000.').annuncio; assert.equal(ral.a, 35000);
});

test('una fascia con il minimo scritto male non diventa una cifra esatta', () => {
  assert.equal(leggi('Building Engineer', 'La retribuzione Annua Lorda (RAL) prevista per questa posizione è compresa tra € 23.00 e € 26.000. - La posizione prevede buoni pasto.').scarto, 'cifra non plausibile');
  const { ral } = leggi('Building Engineer', 'La retribuzione Annua Lorda (RAL) prevista per questa posizione è compresa tra € 23.000 e € 26.000.').annuncio; assert.equal(ral.da, 23000); assert.equal(ral.a, 26000);
});

test('il nome del sito carriere non resta nel titolo', () => {
  const t = 'La Retribuzione Annua Lorda (RAL) è compresa tra € 24.000 e € 29.000.';
  assert.equal(leggi('Paralegal - Milano - Pirola Careers', t).annuncio.titolo, 'Paralegal - Milano');
  assert.equal(leggi('Head of Careers', t).annuncio.titolo, 'Head of Careers');
});

test('settori e contratto letti a mano negli hotel Rocco Forte', () => {
  const t = 'We offer: Seasonal contract Full-Time; RAL 22.720 €. Accoglienza degli ospiti.';
  assert.equal(leggi('Golf Course Marshal', t).annuncio.contratto, 'Determinato');
  assert.equal(leggi('Fitness Trainer', t).annuncio.area, 'Altro');
  assert.equal(leggi('Personnel Administration Supervisor', 'CCNL Settore Turismo; RAL 30.000 €. Hotel.').annuncio.area, 'HR, legale e uffici');
  assert.equal(leggi('Bagnino con brevetto', t).annuncio.area, 'Ristorazione e turismo');
});
