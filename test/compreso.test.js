// Cifra col variabile dentro: "variabile compreso" ben visibile, fuori da Quanto paga (23/12, 12:55). Frasi vere di chi lo scrive.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizza } from '../src/normalizza.js';
import { codifica, decodifica } from '../src/formato.js';
import { entra } from '../src/mestieri.js';
import { ruoloChiaro, HR, LEGALE } from '../src/uffici.js';
const leggi = (testo, titolo = 'Data Engineer') => normalizza({ fonte: 'inrecruiting', idEsterno: '1', titolo, azienda: 'X', luogo: 'Milano, Italy', testo, url: 'https://x.it/1', pubblicato: '2026-12-20' }).annuncio;

test('il variabile è dentro e il testo lo dice: si pubblica, con l’etichetta', () => {
  for (const [t, da, a] of [
    ['inquadramento dal II Livello e una retribuzione annua lorda a partire da €35.000 , comprensiva di eventuale componente variabile. Il pacchetto retributivo include inoltre Ticket.', 35000, null],
    ['La retribuzione annua lorda complessiva prevista è a partire da € 35.000, comprensiva di una componente fissa e di una parte variabile correlata al fatturato.', 35000, null],
    ['Retribuzione lorda annua comprensiva delle componenti complementari e/o variabili: 40.000 € – 50.000 €', 40000, 50000],
    ['Total Package: between €45.000 and €60.000 (comprising base salary and performance-based variable bonuses)', 45000, 60000],
    ['The total compensation, including gross annual salary, company and/or individual variable components, will be in a range between € 56.000 and € 60.000 – with 13 monthly payments.', 56000, 60000],
  ]) {
    const x = leggi(t); assert.equal(x.sospeso, undefined, t); assert.equal(x.compreso, true, t); assert.deepEqual([x.ral.da, x.ral.a], [da, a], t); assert.equal(Boolean(x.extra), false);
    assert.equal(entra(x), false); assert.equal(decodifica(JSON.parse(JSON.stringify(codifica([x])))).annunci[0].compreso, true);
  }
});

test('se non si sa, o ci sono commissioni, resta sospeso; il fisso scritto a parte resta fisso', () => {
  for (const t of ['È prevista una retribuzione complessiva compresa in un range tra €35.000 - €45.000 lordi annui.', 'Pacchetto retributivo: 85.000-95.000 + welfare aziendale.', 'Gross annual salary: 60.000 - 80.000 € OTE, including variable commissions', 'La RAL è prevista fino a €80.000, comprensiva di componente variabile']) { const x = leggi(t); assert.ok(!x || x.sospeso, t); }
  for (const t of ['RAL 40.000 - 45.000 € + bonus variabile', 'RAL 40.000 - 45.000 €, oltre a componente variabile']) { const x = leggi(t); assert.equal(Boolean(x.compreso), false, t); assert.equal(x.extra, true, t); }
});

test('agenzie in HR e Legale: solo se il titolo dice il mestiere', () => {
  for (const [t, v] of [['ADDETTO/A PAGHE E CONTRIBUTI', HR], ['HR GENERALIST - BOLZANO', HR], ['JUNIOR LEGAL COUNSEL', LEGALE], ['addetto/a compliance', LEGALE]]) assert.ok(ruoloChiaro(t, v), t);
  for (const [t, v] of [['ADDETTO/A ALLA CURVATURA TUBI JUNIOR', HR], ['ACADEMY FORMAZIONE PER SALDATORI/TRICI', HR], ['RECRUITING DAY – Filiale di Sarezzo', HR], ['ASSISTENTE DI TESSITURA', HR], ['SPECIALISTA APPALTI E SUBAPPALTI - PROTOCOLLO DI LEGALITÀ', LEGALE]]) assert.equal(ruoloChiaro(t, v), false, t);
});

test('"€30.000 - up to €35.000" è una fascia (Objectway), "fino a" da solo resta un massimo', () => {
  const x = leggi('Salary range: €30.000 - up to €35.000 gross annual salary (RAL).', 'Talent Acquisition Specialist'); assert.equal(x.sospeso, undefined); assert.deepEqual([x.ral.da, x.ral.a], [30000, 35000]);
  assert.ok(leggi('RAL: up to €35.000 gross annual salary').sospeso);
});
