// Cifre assurde (Christian, 23/12): Rina 480 €/mese, Camunda 1.000 €, Alfasigma 5 €/ora erano online e trovate per caso.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { medianePerRuolo, lontanaDalRuolo } from '../src/lontane.js';
import { normalizza, candidaturaSpontanea } from '../src/normalizza.js';
const an = (titolo, da, a = da, altro = {}) => ({ titolo, area: 'Ingegneria e R&D', ral: { da, a, periodo: 'anno' }, ralAnnua: { da, a }, stage: false, partTime: false, ...altro });
const norma = Array.from({ length: 12 }, (_, i) => an('Ingegnere civile', 36000 + i * 1000));

test('una cifra molto lontana dal suo ruolo si ferma, le altre no', () => {
  const m = medianePerRuolo(norma);
  for (const [da, periodo] of [[480 * 13, 'mese'], [1000, 'anno'], [5 * 2000, 'ora']]) assert.ok(lontanaDalRuolo(an('Ingegnere civile', da, da, { ral: { da, a: da, periodo } }), m), String(da));
  assert.ok(lontanaDalRuolo(an('Ingegnere civile', 120000), m)); assert.match(lontanaDalRuolo(an('Ingegnere civile', 5000), m).motivo, /molto lontana dal .*volte la mediana/);
  for (const x of [28000, 45000, 80000]) assert.equal(lontanaDalRuolo(an('Ingegnere civile', x), m), null);
});

test('direttori, part-time e stage hanno il loro limite; con pochi annunci non si giudica', () => {
  const m = medianePerRuolo([...norma, ...Array.from({ length: 9 }, () => an('Stage', 9600, 9600, { stage: true }))]);
  assert.equal(lontanaDalRuolo(an('Director of Engineering', 130000), m), null);
  assert.equal(lontanaDalRuolo(an('Ingegnere civile', 15000, 15000, { partTime: true }), m), null);
  assert.equal(lontanaDalRuolo(an('Stage', 14400, 14400, { stage: true }), m), null); assert.ok(lontanaDalRuolo(an('Stage', 3000, 3000, { stage: true }), m));
  assert.equal(lontanaDalRuolo(an('Ingegnere civile', 5000), medianePerRuolo(norma.slice(0, 5))), null);
});

const leggi = (testo, titolo = 'Help Desk') => normalizza({ fonte: 'teamtailor', idEsterno: '1', titolo, azienda: 'X', luogo: 'Milano, Italy', testo, url: 'https://x.it/1', pubblicato: '2026-12-20' });
test('casi trovati leggendo il 2% più basso e più alto di ogni settore', () => {
  const m = leggi('The annual base salary range for these positions is between EUR [_80.000 ] gross and EUR [ 90.000 ] gross per year (full-time equivalent).').annuncio.ral; assert.deepEqual([m.da, m.a], [80000, 90000]);
  const v = leggi('Contratto a tempo indeterminato, part time 30h settimanali o full time 40h settimanali. Pacchetto retributivo: RAL €17.400 (part time); €23.313,36 (full time)| welfare').annuncio.ral; assert.deepEqual([v.da, v.a], [23313.36, 23313.36]);
  const i = leggi('Retribuzione: parte fissa € 600 lordi/mese per 4h – € 900 per 6h + parte variabile per ogni contratto', 'Operatore Telesales part-time 4/6 ore').annuncio.ral; assert.deepEqual([i.da, i.a, i.periodo], [600, 900, 'mese']);
  assert.equal(leggi('Un inserimento iniziale generalmente tramite stage, finalizzato all\'assunzione a tempo indeterminato, con RAL indicativa tra 22.000 € e 25.000 €.', 'Junior Business Consultant').scarto, 'senza RAL');
});

test('una candidatura spontanea non è un posto aperto', () => {
  for (const t of ['Tax & Law - Candidatura Spontanea Stage & Entry Level 1', 'Spontaneous application - Categorie Protette (L.68/99)']) assert.ok(candidaturaSpontanea(t));
  assert.equal(candidaturaSpontanea('Application Engineer'), false);
});
