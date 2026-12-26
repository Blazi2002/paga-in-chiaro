// Sezione Aziende con i bilanci (Christian, 24/12/2026, 16:12): regole sulle cifre, aggiornamento, pagine, ricerca, annullamento
import { anagraficaTutta, bilanciTutti } from '../scripts/bilanci/tutte.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import * as B from '../src/bilanci.js';
import { cercaNomi, blocchi, distanza, mappa, SOTTO, classifiche, passa } from '../src/aziende-casa-browser.js';
import { tabella } from '../src/aziende-confronto-browser.js';
import { profili, numeri, scriviNuove, indiceRicerca, indirizzo } from '../scripts/aziende-nuove.mjs';
import { settore, settimane, nuoviMese, sei, graficoGrande } from '../scripts/aziende-pagina.mjs';
import { cambia } from '../scripts/contesta.mjs';
import { giudizio, applica } from '../scripts/bilanci/documenti.mjs';
import { preparaSito } from '../scripts/prepara-sito.mjs';
import { delGruppoEscluso } from '../src/gruppo-escluso.js';

const D = bilanciTutti(); const ANA = anagraficaTutta(); const OGGI = new Date('2026-12-24T12:00:00Z');
const c = (v, altro = {}) => ({ v, doc: '2025', p: 10, letture: ['a occhio', 'pagina 10'], verificata: '2026-12-24', ...altro });
const base = (altro = {}) => ({ ente: 'Prova S.p.A.', perimetro: 'gruppo', chiusura: '12-31', voci: { ricavi: 'Ricavi', utile: 'Utile netto', personale: 'Costo del personale', patrimonio: 'Patrimonio netto', dipendenti: 'Dipendenti al 31 dicembre', medi: 'Numero medio' }, documenti: { 2025: { titolo: 'Bilancio 2025', pdf: 'https://prova.it/2025.pdf' }, 2024: { titolo: 'Bilancio 2024', pdf: 'https://prova.it/2024.pdf' } },
  cifre: { 2024: { ricavi: c(9e8, { doc: '2024' }), utile: c(5e7, { doc: '2024' }), personale: c(2e8, { doc: '2024' }), dipendenti: c(4000, { doc: '2024' }) }, 2025: { ricavi: c(1e9), utile: c(6e7), personale: c(2.1e8), patrimonio: c(4e8), dipendenti: c(4024), medi: c(4010) } }, ...altro });

test('regola a: una cifra senza valore, società o gruppo, voce, link o data non passa', () => {
  const m = (cifra, b = base()) => B.motivoCifra(b, '2025', 'ricavi', cifra); assert.equal(m(c(1e9)), null);
  assert.match(m({ ...c(1e9), v: undefined }), /senza valore/); assert.match(m({ ...c(1e9), verificata: undefined }), /data di verifica/); assert.match(m(c(1e9), base({ perimetro: undefined })), /società o del gruppo/); assert.match(m(c(1e9), base({ voci: {} })), /nome della voce/);
  assert.match(m(c(1e9), base({ documenti: {} })), /link/); assert.match(m(c(1e9), base({ documenti: { 2025: { pdf: 'http://x.it' } } })), /link/);
});
test('regola b: letta una volta sola, sospesa o contestata non passa; il resto resta', () => {
  const b = base(); b.cifre[2025].utile.letture = ['a occhio']; b.cifre[2025].patrimonio.sospesa = 'il documento è cambiato'; const { bilancio, fermate } = B.soloVerificate(b, [{ azienda: 'prova', anno: '2025', voce: 'dipendenti' }]);
  assert.deepEqual(fermate.map((x) => x[1]).sort(), ['dipendenti', 'patrimonio', 'utile']); assert.ok(bilancio.cifre[2025].ricavi); assert.equal(B.soloVerificate(base(), [{ anno: '2025', voce: 'tutte' }]).bilancio.cifre[2025], undefined);
});
test('regola e: migliaia o milioni, utile oltre i ricavi, costo a persona impossibile, variazioni oltre il 40% non rilette', () => {
  const con = (anno, voce, v, altro) => { const b = base(); b.cifre[anno][voce] = c(v, altro); return b; };
  assert.match(B.motivoCifra(con('2025', 'ricavi', 1000), '2025', 'ricavi', c(1000)), /migliaia o milioni/); assert.match(B.motivoCifra(con('2025', 'ricavi', 1e6), '2025', 'ricavi', c(1e6)), /impossibili/); assert.match(B.motivoCifra(base(), '2025', 'utile', c(2e9)), /più grande dei ricavi/);
  assert.equal(B.costoPersona(con('2025', 'personale', 1e9), '2025'), null, '249.000 € a persona'); assert.equal(B.costoPersona(con('2025', 'personale', 4e7), '2025'), null, '10.000 € a persona'); assert.equal(Math.round(B.costoPersona(base(), '2025')), 52369);
  assert.deepEqual(B.soloVerificate(con('2025', 'ricavi', 1.3e9)).fermate[0].slice(0, 2), ['2025', 'ricavi']); assert.equal(B.soloVerificate(con('2025', 'ricavi', 1.3e9, { riletta: 'confermata' })).fermate.length, 0);
});
test('regola f: variazioni e rapporti con due strade; se un valore manca o è negativo non esce niente', () => {
  assert.equal(B.variazione(100, 138).toFixed(6), '0.380000'); assert.equal(B.variazione(0, 5), null); assert.equal(B.variazione(-3, 5), null); assert.equal(B.rapporto(5, 0), null); assert.equal(B.pc(0.3798), '+38%'); assert.equal(B.pc(-0.0056), '−0,6%'); assert.equal(B.grande(19503e6).n, '19,5'); assert.equal(B.inParole(-323953000), '−324 milioni di €');
});
test('la frase viene solo dai dati: utile, perdita, anni mancanti, persone in più e in meno', () => {
  assert.deepEqual(B.frase(base()), ['In utile nel 2024 e nel 2025.', 'Ricavi +11% sul 2024.', '24 persone in più nell’ultimo anno.']);
  const p = base(); p.cifre[2025].utile = c(-5e7); p.cifre[2025].dipendenti = c(3999); assert.deepEqual(B.frase(p), ['In perdita nel 2025, dopo un utile nel 2024.', 'Ricavi +11% sul 2024.', '1 persona in meno nell’ultimo anno.']);
  const s = base(); delete s.cifre[2024]; assert.deepEqual(B.frase(s), ['In utile nel 2025.'], 'con un anno solo niente variazioni'); assert.equal(B.frase(D.aziende.leonardo).join(' '), 'In utile da 5 anni. Ricavi +38% dal 2021. 2.294 persone in più nell’ultimo anno.');
});
test('regola d: dipendenti di fine anno e medi non finiscono nello stesso grafico; se il bilancio conta solo una parte, il costo a persona non si calcola', () => {
  const b = base(); delete b.cifre[2024].dipendenti; b.cifre[2024].medi = c(3900, { doc: '2024' }); assert.deepEqual(B.serie(b, 'dipendenti').map((x) => x.v), [4024]);
  const ovs = D.aziende.ovs; assert.deepEqual(B.serie(ovs, 'costo').map((x) => x.anno), ['2025'], 'prima del 2025 OVS conta solo i tempi indeterminati'); assert.equal(B.ogniCento(D.aziende.ferrero, '2025', 'utile'), null, 'holding: utile e ricavi non si confrontano');
});
test('regola m: oltre 18 mesi si scrive, oltre 30 esce da classifiche e confronti', () => {
  const b = base(); assert.deepEqual([B.eta(b, OGGI).vecchio, B.eta(b, OGGI).fuori], [false, false]); assert.equal(B.eta(b, new Date('2027-08-01')).vecchio, true); assert.equal(B.eta(b, new Date('2028-08-01')).fuori, true);
  const n = numeri({ slug: 'x', nome: 'X', ana: { famiglia: 'Industria' }, bilancio: b, anno: '2025', eta: { fuori: true } }, '2028-08-01'); assert.equal(n.ri, undefined); assert.equal(n.vecchio, 1);
});

// --- le cifre vere
test('tutte le cifre pubblicate passano il cancello, sono lette due volte e confrontate col bilancio dell’anno dopo', () => {
  let n = 0; for (const [k, b] of Object.entries(D.aziende)) { assert.deepEqual(B.soloVerificate(b).fermate, [], k); for (const [y, l] of Object.entries(b.cifre)) for (const [v, x] of Object.entries(l)) { n++; assert.ok(x.letture.length >= 2, `${k} ${y} ${v}`); if (b.cifre[+y + 1] && b.documenti[+y + 1] && b.documenti[y] && x.doc === y && !['dipendenti', 'medi'].includes(v) && k !== 'ferrero') assert.equal(x.incrocio, 'uguale', `${k} ${y} ${v}`); if (x.incrocio === 'rivisto') assert.ok(x.prima !== x.v && +x.doc === +y + 1, `${k} ${y} ${v}`); } }
  assert.ok(n >= 266, `${n} cifre`); assert.deepEqual([D.aziende.enel.cifre[2021].ricavi.v, D.aziende.enel.cifre[2021].ricavi.prima], [85719e6, 88006e6], 'Enel ha rivisto il 2021'); assert.equal(D.aziende['poste-italiane'].cifre[2022].utile.v, 1583e6);
});
test('i conti delle pagine, rifatti da capo in un altro modo, danno gli stessi numeri', () => {
  const { tutte } = profili({ oggi: OGGI }); for (const p of tutte.filter((x) => x.bilancio)) { const x = numeri(p, '2026-12-24'); const y = p.anno; const g = D.aziende[p.ana.bilancio || p.slug].cifre; const u = g[y]; const a = g[+y - 1];
    const cent = (n, d) => Number((BigInt(Math.round(n * 100)) * 1000000n) / BigInt(Math.round(d * 100))) / 1e6; // interi, niente virgola mobile
    if (a?.ricavi) assert.ok(Math.abs(x.cr - (cent(u.ricavi.v, a.ricavi.v) - 1)) < 2e-6, `${p.slug} crescita`); if (x.uc != null) assert.ok(Math.abs(x.uc / 100 - cent(Math.abs(u.utile.v), u.ricavi.v) * Math.sign(u.utile.v)) < 2e-6, `${p.slug} utile`); if (x.co) { const m = u.medi?.v ?? (u.dipendenti.v + a.dipendenti.v) / 2; assert.ok(Math.abs(x.co - cent(u.personale.v, m)) < 0.51, `${p.slug} costo ${x.co}`); assert.ok(x.co >= 20000 && x.co <= 200000); } }
});

const DOVE = mkdtempSync(join(tmpdir(), 'az-')); const TUTTO = { quanta: scriviNuove(DOVE, { sito: 'https://pagainchiaro.it', oggi: OGGI }) }; const leggi = (p) => readFileSync(join(DOVE, p), 'utf8'); const pagine = readdirSync(join(DOVE, 'aziende')).filter((x) => existsSync(join(DOVE, 'aziende', x, 'index.html')));
test('pagine: niente valori vuoti, niente richieste esterne, niente giudizi, giallo solo sotto gli stipendi', () => {
  assert.ok(pagine.length > 150); for (const s of ['', ...pagine.map((x) => `${x}/`)]) {
    const h = leggi(`aziende/${s}index.html`); const corpo = h.match(/<main[\s\S]*<\/main>/)[0].replace(/<script[\s\S]*?<\/script>/g, ''); const testo = corpo.replace(/<[^>]+>/g, ' ');
    assert.doesNotMatch(testo, /undefined|NaN|\bnull\b|Infinity|\[object/, s); assert.doesNotMatch(h, /<(?:script|link|img|iframe)[^>]+(?:src|href)="https?:\/\/(?!pagainchiaro\.it)/, s); assert.doesNotMatch(testo, /\b(?:azienda solida|è solid[ao]|è in salute|preoccupante|voto \d|\d ?\/ ?10)\b/i, s);
    for (const m of corpo.matchAll(/<mark class="ev">(.*?)<\/mark>/g)) assert.match(m[1], /^\d{1,3}(?:\.\d{3})* €$/, s); assert.equal((h.match(/<h1/g) || []).length, 1, s); assert.doesNotMatch(h, /Christian/, s);
  }
});
test('livelli: A con pagina fissa e in sitemap; B senza dati utili fuori da Google; un blocco senza dati sparisce', () => {
  assert.ok(TUTTO.quanta.A >= 12); assert.ok(TUTTO.quanta.sitemap.includes('/aziende/leonardo/')); assert.ok(!TUTTO.quanta.sitemap.some((x) => /telespazio|scheda|confronto/.test(x))); assert.ok(existsSync(join(DOVE, 'aziende/leonardo/index.html'))); assert.ok(!existsSync(join(DOVE, 'aziende/telespazio')));
  const l = leggi('aziende/leonardo/index.html'); assert.doesNotMatch(l, /Quanto offre|Sta assumendo|Come si lavora/); assert.match(l, /Cifre verificate il \d+ \w+ 202\d sul bilancio 2025: <a href="https:/); assert.match(l, /Segnala un errore/); assert.match(leggi('aziende/scheda/index.html'), /noindex/);
  const b = readdirSync(join(DOVE, 'data/az/s')).map((f) => JSON.parse(leggi(`data/az/s/${f}`))); const t = b.find((x) => x.telespazio).telespazio.corpo; assert.match(t, /Bilancio non ancora disponibile/); assert.match(t, /3\.261/); assert.match(t, /67%/);
});
test('senza una prova ufficiale della dimensione un’azienda non entra; il gruppo escluso mai', () => {
  const r = profili({ oggi: OGGI, anagrafica: { ignota: { nome: 'Ignota Prova', nomi: [], settore: 's', famiglia: 'f', regione: 'r' } } }); assert.ok(!r.tutte.some((p) => p.slug === 'ignota')); assert.match(r.fermate.at(-1).join(' '), /prova ufficiale/);
  for (const p of profili({ oggi: OGGI }).tutte) assert.ok(!delGruppoEscluso(p.nome), p.nome); for (const a of Object.values(ANA)) { assert.ok(a.settore && a.famiglia && a.regione && a.citta, a.nome); if (a.prova) assert.match(a.prova.url, /^https:/); }
});
test('una cifra contestata sparisce da pagina, classifica e confronto', () => {
  const con = (contestate) => { const p = profili({ oggi: OGGI, contestate }).tutte.find((x) => x.slug === 'leonardo'); return [p, numeri(p, '2026-12-24')]; }; const [p, n] = con([{ azienda: 'leonardo', anno: '2025', voce: 'utile' }]); assert.equal(n.ut, undefined); assert.doesNotMatch(sei(p.bilancio, '2025'), /<h3>Utile/); assert.ok(con([])[1].ut);
  assert.deepEqual(cambia([], ['leonardo', '2025', 'utile'], '2026-12-24', ['leonardo']), [{ azienda: 'leonardo', anno: '2025', voce: 'utile', dal: '2026-12-24' }]); assert.deepEqual(cambia([{ azienda: 'leonardo', anno: '2025', voce: 'utile' }], ['leonardo', '2025', 'utile', 'ok'], 'x', ['leonardo']), []); assert.throws(() => cambia([], ['leonrdo', '2025', 'utile'], 'x', ['leonardo']), /sconosciuta/);
});
test('regola n: link rotto o documento cambiato sospendono le cifre; un sito che non risponde no, fino alla terza volta', () => {
  assert.equal(giudizio({ byte: 10 }, { stato: 200, byte: 10 }), null); assert.match(giudizio({ byte: 10 }, { stato: 200, byte: 11 }), /cambiato/); assert.match(giudizio({}, { stato: 404 }), /non funziona/); assert.equal(giudizio({ mute: 1 }, { errore: 'x' }), null); assert.match(giudizio({ mute: 2 }, { errore: 'x' }), /tre controlli/); assert.equal(giudizio({ byte: 10 }, { stato: 200, byte: null }), null);
  const d = { aziende: { prova: base() } }; assert.equal(applica(d, { 'prova 2025': { stato: 404 } }, '2027-01-02').length, 1); assert.ok(d.aziende.prova.cifre[2025].ricavi.sospesa); assert.ok(!d.aziende.prova.cifre[2024].ricavi.sospesa); assert.equal(B.soloVerificate(d.aziende.prova).bilancio.cifre[2025], undefined);
});
test('rispetto al settore: solo con almeno 8 aziende dello stesso anno e perimetro', () => {
  const p = (i, altro = {}) => ({ slug: `x${i}`, nome: `X${i}`, ana: { famiglia: 'Industria' }, bilancio: base(altro), anno: '2025', eta: { fuori: false }, r: null }); const l = Array.from({ length: 8 }, (_, i) => p(i)); assert.match(settore(l[0], l), /metà delle 8 aziende/); assert.equal(settore(l[0], l.slice(0, 7)), ''); assert.equal(settore(l[0], [...l.slice(0, 7), p(9, { perimetro: 'societa' })]), '');
});
test('ricerca: nomi parziali, marchi, piccoli errori anche all’inizio, senza scaricare tutto', () => {
  const { tutte } = profili({ oggi: OGGI }); const m = indiceRicerca(tutte); const e = Object.keys(m); const cerca = (t) => { const b = blocchi(t, e); const u = (l) => [...new Map(l.flatMap((x) => m[x]).map((v) => [v[1], v])).values()]; const r = cercaNomi(t, u(b.primo)); return (r.length ? r : cercaNomi(t, u(b.dopo))).map((v) => v[0]); };
  for (const [t, atteso] of [['leon', 'Leonardo'], ['sanpaolo', 'Intesa Sanpaolo'], ['intesasanpaolo', 'Intesa Sanpaolo'], ['itnesa', 'Intesa Sanpaolo'], ['pirreli', 'Pirelli'], ['lenardo', 'Leonardo'], ['elonardo', 'Leonardo'], ['upim', 'OVS'], ['nutella', 'Ferrero'], ['fiat', 'Stellantis Europe'], ['postepay', 'Poste Italiane'], ['telespzio', 'Telespazio'], ['Fincantieri S.p.A.', 'Fincantieri'], ['deloite', 'Deloitte']]) assert.equal(cerca(t.replace(/ S\.p\.A\./, ''))[0], atteso, t);
  assert.deepEqual(cerca('qwxz'), []); assert.equal(distanza('ab', 'ba', 1), 1); assert.ok(Math.max(...Object.values(m).map((v) => JSON.stringify(v).length)) < 20000, 'un blocco resta piccolo'); for (const p of tutte.filter((x) => x.livello === 'A')) assert.equal(indirizzo(p), `/aziende/${p.slug}/`);
});
test('classifiche e mappa: stesso anno, filtri, agenzie escluse', () => {
  const l = [{ s: 'a', n: 'A', f: 'Energia', r: 'Lazio', d: 60000, y: '2025', p: 'gruppo', cr: 0.1, ri: 1e9, co: 50000 }, { s: 'b', n: 'B', f: 'Servizi', r: 'Lazio', d: 500, y: '2024', p: 'gruppo', cr: 0.9, ri: 1e9, co: 90000 }, { s: 'c', n: 'C', st: 90000, nu: 9, ag: 1 }, { s: 'd', n: 'D', st: 30000, nu: 3 }, { s: 'e', n: 'E', y: '2025', p: 'societa', cr: 0.5, ri: 1e9 }];
  const h = classifiche(l, '2025'); assert.doesNotMatch(h, />B<|>C<|>E</); assert.match(h, /30\.000 €/); assert.ok(passa(l[0], { t: 'g', f: 'Energia' })); assert.ok(!passa(l[3], { r: 'Lazio' })); const m = mappa(l, '2025'); assert.match(m, /href="\/aziende\/a\/"/); assert.doesNotMatch(m, /\/aziende\/b\//); assert.match(mappa(l, '2025', { f: 'Alimentare' }), /Nessuna azienda/);
});
test('confronto: avvisa se gli anni o i perimetri sono diversi', () => { const x = { s: 'a', n: 'A', y: '2025', p: 'gruppo', ri: 1e9 }; assert.doesNotMatch(tabella([x, { ...x, s: 'b' }]), /Attenzione/); assert.match(tabella([x, { ...x, s: 'b', y: '2024' }]), /stesso anno/); assert.match(tabella([x, { ...x, s: 'b', p: 'societa' }]), /non si confrontano/); });
test('annunci per settimana e nuovi del mese; il grafico ha una colonna per anno e la fonte di ognuna', () => {
  const l = ['2026-12-24', '2026-12-18', '2026-12-17', '2026-11-20', null].map((pubblicato) => ({ pubblicato })); assert.deepEqual(settimane(l, '2026-12-24').slice(-2), [1, 2]); assert.equal(nuoviMese(l, '2026-12-24'), 3); const g = graficoGrande(D.aziende.enel); assert.equal((g.match(/class="col/g) || []).length, 5 + 1); assert.match(g, /Dato rivisto dall’azienda: prima era 88 miliardi di €/);
});
test('si annulla con un comando: spenta "aziende-nuove" tornano le pagine di prima; le pagine del sito restano sotto i 20.000 file di Cloudflare', () => {
  const s = JSON.parse(readFileSync('sources/sezioni.json', 'utf8')); delete s.nota; const v = mkdtempSync(join(tmpdir(), 'azv-')); preparaSito(v, 'nuova', { ...s, aziende: true, 'aziende-nuove': false }); assert.ok(!existsSync(join(v, 'aziende/leonardo'))); assert.ok(!existsSync(join(v, 'data/az'))); assert.match(readFileSync(join(v, 'aziende/index.html'), 'utf8'), /<h1>Aziende<\/h1>/);
  const n = mkdtempSync(join(tmpdir(), 'azn-')); preparaSito(n, 'nuova', { ...s, aziende: true, 'aziende-nuove': true }); assert.match(readFileSync(join(n, 'aziende/index.html'), 'utf8'), /Com’è messa l’azienda\?/); assert.match(readFileSync(join(n, 'sitemap.xml'), 'utf8'), /aziende\/leonardo\//); assert.ok(readdirSync(n, { recursive: true }).length < 15000);
  const peso = ['aziende/leonardo/index.html', 'aziende/index.html', 'aziende/stile.css'].map((f) => statSync(join(n, f)).size); assert.ok(Math.max(...peso) < 90000, String(peso));
});
test('lo script che verifica le cifre scarta quelle che non tornano (prova con un documento finto)', () => {
  const r = execFileSync('python3', ['-c', `
import sys, json; sys.path.insert(0,'scripts/bilanci'); sys.dont_write_bytecode=True
from verifica import azienda
a={'unita':'mln','chiusura':'12-31','voci':{'ricavi':['Ricavi','^Ricavi  ',''],'utile':['Utile','^Utile  ','ifrs-full:ProfitLoss']},'anni':{'2024':{'ricavi':[100,5],'utile':[10]},'2025':{'ricavi':[110,5],'utile':[11]}}}
def doc(righe,esef): return {'pdf':{'letto':{'righe':[[5,i,t,''] for i,t in enumerate(righe)]}},'esef':{'letto':[{'voce':'ifrs-full:ProfitLoss','a':y+'-12-31','valore':v} for y,v in esef]}}
d={'2024':doc(['Ricavi  100  90'],[('2024',10e6)]),'2025':doc(['Ricavi  110  103'],[('2025',12e6),('2024',9e6)])}
c,f=azienda('x',a,d); print(json.dumps([c,f],ensure_ascii=False))`], { encoding: 'utf8' }); const [cifre, fuori] = JSON.parse(r);
  assert.ok(fuori.some((x) => x[0] === '2025' && x[1] === 'utile' && /ESEF/.test(x[2])), 'valore del file diverso da quello letto'); assert.ok(fuori.some((x) => x[0] === '2024' && x[1] === 'ricavi' && /anno|bilancio dopo/.test(x[2])), 'il bilancio dopo riporta un’altra cifra'); assert.deepEqual([cifre[2024].utile.v, cifre[2024].utile.prima, cifre[2024].utile.incrocio], [9e6, 10e6, 'rivisto']); assert.equal(cifre[2025].ricavi.v, 110e6);
});
test('100 euro: con una perdita il resto supera i 100 (24/12, Nexi 2025: 22,1 alle persone, 94,4 di perdita, 172,3 per il resto)', () => {
  assert.equal(Math.round(B.resto(22.1, -94.4) * 10) / 10, 172.3); assert.equal(Math.round(B.resto(11.2, 19.7) * 10) / 10, 69.1);
});
test('cambio di perimetro: la frase non confronta gli anni prima dello stacco (24/12, Acea senza Acea Energia)', () => {
  const b = D.aziende.acea; assert.equal(B.stacco(b), '2024'); const f = B.frase(b).join(' '); assert.ok(!/dal 2021/.test(f), f); assert.match(f, /(sul|al) 2024/);
  for (const [k, x] of Object.entries(D.aziende)) for (const c of x.cambi || []) assert.ok(x.documenti[c.doc]?.pdf && c.p > 0, `${k}: il cambio ha il suo documento e la pagina`);
});
test('un salto oltre il 40% è riletto a mano o spiegato', () => {
  for (const [k, b] of Object.entries(D.aziende)) assert.deepEqual(B.saltiDaRileggere(b), [], k);
});
test('chi è escluso non entra nei bilanci: né nome, né marchi, né sito dei documenti (24/12)', () => {
  const casa = (u) => new URL(u).host.replace(/^www\./, '').split('.').slice(-2)[0].replace(/-/g, ' '); const DOC = JSON.parse(readFileSync('sources/aziende/documenti.json', 'utf8'));
  for (const [k, a] of Object.entries(ANA)) assert.ok(!delGruppoEscluso(k.replace(/-/g, ' '), a.nome, ...a.nomi, ...a.marchi), 'anagrafica: una voce da togliere');
  for (const [k, l] of Object.entries(DOC)) assert.ok(!delGruppoEscluso(k.replace(/-/g, ' '), ...Object.values(l).flat().map(casa)), 'documenti: una voce da togliere');
  for (const k of Object.keys(D.aziende)) assert.ok(!delGruppoEscluso(k.replace(/-/g, ' '), D.aziende[k].ente), 'bilanci: una voce da togliere');
});
test('ricerca: sigle e nomi comuni; se non c’è, le più vicine (24/12)', async () => {
  const { cercaNomi, vicine, blocchi } = await import('../src/aziende-casa-browser.js'); const { siglaDi, indiceRicerca } = await import('../scripts/aziende-nuove.mjs'); const I = indiceRicerca(profili({ oggi: OGGI }).tutte); const es = Object.keys(I);
  const primo = (t) => cercaNomi(t, blocchi(t, es).primo.flatMap((b) => I[b]))[0]?.[0];
  assert.equal(primo('mps'), 'Monte dei Paschi di Siena'); assert.equal(primo('fs'), 'Ferrovie dello Stato'); assert.equal(primo('bpm'), 'Banco BPM'); assert.equal(primo('trenitalia'), 'Ferrovie dello Stato'); assert.equal(primo('monte paschi'), 'Monte dei Paschi di Siena');
  assert.equal(siglaDi('Banca Popolare di Sondrio'), 'bps'); assert.equal(siglaDi('Leonardo'), '');
  const b = blocchi('leonelli', es); const v = [...b.primo, ...b.dopo].flatMap((x) => I[x]); assert.ok(vicine('leonelli', v).some((x) => x[0] === 'Leonardo')); assert.deepEqual(vicine('zqxw', v), []);
});
test('simili: solo lo stesso ramo, altrimenti niente (24/12)', async () => {
  const { similiDi } = await import('../scripts/aziende-nuove.mjs'); const t = profili({ oggi: OGGI }).tutte; const di = (s) => similiDi(t.find((x) => x.slug === s), t).map((x) => x.slug); { const dip = (k) => { const x = t.find((y) => y.slug === k); const l = D.aziende[k].cifre; const c = l[Object.keys(l).sort().at(-1)]; return x && (c.medi || c.dipendenti)?.v; }; const s = di('banco-bpm'); assert.equal(s.length, 3); assert.ok(s.every((k) => ANA[k].ramo === 'banca'), s.join()); /* le più vicine per dimensione: col crescere delle banche i nomi cambiano, la regola no (26/12) */ const lontano = (k) => Math.abs(Math.log(dip(k) / dip('banco-bpm'))); assert.deepEqual([...s].sort((a, b) => lontano(a) - lontano(b)), s); } assert.ok(!di('generali').includes('poste-italiane'));
  for (const p of t) for (const x of similiDi(p, t)) assert.equal(t.find((y) => y.slug === x.slug).ana.ramo, p.ana.ramo); for (const a of Object.values(ANA)) assert.ok(a.ramo, a.nome);
});
test('classifiche: acquisizioni segnate, holding fuori anche dal grafico (24/12)', async () => {
  const { classifiche, mappa } = await import('../src/aziende-casa-browser.js'); const num = JSON.parse(leggi('data/az/numeri.json')); const c = classifiche(num.l, num.anno); assert.match(c, /Italgas<\/a><small>anche per acquisizioni/); { const cresce = c.slice(c.indexOf('Chi cresce'), c.indexOf('Chi assume')); const di = [...cresce.matchAll(/\/aziende\/([\w-]+)\/">[^<]*<\/a>(<small>anche per acquisizioni<\/small>)?/g)]; assert.equal(di.length, 8); for (const [, k, segno] of di) assert.equal(!!segno, num.l.find((x) => x.s === k).aq === 1, `${k}: acquisizioni`); // ognuna in classifica, non solo due nomi (25/12: Monte dei Paschi è uscita dalle prime otto)
    const solo = classifiche(num.l.filter((x) => x.s === 'monte-dei-paschi-di-siena'), num.anno); assert.match(solo, /Monte dei Paschi di Siena<\/a><small>anche per acquisizioni/); } assert.doesNotMatch(c + mappa(num.l, num.anno), /Ferrero/);
  assert.match(leggi('aziende/ferrero/index.html'), /È una holding\./);
});
test('senza prova ufficiale della dimensione: noindex e fuori dalla sitemap (24/12)', () => {
  for (const p of profili({ oggi: OGGI }).tutte) if (p.livello !== 'A' && !p.ana?.prova && pagine.includes(p.slug)) { assert.match(leggi(`aziende/${p.slug}/index.html`), /noindex/, p.slug); assert.ok(!TUTTO.quanta.sitemap.includes(`/aziende/${p.slug}/`), p.slug); }
});
test('schede brevi: due letture e una prova in più, un documento solo, almeno 50 persone, mai mescolate con quelle a cinque anni (24/12)', () => {
  for (const [k, b] of Object.entries(D.aziende)) if (b.breve) { const y = Object.keys(b.cifre).sort().at(-1); assert.ok(ANA[k]?.fonte === b.breve, k); assert.ok(Object.keys(b.cifre).length <= 2 && Object.keys(b.documenti).length === 1, k); const c = b.cifre[y]; const d = (c.medi || c.dipendenti)?.v; assert.ok(d >= 50, `${k}: ${d}`); assert.ok(c.ricavi && c.utile.letture.length >= 3, k); for (const l of Object.values(b.cifre)) for (const x of Object.values(l)) assert.ok(x.letture.includes('pdftotext') && x.letture.includes('MuPDF') || x.letture.length >= 2, k); }
});
test('nessun gruppo oltre il 40% delle aziende con il bilancio (24/12), contate da 500 in su', () => {
  const t = Object.values(D.aziende); const g = {}; for (const a of Object.values(ANA)) if (a.gruppoCon?.slug) g[a.gruppoCon.slug] = (g[a.gruppoCon.slug] || 0) + 1; if (t.length >= 500) for (const [k, n] of Object.entries(g)) assert.ok(n / t.length <= 0.4, k);
});
test('sitemap del sito: fuori le pagine con noindex, anche quelle della versione di prima (24/12)', async () => {
  const { soloVisibili } = await import('../scripts/prepara-sito.mjs'); const l = pagine.map((x) => `/aziende/${x}/`); const v = soloVisibili(DOVE, [...l, '/aziende/non-esiste/']); assert.ok(v.length > 100 && v.length < l.length); for (const x of v) assert.doesNotMatch(leggi(`${x.slice(1)}index.html`), /content="noindex"/);
});

test('mappa: con centinaia di aziende la riga in basso tiene solo le più grandi', () => {
  const l = Array.from({ length: 300 }, (_, i) => ({ s: `a${i}`, n: `Azienda ${i}`, cr: i / 1000, y: 2025, p: 'gruppo', d: i }));
  const h = mappa(l, 2025, {}, true);
  assert.ok((h.match(/href="\/aziende\/a\d+\//g) || []).length <= SOTTO);
  assert.ok(h.includes('a299/') && !h.includes('/aziende/a1/'));
});

test('grafico degli anni: numeri grandi quanto la colonna, uguali per tutti, e controllo nel giro di pubblicazione (24/12: Poste, 119.755)', async () => {
  const { lungo, misure, quali } = await import('../src/aziende-pagina-browser.js'); const l = [{ s: '121.423' }, { s: '9.755' }];
  assert.equal(lungo(l), 4.1); assert.equal(misure(l), '--l:4.1;--n:2');
  assert.equal(quali(60, 7, 4.1, 4), 'tutti'); assert.equal(quali(40, 7, 4.1, 4), 'due'); assert.equal(quali(40, 7, 4.1, 1), 'uno'); assert.equal(quali(40, 7, 4.1, 0), 'due');
  const css = readFileSync('scripts/aziende-stile.mjs', 'utf8'); assert.match(css, /\.colonne \.val\{font-stretch:100%;font-size:max\(12px,/);
  assert.match(readFileSync('.github/workflows/aggiorna.yml', 'utf8'), /npm test\n[\s\S]{0,1200}prepara-sito\.mjs \/tmp\/_prova[\s\S]{0,60}prova-grafici\.mjs \/tmp\/_prova/);
});

test('due programmi con la stessa regola non bastano: senza una prova diversa la cifra non entra in frasi e classifiche (24/12)', () => {
  const c = (v, letture) => ({ v, doc: '2025', p: 1, letture, verificata: '2026-12-24' }); const due = ['pdftotext', 'MuPDF'];
  assert.equal(B.provata(c(1, due)), false); assert.equal(B.provata(c(1, ['Tesseract', 'RapidOCR'])), false); assert.equal(B.provata(c(1, [...due, 'a occhio'])), true); assert.equal(B.provata({ v: 1 }), true);
  const b = (l) => ({ perimetro: 'societa', chiusura: '12-31', voci: {}, documenti: {}, cifre: { 2024: { ricavi: c(1e7, l), utile: c(1e5, [...due, 'uguale nel patrimonio netto']) }, 2025: { ricavi: c(12e6, l), utile: c(2e5, [...due, 'uguale nel patrimonio netto']) } } });
  assert.ok(!B.frase(b(due)).join(' ').includes('Ricavi')); assert.ok(B.frase(b([...due, 'a occhio'])).join(' ').includes('Ricavi +20%'));
  const p = (l) => numeri({ slug: 'x', nome: 'X', anno: '2025', ana: {}, bilancio: b(l), eta: {}, annunci: [] }, '2026-12-24'); assert.equal(p(due).cr, undefined); assert.ok(p([...due, 'a occhio']).cr > 0.19);
});

test('società pubbliche: settore letto nel bilancio, e sotto i 100 dipendenti fuori da classifiche e grafico (24/12)', () => {
  const v = JSON.parse(readFileSync('sources/aziende/settori-verificati.json', 'utf8')).aziende; const ana = anagraficaTutta(); const bil = bilanciTutti().aziende; const a = ana.aziende || ana;
  for (const [s, b] of Object.entries(bil)) if (b.breve === 'partecipate') { assert.ok(v[s]?.dal, `${s}: settore non verificato`); assert.equal(a[s].settore, v[s].settore, s); assert.ok(!/^Servizi pubblici$/.test(a[s].settore), s); }
  assert.match(a['azienda-pluriservizi-macerata'].settore, /Acqua/); assert.match(a['velletri-servizi'].settore, /Farmacie/);
  const x = (d) => ({ s: 'z', n: 'Zeta', d, y: '2025', p: 'gruppo', cr: 0.5, ...(d < 100 ? { pl: 1 } : {}) }); assert.ok(!classifiche([x(60)], '2025').includes('Zeta')); assert.ok(classifiche([x(160)], '2025').includes('Zeta')); assert.ok(!mappa([x(60)], '2025').includes('Zeta'));
  assert.equal(numeri({ slug: 'z', nome: 'Z', anno: '2025', ana: {}, bilancio: { ...bil['azienda-pluriservizi-macerata'], cifre: { 2025: { dipendenti: { v: 60 } } } }, eta: {}, annunci: [] }, '2026-12-24').pl, 1);
});

test('ricavi e utile dal prospetto di bilancio, non dalla tabella riclassificata della relazione (24/12: Zignago Vetro 596 milioni gestionali, 444,8 di bilancio)', () => {
  const D = bilanciTutti().aziende; const v = (s, k) => D[s].cifre['2025'][k].v;
  assert.equal(v('zignago-vetro', 'ricavi'), 444837000); assert.equal(v('policlinico-gemelli', 'ricavi'), 1011764980); assert.equal(v('the-italian-sea-group', 'ricavi'), 282030000);
  assert.equal(Math.round(v('santander-consumer-bank', 'personale') / 1e6), 108); assert.equal(v('banca-profilo', 'ricavi'), 63640000);
  for (const [s, b] of Object.entries(D)) if (b.breve === 'banche') assert.equal(b.voci.ricavi, 'Margine di intermediazione', s);
});

test('cifre diverse dai giornali: la parte del solo gruppo e gli altri proventi sono scritti nel riquadro grande, con la pagina (25/12)', () => {
  const p = profili({ oggi: OGGI }).tutte.filter((x) => x.bilancio); const di = (s) => p.find((x) => x.slug === s); const m = di('mediaset'); const h = sei(m.bilancio, m.anno);
  assert.match(h, /Compresa la parte dei soci di minoranza\. Quella del solo gruppo è 301 milioni di € \(<a href="[^"]+#page=288"/); assert.match(h, /Solo le vendite\. Con gli altri proventi \(38,1 milioni di €\) sono 4\.031 milioni di €/);
  let n = 0; for (const { bilancio: b, anno: y, slug } of p) {
    assert.doesNotMatch(b.voci.utile || '', /senza la quota di terzi/i, slug); const q = b.quota; if (!q || q.anno !== y) continue; n++;
    if (q.utile) assert.ok(Math.abs(q.utile.gruppo + q.utile.terzi - b.cifre[y].utile.v) <= Math.max(1100, Math.abs(b.cifre[y].utile.v) * 6e-4, 1.1e5), `${slug}: gruppo e terzi non fanno l'utile`);
    if (q.ricavi) assert.ok(q.ricavi.altri > 0 && Math.abs(q.ricavi.totale - q.ricavi.altri - b.cifre[y].ricavi.v) < 1100, slug);
  }
  assert.ok(n > 60); // una nota che non torna più non esce
  const b = { ...m.bilancio, quota: { anno: m.anno, utile: { gruppo: 1e6, terzi: 1e6, p: 1 } } }; assert.deepEqual(B.note(b, m.anno), {});
});
test('nell’elenco delle aziende vengono prima le più grandi (25/12)', () => {
  const casa = readFileSync('scripts/aziende-nuove.mjs', 'utf8'); assert.match(casa, /grandi\(A\.filter/); assert.match(casa, /prima quelle con più dipendenti/);
});
test('report della sera: totale, nuove, in coda, scartate e perché, data prevista; se le fonti non bastano lo dice (25/12)', () => {
  const py = (c) => execFileSync('python3', ['-c', `import sys\nsys.path.insert(0,'report')\nimport sera as S\nprint(${c})`]).toString().trim();
  assert.match(py("S.previsione(500,['2026-12-24']*200+['2026-12-25']*100,'2026-12-25')"), /01\/01\/2027, al ritmo degli ultimi 2 giorni \(150 al giorno\)/);
  assert.match(py("S.previsione(500,['2026-12-25']*100,'2026-12-25',300)"), /si arriva a circa 800: servono elenchi nuovi/); assert.match(py("S.previsione(1500,[],'2026-12-25')"), /ci sono/);
  const t = readFileSync('report/sera.py', 'utf8'); for (const x of ['In coda:', 'Scartate finora:', 'Ancora possibili']) assert.ok(t.includes(x), x);
});
