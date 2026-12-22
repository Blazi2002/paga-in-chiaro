// Errori trovati il 22/12 rileggendo a mano gli annunci delle 11 aziende da riaccendere
import test from 'node:test';
import assert from 'node:assert/strict';
import { trovaModalita, trovaContratto, tempoParziale } from '../src/extract.js';
import { analizza } from '../src/analyzer.js';
import { senzaCodaIndirizzo } from '../src/normalizza.js';

const VANTAGGI = 'Additionally, we offer flexible working arrangements, remote work options, and tax assistance services for foreign colleagues';
test('le frasi aziendali sui vantaggi non fanno un lavoro da remoto (Chiesi)', () => {
  assert.equal(trovaModalita(`Location Parma Budgeted Salary Range. ${VANTAGGI}`), 'In sede');
  assert.equal(trovaModalita('offriamo flessibilità lavorativa, opzioni di lavoro da remoto e servizi fiscali'), 'In sede');
  assert.equal(trovaModalita(`Location Europe - Remote Compensation Range. ${VANTAGGI}`), 'Da remoto');
  assert.equal(trovaModalita('Posizione in lavoro da remoto'), 'Da remoto');
});
test('presenza più remoto è ibrido (Chiesi, Pirelli)', () => {
  assert.equal(trovaModalita(`Location Flexible, with weekly presence required at the Parma office. ${VANTAGGI}`), 'Ibrido');
  assert.equal(trovaModalita('The role offers flexibility, combining on‑site presence with remote work.'), 'Ibrido');
  assert.equal(trovaModalita('Remote working is possible with regular presence in Parma'), 'Ibrido');
  assert.equal(trovaModalita('*Ticket restaurant. *Flexible working hours. *Remote Working. *Employee benefits.'), 'Ibrido');
});
test('la nota "for part-time or alternative schedules" non fa un part-time (Tetra Pak)', () => {
  assert.equal(Boolean(tempoParziale('eBeam Development Engineer', 'salaries for this role on a full-time basis. For part-time or alternative schedules, pay will be proportionately adjusted')), false);
});
test('cifra e parola spezzate nella pagina (ATM)', () => {
  const { cifra } = analizza('Retribuzione Annua Lorda (RAL): 30 .000 - 34.000, definita in base all’esperienza');
  assert.equal(cifra.da, 30000);
  assert.equal(cifra.a, 34000);
  assert.equal(trovaContratto('Inquadramento: T empo indeterminato, CCNL Autoferrotranvieri'), 'Indeterminato');
});
test('indirizzo in coda al titolo tolto (Acea)', () => {
  assert.equal(senzaCodaIndirizzo('Site Manager (Senigallia (AN), AN, IT, 60019)'), 'Site Manager');
  assert.equal(senzaCodaIndirizzo('Elettricista (Milano)'), 'Elettricista (Milano)');
});
