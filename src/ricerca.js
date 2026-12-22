// Ricerca degli annunci (Christian, 22/12/2026, 21:37): sinonimi italiano/inglese, maiuscole, accenti, trattini, plurale e genere ignorati,
// piccoli errori di battitura, città e "remoto" letti come filtri, prima i risultati con il ruolo nel titolo.
// Nessuna dipendenza dal browser: si prova con i test (test/ricerca.test.js).
import { PAROLE, RUOLI, LUOGHI, LUOGHI_AMBIGUI } from './sinonimi.js';
import { nomeCompetenza, COMPETENZE } from './competenze.js';

// parole scritte unite, staccate o con il trattino
const COMPOSTE = [[/\bfull ?stack\b/g, 'fullstack'], [/\bback ?end\b/g, 'backend'], [/\bfront ?end\b/g, 'frontend'], [/\bcyber ?security\b/g, 'cybersecurity'], [/\bhelp ?desk\b/g, 'helpdesk'], [/\be ?commerce\b/g, 'ecommerce'], [/\bdev ?ops\b/g, 'devops'],
  [/\bsys ?admin\b/g, 'sysadmin'], [/\bpre ?sales\b/g, 'presales'], [/\bpart ?time\b/g, 'parttime'], [/\bfull ?time\b/g, 'fulltime'], [/\bpen ?test(er|ing)?\b/g, 'pentest$1'], [/\bnode ?js\b/g, 'nodejs'], [/\bbusiness develop(?:er|ment)\b/g, 'business bizdev'], [/\bfoto ?voltaic/g, 'fotovoltaic'], [/\bsmart ?working\b/g, 'smartworking']];
// abbreviazioni comuni nei titoli e in chi cerca
const ABBREVIAZIONI = { __proto__: null, ing: 'ingegnere', eng: 'engineer', resp: 'responsabile', amm: 'amministrativo', mgr: 'manager', sr: 'senior', jr: 'junior', dev: 'developer', spec: 'specialist', prog: 'progettista', comm: 'commerciale', hs: 'hse', ehs: 'hse', 'magazz': 'magazziniere' };
// "AI" è l'intelligenza artificiale, "ai" nelle frasi italiane no ("addetto ai banchi"): nei titoli decide la maiuscola, in chi cerca vale sempre
function segnaAI(s) {
  const maiuscolo = s === s.toUpperCase();
  return s.replace(/\bAI\b(?=(.{0,14}))/g, (m, dopo, pos) => (!maiuscolo || pos === 0 || /^[^A-Z]*(?:ENGIN|DEVEL|SPECIAL|SOLUT|SCIEN|ARCHIT|CONSULT|AUTOM|DATA|$)/.test(dopo) ? ' genai ' : m));
}
export function normalizza(s, { cercata = false } = {}) {
  let t = String(s || ''); t = cercata ? t.replace(/\bai\b/gi, ' genai ') : segnaAI(t);
  t = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/c\+\+/g, ' cplusplus ').replace(/\bc#/g, ' csharp ').replace(/(^|[^a-z])\.net\b/g, '$1 dotnet ')
    .replace(/\br\s*(?:&|\be\b|\band\b)\s*d\b/g, ' rnd ').replace(/\bfp\s*&\s*a\b/g, ' fpea ').replace(/\bh\s*&\s*s\b/g, ' hse ').replace(/[^a-z0-9]+/g, ' ').trim();
  for (const [re, v] of COMPOSTE) t = t.replace(re, v);
  return t;
}
const FISSE = new Set(['sales', 'business', 'data', 'dati', 'hr', 'it', 'cad', 'sede', 'java', 'scala', 'sala', 'cassa', 'cloud', 'rete', 'reti', 'operations', 'process', 'banca', 'banco', 'genai']);
const UGUALI = { __proto__: null, reti: 'rete', dati: 'data', banche: 'banca', banchi: 'banco' };
// radice semplice: toglie plurale e genere ("sviluppatrici" = "sviluppatore", "engineers" = "engineer", "tecniche" = "tecnico")
const RADICI = new Map(); // ogni parola si riduce una volta sola
export function radice(w) {
  let r = RADICI.get(w); if (r === undefined) RADICI.set(w, r = calcolaRadice(w)); return r;
}
function calcolaRadice(w) {
  if (UGUALI[w]) return UGUALI[w];
  if (w.length <= 3 || FISSE.has(w) || /\d/.test(w)) return w;
  let r = w;
  if (/[^sui]s$/.test(r)) r = r.slice(0, -1);
  if (/t(?:ore|ori|rice|rici|or)$/.test(r) && r.length > 6 && !/elettric[ei]$/.test(r)) return r.replace(/(?:ore|ori|rice|rici|or)$/, '');
  r = r.replace(/([cg])h[ei]$/, '$1');
  const v = r.replace(/(?:i[oaei]|[aeiouy])$/, '');
  return v.length >= 3 ? v : r;
}
const VUOTE = new Set('di a da in per con e ed o il la lo i gli le l un una uno del dello della dei degli delle al allo alla ai agli alle dal dalla nel nella nei sul sulla su the of for and or to at an as with un d'.split(' '));
const RUMORE = new Set('lavoro lavori offerta offerte annuncio annunci cerco cercasi cerca job jobs vacancy posizione posizioni posto posti assunzione assunzioni impiego azienda vicino zona provincia italia italy ral stipendio'.split(' '));
export const pezzi = (s, opz) => normalizza(s, opz).split(' ').filter((w) => w && !VUOTE.has(w)).map((w) => ABBREVIAZIONI[w] || w);
export const radici = (s, opz) => pezzi(s, opz).map(radice);
const CERCATA = { cercata: true };

// --- sinonimi pronti all'uso
const GRUPPO = new Map(); // radice → insieme di radici equivalenti
for (const g of PAROLE) { const r = [...new Set(g.split(' ').map(radice))]; for (const x of r) { const s = GRUPPO.get(x) || new Set(); for (const y of r) s.add(y); GRUPPO.set(x, s); } }
const RUOLI_PRONTI = RUOLI.map((r) => ({ ...r, chiavi: r.cerca.map((f) => radici(f, CERCATA)).filter((f) => f.length), titoli: r.cerca.map((f) => radici(f, CERCATA)).filter((f) => f.length), vicini: r.anche.map((f) => radici(f, CERCATA)).filter((f) => f.length) }));
const COMPETENZA = new Set(COMPETENZE.map((c) => radici(c.nome).sort().join(' ')));
const PER_FRASE = new Map(); // "analist data" (radici in ordine alfabetico) → ruoli
let LUNGA = 1;
for (const r of RUOLI_PRONTI) for (const c of r.chiavi) { const k = [...c].sort().join(' '); if (!PER_FRASE.has(k)) PER_FRASE.set(k, []); if (!PER_FRASE.get(k).includes(r)) PER_FRASE.get(k).push(r); LUNGA = Math.max(LUNGA, c.length); }

// --- indice degli annunci
export function indicizza(a) {
  // trattini, barre verticali e parentesi separano: "Network Specialist – Data Center" non è un "data specialist"
  const parole = String(a.titolo || '').split(/\s[-–—]+\s|[-–—]\s|\s*[|(){}[\]•:]\s*/).flatMap((x, i) => (i ? ['|', ...radici(x)] : radici(x)));
  const titolo = new Set(radici(a.titolo));
  const azienda = new Set(radici(`${a.azienda} ${a.cliente || ''} ${a.tramite || ''}`));
  const altro = new Set(radici(`${(a.comp || []).map((c) => `${c} ${nomeCompetenza(c)}`).join(' ')} ${(a.benefit || []).join(' ')} ${a.contratto || ''} ${a.partTime ? 'part time' : ''} ${a.protette ? 'categorie protette legge l 68 99' : ''}${a.pubblico ? ' concorso concorsi pubblico pubblici' : ''}`));
  return { parole, titolo, azienda, altro, area: new Set(radici(a.area)) };
}
export function preparaRicerca(annunci) {
  const indice = new Map(); const voc = new Map(); // parola intera → quante volte
  const conta = (s, p = 1, opz = {}) => { for (const w of pezzi(s, opz)) if (w.length > 2) voc.set(w, (voc.get(w) || 0) + p); };
  const citta = new Map(); const regioni = new Map(); const quanti = new Map();
  for (const a of annunci) {
    indice.set(a, indicizza(a)); conta(a.titolo); conta(a.azienda); conta(a.cliente);
    for (const c of a.comp || []) conta(nomeCompetenza(c));
    for (const c of a.sedi ? a.sedi.map((l) => l.comune) : [a.citta]) if (c) { citta.set(normalizza(c), c); quanti.set(c, (quanti.get(c) || 0) + 1); }
    for (const r of a.regioni || [a.regione]) if (r) { regioni.set(normalizza(r), r); quanti.set(r, (quanti.get(r) || 0) + 1); }
  }
  for (const r of RUOLI) for (const f of r.cerca) conta(f, 3, CERCATA);
  for (const g of PAROLE) conta(g, 2, CERCATA);
  for (const c of citta.values()) if (c.includes('/')) for (const x of c.split('/')) citta.set(normalizza(x), c);
  for (const [k, v] of Object.entries(LUOGHI)) { if (regioni.has(normalizza(v))) regioni.set(k, v); else if ([...citta.values()].includes(v)) citta.set(k, v); }
  const radiciNote = new Set(); for (const i of indice.values()) for (const s of [i.titolo, i.azienda, i.altro, i.area]) for (const x of s) radiciNote.add(x);
  for (const w of voc.keys()) radiciNote.add(radice(w));
  const luoghi = [...citta, ...regioni].map(([k, v]) => [k, quanti.get(v) || 1]); // a parità di errore vince il luogo con più annunci
  return { annunci, indice, voc, citta, regioni, luoghi, radiciNote };
}

// --- errori di battitura: distanza con scambio di due lettere vicine
export function distanza(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p2 = []; let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const r = [i]; let min = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      r[j] = v; if (v < min) min = v;
    }
    if (min > max) return max + 1;
    p2 = p; p = r;
  }
  return p[b.length];
}
const tolleranza = (w) => (w.length >= 8 ? 2 : w.length >= 4 ? 1 : 0);
// per i luoghi anche tre lettere bastano, se la prima è giusta ("rma" → Roma)
function piuVicina(w, candidati, luogo = false) {
  const corta = luogo && w.length === 3; const max = corta ? 1 : tolleranza(w); if (!max) return null;
  let meglio = null; let punti = Infinity;
  for (const [c, peso] of candidati) {
    if (c.length < 4 || (corta && c[0] !== w[0])) continue;
    const d = distanza(w, c, max); if (d > max) continue;
    const p = d * 10 + (c[0] === w[0] ? 0 : 6) - Math.min(5, Math.log2(peso + 1)); // la prima lettera sbagliata è rara
    if (p < punti) { punti = p; meglio = c; }
  }
  return meglio;
}

const REMOTO = /\b(?:(?:full|100|tutto|completamente) )?(?:da remoto|in remoto|remoto|remote|telelavoro|da casa|smartworking)\b/;
const IBRIDO = /\b(?:ibrido|hybrid)\b/;
// un luogo scritto da solo (campo "Dove") o dentro una ricerca
export function leggiLuogo(testo, R, { errori = true } = {}) {
  const t = normalizza(testo); if (!t || /^(?:tutta |in tutta )?ital(?:ia|y)$/.test(t)) return {};
  if (REMOTO.test(t)) return { modalita: 'Da remoto', ...leggiLuogo(t.replace(REMOTO, ' '), R, { errori }) };
  if (R.citta.has(t)) return { citta: R.citta.get(t) };
  if (R.regioni.has(t)) return { regione: R.regioni.get(t) };
  if (!errori) return { sconosciuto: String(testo).trim() };
  const v = piuVicina(t, R.luoghi, true);
  if (v) return { ...leggiLuogo(v, R, { errori: false }), corretto: true };
  const inizio = t.length >= 3 ? [...R.citta.keys(), ...R.regioni.keys()].filter((x) => x.startsWith(t)) : [];
  if (inizio.length) return leggiLuogo(inizio.sort((a, b) => a.length - b.length)[0], R, { errori: false });
  return { sconosciuto: String(testo).trim() };
}

// --- dalla frase scritta a cosa cercare
export function interpreta(q, R) {
  let t = ` ${normalizza(q, CERCATA)} `; const o = { q: String(q || ''), condizioni: [], ruoli: [], correzioni: [], ignote: [] };
  if (!t.trim()) return o;
  if (REMOTO.test(t)) { o.modalita = 'Da remoto'; t = t.replace(REMOTO, ' '); } else if (IBRIDO.test(t)) { o.modalita = 'Ibrido'; t = t.replace(IBRIDO, ' '); }
  if (/ (?:stage|tirocinio|tirocini|internship|stagista|tirocinante) /.test(t)) { o.stage = true; t = t.replace(/ (?:stage|tirocinio|tirocini|internship|stagista|tirocinante) /, ' '); }
  // luoghi: prima i nomi più lunghi ("reggio emilia"), al massimo quattro parole
  const parole = t.trim().split(' ').filter(Boolean);
  luogo: for (let n = Math.min(4, parole.length); n >= 1; n--) for (let i = parole.length - n; i >= 0; i--) {
    const f = parole.slice(i, i + n).join(' ');
    if (n === 1 && (LUOGHI_AMBIGUI.has(f) || f.length < 3)) continue;
    if (R.citta.has(f)) o.citta = R.citta.get(f); else if (R.regioni.has(f)) o.regione = R.regioni.get(f); else continue;
    parole.splice(i, n); break luogo;
  }
  o.senzaLuogo = parole.join(' ').replace(/genai/g, 'AI').replace(/cplusplus/g, 'C++').replace(/csharp/g, 'C#').replace(/dotnet/g, '.NET').replace(/rnd/g, 'R&D');
  let w = parole.filter((x) => !VUOTE.has(x)).map((x) => ABBREVIAZIONI[x] || x);
  // parole sconosciute: inizio di una parola che si sta scrivendo, poi errore di battitura (anche nel nome di una città)
  w = w.map((x, i) => {
    if (x.length < 3 || RUMORE.has(x) || R.radiciNote.has(radice(x))) return x;
    if (i === w.length - 1 && [...R.voc.keys()].some((k) => k.startsWith(x))) return `${x}*`;
    const c = piuVicina(x, R.voc);
    const luogo = !o.citta && !o.regione && piuVicina(x, R.luoghi, true);
    if (luogo && (!c || distanza(x, luogo, 3) < distanza(x, c, 3))) { const l = leggiLuogo(luogo, R, { errori: false }); Object.assign(o, l); o.correzioni.push([x, l.citta || l.regione]); return null; }
    if (c) { o.correzioni.push([x, c]); return c; }
    o.ignote.push(x); return x;
  }).filter(Boolean);
  // frasi note, dalla più lunga; quello che resta è una parola alla volta
  const r = w.map((x) => (x.endsWith('*') ? x : radice(x)));
  for (let i = 0; i < r.length;) {
    let preso = 0;
    for (let n = Math.min(LUNGA, r.length - i); n >= 1; n--) {
      const ruoli = PER_FRASE.get(r.slice(i, i + n).sort().join(' '));
      if (!ruoli) continue;
      const pezzo = r.slice(i, i + n);
      o.condizioni.push({ frasi: ruoli.flatMap((x) => x.titoli), vicini: ruoli.flatMap((x) => x.vicini), parole: pezzo, ruolo: true, competenza: COMPETENZA.has([...pezzo].sort().join(' ')) }); o.ruoli.push(...ruoli); preso = n; break;
    }
    if (!preso) { if (!RUMORE.has(w[i])) o.condizioni.push({ frasi: [], vicini: [], parole: [r[i]] }); preso = 1; }  // "cerco lavoro" non restringe niente
    i += preso;
  }
  return o;
}

const ha = (insieme, w) => {
  if (w.endsWith('*')) { const p = w.slice(0, -1); for (const x of insieme) if (x.startsWith(p) || p.startsWith(x) && x.length > 3) return true; return false; }
  if (insieme.has(w)) return true;
  const g = GRUPPO.get(w); if (g) for (const x of g) if (insieme.has(x)) return true;
  return false;
};
const haEsatta = (insieme, w) => insieme.has(w);
// La frase sta nel titolo? 2 = parole attaccate, in qualunque ordine ("Engineer, Mechanical"); 1 = nell'ordine giusto con una sola parola in mezzo ("Project Risk Manager"); 0 = no.
// "Contract … Manager" lontane, o "Manager, Construction Project", non sono un "contract manager" né un "project manager".
export function vicinanza(parole, f, uguale = nessunSinonimo) {
  const n = f.length;
  if (n === 1) { for (const x of parole) if (uguale(x, f[0])) return 2; return 0; }
  // quasi sempre manca una parola: lo si vede subito, senza provare tutte le posizioni
  for (const w of f) { let c = false; for (const x of parole) if (uguale(x, w)) { c = true; break; } if (!c) return 0; }
  for (let i = 0; i + n <= parole.length; i++) {
    let tutte = true;
    for (const w of f) { let c = false; for (let j = i; j < i + n; j++) if (uguale(parole[j], w)) { c = true; break; } if (!c) { tutte = false; break; } }
    if (tutte) return 2;
  }
  for (let i = 0; i + n < parole.length; i++) {
    let k = 0; for (let j = i; j <= i + n && k < n; j++) if (uguale(parole[j], f[k])) k++;
    if (k === n) return 1;
  }
  return 0;
}
const nessunSinonimo = (x, w) => x === w;
// la stessa regola di ha(), per una parola sola
const conSinonimi = (x, w) => { if (x === w) return true; if (w.endsWith('*')) { const p = w.slice(0, -1); return x.startsWith(p) || (x.length > 3 && p.startsWith(x)); } return Boolean(GRUPPO.get(w)?.has(x)); };
export const fraseNelTitolo = (parole, f) => vicinanza(parole, f) > 0;
// quanto un annuncio risponde alla ricerca. Nel titolo: 0 = le parole scritte da chi cerca, 1 = un altro nome dello stesso ruolo, 2 = un ruolo molto vicino.
// Fuori dal titolo: 3 = nome dell'azienda, 4 = competenze o benefit, 5 = solo il settore. -1 = no
export const FUORI_TITOLO = 3;
export function livello(i, o) {
  let peggio = 0;
  for (const c of o.condizioni) {
    let l = -1; const p = c.parole; const v = vicinanza(i.parole, p, c.ruolo ? nessunSinonimo : conSinonimi);
    if (v === 2) l = 0;
    else if (v || c.frasi.some((f) => fraseNelTitolo(i.parole, f))) l = 1;
    else if (c.vicini.some((f) => fraseNelTitolo(i.parole, f))) l = 2;
    else if (p.every((w) => haEsatta(i.azienda, w) || (w.endsWith('*') && ha(i.azienda, w)) || haEsatta(i.titolo, w))) l = 3;
    else if ((!c.ruolo || c.competenza) && p.every((w) => ha(i.titolo, w) || ha(i.altro, w))) l = 4;
    else if (!c.ruolo && p.every((w) => ha(i.area, w))) l = 5;
    if (l < 0) return -1;
    peggio = Math.max(peggio, l);
  }
  return peggio;
}
// livello di ogni annuncio della lista. Il settore da solo conta se non c'è altro; per un ruolo, le competenze contano solo se nessun titolo va bene
const LIVELLI = new WeakMap();
export function cerca(lista, o, R) {
  const m = new Map(); let meglio = 9;
  // il livello di un annuncio dipende solo dalla ricerca, non dai filtri: si calcola una volta e si riusa per conteggi, stage e suggerimenti
  let noti = LIVELLI.get(o.condizioni); if (!noti) LIVELLI.set(o.condizioni, noti = new Map());
  for (const a of lista) { let l = noti.get(a); if (l === undefined) noti.set(a, l = o.condizioni.length ? livello(R.indice.get(a), o) : 0); if (l >= 0) { m.set(a, l); if (l < meglio) meglio = l; } }
  const soloRuoli = o.condizioni.length && o.condizioni.every((c) => c.ruolo);
  for (const [a, l] of m) if ((l === 5 && meglio < 5) || (l === 4 && soloRuoli && meglio < FUORI_TITOLO)) m.delete(a);
  return m;
}
// una parola che nessun annuncio contiene non deve azzerare una ricerca che senza di lei trova qualcosa: la si toglie e lo si dice
export function senzaIgnote(o) {
  const via = new Set(o.ignote.map(radice)); const condizioni = o.condizioni.filter((c) => c.ruolo || !c.parole.every((w) => via.has(w)));
  return condizioni.length && condizioni.length < o.condizioni.length ? { ...o, condizioni } : null;
}
// ruoli vicini a quello cercato, con almeno un annuncio nella lista
export function ruoliSimili(lista, o, R, quanti = 4) {
  const aree = new Set(o.ruoli.map((r) => r.area).filter(Boolean)); const gia = new Set(o.ruoli.map((r) => r.nome));
  return RUOLI_PRONTI.filter((r) => aree.has(r.area) && !gia.has(r.nome))
    .map((r) => ({ nome: r.nome, n: lista.filter((a) => r.titoli.some((f) => fraseNelTitolo(R.indice.get(a).parole, f))).length }))
    .filter((r) => r.n).sort((x, y) => y.n - x.n).slice(0, quanti);
}
