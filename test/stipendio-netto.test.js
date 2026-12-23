// "Stipendio netto" (Christian, 23/12/2026, 00:16): regole 1-3 e 9-16
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ANNO, FONTI, REGIONI, R, BASE, netto, lordoDaNetto, regioneDi, detrazioneLavoro, detrazioneConiuge, detrazioneFigli, aliquoteInps, aScaglioni } from '../src/netto.js';
import { leggiCifra, cercaComuni, ipotesi, voci, busta } from '../src/stipendio-netto.js';
import { leggiRiga, nomeComune } from '../scripts/aliquote-locali.mjs';
import { togliSezioni } from '../scripts/sezione.mjs';

const { comuni } = JSON.parse(readFileSync('data/netto/comuni.json', 'utf8')); const C = (n, pr) => { const c = comuni.find((x) => x[0] === n && (!pr || x[1] === pr)); return { regione: regioneDi(c[1]), comunale: { esente: c[2], al: c[3] } }; };
const vicino = (a, b, t = 0.005) => Math.abs(a - b) <= t;

test('riferimento già controllato: 45.000 € a Milano su 13 mensilità = 2.305 € oltre 15 dipendenti, 2.310 € sotto', () => {
  assert.equal(netto(45000, C('Milano')).mese, 2304.52); assert.equal(Math.round(netto(45000, { ...C('Milano'), dipendenti: 'fino15' }).mese), 2310); assert.equal(netto(45000, { ...C('Milano'), mensilita: 12 }).annuo, netto(45000, C('Milano')).annuo);
});
test('regola 10: i due calcoli scritti separatamente danno gli stessi centesimi', () => {
  const { casi } = JSON.parse(readFileSync('test/dati/netto-casi.json', 'utf8')); assert.ok(casi.length >= 500); const d = casi.map(([x]) => ({ ...BASE, ...x }));
  for (const [x, atteso] of casi) { const r = netto(x.ral, x); for (const [k, v] of Object.entries(atteso)) assert.ok(vicino(r[k], v), `${x.nome}: ${k} ${r[k]} invece di ${v}`); }
  assert.deepEqual([...new Set(d.map((x) => x.regione))].sort(), Object.keys(REGIONI).sort()); assert.equal(Object.keys(REGIONI).length, 21); assert.deepEqual([...new Set(d.map((x) => x.mensilita))].sort(), [12, 13, 14]);
  assert.ok(d.some((x) => x.ral === 10000) && d.some((x) => x.ral === 200000)); for (const [cosa, f] of Object.entries({ coniuge: (x) => x.coniuge, figli: (x) => x.figli21_29, 'part-time': (x) => x.partTime < 100, apprendistato: (x) => x.contratto === 'apprendistato', 'oltre 15': (x) => x.dipendenti === 'oltre15', 'fino a 15': (x) => x.dipendenti === 'fino15', 'fino a 5': (x) => x.dipendenti === 'fino5' })) assert.ok(d.filter(f).length >= 6, cosa);
});
test('regola 11: 1 € sotto e 1 € sopra ogni soglia', () => {
  const { casi } = JSON.parse(readFileSync('test/dati/netto-casi.json', 'utf8')); const imp = new Set(casi.map(([, a]) => a.imponibile));
  for (const s of [8500, 15000, 20000, 23000, 25000, 28000, 29000, 29200, 30000, 32000, 34700, 35000, 35100, 35200, 40000, 50000, 75000, 80000, 90000, 95000, 110000]) for (const x of [s - 1, s, s + 1]) assert.ok([...imp].some((v) => vicino(v, x, 0.02)), `imponibile ${x}`);
  for (const s of [56224, 122295]) for (const x of [s - 1, s, s + 1]) assert.ok(casi.some(([d]) => d.ral === x), `RAL ${x}`);
});
test('le soglie una per una, dal testo della legge', () => {
  assert.equal(aScaglioni(28000, R.scaglioni), 6440); assert.equal(aScaglioni(50000, R.scaglioni), 13700); assert.equal(aScaglioni(50001, R.scaglioni), 13700.43);
  assert.deepEqual([15000, 28000, 28001, 35000, 35001, 50000, 50001].map(detrazioneLavoro), [1955, 1975, 1974.81, 1367.24, 1302.05, 0, 0]);
  assert.deepEqual([15000, 15001, 29000, 29001, 29201, 34701, 35001, 35101, 35201, 40000, 60000, 80000].map(detrazioneConiuge), [690, 690, 690, 700, 710, 720, 710, 700, 690, 690, 345, 0]);
  assert.equal(detrazioneFigli(0, 1, 1), 0); assert.equal(detrazioneFigli(47500, 1, 1), 475); assert.equal(detrazioneFigli(55000, 2, 0.5), 475); assert.equal(detrazioneFigli(95000, 1, 1), 0);
  const MI = C('Milano'); const con = (imp) => { let a = imp; let b = imp * 1.3; for (let i = 0; i < 60; i++) { const m = Math.round((a + b) * 50) / 100; if (netto(m, MI).imponibile < imp) a = m; else b = m; } return netto(b, MI); };
  assert.equal(con(20000).cuneo, 960); assert.equal(con(20001).cuneo, 0); assert.equal(con(20001).dCuneo, 1000); assert.equal(con(32000).dCuneo, 1000); assert.equal(con(36000).dCuneo, 500); assert.equal(con(40000).dCuneo, 0); assert.equal(con(15000).integrativo, 1200); assert.equal(con(15001).integrativo, 0); assert.equal(con(23000).comunale, 0); assert.equal(con(23001).comunale, 184.01);
});
test('contributi: pensione, cassa integrazione, fondo FIS, apprendisti, 1% in più e massimale', () => {
  const t = (o) => { const a = aliquoteInps({ ...BASE, ...o }); return Math.round((a.pensione + a.altre) * 1e4) / 1e4; };
  assert.equal(t({}), 9.49); assert.equal(t({ dipendenti: 'fino15' }), 9.19); assert.equal(t({ settore: 'servizi' }), 9.7567); assert.equal(t({ settore: 'servizi', dipendenti: 'fino15' }), 9.4567); assert.equal(t({ settore: 'servizi', dipendenti: 'fino5' }), 9.3567); assert.equal(t({ contratto: 'apprendistato', dipendenti: 'fino15' }), 5.84);
  assert.equal(netto(56224).aggiuntiva, 0); assert.equal(netto(56324).aggiuntiva, 1); assert.equal(netto(150000).pensione, netto(122295).pensione); assert.ok(netto(150000, { primaDel1996: true }).pensione > netto(150000).pensione); assert.equal(netto(150000).altre, 450);
});
test('regola 9: da netto a RAL torna indietro, ed è la RAL più bassa che basta', () => {
  for (const [c, o] of [['Milano', {}], ['Roma', { mensilita: 14 }], ['Torino', { coniuge: true }], ['Trento', { mensilita: 12 }], ['Perugia', { contratto: 'apprendistato' }]]) for (const m of [700, 1000, 1200, 1500, 1800, 2300, 3000, 5000]) { const x = { ...C(c), ...o }; const ral = lordoDaNetto(m, x); assert.ok(netto(ral, x).mese >= m, `${c} ${m}`); assert.ok(netto(ral - 1, x).mese < m, `${c} ${m}: basta meno`); }
  assert.equal(lordoDaNetto(0), null); assert.equal(lordoDaNetto(-5), null);
});
test('la busta paga torna: la somma delle voci è il netto, e ogni voce ha fonte, anno e link', () => {
  for (const [c, ral, o] of [['Milano', 45000, {}], ['Milano', 18000, {}], ['Lecce', 21000, { coniuge: true, figli21_29: 2, quotaFigli: 50 }], ['Bolzano', 90000, { figliSotto18: 1, fondoPct: 3 }], ['Torino', 130000, { settore: 'servizi', ascendenti: 1 }], ['Bari', 24000, { partTime: 60, contratto: 'apprendistato' }]]) {
    const x = { ...BASE, ...C(c), ...o }; const r = netto(ral, x); const l = voci(r, x, { nome: c }); assert.ok(vicino(l.reduce((t, v) => t + v.x, 0), r.annuo, 0.011), `${c} ${ral}: ${l.reduce((t, v) => t + v.x, 0)} e ${r.annuo}`);
    for (const v of l.slice(1)) assert.match(v.f, /href="https:\/\/www1?\.(normattiva|inps|finanze\.gov)\.it\/|href="https:\/\/www1\.finanze\.gov\.it\//, v.nome); assert.match(busta(r, x, { nome: c }), /regole 2026/);
  }
  for (const f of Object.values(FONTI)) { assert.equal(f.anno, 2026); assert.match(new URL(f.link).hostname, /^(www\.normattiva\.it|www\.inps\.it|www1\.finanze\.gov\.it)$/); }
});
test('regola 12: confronto con tre calcolatori, ogni differenza si spiega', () => {
  const k = JSON.parse(readFileSync('test/dati/netto-calcolatori.json', 'utf8')); const LORO_SBAGLIANO = ['Genova', 'Perugia']; // aliquota comunale diversa dall'elenco ufficiale: docs/stipendio-netto-verifica.md
  let uguali = 0; for (const [c, ral, m, loro] of k.tuttocalcolato) { if (LORO_SBAGLIANO.includes(c)) continue; const r = netto(ral, { ...C(c), mensilita: m, dipendenti: 'fino15' }); assert.ok(vicino(r.annuo - r.dCuneo - r.cuneo, loro, 0.03), `${c} ${ral}: ${r.annuo} e ${loro}`); uguali++; } assert.ok(uguali >= 25);
  // Fiscomania: rifacendo il suo conto (sconto sui contributi del 7% e 6% della vecchia legge, regione ad aliquota unica, niente legge 207/2024) si arriva al suo numero
  for (const [c, ral, , loro, reg] of k.fiscomania) { const i = ral - ral * (ral < 25000 ? 0.0219 : ral < 35000 ? 0.0319 : 0.0919); const d = i <= 15000 ? 1955 : i <= 28000 ? 1910 + (1190 * (28000 - i)) / 13000 : i <= 50000 ? (1910 * (50000 - i)) / 22000 : 0; assert.ok(vicino(loro, i - Math.max(0, aScaglioni(i, R.scaglioni) - d) - i * (reg + 0.008), 1), `Fiscomania ${c} ${ral}`); }
  for (const [c, ral, , loro, irpef, lorda, det, cuneo] of k.pmi) { assert.ok(vicino(loro, ral - ral * 0.0919 - Math.max(0, lorda - det - cuneo) + Math.max(0, det + cuneo - lorda), 3), `${c} ${ral}`); assert.ok(vicino(cuneo, ral * 0.053, 1), 'PMI applica il 5,3% a ogni reddito: la legge 207/2024 lo prevede solo tra 8.500 e 15.000 €');
    // e applica il 9,19% a tutta la RAL: senza l'1% in più oltre 56.224 € (decreto-legge 384/1992, art. 3-ter) e senza il massimale di 122.295 € (legge 335/1995, art. 2, comma 18)
    assert.ok(irpef >= 0); }
});
test('regola 13: regole 2026, con l\'anno scritto accanto al risultato', () => {
  assert.equal(ANNO, 2026); const h = readFileSync('src/stipendio-netto.js', 'utf8'); assert.match(h, /<b>Regole \$\{ANNO\}\.<\/b>/); assert.match(readFileSync('index.html', 'utf8'), /con le regole del 2026/);
});
test('regola 14: i comuni che non si leggono con certezza restano senza aliquota', () => {
  assert.ok(comuni.length > 7800); const senza = comuni.filter((c) => c[3] === null); assert.ok(senza.length < 150 && senza.every((c) => c[2] === null)); for (const c of comuni) { if (c[3] === null) continue; const l = Array.isArray(c[3]) ? c[3] : [[null, c[3]]]; assert.ok(l.at(-1)[0] === null && l.every(([, a]) => a >= 0 && a <= 1.3) && c[2] >= 0 && c[2] <= 60000, c.join(' ')); assert.ok(regioneDi(c[1]) in REGIONI, c[1]); }
  const x = (o) => ({ CODICE_CATASTALE: 'X', NOTE: '', ALIQUOTA: '', FASCIA: '', ...o }); assert.deepEqual(leggiRiga(x({ ALIQUOTA: ',8', FASCIA: 'Aliquota unica', ALIQUOTA_2: '0', FASCIA_2: 'Esenzione per redditi imponibili fino a euro 23.000,00' })), { e: 23000, a: 0.8 });
  assert.equal(leggiRiga(x({ ALIQUOTA: '0,8', FASCIA: 'Aliquota unica', ALIQUOTA_2: '0', FASCIA_2: 'Esenzione per i pensionati fino a 8.500,00 euro' })), null); assert.equal(leggiRiga(x({ ALIQUOTA: '0,8', FASCIA: 'Aliquota unica', NOTE: 'ATTO OLTRE TERMINE - ALIQUOTE INAPPLICABILI PER IL 2026' })), null); assert.equal(leggiRiga(x({ ALIQUOTA: '0,5', FASCIA: 'Applicabile a scaglione di reddito fino a euro 15.000.00' })), null);
  assert.equal(nomeComune("SANT'AGATA FELTRIA"), "Sant'Agata Feltria"); assert.equal(nomeComune("FORLI'"), 'Forlì'); assert.equal(nomeComune('CASTEL SAN PIETRO TERME'), 'Castel San Pietro Terme');
});
test('regola 15: le ipotesi sono sempre scritte', () => {
  const t = ipotesi({ ...BASE }, 'residenza a Milano').join('; '); for (const x of ['13 mensilità', 'residenza a Milano', 'più di 15 dipendenti', 'nessun familiare a carico', 'tempo pieno']) assert.ok(t.includes(x), x);
  assert.match(ipotesi({ ...BASE, coniuge: true, figli21_29: 2, quotaFigli: 50, partTime: 50, dipendenti: 'fino5', contratto: 'apprendistato' }, 'x').join('; '), /fino a 5 dipendenti.*a carico: coniuge, 2 figli al 50%.*part-time al 50%.*apprendistato/); assert.match(ipotesi({ ...BASE, figliSotto18: 1 }, 'x').join(';'), /a carico: 1 figlio;/);
});
test('regola 16: tutto nel browser, niente inviato e niente salvato', () => {
  const s = readFileSync('src/stipendio-netto.js', 'utf8') + readFileSync('src/netto.js', 'utf8'); assert.ok(!/localStorage|sessionStorage|cookie|sendBeacon|XMLHttpRequest|history\.|indexedDB|WebSocket/.test(s)); assert.deepEqual(s.match(/fetch\([^)]*\)/g), ["fetch('data/netto/comuni.json')"]);
});
test('come si scrivono le cifre e i comuni', () => {
  for (const [a, b] of [['45.000', 45000], ['45000', 45000], ['45k', 45000], ['45 mila', 45000], ['1.800,50 €', 1800.5], ['32.5k', 32500], ['1,5', 1.5], ['', null], ['tanti', null], ['-5', null]]) assert.equal(leggiCifra(a), b, a);
  assert.equal(cercaComuni('milano', comuni)[0][0], 'Milano'); assert.equal(cercaComuni('Torino (TO)', comuni)[0][0], 'Torino'); assert.equal(cercaComuni("l'aquila", comuni)[0][1], 'AQ'); assert.equal(cercaComuni('forli', comuni)[0][0], 'Forlì'); assert.deepEqual(cercaComuni('zzzz', comuni), []);
});
test('la sezione si spegne con un comando e la pagina resta intera', () => {
  const h = readFileSync('index.html', 'utf8'); const senza = togliSezioni(h, { 'quanto-paga': true }); assert.ok(!senza.includes('stipendio-netto') && senza.includes('quanto-paga') && senza.includes('</html>'));
});
