// Errori trovati il 23/12 pomeriggio leggendo a mano Sirti, Whitelab, Technital e Digital360
import test from 'node:test';
import assert from 'node:assert/strict';
import { trovaContratto } from '../src/extract.js';
import { scegliLuogo } from '../src/geo.js';
import { normalizza } from '../src/normalizza.js';
import { settoreForzato } from '../src/settori.js';
import { readFileSync } from 'node:fs';

test('"a tempo indeterminato o determinato": il contratto resta non detto', () => {
  for (const t of ['Contratto full-time a tempo indeterminato o determinato.', 'Tipologia di contratto: indeterminato/determinato', 'tempo indeterminato oppure tempo determinato'])
    assert.equal(trovaContratto(t), null, t);
  assert.equal(trovaContratto('Contratto a tempo indeterminato, full time'), 'Indeterminato');
  assert.equal(trovaContratto('Contratto a tempo determinato di 6 mesi, con prospettiva di inserimento a tempo indeterminato'), 'Determinato');
});
test('"Sede: Via Baggi, n. 28 – Bassano del Grappa (VI)" con campo "Vicenza": vale il comune scritto', () => {
  assert.equal(scegliLuogo({ luogo: 'Vicenza, Veneto', testo: 'Cosa offriamo * RAL 19.000. \n Sede: Via Baggi, n. 28 – Bassano del Grappa (VI) \n Offriamo pari opportunità' }).comune, 'Bassano del Grappa');
  assert.equal(scegliLuogo({ luogo: 'Bologna, Emilia Romagna', testo: 'sviluppo professionale. \n Sede: Castel Guelfo di Bologna, Via dell’Agricoltura n. 6 \n Offriamo' }).comune, 'Castel Guelfo di Bologna');
  assert.equal(scegliLuogo({ luogo: 'Bologna, Emilia Romagna', testo: 'Sede di lavoro: Bologna – Via Collamarini.' }).comune, 'Bologna');
  assert.equal(scegliLuogo({ luogo: 'Sesto San Giovannni (MI), Italia', testo: '' }).comune, 'Sesto San Giovanni');
});
test('"RAL 36.000 - 40.000, variabile in base all\'esperienza" non è un bonus; "+ variabile" sì', () => {
  const g = (testo) => normalizza({ fonte: 'x', idEsterno: '1', titolo: 'BIM Coordinator', azienda: 'X', luogo: 'Verona, Italia', url: 'https://x.it/a/1', testo }).annuncio;
  assert.ok(!g("Fascia retributiva indicativa: RAL 36.000€ - 40.000€, variabile in base all'esperienza;").extra);
  assert.ok(!g('Fascia retributiva: RAL 36.000€ - 40.000€, variabile in base alla seniority').extra);
  assert.ok(g('RAL 29.000€ + variabile in base all’esperienza.').extra);
});
test('soloSe: le pagine senza il segno degli annunci non diventano annunci', () => {
  assert.match(readFileSync('scripts/fonti.mjs', 'utf8'), /az\.soloSe && !new RegExp\(az\.soloSe, 'i'\)\.test\(html\)/);
});
test('segreteria e ponteggi dal titolo, anche in una catena di negozi', () => {
  assert.equal(settoreForzato('ADDETTO/A SEGRETERIA E SERVIZI GENERALI'), 'Segreteria e uffici');
  assert.equal(settoreForzato('Scaffolding Supervisor'), 'Tecnici ed edilizia');
  assert.notEqual(settoreForzato('Addetta alla segreteria medica'), 'Segreteria e uffici');
});
