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
  assert.equal(leggi('Personnel Administration Supervisor', 'CCNL Settore Turismo; RAL 30.000 €. Hotel.').annuncio.area, 'HR e paghe');
  assert.equal(leggi('Bagnino con brevetto', t).annuncio.area, 'Ristorazione e turismo');
});

test('due livelli nello stesso annuncio: la fascia va dal minimo del primo al massimo dell’ultimo (Deloitte)', () => {
  const f = (t) => { const { ral } = leggi('Experienced - Consultant', t).annuncio; return [ral.da, ral.a, ral.tipo]; };
  assert.deepEqual(f('La retribuzione prevista per questa posizione è compresa tra EUR 33.000 e EUR 37.500 lordi annui per il grade Consultant, tra EUR 39.000 e EUR 49.000 lordi annui per il grade Senior Consultant. L\'inquadramento verrà definito in fase di selezione.'), [33000, 49000, 'lordo']);
  assert.deepEqual(f('La retribuzione prevista è compresa tra EUR 28.500 ed i 34.000 lordi annui per il grade Consultant e tra EUR 36.000 e 44.000 lordi annui per il grade Senior Consultant, in applicazione del CCNL Terziario.'), [28500, 44000, 'lordo']);
  assert.deepEqual(f('La retribuzione prevista è indicativamente di 32,000.00 € lordi annui per il grade Consultant, e tra 34,000.00 € e 38,500.00 € lordi annui per il grade Senior Consultant.'), [32000, 38500, 'lordo']);
  assert.deepEqual(f('The gross annual salary for the Consultant position ranges between EUR 33.000 and EUR 37.500, and for the Senior Consultant position ranges between EUR 39.000 and EUR 49.000. The employment level will be defined.'), [33000, 49000, 'lordo']);
  // un livello solo: la fascia resta quella scritta, e l'indennità di stage non c'entra
  assert.deepEqual(f('La retribuzione prevista per la posizione di Analyst è compresa tra EUR 25.000 e EUR 28.000 lordi annui. In caso di stage, è prevista un’indennità di tirocinio.'), [25000, 28000, 'lordo']);
});

test('la RAL che arriva solo dopo lo stage non è lo stipendio del posto', () => {
  assert.equal(leggi('Junior - Audit', 'È previsto un inserimento in stage con indennità di tirocinio. In caso di assunzione come Analyst, la retribuzione sarà indicativamente di 27.900 € lordi annui.').scarto, 'senza RAL');
});

test('un minimo con uno zero di troppo non si indovina; la vigilanza bancaria non è sorveglianza', () => {
  assert.equal(leggi('Associate - Valuation', 'La retribuzione prevista è compresa tra EUR 37.0000 e EUR 40.000 lordi annui per il grade di Associate.').scarto, 'cifra non plausibile');
  const t = 'La retribuzione prevista è compresa tra EUR 29.000 e EUR 35.000 lordi annui.';
  assert.equal(leggi('Experienced - Segnalazioni di Vigilanza', t).annuncio.area, 'Finanza e amministrazione');
  assert.equal(leggi('Addetto alla vigilanza', t).annuncio.area, 'Pulizie e servizi');
});

test('Avature: elenco senza sede (Deloitte) e con <article>', async () => {
  const { vociAvature } = await import('../scripts/fonti.mjs');
  const h = '<article class="article article--result"><h3><a class="link" href="https://x.avature.net/en_US/careers/JobDetail/Web-App/11550"> Web App </a></h3></article>';
  assert.deepEqual(vociAvature(h), [{ titolo: 'Web App', url: 'https://x.avature.net/en_US/careers/JobDetail/Web-App/11550', luogo: '' }]);
});

test('RAL minima e massima, e RAL per figure junior e con esperienza (Exprivia, Zucchetti, Carel)', () => {
  const f = (t) => { const { ral } = leggi('Developer', t).annuncio; return [ral.da, ral.a, ral.tipo]; };
  assert.deepEqual(f('Range retributivo: RAL minima 31.000 – RAL massima 46.000 € lordi annui - CCNL applicato: Commercio'), [31000, 46000, 'lordo']);
  assert.deepEqual(f('Range retributivo: RAL minima 45.000 – RAL massima 50.000 € lordi annui + 10.000 variabile'), [45000, 50000, 'lordo']);
  assert.deepEqual(f('Associate - RAL minima 29.000€ - RAL massima 35.000€ Professional - RAL minima 28.000€ - RAL massima 41.000€'), [28000, 41000, 'lordo']);
  assert.deepEqual(f('RAL per figure junior: 23.300€; - RAL per figure con esperienza: da 28.000€ a 30.000€ in funzione delle competenze'), [23300, 30000, 'lordo']);
  assert.deepEqual(f('RAL per figure con esperienza: da 31.000€ a 36.000€ in funzione delle competenze'), [31000, 36000, 'lordo']);
  assert.deepEqual(f('The reference gross annual fixed salary (RAL) range for Specialist position is between €30,000 and €40,000, for Manager position is €40,000 and €55,000. The overall compensation package will also include a bonus.'), [30000, 55000, 'lordo']);
});

test('una cifra annua scritta male non diventa oraria (Würth)', () => {
  assert.equal(leggi('Ingegnere di campo', 'La retribuzione annua lorda complessiva prevista è a partire da € 35.00, con auto aziendale.').scarto, 'cifra non plausibile');
});

test('"remote working and flexitime" e "vendita da remoto" non sono lavoro tutto da casa', () => {
  const r = 'RAL 30.000 € - 40.000 €. ';
  assert.equal(leggi('Product Manager', r + 'Work-life balance : remote working and flexitime').annuncio.modalita, 'Ibrido');
  assert.equal(leggi('Product Manager', r + 'We consider a great mix working remotely from home and meeting colleagues in the office.').annuncio.modalita, 'Ibrido');
  assert.equal(leggi('Inside Sales', r + 'Sviluppare i clienti attraverso attività di vendita da remoto.').annuncio.modalita, 'In sede');
});

test('variabile dentro la cifra anche se scritto più in là; un product manager non è un negozio', () => {
  const r = leggi('Head of Business Unit', 'La retribuzione prevista parte da 70.000 euro annui lordi ed è comprensiva di una parte fissa e di una parte variabile. La proposta sarà commisurata.');
  assert.equal(r.annuncio.compreso, true); assert.equal(r.annuncio.sospeso, undefined);
  const f = leggi('Sales Account', 'La retribuzione prevede una parte fissa a partire da € 26.000 di retribuzione annua lorda, a cui si aggiungerà una parte variabile legata al fatturato.');
  assert.ok(!(f.sospeso || f.annuncio.sospeso));
  assert.equal(leggi('Product/Application Manager - Refrigeration Food Retail', 'RAL 40.000 € - 55.000 €').annuncio.area, 'Marketing e design');
});
