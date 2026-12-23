// Regole nate leggendo a mano Bolton Group e Normal (23/12, ricerca per ruolo HR e Legal)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizza } from '../src/normalizza.js';
const leggi = (titolo, testo, luogo = 'Milano, IT') => normalizza({ fonte: 'successfactors', idEsterno: '1', titolo, azienda: 'X', luogo, testo, url: 'https://x.it/1', pubblicato: '2026-12-20' }).annuncio;

test('Bolton: "Remote working: Yes" è ibrido, contratto e zona dalle voci dell’annuncio', () => {
  for (const v of ['Possibility of Remote Working: Yes, flexible smart working policy', 'Remote working: Yes', 'Remote Working: Standard business hours with remote working options available']) assert.equal(leggi('Senior Business Controller', `Starting Salary: from € 45.000\n- ${v}`).modalita, 'Ibrido', v);
  assert.equal(leggi('Controller', 'Starting Salary: from € 45.000\n- Remote working: No').modalita, 'In sede');
  assert.equal(leggi('Developer', 'Gross salary: € 45.000 per year. Full remote. Remote working: yes').modalita, 'Da remoto');
  const v = leggi('Sales Representative Sell-Out - Veneto', 'Salary starting from € 36.000 - Variable Pay: Yes\n- Work Location: Veneto, Italy\n- Contract Type: Temporary\n- Full Time');
  assert.deepEqual([v.citta, v.regione, v.contratto], [null, 'Veneto', 'Determinato']);
  const n = leggi('Sales Representative Sell-Out Nord Est', 'Salary starting from € 36.000\n- Work Location: North - East Italy\n- Contract Type: Permanent'); assert.notEqual(n.citta, 'Milano');
  assert.equal(leggi('Controller', 'Salary starting from € 36.000\n- Work Location: Milan, Italy').citta, 'Milano');
  assert.equal(leggi('Group IT Accounting Specialist', 'Starting Salary: from € 36.000').area, 'Finanza e amministrazione');
  assert.equal(leggi('Production Development Specialist', 'Starting Salary: from € 37.000').area, 'Ingegneria e R&D');
});

test('Normal: "Fixed (starting from € 45.000) + bonus" è il fisso; Pontecagnano è un comune', () => {
  const a = leggi('HR Payroll Partner', 'Compensation: Fixed ( starting from € 45.000) + bonus\n- Location: Milan (HQ)');
  assert.deepEqual([a.sospeso, a.extra, a.ral.da, a.ral.a, a.area], [undefined, true, 45000, null, 'HR e paghe']);
  assert.equal(leggi('Store Manager - Pontecagnano (SA), Maximall', 'RAL a partire da €35.800 + 10% bonus', "Pontecagnano, CC Maximall | Via Antonio Pacinotti | Sant'Antonio | Italy").regione, 'Campania');
});
