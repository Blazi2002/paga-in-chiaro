// Rete "educata": tutte le letture passano da qui.
// - ci presentiamo sempre con lo stesso User-Agent dichiarato;
// - al massimo una richiesta al secondo per dominio, mai due insieme sullo stesso dominio;
// - rispettiamo robots.txt (gruppo PagaInChiaroBot o, se manca, il gruppo *);
// - 403, 429 o una pagina di verifica anti-bot: il dominio è "bloccato" per tutto il giro e non insistiamo;
// - errori di rete o 5xx: riproviamo con attese crescenti (backoff), al massimo 2 volte.

import { AsyncLocalStorage } from 'node:async_hooks';

// Quale fonte sta leggendo: serve a sapere chi è stato bloccato o fermato da robots.txt
export const contesto = new AsyncLocalStorage();
// Mai chiavi nei file o nei messaggi: dagli indirizzi togliamo i parametri che possono contenere segreti
export function senzaSegreti(testo) {
  return String(testo).replace(/([?&](?:app_id|app_key|api_key|apikey|key|token|access_token|secret|password)=)[^&\s"']*/gi, '$1***').replace(/(jooble\.org\/api\/)[^/?\s"']+/gi, '$1***');
}
const segna = (chiave, valore) => { const c = contesto.getStore(); if (c && !c[chiave]) c[chiave] = senzaSegreti(valore); };

export const UA = 'PagaInChiaroBot/1.0 (+https://blazi2002.github.io/paga-in-chiaro/; contatto: https://github.com/Blazi2002/paga-in-chiaro/issues)';
const INTERVALLO = Number(process.env.RETE_INTERVALLO_MS || 1000);
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

export class Bloccata extends Error {
  constructor(host, motivo) { super(`bloccata: ${host} (${senzaSegreti(motivo)})`); this.host = host; this.motivo = motivo; this.bloccata = true; }
}
export class VietataRobots extends Error {
  constructor(url) { super(`robots.txt vieta ${senzaSegreti(url)}`); this.url = senzaSegreti(url); this.robots = true; }
}

export const BLOCCHI = new Map(); // host -> motivo
export const ROBOTS = new Map(); // host -> { testo, regole }
const code = new Map(); // host -> promessa dell'ultima richiesta
const ultima = new Map(); // host -> istante dell'ultima richiesta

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
    try {
      const res = await fetch(`${protocollo}//${host}/robots.txt`, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(15000) });
      if (res.status >= 400 && res.status < 500) return { testo: '', regole: [], stato: res.status }; // nessun robots: tutto permesso
      if (!res.ok) return { testo: '', regole: [{ permesso: false, percorso: '/' }], stato: res.status }; // robots irraggiungibile (5xx): per prudenza niente
      const testo = await res.text();
      if (sembraProtezione(testo)) return { testo: '', regole: [{ permesso: false, percorso: '/' }], stato: 'protezione' };
      return { testo, regole: regoleRobots(testo), stato: 200 };
    } catch {
      return { testo: '', regole: [], stato: 'errore' };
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
    const attesa = (ultima.get(host) || 0) + INTERVALLO - Date.now();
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
  if (opzioni.rispettaRobots !== false && !(await robotsConsente(url))) { segna('robots', url); throw new VietataRobots(url); }
  const tentativi = opzioni.tentativi ?? 2;
  for (let t = 0; ; t++) {
    let res;
    try {
      res = await inCoda(host, () => fetch(url, {
        method: opzioni.metodo || 'GET',
        body: opzioni.corpo,
        redirect: 'follow',
        headers: { 'User-Agent': UA, Accept: opzioni.accetta || '*/*', 'Accept-Language': 'it-IT,it;q=0.9,en;q=0.7', ...(opzioni.intestazioni || {}) },
        signal: AbortSignal.timeout(opzioni.ms || 25000),
      }));
    } catch (e) {
      if (t < tentativi) { await pausa(2000 * 2 ** t); continue; }
      throw e;
    }
    if (res.status === 403 || res.status === 429) {
      BLOCCHI.set(host, `HTTP ${res.status}`);
      segna('bloccata', `${host}: HTTP ${res.status}`);
      throw new Bloccata(host, `HTTP ${res.status}`);
    }
    if (res.status >= 500 && t < tentativi) { await pausa(2000 * 2 ** t); continue; }
    return res;
  }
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
  return testo;
}
