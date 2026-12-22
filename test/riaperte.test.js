// Errori trovati il 22/12 rileggendo a mano gli annunci delle 11 aziende da riaccendere
import test from 'node:test';
import assert from 'node:assert/strict';
import { trovaModalita, trovaContratto, tempoParziale } from '../src/extract.js';
import { settoreForzato } from '../src/settori.js';
import { readFileSync } from 'node:fs';
import { modalitaDaPagina, partTimeDaPagina } from '../scripts/fonti.mjs';
import { scegliLuogo } from '../src/geo.js';
import { setDiRiferimento } from '../scripts/controlla-qualita.mjs';
import { analizza } from '../src/analyzer.js';
import { senzaCodaIndirizzo, normalizza } from '../src/normalizza.js';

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
test('acquisti è un lavoro d\'ufficio: vale lo smart working scritto (OTB)', () => {
  const g = (titolo) => normalizza({ titolo, url: `https://careers.otb.net/job/${encodeURIComponent(titolo)}/1/`, azienda: 'OTB', luogo: 'Breganze, IT', fonte: 'successfactors', testo: 'Range economico (lordo annuo): €25.000 - €27.000\nFlessibilità oraria e possibilità di smart working' }).annuncio;
  assert.equal(g('Purchasing Hard Materials Specialist').modalita, 'Ibrido');
  assert.equal(g('Warehouse Associate').modalita, 'In sede');
});
test('ESG steering in banca è finanza (Intesa Sanpaolo)', () => {
  assert.equal(settoreForzato('ESG Steering Senior Specialist'), 'Finanza e amministrazione');
});

test('misura del 22/12: modalità detta di quel posto, non di prodotti, corsi o vantaggi', () => {
  const m = (t) => trovaModalita(t);
  assert.equal(m('Orario di lavoro: 8:30-18:00. Non è prevista possibilità di smart working.'), 'In sede');
  assert.equal(m('Full time 39 ore/settimanali NO SMART WORKING'), 'In sede');
  assert.equal(m('Modalità: lavoro in sede, non è previsto il lavoro da remoto'), 'In sede');
  assert.equal(m('renewable solutions, including heat pumps, hybrids, domestic ventilation'), 'In sede');
  assert.equal(m('Support to deliver classroom or remote training sessions'), 'In sede');
  assert.equal(m('we value in-person collaboration; we do not offer remote-only roles'), 'In sede');
  assert.equal(m('possibility of occasional remote work'), 'Ibrido');
  assert.equal(m('A competitive salary. Flexible working from home policy'), 'Ibrido');
  assert.equal(m('Smart hybrid work (50/50): 50% office/50% remote baseline. Seasonal full-remote: in summer 100% full-remote'), 'Ibrido');
  assert.equal(m('Modalità di lavoro: Ibrida (2 gg smart a settimana, no full-remote)'), 'Ibrido');
  assert.equal(m('Remote - Italy. This is a Hybrid role, based in Milan #LI-Hybrid'), 'Ibrido');
  assert.equal(m('This is a full remote position'), 'Da remoto');
});
test('misura del 22/12: part-time solo se il posto offerto lo è', () => {
  const p = (titolo, testo) => Boolean(tempoParziale(titolo, testo, analizza(`${titolo}\n${testo}`).orario));
  assert.equal(p('Operations Manager', 'The base salary listed corresponds to working on a full-time basis. For part-time hours, the salary will be pro-rated.'), false);
  assert.equal(p('Capo Stazione', "L'orario di lavoro, di 38 ore settimanali, sarà distribuito su 5 giorni"), false);
  assert.equal(p('Vice Store Manager - Bolzano', '29.960 euro lordi annui (da riproporzionare in caso di part time)'), false);
  assert.equal(p('Crew Member', 'gross monthly full-time pay between € 1.212 and € 1.600 , to be pro-rated in the case of part-timework based on the contractual hours. For part-time arrangements, pay will be pro-rated'), false);
  assert.equal(p('Help Desk', 'CCNL Commercio, part time 30h settimanali o full time 40h settimanali'), false);
  assert.equal(p('eBeam Engineer', 'on a full-time basis. For part-time or alternative schedules, pay will be proportionately adjusted'), false);
  assert.equal(p('Sales Assistant 24-30 h - Brunico', '25.000 euro lordi annui (da riproporzionare in caso di part time)'), true);
  assert.equal(p('Addetti Vendita', 'siamo alla ricerca di Addetti Vendite Part-Time; la RAL è riferita a un impiego full time e sarà riparametrata a seconda dell\'orario part-time applicato. Type of Employement: Full Time/Part Time'), true);
  assert.equal(p('Addetta alla Vendita', 'CCNL DMO, part-time 24 ore, RAL a partire da €13.944'), true);
  assert.equal(p('Shift Manager', 'Tipologia oraria: Part-time, 30 ore. 28.000 € da riproporzionare in base all’orario part-time'), true);
});
test('campi della pagina fuori dal testo: modalità (Campari, CNH) e part-time (Leroy Merlin)', () => {
  assert.equal(modalitaDaPagina('<div>Grade: G3 Workplace Type: Hybrid General Description</div>'), 'Ibrido');
  assert.equal(modalitaDaPagina('<div>Working Mode for Job Posting: Híbrido Enviar</div>'), 'Ibrido');
  assert.equal(modalitaDaPagina('<p>We create a workplace where everyone counts</p>'), null);
  assert.equal(partTimeDaPagina('<dt>Tipo di occupazione</dt><dd>Part-time</dd>'), true);
  assert.equal(partTimeDaPagina('<p>Per i contratti part-time, la retribuzione sarà proporzionata</p>'), false);
});
test('cifra minima: "no less than", "minimum salary for this role is" si leggono "da" (Pirelli, Chiesi, Barilla)', () => {
  for (const t of ['The gross annual base salary (RAL) offered will be no less than 29.500€', 'The minimum salary for this role is € 62.000, aligned to our framework', 'La retribuzione minima per questa posizione è di € 27.000']) assert.equal(analizza(t).cifra.a, null, t);
});
test('contratto dal titolo, comune scritto sotto "Location", audit della qualità (Chiesi)', () => {
  assert.equal(trovaContratto('Clinical Supply Manager - Temporary\nAbout us'), 'Determinato');
  assert.equal(scegliLuogo({ luogo: 'Milano, IT', testo: 'About us\nLocation\nNerviano (MI)\nBudgeted Salary Range' }).comune, 'Nerviano');
  assert.equal(scegliLuogo({ luogo: 'Parma, IT', testo: 'Location\nParma, as the role requires presence' }).comune, 'Parma');
  assert.equal(settoreForzato('Corporate Quality Auditing Senior Specialist'), 'Ingegneria e R&D');
});
test('modalità e orario di riferimento: 178 annunci, orario sesto indicatore con soglia al 5%', () => {
  const s = setDiRiferimento();
  assert.equal(s.orario.length, 178);
  assert.ok(s.modalita.length >= 240);
  assert.ok(JSON.parse(readFileSync('data/qualita/soglie.json', 'utf8')).soglie.orario <= 0.05);
});
