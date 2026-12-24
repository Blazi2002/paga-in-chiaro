// Rete "educata": tutte le letture passano da qui.
// - ci presentiamo sempre con lo stesso User-Agent dichiarato;
// - al massimo una richiesta al secondo per dominio base e per piattaforma condivisa (scripts/piattaforme.mjs): le 50 aziende su Teamtailor
//   stanno in una fila sola, robots.txt compresi, mai due richieste insieme (Christian, 23/12, 22:54);
// - un 429 o un blocco su un indirizzo ferma tutta la piattaforma fino al giro dopo;
// - se il robots.txt chiede una pausa più lunga (Crawl-delay, nel gruppo che vale per noi) la rispettiamo (21/12);
// - rispettiamo robots.txt (gruppo PagaInChiaroBot o, se manca, il gruppo *);
// - 403 o una pagina di verifica anti-bot: il dominio è "bloccato" per tutto il giro e non insistiamo;
// - 429 (troppe richieste): rispettiamo Retry-After, dimezziamo il ritmo su quel dominio e la fonte non si riprova
//   nello stesso giro; al secondo 429 il dominio si ferma fino al giro dopo (regola di Christian del 18/12);
// - errori di rete o 5xx: riproviamo con attese crescenti (backoff), al massimo 2 volte.

import { AsyncLocalStorage } from 'node:async_hooks';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { dominioBase, ereditaFila, filaDi, piattaformaDi } from './piattaforme.mjs';
import { DI_FILA, giudica, statoNuovo } from './attese.mjs';
import { delGruppoEscluso } from '../src/gruppo-escluso.js';
export { dominioBase };

// Quale fonte sta leggendo: serve a sapere chi è stato bloccato o fermato da robots.txt
export const contesto = new AsyncLocalStorage();
// Mai chiavi nei file o nei messaggi: dagli indirizzi togliamo i parametri che possono contenere segreti
export function senzaSegreti(testo) {
  return String(testo).replace(/([?&](?:app_id|app_key|api_key|apikey|key|token|access_token|secret|password)=)[^&\s"']*/gi, '$1***').replace(/(jooble\.org\/api\/)[^/?\s"']+/gi, '$1***');
}
const segna = (chiave, valore) => { const c = contesto.getStore(); if (c && !c[chiave]) c[chiave] = senzaSegreti(valore); };

export const UA = 'PagaInChiaroBot/1.0 (+https://pagainchiaro.it/; contatto: pagainchiaro.contatti@gmail.com)';
const INTERVALLO = Number(process.env.RETE_INTERVALLO_MS || 1000);
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

export class Bloccata extends Error {
  constructor(host, motivo) { super(`bloccata: ${host} (${senzaSegreti(motivo)})`); this.host = host; this.motivo = motivo; this.bloccata = true; }
}
export class Rallentata extends Error {
  constructor(host, attesaMs) { super(`rallentata: ${host} (HTTP 429, Retry-After ${Math.round(attesaMs / 1000)} s)`); this.host = host; this.attesaMs = attesaMs; this.rallentata = true; }
}
export class VietataRobots extends Error {
  constructor(url) { super(`robots.txt vieta ${senzaSegreti(url)}`); this.url = senzaSegreti(url); this.robots = true; }
}

// Un sito che non risponde o risponde male di fila: ci si ferma, ma la fonte non è "bloccata" (il registro non cambia)
export class Ferma extends Error {
  constructor(host, motivo) { super(`ferma: ${host} (${motivo})`); this.host = host; this.motivo = motivo; this.ferma = true; }
}

// Chi è escluso (src/gruppo-escluso.js) non si apre mai, nemmeno il suo robots.txt: vale per ogni programma, perché tutti passano da qui (24/12)
export class Esclusa extends Error {
  constructor() { super('esclusa: indirizzo di chi è fuori dal progetto, non si apre'); this.esclusa = true; }
}
const decodificato = (url) => { try { return decodeURIComponent(url); } catch { return String(url); } };
export function nonEscluso(url, controllo = delGruppoEscluso) { const u = new URL(url); if (controllo(u.host, decodificato(u.pathname + u.search))) throw new Esclusa(); }

export const BLOCCHI = new Map(); // host -> motivo
// piattaforme spente per intero (sources/regole.json): bloccate da subito, prima di qualsiasi richiesta
for (const [h, m] of Object.entries(JSON.parse(readFileSync(new URL('../sources/regole.json', import.meta.url), 'utf8')).piattaformeSpente?.host || {})) BLOCCHI.set(h, m);
// I blocchi valgono per tutta la notte, non per il singolo programma: il giro ne lancia diversi uno dopo l'altro (23/12, 21:23)
const oggiRoma = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const FILE_FERMI = process.env.RETE_FERMI || 'data-cache/fermi.json';
export function caricaFermi(file = FILE_FERMI) {
  try { const f = JSON.parse(readFileSync(file, 'utf8')); if (f.data !== oggiRoma()) return 0; for (const [h, m] of Object.entries(f.host)) if (!BLOCCHI.has(h)) BLOCCHI.set(h, m); return Object.keys(f.host).length; } catch { return 0; }
}
export function ricordaFermo(host, motivo, file = FILE_FERMI) {
  if (file === 'data-cache/fermi.json' && !existsSync('data-cache')) return;
  let f = null; try { f = JSON.parse(readFileSync(file, 'utf8')); } catch { /* primo blocco di oggi */ }
  if (f?.data !== oggiRoma()) f = { data: oggiRoma(), host: {} };
  f.host[host] = motivo; writeFileSync(file, JSON.stringify(f, null, 1));
}
if (!process.env.NODE_TEST_CONTEXT) caricaFermi();
// Un 429 o un blocco su un indirizzo ferma tutta la fila (piattaforma o dominio base) fino al giro dopo: gli altri indirizzi stanno sugli
// stessi server. Nel registro cambia solo la fonte che ha ricevuto il blocco: le altre saltano una notte.
export const PIATTAFORME_FERME = new Map(); // fila -> motivo
export const RITMO = new Map(); // fila -> { richieste, blocchi, rallentamenti, prima, ultima, minimo }: finisce in data/ritmo.json
const conta = (fila) => { let x = RITMO.get(fila); if (!x) RITMO.set(fila, x = { richieste: 0, blocchi: [], rallentamenti: [], indirizzi: new Set(), minimo: null, avvio: 0 }); return x; };
function fermaFila(host, motivo) {
  const f = filaDi(host); if (!PIATTAFORME_FERME.has(f)) { PIATTAFORME_FERME.set(f, `${motivo} su ${host}`); console.warn(`⛔ ${f}: ${motivo} su ${host}. Fila ferma fino al prossimo giro.`); }
}
for (const h of BLOCCHI.keys()) PIATTAFORME_FERME.set(filaDi(h), `${BLOCCHI.get(h)} su ${h}`); // spente a mano o già ferme stanotte
// Il punto unico in cui un blocco viene registrato
export function blocca(host, motivo, dettaglio = '') {
  if (!BLOCCHI.has(host)) { ricordaFermo(host, motivo); conta(filaDi(host)).blocchi.push(`${host}: ${motivo}${dettaglio ? ` ${dettaglio}` : ''}`); }
  BLOCCHI.set(host, motivo); segna('bloccata', `${host}: ${motivo}${dettaglio ? ` ${dettaglio}` : ''}`); fermaFila(host, motivo);
  return new Bloccata(host, motivo);
}
// 3 pagine di fila senza titolo e testo dell'annuncio (scripts/attese.mjs): la piattaforma si ferma per tutto il giro, anche se la pagina di blocco
// non l'abbiamo mai vista. Il registro non cambia: può essere un sito rifatto, si guarda la mattina. Il conto è della singola fonte su quell'indirizzo.
const senzaFonte = new Map(); export const INATTESE = new Map(); // fila -> motivo
export function pagina(p) {
  const host = new URL(p.url).host; const c = contesto.getStore(); const per = c ? (c.attese ||= new Map()) : senzaFonte;
  if (!per.has(host)) per.set(host, statoNuovo()); const stato = per.get(host); const esito = giudica(stato, p);
  if (esito === 'inattesa' && stato.n >= DI_FILA) {
    const motivo = `${DI_FILA} pagine di fila senza titolo e testo dell'annuncio`; ricordaFermo(host, motivo); conta(filaDi(host)).blocchi.push(`${host}: ${motivo}`);
    INATTESE.set(filaDi(host), motivo); segna('ferma', `${host}: ${motivo}`); fermaFila(host, motivo);
  }
  return { esito, ferma: PIATTAFORME_FERME.has(filaDi(host)), dubbi: [...stato.dubbi] };
}
// Cinque risposte negative di fila (sito muto, 401, 5xx, pagine vuote): ci si ferma per 20 minuti, così la riprova di fine letture resta possibile
const NEGATIVE_MAX = 5; const FERMO_MS = 20 * 60 * 1000;
const negative = new Map(); // host -> { n, motivo, fino }
function negativa(host, motivo) { const x = negative.get(host) || { n: 0, fino: 0 }; x.n++; x.motivo = motivo; if (x.n >= NEGATIVE_MAX) x.fino = Date.now() + FERMO_MS; negative.set(host, x); }
const positiva = (host) => negative.delete(host);
// Si può chiedere ancora a questo host? Si controlla all'inizio e di nuovo quando arriva il proprio turno in coda:
// le richieste già in fila quando scatta il blocco non devono partire
function fermati(host) {
  if (BLOCCHI.has(host)) { segna('bloccata', `${host}: ${BLOCCHI.get(host)}`); throw new Bloccata(host, BLOCCHI.get(host)); }
  if ((RALLENTATI.get(host) || 0) >= 2) { segna('rallentata', `${host}: fermo fino al prossimo giro (429)`); throw new Rallentata(host, 0); }
  const f = filaDi(host); if (PIATTAFORME_FERME.has(f)) throw new Ferma(host, PIATTAFORME_FERME.get(f));
  const x = negative.get(host); if (x?.fino) { if (x.fino > Date.now()) throw new Ferma(host, `${x.n} risposte negative di fila: ${x.motivo}`); negative.delete(host); }
}
export const RINVII_VIETATI = new Map(); // indirizzo chiesto -> arrivo vietato da robots.txt
export const ROBOTS = new Map(); // host -> { testo, regole }
const code = new Map(); // host -> promessa dell'ultima richiesta
const ultima = new Map(); // host -> istante dell'ultima richiesta
export const INTERVALLI = new Map(); // host -> ms tra due richieste (se diverso da quello di base)
export const RALLENTATI = new Map(); // host -> quanti 429 in questo giro
const pausaFino = new Map(); // host -> istante prima del quale non si chiede niente (Retry-After)
export const impostaIntervallo = (host, ms) => INTERVALLI.set(host, Math.max(INTERVALLO, ms));
// ritmo deciso da noi o imposto da un 429: vale per tutta la fila. Un Crawl-delay nel robots.txt di un'azienda vale solo per il suo indirizzo
const RITMO_FILA = new Map(); // fila -> ms tra due richieste
export const impostaRitmo = (host, ms) => { impostaIntervallo(host, ms); const f = filaDi(host); RITMO_FILA.set(f, Math.max(RITMO_FILA.get(f) || 0, INTERVALLO, ms)); };
export const intervalloFila = (host) => RITMO_FILA.get(filaDi(host)) ?? INTERVALLO;
export const intervalloDi = (host) => INTERVALLI.get(host) ?? INTERVALLO;
// Retry-After: secondi o data HTTP; se manca, 60 secondi
export function attesaRetryAfter(valore, adesso = Date.now()) {
  if (valore == null || valore === '') return 60000;
  if (/^\d+$/.test(String(valore).trim())) return Number(valore) * 1000;
  const t = Date.parse(valore);
  return Number.isNaN(t) ? 60000 : Math.max(0, t - adesso);
}
const ATTESA_MAX = 15 * 60 * 1000;

const PROTEZIONE = /_Incapsula_Resource|cf-chl|challenge-platform|cf_chl_opt|Just a moment\.\.\.|Attention Required! \| Cloudflare|captcha-delivery|datadome|px-captcha|perimeterx|_pxhd|akamai.{0,40}(?:bot|challenge)|<title>Access Denied<\/title>/i;
// CAPTCHA scritto nella pagina con codice 200, al posto dell'annuncio (Allibo, notte del 24/12: 300 pagine lette così senza accorgersene).
// La frase italiana basta da sola; quelle generiche in inglese solo se la pagina è quasi vuota (un modulo di candidatura può averle in fondo).
const CAPTCHA = /verificare che (?:tu |lei )?non sia(?:te)? un robot/i;
const CAPTCHA_EN = /verify (?:that )?you(?:['’]re| are) (?:not a robot|(?:a )?human)|are you a robot\?|checking if the site connection is secure/i;
const visibile = (h) => h.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/&nbsp;|\s+/g, ' ').trim();
export function sembraProtezione(testo) {
  const h = String(testo); if (PROTEZIONE.test(h.slice(0, 8000))) return true;
  if (!CAPTCHA.test(h) && !CAPTCHA_EN.test(h)) return false;
  const v = visibile(h); return CAPTCHA.test(v) || (v.length < 2500 && CAPTCHA_EN.test(v));
}

// --- robots.txt
export function regoleRobots(testo) {
  const gruppi = [];
  let corrente = null;
  let ultimoUa = false;
  for (const grezza of String(testo || '').split(/\r?\n/)) {
    const riga = grezza.replace(/#.*$/, '').trim();
    const m = riga.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const chiave = m[1].toLowerCase();
    const valore = m[2].trim();
    if (chiave === 'user-agent') {
      if (!ultimoUa || !corrente) { corrente = { ua: [], regole: [] }; gruppi.push(corrente); }
      corrente.ua.push(valore.toLowerCase());
      ultimoUa = true;
    } else if ((chiave === 'allow' || chiave === 'disallow') && corrente) {
      ultimoUa = false;
      if (chiave === 'disallow' && !valore) continue;
      corrente.regole.push({ permesso: chiave === 'allow', percorso: valore });
    } else {
      ultimoUa = false;
    }
  }
  const nostro = gruppi.filter((g) => g.ua.some((u) => u !== '*' && 'pagainchiarobot'.includes(u.replace(/\/.*$/, ''))));
  const scelti = nostro.length ? nostro : gruppi.filter((g) => g.ua.includes('*'));
  return scelti.flatMap((g) => g.regole);
}

// Crawl-delay in millisecondi, dal gruppo che vale per noi (PagaInChiaroBot o, se manca, *); 0 se non c'è
export function pausaRobots(testo) {
  const gruppi = []; let corrente = null; let ultimoUa = false;
  for (const grezza of String(testo || '').split(/\r?\n/)) {
    const m = grezza.replace(/#.*$/, '').trim().match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const chiave = m[1].toLowerCase(); const valore = m[2].trim();
    if (chiave === 'user-agent') {
      if (!ultimoUa || !corrente) { corrente = { ua: [], pausa: 0 }; gruppi.push(corrente); }
      corrente.ua.push(valore.toLowerCase()); ultimoUa = true;
    } else {
      ultimoUa = false;
      if (chiave === 'crawl-delay' && corrente && Number(valore) > 0) corrente.pausa = Math.max(corrente.pausa, Number(valore) * 1000);
    }
  }
  const nostro = gruppi.filter((g) => g.ua.some((u) => u !== '*' && 'pagainchiarobot'.includes(u.replace(/\/.*$/, ''))));
  const scelti = nostro.length ? nostro : gruppi.filter((g) => g.ua.includes('*'));
  return scelti.reduce((t, g) => Math.max(t, g.pausa), 0);
}

function corrisponde(percorso, regola) {
  const esc = regola.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  const re = new RegExp('^' + (esc.endsWith('\\$') ? esc.slice(0, -2) + '$' : esc));
  return re.test(percorso);
}

export function consentito(regole, url) {
  const u = new URL(url);
  const percorso = decodeURIComponent(u.pathname) + u.search;
  let migliore = null;
  for (const r of regole) {
    if (!corrisponde(percorso, r.percorso)) continue;
    const lung = r.percorso.replace(/\*/g, '').length;
    if (!migliore || lung > migliore.lung || (lung === migliore.lung && r.permesso)) migliore = { lung, permesso: r.permesso };
  }
  return migliore ? migliore.permesso : true;
}

async function caricaRobots(host, protocollo) {
  if (ROBOTS.has(host)) return ROBOTS.get(host);
  const promessa = (async () => {
    for (let prova = 0; prova < 2; prova++) try {
      if (prova) await pausa(Number(process.env.ROBOTS_RIPROVA_MS ?? 3000));
      const res = await inCoda(host, () => fetch(`${protocollo}//${host}/robots.txt`, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(15000) }));
      // 429 sul robots.txt (Workday, 21/12): non sappiamo cosa permette, quindi per questo giro niente; prima valeva come "nessun robots"
      if (res.status === 429) { segna429(host, attesaRetryAfter(res.headers?.get?.('retry-after'))); return { testo: '', regole: [{ permesso: false, percorso: '/' }], stato: 429 }; }
      // verifica anti-bot già sul robots.txt: il sito non ci vuole, non si legge niente
      const segno = await verificaAntibot(res); if (segno) blocca(host, 'verifica anti-bot', `(robots.txt: ${segno})`);
      if (segno) return { testo: '', regole: [{ permesso: false, percorso: '/' }], stato: 'protezione' };
      if (res.status >= 400 && res.status < 500) return { testo: '', regole: [], stato: res.status }; // nessun robots: tutto permesso
      if (!res.ok) return { testo: '', regole: [{ permesso: false, percorso: '/' }], stato: res.status }; // robots irraggiungibile (5xx): per prudenza niente
      const testo = await res.text();
      if (sembraProtezione(testo)) blocca(host, 'verifica anti-bot', '(robots.txt)');
      if (sembraProtezione(testo)) return { testo: '', regole: [{ permesso: false, percorso: '/' }], stato: 'protezione' };
      const pausaMs = pausaRobots(testo);
      if (pausaMs > intervalloDi(host)) impostaIntervallo(host, pausaMs);
      return { testo, regole: regoleRobots(testo), stato: 200, pausaMs };
    } catch (e) {
      if (e.bloccata || e.rallentata || e.ferma) { ROBOTS.delete(host); return { testo: '', regole: [{ permesso: false, percorso: '/' }], stato: 'ferma' }; }
      // robots.txt che non risponde: non sappiamo cosa permette, quindi non si legge niente (23/12; prima valeva come "tutto permesso")
      if (prova) return { testo: '', regole: [{ permesso: false, percorso: '/' }], stato: 'errore', errore: dettaglioErrore(e) };
    }
  })();
  ROBOTS.set(host, promessa);
  return promessa;
}

export async function robotsConsente(url) {
  nonEscluso(url);
  const u = new URL(url);
  const r = await caricaRobots(u.host, u.protocol);
  return consentito(r.regole, url);
}

// --- coda per dominio
async function turno(chiave, aspettaFino, lavoro) {
  const prima = code.get(chiave) || Promise.resolve();
  let libera;
  const mia = new Promise((r) => { libera = r; });
  code.set(chiave, prima.then(() => mia));
  await prima;
  try {
    for (let attesa; (attesa = aspettaFino() - Date.now()) > 0;) await pausa(attesa); // il timer può scattare un millisecondo prima
    return await lavoro();
  } finally {
    ultima.set(chiave, Date.now());
    libera();
  }
}
// Prima la fila dell'indirizzo (con il suo Crawl-delay, che così non tiene ferme le altre aziende), poi quella della piattaforma
function inCoda(host, lavoro) {
  const fila = filaDi(host); const k = `fila:${fila}`;
  return turno(host, () => Math.max((ultima.get(host) || 0) + intervalloDi(host), pausaFino.get(host) || 0),
    () => turno(k, () => (ultima.get(k) || 0) + intervalloFila(host), () => {
      fermati(host); const x = conta(fila); const ora = Date.now(); if (x.avvio) x.minimo = Math.min(x.minimo ?? Infinity, ora - x.avvio); x.avvio = ora; x.richieste++; x.indirizzi.add(host);
      return lavoro();
    }));
}
export const riassuntoRitmo = () => Object.fromEntries([...RITMO].sort((a, b) => b[1].richieste - a[1].richieste).map(([f, x]) => [f, { richieste: x.richieste, indirizzi: x.indirizzi.size, minimoMs: x.minimo, ...(x.blocchi.length ? { blocchi: x.blocchi } : {}), ...(x.rallentamenti.length ? { rallentamenti: x.rallentamenti } : {}) }]));

// Verifica anti-bot senza 403, riconosciuta in ogni risposta e non solo da chi legge il testo: intestazioni di AWS, Cloudflare e DataDome,
// 202 vuoto (nCore, 23/12), pagina di verifica con qualsiasi codice (anche 503, che altrimenti si riprovava)
export async function verificaAntibot(res, aMano = true) {
  const h = (k) => res.headers?.get?.(k); const waf = h('x-amzn-waf-action'); if (waf) return waf;
  if (/challenge/i.test(h('cf-mitigated') || '')) return 'cf-mitigated';
  const copia = async () => { try { return await res.clone().text(); } catch { return null; } };
  if (res.status === 202 && aMano && typeof res.clone === 'function') { const t = await copia(); if (t !== null && !t.trim()) return 'HTTP 202 vuoto'; }
  if (typeof res.clone === 'function' && (/html/i.test(h('content-type') || '') || res.status === 503)) { const t = await copia(); if (t && sembraProtezione(t)) return 'pagina di verifica'; }
  return null;
}

// Guarda la risposta mentre la fila è ancora ferma: se si aspettasse dopo, la richiesta successiva sarebbe già partita
function segna429(host, ms) {
  RALLENTATI.set(host, (RALLENTATI.get(host) || 0) + 1);
  impostaRitmo(host, Math.max(intervalloDi(host), intervalloFila(host)) * 2);
  conta(filaDi(host)).rallentamenti.push(`${host}: HTTP 429, Retry-After ${Math.round(ms / 1000)} s`);
  // una piattaforma condivisa si ferma al primo 429; il sito di un'azienda sola al secondo, o se chiede un'attesa troppo lunga
  if (piattaformaDi(host) || ms > ATTESA_MAX) { RALLENTATI.set(host, 2); fermaFila(host, 'HTTP 429'); }
  else { if (RALLENTATI.get(host) >= 2) fermaFila(host, 'due HTTP 429'); pausaFino.set(host, Date.now() + ms); }
  segna('rallentata', `${host}: HTTP 429`);
}
async function controllaRisposta(res, host, aMano) {
  if (res.status === 429) {
    const ms = attesaRetryAfter(res.headers.get('retry-after'));
    segna429(host, ms);
    throw new Rallentata(host, ms);
  }
  if (res.status === 403) {
    throw blocca(host, `HTTP ${res.status}`);
  }
  // Verifica anti-bot senza 403: intestazione x-amzn-waf-action, oppure una pagina vuota con codice 202 (nCore, 23/12: dalla settima pagina;
  // non lo riconoscevamo e abbiamo continuato a chiedere). Vale come un blocco: ci si ferma.
  const segno = await verificaAntibot(res, aMano);
  if (segno) { await res.body?.cancel?.().catch(() => {}); throw blocca(host, 'verifica anti-bot', `(${segno})`); }
  return res;
}

// Richiesta educata. opzioni: { metodo, corpo, intestazioni, ms, accetta, rispettaRobots (default true), tentativi }
export async function richiesta(url, opzioni = {}) {
  nonEscluso(url);
  const u = new URL(url);
  const host = u.host;
  fermati(host);
  if (opzioni.rispettaRobots !== false && !(await robotsConsente(url))) {
    fermati(host); // la fila si è fermata mentre si aspettava il robots.txt
    const r = await ROBOTS.get(host);
    if (r?.stato === 'errore') throw new Error(`robots.txt non raggiungibile: ${r.errore}`);
    segna('robots', url); throw new VietataRobots(url);
  }
  const aMano = (opzioni.metodo || 'GET') === 'GET' && opzioni.rispettaRobots !== false;
  const tentativi = opzioni.tentativi ?? 2;
  for (let t = 0; ; t++) {
    let res;
    try {
      res = await inCoda(host, async () => { return controllaRisposta(await fetch(url, {
        method: opzioni.metodo || 'GET',
        body: opzioni.corpo,
        redirect: aMano ? 'manual' : 'follow',
        headers: { 'User-Agent': UA, Accept: opzioni.accetta || '*/*', 'Accept-Language': 'it-IT,it;q=0.9,en;q=0.7', ...(opzioni.intestazioni || {}) },
        signal: AbortSignal.timeout(opzioni.ms || 25000),
      }), host, aMano); });
    } catch (e) {
      if (e.bloccata || e.rallentata || e.ferma) throw e;
      if (t >= tentativi) negativa(host, dettaglioErrore(e).slice(0, 80));
      if (t < tentativi) { await pausa(2000 * 2 ** t); continue; }
      throw e;
    }
    if (res.status >= 500 && t < tentativi) { await pausa(2000 * 2 ** t); continue; }
    if (res.status >= 500 || res.status === 401 || res.status === 451) negativa(host, `HTTP ${res.status}`); else positiva(host);
    // Rinvio (21/12): la pagina d'arrivo passa dagli stessi controlli della prima (robots.txt, blocchi, ritmo).
    // Prima il rinvio si seguiva da solo e poteva finire su un percorso vietato (pagine di accesso di Intervieweb).
    const arrivo = aMano && [301, 302, 303, 307, 308].includes(res.status) && res.headers.get('location');
    if (arrivo) {
      const passi = (opzioni.passi || 0) + 1;
      if (passi > 10) throw new Error(`troppi rinvii: ${senzaSegreti(url)}`);
      await res.body?.cancel().catch(() => {});
      const dopo = new URL(arrivo, url).href; ereditaFila(host, new URL(dopo).host);
      if (!(await robotsConsente(dopo))) { RINVII_VIETATI.set(url, dopo); segna('robots', dopo); throw new VietataRobots(dopo); }
      return richiesta(dopo, { ...opzioni, passi });
    }
    return res;
  }
}

// Prova dei lettori: copia della pagina letta, per la verifica a mano (SALVA_PAGINE = cartella nel repository privato)
function salvaPagina(url, testo) {
  mkdirSync(process.env.SALVA_PAGINE, { recursive: true });
  writeFileSync(join(process.env.SALVA_PAGINE, `${url.replace(/^https?:\/\//, '').replace(/[^a-z0-9.-]+/gi, '_').slice(0, 150)}.html`), `<!-- ${url} -->\n${testo.slice(0, 800000)}`);
}

// Testo della risposta, con controllo della pagina di verifica anti-bot
export async function leggiTesto(url, opzioni = {}) {
  const res = await richiesta(url, opzioni);
  const testo = await res.text();
  if (sembraProtezione(testo)) {
    throw blocca(new URL(url).host, 'verifica anti-bot', '(pagina di verifica)');
  }
  if (!res.ok) throw new Error(`HTTP ${res.status} su ${senzaSegreti(url)}`);
  if (process.env.SALVA_PAGINE) salvaPagina(url, testo);
  return testo;
}

// "fetch failed" da solo non dice niente: aggiungiamo la causa di rete (codice e messaggio, anche annidati)
// es. "fetch failed — UND_ERR_CONNECT_TIMEOUT: Connect Timeout Error (www.ferrero.com:443)"
export function dettaglioErrore(e) {
  const cause = [];
  for (let c = e?.cause, i = 0; c && i < 3; c = c.cause, i++) cause.push([c.code, c.message].filter(Boolean).join(': '));
  return [e?.message || String(e), ...cause.filter(Boolean)].join(' — ').slice(0, 300);
}

