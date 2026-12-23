// Rete "educata": tutte le letture passano da qui.
// - ci presentiamo sempre con lo stesso User-Agent dichiarato;
// - al massimo una richiesta al secondo per dominio, mai due insieme sullo stesso dominio;
// - se il robots.txt chiede una pausa più lunga (Crawl-delay, nel gruppo che vale per noi) la rispettiamo (21/12);
// - rispettiamo robots.txt (gruppo PagaInChiaroBot o, se manca, il gruppo *);
// - 403 o una pagina di verifica anti-bot: il dominio è "bloccato" per tutto il giro e non insistiamo;
// - 429 (troppe richieste): rispettiamo Retry-After, dimezziamo il ritmo su quel dominio e la fonte non si riprova
//   nello stesso giro; al secondo 429 il dominio si ferma fino al giro dopo (regola di Christian del 18/12);
// - errori di rete o 5xx: riproviamo con attese crescenti (backoff), al massimo 2 volte.

import { AsyncLocalStorage } from 'node:async_hooks';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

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

export const BLOCCHI = new Map(); // host -> motivo
// piattaforme spente per intero (sources/regole.json): bloccate da subito, prima di qualsiasi richiesta
for (const [h, m] of Object.entries(JSON.parse(readFileSync(new URL('../sources/regole.json', import.meta.url), 'utf8')).piattaformeSpente?.host || {})) BLOCCHI.set(h, m);
export const RINVII_VIETATI = new Map(); // indirizzo chiesto -> arrivo vietato da robots.txt
export const ROBOTS = new Map(); // host -> { testo, regole }
const code = new Map(); // host -> promessa dell'ultima richiesta
const ultima = new Map(); // host -> istante dell'ultima richiesta
export const INTERVALLI = new Map(); // host -> ms tra due richieste (se diverso da quello di base)
export const RALLENTATI = new Map(); // host -> quanti 429 in questo giro
const pausaFino = new Map(); // host -> istante prima del quale non si chiede niente (Retry-After)
export const impostaIntervallo = (host, ms) => INTERVALLI.set(host, Math.max(INTERVALLO, ms));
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
export const sembraProtezione = (testo) => PROTEZIONE.test(String(testo).slice(0, 8000));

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
      const res = await fetch(`${protocollo}//${host}/robots.txt`, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(15000) });
      // 429 sul robots.txt (Workday, 21/12): non sappiamo cosa permette, quindi per questo giro niente; prima valeva come "nessun robots"
      if (res.status === 429) return { testo: '', regole: [{ permesso: false, percorso: '/' }], stato: 429 };
      if (res.status >= 400 && res.status < 500) return { testo: '', regole: [], stato: res.status }; // nessun robots: tutto permesso
      if (!res.ok) return { testo: '', regole: [{ permesso: false, percorso: '/' }], stato: res.status }; // robots irraggiungibile (5xx): per prudenza niente
      const testo = await res.text();
      if (sembraProtezione(testo)) return { testo: '', regole: [{ permesso: false, percorso: '/' }], stato: 'protezione' };
      const pausaMs = pausaRobots(testo);
      if (pausaMs > intervalloDi(host)) impostaIntervallo(host, pausaMs);
      return { testo, regole: regoleRobots(testo), stato: 200, pausaMs };
    } catch (e) {
      // robots.txt che non risponde: non sappiamo cosa permette, quindi non si legge niente (23/12; prima valeva come "tutto permesso")
      if (prova) return { testo: '', regole: [{ permesso: false, percorso: '/' }], stato: 'errore', errore: dettaglioErrore(e) };
    }
  })();
  ROBOTS.set(host, promessa);
  return promessa;
}

export async function robotsConsente(url) {
  const u = new URL(url);
  const r = await caricaRobots(u.host, u.protocol);
  return consentito(r.regole, url);
}

// --- coda per dominio
async function inCoda(host, lavoro) {
  const prima = code.get(host) || Promise.resolve();
  let libera;
  const mia = new Promise((r) => { libera = r; });
  code.set(host, prima.then(() => mia));
  await prima;
  try {
    const attesa = Math.max((ultima.get(host) || 0) + intervalloDi(host), pausaFino.get(host) || 0) - Date.now();
    if (attesa > 0) await pausa(attesa);
    return await lavoro();
  } finally {
    ultima.set(host, Date.now());
    libera();
  }
}

// Richiesta educata. opzioni: { metodo, corpo, intestazioni, ms, accetta, rispettaRobots (default true), tentativi }
export async function richiesta(url, opzioni = {}) {
  const u = new URL(url);
  const host = u.host;
  if (BLOCCHI.has(host)) { segna('bloccata', `${host}: ${BLOCCHI.get(host)}`); throw new Bloccata(host, BLOCCHI.get(host)); }
  if ((RALLENTATI.get(host) || 0) >= 2) { segna('rallentata', `${host}: fermo fino al prossimo giro (due 429)`); throw new Rallentata(host, 0); }
  if (opzioni.rispettaRobots !== false && !(await robotsConsente(url))) {
    const r = await ROBOTS.get(host);
    if (r?.stato === 'errore') throw new Error(`robots.txt non raggiungibile: ${r.errore}`);
    segna('robots', url); throw new VietataRobots(url);
  }
  const aMano = (opzioni.metodo || 'GET') === 'GET' && opzioni.rispettaRobots !== false;
  const tentativi = opzioni.tentativi ?? 2;
  for (let t = 0; ; t++) {
    let res;
    try {
      res = await inCoda(host, () => fetch(url, {
        method: opzioni.metodo || 'GET',
        body: opzioni.corpo,
        redirect: aMano ? 'manual' : 'follow',
        headers: { 'User-Agent': UA, Accept: opzioni.accetta || '*/*', 'Accept-Language': 'it-IT,it;q=0.9,en;q=0.7', ...(opzioni.intestazioni || {}) },
        signal: AbortSignal.timeout(opzioni.ms || 25000),
      }));
    } catch (e) {
      if (t < tentativi) { await pausa(2000 * 2 ** t); continue; }
      throw e;
    }
    if (res.status === 429) {
      const ms = attesaRetryAfter(res.headers.get('retry-after'));
      RALLENTATI.set(host, (RALLENTATI.get(host) || 0) + 1);
      impostaIntervallo(host, intervalloDi(host) * 2);
      // un Retry-After troppo lungo vale come "fermati per stanotte"
      if (ms > ATTESA_MAX) RALLENTATI.set(host, 2);
      else pausaFino.set(host, Date.now() + ms);
      segna('rallentata', `${host}: HTTP 429`);
      throw new Rallentata(host, ms);
    }
    if (res.status === 403) {
      BLOCCHI.set(host, `HTTP ${res.status}`);
      segna('bloccata', `${host}: HTTP ${res.status}`);
      throw new Bloccata(host, `HTTP ${res.status}`);
    }
    // Verifica anti-bot senza 403: intestazione x-amzn-waf-action, oppure una pagina vuota con codice 202 (nCore, 23/12: dalla settima pagina;
    // non lo riconoscevamo e abbiamo continuato a chiedere). Vale come un blocco: ci si ferma.
    const waf = res.headers?.get?.('x-amzn-waf-action');
    if (waf || (res.status === 202 && aMano && !(await res.clone().text()).trim())) {
      BLOCCHI.set(host, 'verifica anti-bot'); segna('bloccata', `${host}: verifica anti-bot${waf ? ` (${waf})` : ' (HTTP 202 vuoto)'}`);
      await res.body?.cancel().catch(() => {}); throw new Bloccata(host, 'verifica anti-bot');
    }
    if (res.status >= 500 && t < tentativi) { await pausa(2000 * 2 ** t); continue; }
    // Rinvio (21/12): la pagina d'arrivo passa dagli stessi controlli della prima (robots.txt, blocchi, ritmo).
    // Prima il rinvio si seguiva da solo e poteva finire su un percorso vietato (pagine di accesso di Intervieweb).
    const arrivo = aMano && [301, 302, 303, 307, 308].includes(res.status) && res.headers.get('location');
    if (arrivo) {
      const passi = (opzioni.passi || 0) + 1;
      if (passi > 10) throw new Error(`troppi rinvii: ${senzaSegreti(url)}`);
      await res.body?.cancel().catch(() => {});
      const dopo = new URL(arrivo, url).href;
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
    BLOCCHI.set(new URL(url).host, 'verifica anti-bot');
    segna('bloccata', `${new URL(url).host}: verifica anti-bot`);
    throw new Bloccata(new URL(url).host, 'verifica anti-bot');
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

