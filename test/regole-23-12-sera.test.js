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
  // Accor, 26/12: "finalizzato alla stabilizzazione" vuol dire che si comincia a termine
  assert.equal(trovaContratto('📑 Tipologia contrattuale: tempo indeterminato/determinato full-time, finalizzato alla stabilizzazione. Da definire in base all’esperienza'), 'Determinato');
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
test('la sede della formazione non è il posto di lavoro; il cantiere nel titolo sì (Orion)', () => {
  assert.equal(scegliLuogo({ luogo: 'Messina, ME, IT', titolo: 'TECNICO SERVICE', testo: "E' previsto un periodo di formazione iniziale di almeno tre mesi presso la sede di Pastorano (CE), con vitto. La sede di lavoro sarà a Torregrotta (ME). E' previsto un periodo di formazione iniziale di almeno tre mesi presso la sede di Pastorano (CE)." }).comune, 'Torregrotta');
  assert.equal(scegliLuogo({ luogo: 'Veggiano, PD, IT', titolo: 'TECNICO STRUMENTISTA - CANTIERE BRINDISI', testo: '' }).comune, 'Brindisi');
  assert.equal(scegliLuogo({ luogo: 'Milano, Italia', titolo: 'Direttore di cantiere', testo: '' }).comune, 'Milano');
  assert.equal(scegliLuogo({ luogo: 'Milano, Italia', titolo: 'Assistente di cantiere Senior', testo: '' }).comune, 'Milano');
});
test('un premio "per ogni vendita conclusa" non è lo stipendio', () => {
  const r = normalizza({ fonte: 'x', idEsterno: '1', titolo: 'Consulente commerciale', azienda: 'X', luogo: 'Bologna, Italia', url: 'https://x.it/a/2', testo: 'Un contratto di agenzia con un fisso di circa 1.000 € al mese, a cui si aggiungono da 1.000 a 1.400 € per ogni vendita conclusa.' });
  assert.notDeepEqual([r.annuncio?.ral?.da, r.annuncio?.ral?.a], [1000, 1400]);
});
test('contratto diverso per junior e senior: non se ne sceglie uno; report di laboratorio fuori da Finanza (Orion, Whitelab)', () => {
  assert.equal(trovaContratto('Contratto a tempo determinato a scopo assuntivo per figure junior, indeterminato per figure middle/senior'), null);
  assert.equal(trovaContratto('contratto a tempo determinato a scopo assuntivo (da trasformarsi in indeterminato)'), 'Determinato');
  assert.equal(settoreForzato('Junior Radon Reporting - Tirocinio'), 'Ingegneria e R&D'); assert.equal(settoreForzato('Reporting Specialist'), 'Segreteria e uffici');
  assert.notEqual(settoreForzato('Financial Reporting Specialist'), 'Segreteria e uffici');
});
test('elencoSedi: una fonte che elenca le città le mostra tutte', () => {
  const g = { fonte: 'diretto', idEsterno: '1', titolo: 'Corporate AR Specialist', azienda: 'X', luogo: 'Rimini, Emilia Romagna | Bologna, Emilia Romagna | Vicenza, Veneto', url: 'https://x.it/a/3', testo: 'RAL: € 27.000 – € 33.000.' };
  assert.equal(normalizza({ ...g, elencoSedi: true }).annuncio.sedi.length, 3); assert.ok(!normalizza(g).annuncio.sedi);
  const crm = normalizza({ ...g, elencoSedi: true, luogo: 'Vicenza, Veneto | Padova, Veneto | Bologna, Emilia Romagna', testo: 'RAL: € 27.000 – € 33.000.\nSede: Via Baggi, n. 28 – Bassano del Grappa (VI)' }).annuncio;
  assert.deepEqual(crm.sedi.map((x) => x.comune), ['Bassano del Grappa', 'Padova', 'Bologna']);
});
