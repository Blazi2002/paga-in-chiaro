// Minimi, massimi e fasce: la scheda li mostra come tali (richiesta di Christian del 22/12, 09:06)
import test from 'node:test';
import assert from 'node:assert/strict';
import { analizza } from '../src/analyzer.js';
import { retribuzione, estremoDaPagina } from '../scripts/fonti.mjs';
import { confronta } from '../scripts/verifica/misura-cifre.mjs';
import { setDiRiferimento } from '../scripts/controlla-qualita.mjs';

const c = (t) => { const x = analizza(t).cifra; return x && [x.da, x.a]; };
test('formule che indicano un minimo', () => {
  for (const [t, v] of [
    ['See below the minimum gross base salary for this position: Santarcangelo di Romagna, ITA - 34,800.00 EUR Annually', 34800],
    ['The minimum gross annual base salary for this position is listed below. The base salary listed corresponds to working on a full-time basis. Position at level 2. Italy - 38,200 EUR gross annually. Key job responsibilities', 38200],
    ['La retribuzione annua lorda minima sarà di € 26.000 con applicazione del CCNL', 26000],
    ['La retribuzione annua lorda base minima garantita prevista dal CCNL per il livello indicato è pari a € 30.580,62.', 30580.62],
    ['la retribuzione annua lorda iniziale non sarà inferiore a € 70.000. Eventuali componenti', 70000],
    ['Retribuzione annua lorda non meno di 32.000 €', 32000],
    ['Offriamo una RAL di almeno 30.000 €', 30000],
    ['RAL a partire dai 28.000 euro', 28000],
    ['Retribuzione annua lorda superiore a 30.000 €', 30000],
    ['Indicative salary range: starting from a Gross Annual Salary of €45,000 + 15% MBO', 45000],
    ['Gross annual salary starting at €52,000', 52000],
    ['The gross annual base salary (RAL) offered will be no less than € 40.000, in accordance', 40000],
  ]) assert.deepEqual(c(t), [v, null], t);
});
test('formule che indicano un massimo', () => {
  for (const [t, v] of [['Retribuzione (RAL): limite massimo €55.000', 55000], ['RAL massima di € 45.000,00 in base all\'esperienza', 45000], ['Offriamo una RAL fino a 38.000 €', 38000], ['Gross annual salary up to €60,000', 60000], ['Retribuzione annua lorda non superiore a 40.000 €', 40000]]) assert.deepEqual(c(t), [null, v], t);
});
test('la retribuzione iniziale scritta come cifra resta esatta', () => {
  assert.deepEqual(c('La retribuzione annua lorda iniziale sarà di € 33.200 con applicazione del CCNL'), [33200, 33200]);
  assert.deepEqual(c('RAL di 38.000 € (14 mensilità)'), [38000, 38000]);
});
test('fasce lette per intero', () => {
  assert.deepEqual(c('Annual Gross Salary: 40.000 Eur – 55 .000 Eur - Comprehensive Benefits'), [40000, 55000]);
  assert.deepEqual(c('Retribuzione compresa tra i 1.500 e i 2.000 mensili, in base all\'esperienza'), [1500, 2000]);
  assert.deepEqual(c('La retribución anual prevista está comprendida entre 49.000 € y 60.000 €'), [49000, 60000]);
  assert.deepEqual(c('Retribuzione annua : 35.000€ 45.000€ Technoprobe'), [35000, 45000]);
  assert.deepEqual(c('RAL compresa in un range tra euro 55.000 ad euro 60.000'), [55000, 60000]);
});
test('un programma di benessere non è uno stipendio (Camunda)', () => {
  assert.equal(c('investing in your financial wellbeing. The Live Well program launches in 2026 and scales to €1,000 annually from 2027.'), null);
});
test('campo con un estremo solo: minimo o massimo, non cifra esatta', () => {
  assert.deepEqual([retribuzione(30000, null, 'anno').da, retribuzione(30000, null, 'anno').a], [30000, null]);
  assert.deepEqual([retribuzione(null, 40000, 'anno').da, retribuzione(null, 40000, 'anno').a], [null, 40000]);
  const r = { da: 9.75, a: 9.75, periodo: 'ora' };
  assert.equal(estremoDaPagina("<p>Retribuzione Lorda</p><p>Minimo 9.75 all'ora</p>", r).a, null);
  assert.equal(estremoDaPagina('<p>Retribuzione Lorda</p><p>1660 mensile</p>', r).a, 9.75);
});
test('misura delle cifre: un minimo mostrato come esatto è un errore', () => {
  const e = { pubblicabile: true, tipo: 'lordo', cifre: [{ da: 30000, a: null, periodo: 'anno' }] };
  const ral = { da: 30000, a: 30000, periodo: 'anno', tipo: 'lordo' };
  assert.deepEqual(confronta({ ral }, e).errori, ['estremo']);
  assert.deepEqual(confronta({ ral: { ...ral, a: null } }, e).errori, []);
  assert.deepEqual(confronta({ ral: { ...ral, a: null } }, { ...e, cifre: [{ da: 30000, a: 30000, periodo: 'anno' }] }).errori, ['estremo']);
  assert.ok(setDiRiferimento().cifre.length >= 140);
});
