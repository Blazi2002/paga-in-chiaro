// Annunci uguali della stessa azienda in una scheda sola (23/12, 12:55)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gruppi, titoloBase, quanteSchede } from '../scripts/gruppi.mjs';
import { inSchede, quantiPosti, nomiPosti, quanteCitta } from '../src/gruppi.js';
import { codifica, decodifica } from '../src/formato.js';
import { composizione, anteprimaDi } from '../src/filtri.js';
import { MESTIERI, statistica } from '../src/mestieri.js';
let k = 0; const an = (titolo, citta, provincia, regione, altro = {}) => ({ id: `i${k++}`, titolo, azienda: 'OVS', citta, provincia, regione, area: 'Negozi e supermercati', modalita: 'In sede', contratto: 'Determinato', ral: { da: 23000, a: 25000, periodo: 'anno', tipo: 'lordo' }, ralAnnua: { da: 23000, a: 25000 }, benefit: [], comp: [], url: `https://x.it/${k}`, pubblicato: '2026-12-20', ...altro });
const leggi = (l) => decodifica(JSON.parse(JSON.stringify(codifica(l, { gruppi: gruppi(l) })))).annunci;

test('il titolo senza il posto', () => {
  const V = { provincia: 'FI', regione: 'Toscana' };
  for (const [t, atteso, a] of [['Sales Assistant OVS (Roma. Termini)', 'Sales Assistant OVS', { provincia: 'RM', regione: 'Lazio' }], ['Addetti/e Vendita Firenze Novoli', 'Addetti/e Vendita', V], ['Addetti/e cucina Old Wild West - Opportunità a ELNOS', 'Addetti/e cucina Old Wild West'], ['Addetto Vendite (m/f/x) - Rovereto, Via del Brennero (TN)', 'Addetto Vendite (m/f/x)', { provincia: 'TN', regione: 'Trentino-Alto Adige' }],
    ['Sales Assistant 24 h - Schio', 'Sales Assistant 24h', { provincia: 'VI', regione: 'Veneto' }], ['Sales Manager | Area Lombardia Est', 'Sales Manager', { provincia: 'MI', regione: 'Lombardia' }], ['Data Entry - Comando di Polizia Locale del Comune di Tivoli (RM)', 'Data Entry - Comando di Polizia Locale', { provincia: 'RM', regione: 'Lazio' }],
    // quello che dice il lavoro resta: Porte (TO) non c'entra con le porte
    ['Venditore/Venditrice - Porte e Finestre', 'Venditore/Venditrice - Porte e Finestre', { provincia: 'MI', regione: 'Lombardia' }], ['Sales Assistant OVS SpA (Limbiate) - Appartenente Categorie protette Art. 1 L. 68-99', 'Sales Assistant OVS SpA - Appartenente Categorie protette Art. 1 L. 68-99', { provincia: 'MB', regione: 'Lombardia' }], ['Business Developer', 'Business Developer']]) assert.equal(titoloBase(t, a), atteso, t);
});

const to = an('Sales Assistant OVS (Torino)', 'Torino', 'TO', 'Piemonte'); const l = [an('Sales Assistant OVS (Asti)', 'Asti', 'AT', 'Piemonte'), an('Sales Assistant OVS (Roma. Termini)', 'Roma', 'RM', 'Lazio'), an('Sales Assistant OVS (Roma. Tuscolana)', 'Roma', 'RM', 'Lazio'), to,
  an('Sales Assistant OVS (Bari)', 'Bari', 'BA', 'Puglia', { ral: { da: 24000, a: 26000, periodo: 'anno', tipo: 'lordo' } }), an('Sales Assistant OVS (Pisa)', 'Pisa', 'PI', 'Toscana', { contratto: 'Indeterminato' }), an('Sales Assistant OVS (Como)', 'Como', 'CO', 'Lombardia', { partTime: true }), an('Sales Assistant OVS (Lodi)', 'Lodi', 'LO', 'Lombardia', { azienda: 'Altra' })];

test('stessa azienda, ruolo, paga, contratto e orario: una scheda; se cambia una cosa, schede diverse', () => {
  const g = gruppi(l); assert.equal(g.length, 1); assert.deepEqual(g[0].annunci, [0, 1, 2, 3]); assert.equal(quanteSchede(l), 5);
  const d = leggi(l); const s = inSchede(d); assert.equal(s.length, 5); assert.equal(quantiPosti(s), 8); assert.equal(composizione(d).lavori, 8); // il contatore conta i posti
  assert.equal(s[0].titolo, 'Sales Assistant OVS'); assert.equal(quanteCitta(s[0].posti), 3); assert.deepEqual(nomiPosti(s[0].posti), ['Asti (AT)', 'Roma (RM) Termini', 'Roma (RM) Tuscolana', 'Torino (TO)']); assert.equal(new Set(s[0].posti.map((a) => a.url)).size, 4);
});

test('chi cerca Torino trova la scheda con Torino per prima e tutte le altre città', () => {
  const d = leggi(l); const s = inSchede(d.filter((a) => a.citta === 'Torino'), d); assert.equal(s.length, 1);
  assert.equal(s[0].posti[0].citta, 'Torino'); assert.equal(s[0].posti.length, 4); assert.equal(quantiPosti(s), 1); assert.equal(s[0].url, to.url);
});

test('pagina iniziale: al massimo 2 schede della stessa azienda in un settore', () => {
  const tanti = Array.from({ length: 6 }, (_, i) => ({ azienda: 'OVS', titolo: `Ruolo ${i}` })); assert.equal(anteprimaDi(tanti, 3).length, 2); assert.equal(anteprimaDi([...tanti, { azienda: 'Y' }], 3).length, 3);
});

test('Quanto paga: un gruppo conta una volta sola, anche città per città', () => {
  const x = MESTIERI.find((m) => m.id === 'addetto-vendite'); const ov = Array.from({ length: 50 }, (_, i) => an('Sales Assistant OVS', `Città${i}`, 'TO', 'Piemonte')); const altri = ['A', 'B', 'C', 'D'].map((n, i) => an('Sales Assistant', 'Torino', 'TO', 'Piemonte', { azienda: n, ral: { da: 30000 + i, a: 30000 + i, periodo: 'anno', tipo: 'lordo' } }));
  const d = leggi([...ov, ...altri]); const s = statistica(d, x); assert.equal(s.tutti.length, 5); assert.equal(s.scelto.n, 5); assert.ok(s.scelto.mediana >= 30000); assert.equal(statistica(d, x, { regione: 'Piemonte' }).scelto.n, 5);
});

test('riga fissa del report: posti e schede, HR e Legal con gli stage, nuovi e persi', async () => {
  const { riga } = await import('../scripts/riga-fissa.mjs');
  const x = (id, citta, area = 'Vendite e retail', stage) => ({ id, titolo: stage ? `Stage ${area}` : area === 'HR e paghe' ? 'Payroll Specialist' : 'Commesso', azienda: 'X', citta, regione: citta === 'Torino' ? 'Piemonte' : 'Lazio', area, stage, ral: { da: 20000, a: 22000, periodo: 'anno' } });
  assert.equal(riga([x('a', 'Torino'), x('b', 'Roma'), x('c', 'Roma', 'HR e paghe'), x('d', 'Roma', 'HR e paghe', true), x('e', 'Roma', 'Legale e compliance')], [x('a', 'Torino'), x('z', 'Roma')]),
    'Posti 4 (più 1 stage) · schede 3 · qualificati 2, 50% · Sud e isole 0, 0% · HR 2 (1 stage) · Legal 1 · nuovi oggi 4 · persi oggi 1');
});
test('titolo della scheda: regione senza trattino e mai una parentesi rimasta aperta (24/12)', () => {
  assert.equal(titoloBase('Store Manager Trainee OVS SpA (Friuli Venezia Giulia)', { citta: 'Udine', regione: 'Friuli-Venezia Giulia', provincia: 'UD' }), 'Store Manager Trainee OVS SpA');
  assert.equal(titoloBase('Addetto vendite (part time 24h)', { citta: 'Udine', regione: 'Friuli-Venezia Giulia' }), 'Addetto vendite (part time 24h)');
});
