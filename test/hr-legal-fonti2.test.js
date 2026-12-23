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

test('Kineton: "tra 30K ed i 38K", "RAL tra i 30 ed i 37K" sono fasce, non la cifra esatta', () => {
  for (const [t, da, a] of [['Retribuzione: tra 30K ed i 38K in base all’esperienza.', 30000, 38000], ['Contratto a tempo indeterminato con RAL tra i 30 ed i 37K (commisurata all’esperienza).', 30000, 37000], ['Retribuzione: tra i 30 ed i 38K, commisurati all’effettiva esperienza', 30000, 38000], ['Retribuzione: tra 36K e 43K € in base all’esperienza', 36000, 43000]]) { const x = leggi('FPGA Engineer', t); assert.deepEqual([x.ral.da, x.ral.a, x.sospeso], [da, a, undefined], t); }
  assert.equal(leggi('General Ledger Specialist, Italy', 'Gross Annual Salary (RAL) ranging from €40,000 to €50,000').area, 'Finanza e amministrazione');
});

test('JYSK: "Puegnago sul Garda" non è Garda (VR), "Corigliano (Rossano)" è Corigliano-Rossano', async () => {
  const { luogoDalTitolo } = await import('../src/geo.js');
  for (const [t, c, p] of [['Store Manager - Puegnago sul Garda', 'Puegnago del Garda', 'BS'], ['Store Manager - Corigliano (Rossano)', 'Corigliano-Rossano', 'CS'], ['Store Manager - Garda', 'Garda', 'VR'], ["Commesso - Corigliano d'Otranto (LE)", "Corigliano d'Otranto", 'LE']]) { const l = luogoDalTitolo(t); assert.deepEqual([l.comune, l.sigla], [c, p], t); }
});

test('Barchetti e Human Company: HR dal titolo; apprendistato come materia e "dipendente o Partita IVA" non sono il contratto', () => {
  for (const t of ['HR Specialist - Amministrazione del Personale', 'Payroll & HR Analytics Specialist', 'Addetto/a paghe e contributi', 'Payroll Specialist']) assert.equal(leggi(t, 'RAL tra 26.000 e 33.000 €').area, 'HR e paghe', t);
  for (const t of ['HR Software Developer', 'SAP HR Consultant', 'Sales Manager HR Software']) assert.notEqual(leggi(t, 'RAL tra 26.000 e 33.000 €').area, 'HR e paghe', t);
  assert.equal(leggi('HR Specialist', 'Gestione degli apprendistati: piani formativi.\nConoscenza della normativa sui contratti di lavoro (incluso l’apprendistato).\nRAL tra 26.000 e 33.000 €').contratto, null);
  assert.equal(leggi('Addetto', 'Contratto di apprendistato. RAL 22.000 €').contratto, 'Apprendistato');
  assert.equal(leggi('Responsabile di Sede', 'RAL indicativa di 40.000 €. La posizione è aperta sia a un inserimento come dipendente sia a una collaborazione come Agente Direzionale con Partita IVA.').contratto, null);
});

test('controllo alla cieca del 23/12 (30 HR, 20 Legal): qualità non è Legale, dipendente o Partita IVA non si sceglie, il permanent dell’agenzia non è il contratto', () => {
  assert.notEqual(leggi('Head of Global Operational Compliance', 'Life Cycle Quality Head for our manufacturing facilities. Salary range between € 73.000 and € 100.000 gross per year').area, 'Legale e compliance');
  assert.equal(leggi('Compliance Specialist', 'RAL 30.000 €').area, 'Legale e compliance');
  assert.equal(leggi('Legal Specialist', 'Possibilità di inserimento come dipendente o in libera professione con Partita IVA , in funzione del profilo.\n- Per inserimento come dipendente : RAL indicativa 30.000–40.000 €, commisurata all’esperienza.\n- Per collaborazione in Partita IVA : compenso indicativo 35.000–50.000 €').contratto, null);
  assert.equal(leggi('HR Recruiter', 'Gestione del processo di ricerca e selezione di personale sia per la somministrazione che per il permanent. RAL 28.000 €').contratto, null);
  assert.equal(leggi('Magazziniere', 'Contratto in somministrazione. RAL 22.000 €').contratto, 'Determinato');
});
