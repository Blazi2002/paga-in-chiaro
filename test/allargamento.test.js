// Errori trovati nella verifica a mano delle fonti escluse, prima di riaccenderle (22/12, sera)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trovaModalita, trovaContratto } from '../src/extract.js';
import { normalizza } from '../src/normalizza.js';
import { luogoTeamtailor } from '../scripts/fonti.mjs';

const annuncio = (testo, extra = {}) => normalizza({ fonte: 'x', idEsterno: '1', titolo: 'Data Analyst', azienda: 'Esempio', luogo: 'Milano', url: 'https://esempio.it/1', oggi: '2026-12-22', testo, ...extra });

test('modalità: giorni di home office a settimana sono ibrido anche se d\'estate si lavora tutto da casa (TheFork)', () => {
  assert.equal(trovaModalita('Flexible working environment (2 days home office per week + up to 4 total weeks additional flexibility during the summer period to work fully remotely)'), 'Ibrido');
  assert.equal(trovaModalita('This is a fully remote position'), 'Da remoto');
});
test('modalità: "this role is based in-office" vince sul campo remoto della piattaforma (Dandy)', () => {
  assert.equal(trovaModalita('Please note this role is based in-office in Milan.', { remoto: true }), 'In sede');
  assert.equal(trovaModalita('This role is based on-site in Milan with a hybrid policy of 2 days.', { remoto: true }), 'Ibrido');
});
test('modalità: "LOCATION: Hybrid (Milan)" è ibrido, qualunque sia il settore (WeRoad)', () => {
  assert.equal(trovaModalita('JOB TITLE: Sales Assistant LOCATION: Hybrid (Office) TYPE OF CONTRACT: Internship', {}, { sedeFisica: true }), 'Ibrido');
  assert.equal(trovaModalita('LOCATION: Full Remote or Hybrid (Milan).'), 'Da remoto');
});
test('contratto: un\'esperienza da freelance non è un contratto a partita IVA; "Full-time, permanent" è indeterminato (ZURU)', () => {
  const t = '5+ years of structural design at an engineering consultancy, as a freelance engineer or at a design-and-build contractor.\nContract type: Full-time, 40 hours per week, permanent\n';
  assert.equal(trovaContratto(t), 'Indeterminato');
  assert.equal(trovaContratto('Contract: Freelance\nStart date: immediate'), 'Partita IVA');
});
test('cifra: "gross TTC annual salary range" è fisso più variabile, si sospende (TheFork)', () => {
  assert.match(annuncio('This position offers a gross TTC annual salary range between 47.000€ and 53.000€, in line with the collective bargaining agreement.').annuncio.sospeso, /TTC/);
  assert.equal(annuncio('This position offers a gross annual salary range between 47.000€ and 53.000€, in line with the collective bargaining agreement.').annuncio.sospeso ?? null, null);
});
test('cifra: fascia con il secondo numero scritto male, si sospende invece di mostrare una cifra esatta (G-P)', () => {
  assert.match(annuncio('The annual gross base salary range for this position is EUR 44,000 - 47,00 plus variable compensation').annuncio.sospeso, /scritta male/);
  const buono = annuncio('The annual gross base salary range for this position is EUR 44,000 - 47,000').annuncio;
  assert.equal(buono.sospeso ?? null, null); assert.equal(buono.ral.a, 47000);
});
test('luogo Teamtailor: la sede si chiama "Varese" ma la città dichiarata è Ispra (WSP)', () => {
  const it = (nome, citta) => `<item><tt:locations><tt:location><tt:name>${nome}</tt:name><tt:city>${citta}</tt:city><tt:country>Italy</tt:country></tt:location></tt:locations></item>`;
  assert.equal(luogoTeamtailor(it('Varese', 'Ispra')).split(' | ')[0], 'Ispra');
  assert.equal(luogoTeamtailor(it('Sede centrale', 'Ispra')).split(' | ')[0], 'Sede centrale');
  assert.equal(luogoTeamtailor(it('Milano', 'Milan')).split(' | ')[0], 'Milan');
});
test('modalità: luogo "Italy (remote) | Milan (on-site)" è ibrido, non da remoto (Axelera AI)', () => {
  assert.equal(annuncio('Annual gross salary: 47.000 € - 53.000 €', { luogo: 'Italy (remote) | Florence (on-site) | Milan (on-site) | Italy', remoto: true }).annuncio.modalita, 'Ibrido');
  assert.equal(annuncio('Annual gross salary: 47.000 € - 53.000 €', { luogo: 'Milan (remote)', remoto: true }).annuncio.modalita, 'Da remoto');
});
