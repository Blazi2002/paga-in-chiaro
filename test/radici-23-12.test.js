// Le cause dei 15 errori sui settori e dei 7 sui luoghi del cancello (Christian, 23/12/2026, 21:23). I casi qui sotto sono ANCHE annunci
// fuori dal campione: le regole sono state cercate su tutti i titoli e i luoghi pubblicati, non scritte per il campione
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { settoreForzato } from '../src/settori.js';
import { scegliLuogo, sediDichiarate } from '../src/geo.js';
import { trovaContratto, trovaModalita } from '../src/extract.js';
import { normalizza } from '../src/normalizza.js';
import { daPaginaAnnuncio } from '../scripts/fonti.mjs';

test('settori: la regola vale per la famiglia di titoli', () => {
  const casi = {
    'Tech e IT': ['Data Analyst Sinistri', 'JUNIOR DATA ANALYST – CATEGORIA PROTETTA L.68/99', 'Product Owner', 'BUSINESS INTELLIGENCE E PRICING', 'Tirocinio in digitalizzazione'],
    'Marketing e design': ['Retail Merchandiser HLATAM'], 'Assistenza clienti': ['FTC Sr. Customer Experience Manager, Amazon Shipping', 'Customer Experience Specialist'],
    'Consulenza e progetti': ['Process Improvement Specialist Intern - 2027'], 'Logistica e magazzino': ['Impiegato programmazione della produzione'],
    'Produzione e operai': ['Conduttore/ice di Impianto Alimentare', 'Conduttore di linea'], 'Ingegneria e R&D': ['Health and Safety Specialist', 'IMPIEGATO/A TECNICO/A', 'Specialista Impianti Elettrici', 'Engenheiro de Produto'],
    'Tecnici ed edilizia': ['SALDATURA COSTRUZIONI E ARMAMENTO', 'Profili di Supporto Tecnico - Categorie Protette'],
  };
  for (const [s, titoli] of Object.entries(casi)) for (const t of titoli) assert.equal(settoreForzato(t), s, t);
  // e non si allarga dove non deve
  for (const t of ['Cost Management Data Analyst', 'Data Analyst Agent – Interporto di Bologna', 'Visual Merchandiser OVS (Milano)', 'Merchandiser elettronica', 'Digital Sales & Customer Experience Specialist', 'Logistics System & Process Improvement Internship', 'Addetto digitalizzazione documenti d’archivio', 'Impiegato tecnico commerciale'])
    assert.ok(!['Tech e IT', 'Marketing e design', 'Assistenza clienti', 'Consulenza e progetti', 'Ingegneria e R&D'].includes(settoreForzato(t)), `${t}: ${settoreForzato(t)}`);
});
test('luoghi: "PROVINCIA DI …" nel campo è la provincia, non il capoluogo; il comune solo se scritto', () => {
  const c = 'PROVINCIA DI MONZA E BRIANZA | Via Tommaso Grossi 9, Monza | MONZA | Italy';
  const p = scegliLuogo({ luogo: c, titolo: 'BUYER', testo: 'Sede di lavoro: provincia nord-ovest di Monza e Brianza.' }); assert.deepEqual([p.comune, p.sigla, p.regione], [null, 'MB', 'Lombardia']);
  const m = scegliLuogo({ luogo: 'PROVINCIA DI MILANO | Via Vivaio 1, Milano | MILANO | Italy', titolo: 'EXPORT AREA MANAGER', testo: 'Azienda cliente, RAL 40.000.' }); assert.deepEqual([m.comune, m.sigla], [null, 'MI']);
  assert.equal(scegliLuogo({ luogo: 'PROVINCIA DI VARESE | Piazza Libertà 1, Varese | VARESE | Italy', titolo: 'LOGISTIC SPECIALIST', testo: 'Sede di lavoro: Sumirago (VA)' }).comune, 'Sumirago');
  const due = scegliLuogo({ luogo: 'PROVINCIA DI MILANO | Via Vivaio 1, Milano | MILANO | Italy | PROVINCIA DI VARESE | Piazza Libertà 1, Varese | VARESE | Italy', titolo: 'RETAIL ACCOUNTANT', testo: '' }); assert.deepEqual([due.comune, due.sigla, due.regione], [null, null, 'Lombardia']);
});
test('luoghi: chi gira per la regione, "Dove lavorerai?", e i capoluoghi che restano', () => {
  const l = scegliLuogo({ luogo: 'Target Italia Srl | Via della Giustizia, 10 | Milano | Italy', titolo: 'Brand Expert - Lombardia', testo: '' }); assert.deepEqual([l.comune, l.regione], [null, 'Lombardia']);
  assert.deepEqual([scegliLuogo({ luogo: 'Rome, Lazio, Italy', titolo: 'SALES AREA MANAGER - LAZIO | FRENCH SPEAKER', testo: '' })].map((x) => [x.comune, x.regione])[0], [null, 'Lazio']);
  assert.equal(scegliLuogo({ luogo: 'Italia', url: 'https://career.ita-airways.com/job/Roma-Trouble-Shooter-RM/1361824255/', titolo: 'Trouble Shooter', testo: 'Dove lavorerai? Fiumicino, RM. Attività in regime turnista H24 7/7.' }).comune, 'Fiumicino');
  assert.equal(scegliLuogo({ luogo: 'Rimini, Italia', titolo: 'Consulente Clientela Rete Commerciale - Regione Emilia Romagna', testo: '' }).comune, 'Rimini');
});
test('luoghi: il luogo scritto nella pagina vale più dei campi nascosti (EY)', () => {
  const html = '<div itemscope itemtype="http://schema.org/JobPosting"><h1 itemprop="title">Data Scientist</h1><meta itemprop="addressLocality" content="Roma"><meta itemprop="streetAddress" content="Milano, IT, 20123"><p>Location: Milano</p><p>Other locations: Primary Location Only</p><p>Salary: Competitive</p><span itemprop="description">RAL 30.000 €</span></div>';
  const az = { nome: 'EY', fonte: 'successfactors', soloItalia: true, luogoRe: 'Location:\\s*(.{2,60}?)\\s*Other locations:' };
  assert.equal(daPaginaAnnuncio(html, 'https://careers.ey.com/ey/job/Milano-Data-Scientist-20123/1/', { ...az, luogoPrima: true }).luogo, 'Milano, Italia');
  assert.match(daPaginaAnnuncio(html, 'https://careers.ey.com/ey/job/Milano-Data-Scientist-20123/1/', az).luogo, /^Roma/);
});
test('due sedi scritte nel testo si mostrano tutte e due; "Rho, Milano" resta una (Telepass, BDO)', () => {
  const n = (t) => sediDichiarate(t)?.map((x) => x.comune) || null;
  assert.deepEqual(n('RAL 45.000 €\nSede: Milano/Firenze (ibrido)'), ['Milano', 'Firenze']); assert.deepEqual(n('Sede : Roma o Milano (ibrido).'), ['Roma', 'Milano']); assert.deepEqual(n('Sede di lavoro: Torino/Milano'), ['Torino', 'Milano']);
  for (const t of ['Sede di lavoro: Rho, Milano', 'Sede: Via Roma 3, Milano', 'Sede di lavoro: Milano e trasferte in Italia', 'Sede di lavoro: Milano', 'sede legale: Roma e Milano', 'Sede di lavoro: Milano o remoto']) assert.equal(n(t), null, t);
  const a = normalizza({ fonte: 'successfactors', idEsterno: '1', titolo: 'Validation Engineer', azienda: 'X', luogo: 'Firenze, IT', url: 'https://x.it/9', testo: 'RAL: € 45.000\nSede: Milano/Firenze (ibrido)' }).annuncio;
  assert.deepEqual(a.sedi.map((x) => x.comune), ['Milano', 'Firenze']);
});
test('contratto: l’apprendistato scritto nel testo vale più del campo "tempo indeterminato"; con un\'alternativa non si sceglie', () => {
  const campo = 'Contratto a tempo indeterminato';
  assert.equal(trovaContratto('Contratto: apprendistato, 36 mesi.', { campo }), 'Apprendistato'); assert.equal(trovaContratto('Contratto: Contratto di apprendistato o indeterminato.', { campo }), null);
  assert.equal(trovaContratto('Contratto: apprendistato o stage curriculare', { campo }), null); assert.equal(trovaContratto('Contratto: indeterminato', { campo }), 'Indeterminato');
  assert.equal(settoreForzato('Junior Accise'), 'Finanza e amministrazione'); assert.equal(settoreForzato('Infrastructure & System Senior Engineer'), 'Tech e IT'); assert.equal(settoreForzato('Senior System Engineer - Impianti'), null);
});
test('modalità: una percentuale o qualche giorno da remoto è ibrido, non "da remoto" (CRIF)', () => {
  for (const t of ['The workplace is located in Bologna, with 40% remote working.', 'up to 60% remote work', '40% di lavoro da remoto', 'remote working 2 days a week']) assert.equal(trovaModalita(t), 'Ibrido', t);
  for (const t of ['Bologna with 100% remote working', 'lavoro full remote']) assert.equal(trovaModalita(t), 'Da remoto', t);
});
