// "Quanto paga" (Christian, 23/12/2026, 00:16): regole 1-8
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MESTIERI, entra, contati, statistica, traLuoghi, vicino, PLAUSIBILE, perEsperienza, esperienza, mediana, conto, diMestiere, MIN_ANNUNCI, MIN_AZIENDE } from '../src/mestieri.js';
import { PAGATI } from '../src/pagati.js';
import { disegnaRisultato, trovaMestiere, linkAnnunci } from '../src/quanto-paga.js';
import { preparaRicerca } from '../src/ricerca.js';
import { togliSezioni } from '../scripts/sezione.mjs';

const M = (id) => MESTIERI.find((x) => x.id === id);
let n = 0; const ann = (azienda, da, a, altro = {}) => ({ id: `a${n++}`, titolo: 'Contabile', azienda, citta: 'Milano', regione: 'Lombardia', contratto: 'Indeterminato', benefit: [], comp: [], ...altro, ral: { da, a, periodo: 'anno', tipo: 'lordo', ...(altro.ral || {}) }, url: 'https://esempio.it/annuncio' });
const cinque = [ann('Alfa', 20000, 30000), ann('Beta', 30000, 30000), ann('Gamma', 30000, 40000), ann('Alfa', 35000, 45000), ann('Beta', 60000, 100000)];

test('regola 4: solo RAL lorda annua, a tempo pieno, con la cifra completa', () => {
  assert.ok(entra(cinque[0]));
  for (const [cosa, x] of Object.entries({ stage: { stage: true }, 'part-time': { partTime: true }, 'part-time nel titolo': { titolo: 'Contabile part-time' }, 'dice "netto" da qualche parte': { ral: { tipo: 'non indicato', citaNetto: true } }, netto: { ral: { tipo: 'netto' } }, 'al mese': { ral: { periodo: 'mese' } }, 'solo il minimo': { ral: { a: null } }, 'solo il massimo': { ral: { da: null } }, 'minimo del contratto': { ral: { minimoCcnl: true } }, concorso: { pubblico: {} }, 'partita IVA': { contratto: 'Partita IVA' } })) assert.ok(!entra(ann('Alfa', 20000, 30000, x)), cosa);
});
test('regola 4, dal 23/12 07:59: conta anche chi non scrive "lordo", se non dice "netto" ed è plausibile, e la pagina lo scrive', () => {
  const nd = (az, da, a) => ann(az, da, a, { ral: { tipo: 'non indicato' } }); const x = M('contabile'); assert.ok(entra(nd('Alfa', 30000, 32000)));
  const l = [...cinque, nd('Delta', 30000, 34000), nd('Eta', 12000, 15000), nd('Zeta', 200000, 220000)]; assert.equal(contati(l, x).length, 6, 'fuori scala esclusi'); assert.ok(contati([ann('Teta', 200000, 220000), ...cinque], x).length === 6, 'chi scrive "lordo" resta');
  const h = disegnaRisultato(l, x, {}, { fonte: 'x' }); assert.match(h, /1 annuncio su 6 non scrive “lordo”: lo contiamo come lordo, come si usa in Italia\./); assert.equal((h.match(/lordo o netto non indicato/g) || []).length, 1);
  assert.match(disegnaRisultato([...l, nd('Iota', 31000, 33000)], x, {}, { fonte: 'x' }), /2 annunci su 7 non scrivono “lordo”: li contiamo come lordi, come si usa in Italia\./); assert.ok(!/come si usa in Italia/.test(disegnaRisultato(cinque, x, {}, { fonte: 'x' }))); assert.equal(PLAUSIBILE.sotto, 0.6);
});
test('la parola "netto" nella pagina si segna e arriva fino al sito', async () => {
  const { normalizza, DICE_NETTO } = await import('../src/normalizza.js'); const { codifica, decodifica } = await import('../src/formato.js');
  for (const t of ['importo netto', 'net salary', 'gross/net', 'stipendi netti']) assert.ok(DICE_NETTO.test(t), t); for (const t of ['Fortinet', 'net zero', 'nettamente', 'network']) assert.ok(!DICE_NETTO.test(t), t);
  const g = (testo) => normalizza({ fonte: 'x', idEsterno: '1', url: 'https://e.it/1', titolo: 'Contabile', azienda: 'Alfa', luogo: 'Milano, Italia', testo, retribuzione: { da: 30000, a: 34000, periodo: 'anno', valuta: 'EUR' } }).annuncio;
  const a = g('Cerchiamo un contabile per la sede di Milano. Il premio netto si calcola a fine anno.'); const b = g('Cerchiamo un contabile per la sede di Milano.'); assert.equal(a.ral.tipo, 'non indicato'); assert.equal(a.ral.citaNetto, true); assert.equal(b.ral.citaNetto, undefined);
  const [x, y] = decodifica(codifica([a, b])).annunci; assert.equal(x.ral.citaNetto, true); assert.equal(y.ral.citaNetto, undefined);
});
test('ruolo senza dati: si propone il più vicino che li ha e il link agli annunci aperti', () => {
  const l = [...cinque, ann('Alfa', 40000, 50000, { titolo: 'Credit Analyst' })]; const af = M('analista-finanziario'); assert.equal(vicino(l, af)?.id, 'contabile'); const h = disegnaRisultato(l, af, {}, { fonte: 'x' }); assert.match(h, /data-m="contabile"/); assert.ok(h.includes(linkAnnunci(af)) && /Vedi gli annunci aperti per/.test(h));
  const leg = disegnaRisultato(cinque, M('legale'), {}, { fonte: 'x' }); assert.match(leg, /Nessun ruolo simile ha ancora abbastanza dati/); assert.match(leg, /\.\/\?q=/);
});
test('regola 4: i doppioni contano una volta sola', () => {
  const l = [ann('Alfa', 20000, 30000), ann('ALFA ', 20000, 30000, { titolo: 'Contabile Senior' }), ann('Alfa', 20000, 30000, { citta: 'Roma', regione: 'Lazio' }), ann('Agenzia', 20000, 30000, { cliente: 'Alfa' })];
  assert.equal(contati(l, M('contabile')).length, 2);
});
test('regola 5: almeno 5 annunci di 3 aziende, altrimenti regione, poi Italia, poi "dati insufficienti"', () => {
  assert.equal(MIN_ANNUNCI, 5); assert.equal(MIN_AZIENDE, 3); const x = M('contabile');
  assert.equal(statistica(cinque, x, { citta: 'Milano' }).scelto.tipo, 'citta');
  const inRegione = cinque.map((a, i) => (i < 2 ? { ...a, citta: 'Bergamo' } : a)); const r = statistica(inRegione, x, { citta: 'Milano' }); assert.equal(r.scelto.tipo, 'regione'); assert.equal(r.scelto.dove, 'Lombardia'); assert.equal(r.scartati.length, 1);
  const inItalia = cinque.map((a, i) => (i < 2 ? { ...a, citta: 'Roma', regione: 'Lazio' } : a)); assert.equal(statistica(inItalia, x, { citta: 'Milano' }).scelto.tipo, 'italia'); assert.equal(statistica(inItalia, x, { regione: 'Lazio' }).scelto.tipo, 'italia');
  assert.equal(statistica(cinque.slice(0, 4), x).scelto, null, '4 annunci'); assert.equal(statistica(cinque.map((a, i) => ({ ...a, azienda: i % 2 ? 'Alfa' : 'Beta' })), x).scelto, null, '2 aziende');
  const h = disegnaRisultato(cinque.slice(0, 4), x, {}, { fonte: 'prova' }); assert.match(h, /dati insufficienti/); assert.ok(!/class="ev"/.test(h) && !/\d€|\d €/.test(h), 'nessuna cifra');
  const g = disegnaRisultato(inRegione, x, { citta: 'Milano' }, { fonte: 'prova' }); assert.match(g, /Dati insufficienti a Milano/); assert.match(g, /Allarghiamo a Lombardia/);
});
test('regola 6: minimo, mediana, media, massimo, numero di annunci e aziende', () => {
  const p = conto(cinque); assert.deepEqual([p.min, p.mediana, p.media, p.max, p.n, p.aziende], [20000, 35000, 42000, 100000, 5, 3]);
  assert.equal(mediana([1, 9, 3, 5]), 4); assert.equal(mediana([]), null);
  const h = disegnaRisultato(cinque, M('contabile'), {}, { fonte: 'Fonte: prova' });
  for (const t of ['Minimo', 'Stipendio tipico', 'Media', 'Massimo', 'mediana di 5 annunci di 3 aziende', 'metà offre di più, metà di meno', 'Fonte: prova', 'Città', 'Esperienza', '20.000 €', '35.000 €', '42.000 €', '100.000 €']) assert.ok(h.includes(t), t);
  assert.equal((h.match(/class="ev"/g) || []).length, 1); assert.equal((h.match(/<circle/g) || []).length, 5); assert.equal((h.match(/target="_blank"/g) || []).length, 5);
});
test('confronti: solo i posti con dati (Christian, 23/12, 07:59), e l\'esperienza è solo quella scritta nel titolo', () => {
  assert.equal(esperienza('Senior Accountant'), 'Senior'); assert.equal(esperienza('Contabile junior - Apprendistato'), 'Junior'); assert.equal(esperienza('Contabile'), 'Non scritta nel titolo'); assert.equal(esperienza('Seniority Manager'), 'Non scritta nel titolo');
  assert.ok(perEsperienza(cinque).every((e) => e.nome === 'Non scritta nel titolo' && e.basta)); assert.deepEqual(traLuoghi(cinque, M('contabile')).map((r) => r.dove), ['Milano', 'Lombardia']);
  const h = disegnaRisultato([...cinque, ann('Delta', 30000, 32000, { titolo: 'Senior Accountant', citta: 'Sumirago' })], M('contabile'), {}, { fonte: 'x' }); assert.ok(!/<td>Sumirago|<td>Senior|dati insufficienti/.test(h), 'città ed esperienze senza dati non si elencano'); assert.match(h, /Senior Accountant/);
  const sparsi = cinque.map((a, i) => ({ ...a, citta: `C${i}`, regione: `R${i}` })); assert.deepEqual(traLuoghi(sparsi, M('contabile')), []); assert.ok(!/Città o regione/.test(disegnaRisultato(sparsi, M('contabile'), {}, { fonte: 'x' })));
});
test('regola 7: i titoli letti a mano restano contati, quelli sbagliati restano fuori', () => {
  const c = JSON.parse(readFileSync('test/dati/mestieri-controllati.json', 'utf8')); assert.ok(c.mostrati.length >= 30, 'almeno 30 mestieri mostrati e controllati');
  for (const [id, l] of Object.entries(c.giusti)) for (const titolo of l) assert.ok(diMestiere({ titolo }, M(id)), `${id}: ${titolo}`);
  for (const [id, l] of Object.entries(c.sbagliati)) for (const titolo of l) assert.ok(!diMestiere({ titolo }, M(id)), `${id} non è: ${titolo}`);
});
test('regole 1, 2 e 8: gli stipendi pagati hanno fonte ufficiale, anno e link, e non si mescolano con quelli offerti', () => {
  for (const x of PAGATI) { assert.match(x.fonte.link, /^https:\/\/www\.(?:istat|inps)\.it\//); assert.match(x.fonte.anno, /20\d\d/); assert.ok(x.cifra || x.nota, x.cosa); }
  assert.ok(PAGATI.some((x) => x.cifra === null), 'quello che ISTAT non scrive resta "dato non disponibile"');
  assert.ok(!/ISTAT|INPS/.test(disegnaRisultato(cinque, M('contabile'), {}, { fonte: 'x' })));
});
test('il lavoro si trova anche con un altro nome', () => {
  const R = preparaRicerca(cinque); for (const [q, id] of [['contabile', 'contabile'], ['commercialista', 'contabile'], ['developer', 'sviluppatore'], ['Sviluppatore software', 'sviluppatore'], ['commessa', 'addetto-vendite'], ['data scientist', 'data-scientist'], ['HR', 'hr'], ['buyer', 'buyer'], ['magazziniera', 'magazziniere'], ['cuoca', 'cuoco']]) assert.equal(trovaMestiere(q, R)?.id, id, q);
  assert.equal(trovaMestiere('astronauta', R), null); assert.equal(new Set(MESTIERI.map((x) => x.id)).size, MESTIERI.length);
});
test('una sezione spenta sparisce dal menu e dalla pagina, il resto non cambia', () => {
  const html = readFileSync('index.html', 'utf8'); const senza = togliSezioni(html, {}); const con = togliSezioni(html, { 'quanto-paga': true });
  assert.ok(con.includes('href="#quanto-paga"') && con.includes('id="vista-quanto-paga"')); assert.ok(!senza.includes('quanto-paga')); assert.ok(senza.includes('id="vista-cerca"') && senza.includes('id="vista-controlla"') && senza.includes('</html>'));
});
