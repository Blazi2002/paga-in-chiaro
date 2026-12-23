// Business analyst e analisti funzionali: decide il contenuto, non il titolo (23/12, 10:32). Casi letti a mano: OVS, EssilorLuxottica, Amazon, Intesa…
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { settoreAnalista } from '../src/analisti.js';
import { normalizza } from '../src/normalizza.js';
import { settoreDefinitivo } from '../scripts/settore-definitivo.mjs';
const T = 'Tech e IT'; const F = 'Finanza e amministrazione'; const C = 'Consulenza e progetti';
const INTESA = 'Coordinare il confronto fra gli stakeholder (referenti di business, funzioni di controllo e team IT). Gestire stream progettuali, monitorando tempi e costi. Raccolta e formalizzazione dei requisiti di business e normativi.';
const OVS = "Pianificazione e forecast delle vendite - Sviluppo budget - Analisi marginalità e controlling dei principali KPI del Retail - Elaborazione e reporting. Buona conoscenza di Excel";

test('sistemi → Tech, conti e rischio → Finanza, processi → Consulenza', () => {
  for (const [titolo, testo, atteso] of [
    ['Business Analyst (Stage curriculare)', OVS, F], ['Business Analyst', OVS, F],
    ['Business Analyst - Finance & Esg', INTESA, F], ['Business Analyst - Credit & Risk', INTESA, F], ['Business Analyst - Digital Retail Projects', INTESA, C],
    ['Business Analyst Internship', 'Run weekly and monthly analysis on specific business areas. Create insightful reports to present to your manager. Proficient in Excel and PowerPoint.', C],
    ['Business Analyst Intern (6 months) - 2027', 'Identify and propose process improvement opportunities, working with the team to develop solutions. Own specific performance metrics dashboards.', C],
    ['Business Analyst Auto', 'Analisi dei processi aziendali, mappatura dei flussi As-Is e definizione dei modelli To-Be. Raccolta dei requisiti di business. Interfaccia con il team IT.', C],
    ['Analista Funzionale | Core Insurance', 'Analisi funzionale e analisi tecnica a supporto dello sviluppo di applicazioni. Triage delle difettosità software, bug fixing e ticket di supporto.', T],
    ['SAP EWM Business Analyst', 'Analizzare i processi di magazzino', T], ['IT Business Analyst', INTESA, T], ['ERP Business Analyst - IBM i / AS400', '', T],
  ]) assert.equal(settoreAnalista(titolo, testo), atteso, titolo);
  assert.equal(settoreAnalista('Analista funzionale - categorie protette', 'Cerchiamo per una società di Roma una persona precisa, con buona capacità di relazione e voglia di imparare.'), T);
  assert.equal(settoreAnalista('Data Analyst', OVS), null); assert.equal(settoreAnalista('Business Analyst', ''), null);
});

test('il settore letto dal contenuto vale più della regola sul titolo, del reparto e dell’AI', () => {
  const a = normalizza({ fonte: 'diretto', idEsterno: '1', titolo: 'Business Analyst', azienda: 'OVS', luogo: 'Mestre, Italy', testo: `${OVS}. RAL compresa tra i 30.000 euro e i 35.000 euro.`, url: 'https://x.it/1', reparto: 'IT', pubblicato: '2026-12-20' }).annuncio;
  assert.equal(a.area, F); assert.equal(settoreDefinitivo(a, { metodo: 'misto', ai: { 'business analyst': { settore: T, confidenza: 'alta' } } }).settore, F);
});
