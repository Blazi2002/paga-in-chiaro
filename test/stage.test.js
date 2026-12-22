// Stage o lavoro (regola del 22/12): un annuncio di lavoro che cita gli stage non è uno stage, e un rimborso non è una RAL.
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizza } from '../src/normalizza.js';

const base = { fonte: 'successfactors', idEsterno: '1', url: 'https://esempio.it/job/1', azienda: 'Esempio', luogo: 'Milano', oggi: '2026-12-22' };
const leggi = (titolo, testo) => normalizza({ ...base, titolo, testo }).annuncio;

test('un lavoro che cita gli stage nel testo non ha contratto Stage (Pirelli, Chiesi, Capco)', () => {
  const a = leggi('Data Engineer', 'Contratto a tempo indeterminato. Retribuzione annua lorda: 40.000 €. Offriamo programmi di stage e internship agli studenti.');
  assert.equal(a.stage, false);
  assert.equal(a.contratto, 'Indeterminato');
  const b = leggi('Senior Director Global Quality', 'Annual gross salary range: EUR 92,000 - 126,000. We also offer an internship program.');
  assert.equal(b.stage, false);
  assert.equal(b.contratto, null);
});

test('uno stage si riconosce dal titolo o dal rimborso (Var Group, Kampaay)', () => {
  assert.equal(leggi('Stage Marketing', 'Rimborso spese di 800 € al mese per 6 mesi.').stage, true);
  const v = leggi('Service Desk Agent', 'Tirocinio di sei mesi. Pacchetto retributivo: 600 euro di rimborso mensili, welfare aziendale.');
  assert.equal(v.stage, true);
  assert.equal(v.contratto, 'Stage');
  assert.equal(leggi('Jr Cloud Engineer', 'Percorso di stage con finalità assuntiva. Retribuzione: 600 euro al mese. Buoni pasto.').stage, true);
});

test('un lavoro con rimborso per l’affitto o a poche ore non è uno stage (Obicà, Aldi)', () => {
  assert.equal(leggi('Chef de cuisine + rimborso alloggio', 'Contratto a tempo determinato. Retribuzione: € 2.000,00 - € 2.200,00 al mese per 14 mensilità + rimborso spese di 600 € per l’affitto.').stage, false);
  assert.equal(leggi('Addetto pulizie', 'Retribuzione 7° livello CCNL Commercio: € 644,20 lordi mensili (su 18h, 14 mensilità). Non è uno stage.').stage, false);
});

test('"Stage & Entry Level" con una RAL annua: la cifra è del lavoro, non dello stage (EY)', () => {
  const a = leggi('Consulting - Candidatura Spontanea Stage & Entry Level', 'Per i contratti di apprendistato è previsto un range retributivo annuo lordo compreso tra 23.000 e 29.500 euro.');
  assert.equal(a.stage, false);
  assert.equal(a.contratto, 'Apprendistato');
});

test('lavori con "stage" in inglese o che gestiscono stage non sono stage; il posto in Francia si scarta', () => {
  const testo = 'Retribuzione annua lorda: 50.000 €. Contratto a tempo indeterminato.';
  for (const t of ['Account Executive Early-Stage Startups', 'Internship Program Manager', 'Stage Manager']) {
    const a = leggi(t, testo);
    assert.ok(a, t);
    assert.equal(a.stage, false, t);
  }
  assert.equal(normalizza({ ...base, titolo: 'Stage Marketing', testo }).scarto, 'cifra non plausibile');
  assert.equal(normalizza({ ...base, titolo: 'Chef de cuisine - Giverny (Francia) + alloggio', testo }).scarto, 'fuori Italia (lo dice il titolo)');
});
