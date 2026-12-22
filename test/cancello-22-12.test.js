// Errori trovati dal cancello di qualità del 22/12 sulle fonti rivalutate: ognuno è una regola con la sua prova.
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizza } from '../src/normalizza.js';
import { trovaSettore } from '../src/settori.js';

const base = { fonte: 'greenhouse', idEsterno: '1', url: 'https://esempio.it/job/1', azienda: 'Esempio', luogo: 'Milano', oggi: '2026-12-22' };

test('fascia dichiarata OTE lontano dalla cifra: resta sospesa (Netskope)', () => {
  const testo = `For all sales roles, the posted salary range is the On Target Earnings (OTE) range for the role, which is the sum of base salary and target amount. ${'Candidates may be eligible for other forms of compensation. '.repeat(6)} Salary Range €48.000 — €81.600 EUR`;
  assert.match(normalizza({ ...base, titolo: 'Technical Account Manager', testo }).annuncio.sospeso, /OTE/);
  assert.equal(normalizza({ ...base, titolo: 'Technical Account Manager', testo: 'Annual gross salary range €48.000 — €81.600 EUR.' }).annuncio.sospeso, undefined);
});

test('"Milano (Remote)" nel campo luogo è da remoto (InterSystems)', () => {
  const testo = 'The estimated base compensation range for this role is: €50.000—€60.000 EUR';
  assert.equal(normalizza({ ...base, titolo: 'Junior Sales Executive', luogo: 'Milano (Remote)', testo }).annuncio.modalita, 'Da remoto');
  assert.equal(normalizza({ ...base, titolo: 'Junior Sales Executive', testo }).annuncio.modalita, 'In sede');
});

test('chi disegna circuiti sta in Ingegneria, non in Marketing e design (Cirrus Logic)', () => {
  assert.equal(trovaSettore('Mixed Signal IC Layout Designer'), 'Ingegneria e R&D');
  assert.equal(trovaSettore('Graphic Designer'), 'Marketing e design');
});
