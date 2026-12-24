// Aggiorna data/jobs.json e data/stats.json leggendo le fonti pubbliche.
// Uso: node scripts/ingest.mjs
// Facoltativo: ADZUNA_APP_ID e ADZUNA_APP_KEY per aggiungere Adzuna.

import { segnaDal } from './aziende.mjs';
import { appendFileSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LETTORI, adzuna, workableBacheca, statoLink, jooble, AVVISI_LETTURA, TAGLI } from './fonti.mjs';
import { perSito } from './per-sito.mjs';
import { scriviDatiSito } from './dati-sito.mjs';
import { scriviControlli } from './controlli.mjs';
import { normalizza, idDi, candidaturaSpontanea } from '../src/normalizza.js';
import { trovaCompetenze, frasiRicorrenti, senzaFrasi } from '../src/competenze.js';
import { improntaTesto, unisciCitta } from '../src/per-se.js';
import { quanteSchede } from './gruppi.mjs';
import { salvaLetture, lettureDiOggi, fontiNuove, ricomponi, oggiRoma } from './rilancio.mjs';
import { HR, LEGALE, ruoloChiaro } from '../src/uffici.js';
import { medianePerRuolo, lontanaDalRuolo } from '../src/lontane.js';
import { causaUscita, riepilogoUsciti } from './usciti.mjs';
import { contesto, ROBOTS, senzaSegreti, impostaRitmo, intervalloDi, riassuntoRitmo } from './rete.mjs';
import { PIATTAFORME, registraUrl } from './piattaforme.mjs';
import { createHash } from 'node:crypto';
import { settoreDefinitivo, fontiSoloQualificati, togliNonQualificati } from './settore-definitivo.mjs';
import { applicaTetto, applicaTettoConTotale, quotaDi as quotaDaRegole } from './tetto.mjs';
import { esitoControllato, firmaCifra, sospettoVariabile } from '../src/coerenza.js';
import { dettaglioErrore } from './rete.mjs';
import { pulisciDescrizione, dalLavoro } from '../src/settori-ai.js';
import { linguaTesto, linguaTitolo, versioniTradotte } from '../src/lingua.js';
import { applicaEsclusioni } from '../src/esclusioni.js';
import { senzaRitirati, caricaRitirati } from './ritirati.mjs';
import { stessoAnnuncio, opzioniStesso, chiaveAnnuncio, FILE_STESSO } from './stesso-annuncio.mjs';
import { pulisciDatiPersonali } from '../src/normalizza.js';
import { entita } from '../src/extract.js';
import { aggiorna429 } from './regola429.mjs';
import { crollo, sitoMuto } from './crollo.mjs';
import { caricaRegistro, salvaRegistro, voceRegistro, caricaDecisioni, fonteAmmessa, spenta, violazioni, soloFatti, soloFattiAnnuncio } from './registro.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const leggi = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));

const aziende = leggi('sources/aziende.json').aziende;

// Nessuna fonte può bloccare il giro: oltre il tempo massimo la lasciamo perdere.
function conTempo(promessa, minuti, nome) {
  let timer;
  const scadenza = new Promise((_, no) => { timer = setTimeout(() => no(new Error(`fermata dopo ${minuti} minuti`)), minuti * 60000); });
  return Promise.race([promessa, scadenza]).finally(() => clearTimeout(timer));
}
const grezzi = [];
const perFonte = [];

// Registro delle fonti: leggiamo solo quelle "collegata" con robots.txt rispettato.
// Una fonte non ancora nel registro si legge (e la segnaliamo) finché il censimento non la registra.
// Le fonti spente (vietata_tos, bloccata, o spente a mano in data/decisioni_manuali.json) non si leggono mai.
const registro = caricaRegistro();
const decisioni = caricaDecisioni();
const ammessa = (nome) => fonteAmmessa(registro, nome, decisioni);
// Ritmo per dominio deciso nel registro: intervallo_ms (es. 2000 = una richiesta ogni 2 secondi) su host_lettura;
// dopo una notte con 429 il ritmo su quel dominio si dimezza (intervallo raddoppiato) finché la fonte non torna normale.
// ritmo più lento per qualche dominio (Workable: 3 secondi dal 24/12, dopo il 429 del 23/12)
for (const [h, ms] of Object.entries(leggi('sources/regole.json').intervalliPerHost || {})) impostaRitmo(h, ms);
for (const v of registro) {
  if (v.host_lettura && +v.intervallo_ms) impostaRitmo(v.host_lettura, +v.intervallo_ms);
  if (+v.notti_429 > 0 && v.host_429) impostaRitmo(v.host_429, 2 * Math.max(+v.intervallo_ms || 0, intervalloDi(v.host_429)));
}

// Legge una fonte dentro il suo "contesto": se un dominio la blocca (403, 429, verifica anti-bot)
// o robots.txt vieta un percorso, lo sappiamo e i suoi annunci non entrano.
// Connessione non riuscita (il sito non risponde al computer del giro): 23/12, 18 siti SuccessFactors tutti insieme, Ferrero e Acea a zero.
// Non è un rifiuto (403, 429 e verifiche anti-bot restano senza riprove): si riprova una volta sola, a fine letture.
const daRiprovare = new Map();
const nonRisponde = (f) => Boolean(f && !f.bloccata && !f.rallentata && sitoMuto(f.errore));
async function leggiFonte(nome, ats, fn, minuti = Number(process.env.MINUTI_PER_AZIENDA || 10)) {
  daRiprovare.set(nome, [ats, fn, minuti]);
  const amm = ammessa(nome);
  if (!amm.ok) {
    perFonte.push({ nome, ats, letti: 0, saltata: amm.v.stato });
    return;
  }
  const store = {};
  try {
    const lista = await contesto.run(store, () => conTempo(fn(), minuti, nome));
    if (store.rallentata && !store.bloccata) {
      perFonte.push({ nome, ats, letti: 0, rallentata: store.rallentata });
      console.warn(`🐢 ${nome}: ${store.rallentata}. Stanotte saltata (niente riprove nel giro); la prossima notte a ritmo dimezzato.`);
      return;
    }
    if (store.bloccata) {
      perFonte.push({ nome, ats, letti: 0, bloccata: store.bloccata });
      console.warn(`⛔ ${nome}: ${store.bloccata}. Fonte bloccata: i suoi annunci non entrano e non insistiamo.`);
      return;
    }
    grezzi.push(...lista.map((g) => ({ ...g, _az: nome })));
    perFonte.push({ nome, ats, letti: lista.length, ...(TAGLI.has(nome) ? { tagliato: TAGLI.get(nome) } : {}), ...(AVVISI_LETTURA.has(nome) ? { errore: senzaSegreti(AVVISI_LETTURA.get(nome)) } : {}), ...(store.robots ? { robots: store.robots } : {}), ...(store.ferma ? { ferma: store.ferma } : {}), ...(amm.nuova ? { nonRegistrata: true } : {}) });
    console.log(`✓ ${nome} (${ats}): ${lista.length} annunci${store.robots ? ' (alcuni percorsi vietati da robots.txt saltati)' : ''}`);
  } catch (e) {
    const blocco = store.bloccata || (e.bloccata ? e.message : null);
    const lenta = !blocco && (store.rallentata || (e.rallentata ? e.message : null));
    perFonte.push({ nome, ats, letti: 0, errore: senzaSegreti(dettaglioErrore(e)), ...(blocco ? { bloccata: blocco } : {}), ...(lenta ? { rallentata: lenta } : {}), ...(store.robots ? { robots: store.robots } : {}), ...(store.ferma ? { ferma: store.ferma } : {}) });
    console.warn(`${blocco ? '⛔' : '✗'} ${nome} (${ats}): ${dettaglioErrore(e)}`);
  }
}

// pagine già lette le notti scorse (siti con sitemap, agenzie, elenchi Avature)
const fileCache = join(root, 'data-cache/agenzie.json');
const cache = new Map(existsSync(fileCache) ? Object.entries(JSON.parse(readFileSync(fileCache, 'utf8'))) : []);

// Rilancio (Christian, 23/12, 14:38): se oggi c'è già stato un giro completo, le fonti già lette non si riaprono
const FILE_LETTURE = join(root, 'data-cache/letture.json.gz');
const statsPrima = existsSync(join(root, 'data/stats.json')) ? leggi('data/stats.json') : {};
const letture = lettureDiOggi(FILE_LETTURE); const RILANCIO = Boolean(letture) || process.env.RILANCIO === 'true';
let sospesiFermi = []; const SENZA_TESTI = RILANCIO && !letture; // solo il 23/12
if (RILANCIO) {
  if (letture) { grezzi.push(...letture.grezzi.filter((g) => !(letture.chiusi || []).includes(idDi(g))).map((g) => ({ ...g, _letto: true }))); perFonte.push(...letture.perFonte); }
  else {
    if (statsPrima.aggiornato !== oggiRoma()) { console.error('Rilancio senza letture di oggi: non si pubblica niente.'); process.exit(1); }
    const privati = join(root, 'privato/prove/rilancio.json'); const testi = new Map(existsSync(privati) ? JSON.parse(readFileSync(privati, 'utf8')).map((x) => [x.id, x.grezzo]) : []);
    const x = ricomponi({ pubblicati: leggi('data/jobs.json').annunci, sospesi: leggi('data/da-guardare.json').annunci, cache, testi, giorno: oggiRoma(), fontiDaTesto: { Synergie: 'www.synergie-italia.it' }, idDi });
    grezzi.push(...x.grezzi); sospesiFermi = x.sospesiSenzaTesto; perFonte.push(...(statsPrima.fonti || []));
  }
  console.log(`Rilancio: ${grezzi.length} annunci già letti oggi, nessuna fonte riaperta. Fonti nuove da leggere: ${[...fontiNuove(aziende, perFonte), ...fontiNuove(leggi('sources/agenzie.json').agenzie.filter((a) => a.attiva !== false), perFonte)].map((a) => a.nome).join(', ') || 'nessuna'}`);
}
const lettePrima = perFonte.length; // le fonti del giro di oggi: in un rilancio il registro non le ricalcola
const nuoveDi = (l) => (process.env.SENZA_NUOVE ? [] : fontiNuove(l, perFonte)); // SENZA_NUOVE: prova a vuoto, non apre nessun sito
const daLeggere = RILANCIO ? nuoveDi(aziende) : aziende;
let prossima = 0;
async function lavoratore() {
  while (prossima < daLeggere.length) {
    const az = daLeggere[prossima++];
    const lettore = LETTORI[az.ats];
    if (!lettore) {
      console.warn(`! ${az.nome}: ATS "${az.ats}" non supportato`);
      continue;
    }
    // le aziende sulla stessa piattaforma si aspettano a vicenda (una fila sola): il tempo massimo conta anche l'attesa, quindi è più lungo
    // società di ricerca e selezione su un ATS (es. Teamtailor): i loro annunci sono "tramite agenzia" e contano nel tetto
    const leggiAz = () => (az.ats === 'avature' ? lettore(az, { cache }) : lettore(az));
    await leggiFonte(az.nome, az.ats, async () => (az.agenzia ? (await leggiAz()).map((g) => ({ ...g, agenzia: true })) : leggiAz()), az.minuti || (PIATTAFORME[az.ats] ? 45 : undefined));
  }
}
// Bacheca pubblica dell'ATS Workable (annunci pubblicati dalle aziende stesse): decide il registro
const bacheca = RILANCIO ? null : leggiFonte('Bacheca Workable (Italia)', 'workable', () => workableBacheca({ pagineMax: Number(process.env.WORKABLE_PAGINE || 200) }), 20);
// aziende, bacheca e siti con sitemap partono insieme: sono siti diversi, e il ritmo su ognuno lo tiene rete.mjs (23/12, 21:23; prima i sitemap aspettavano le aziende)
const leAziende = Promise.all([...Array.from({ length: 4 }, lavoratore), bacheca]);

// Agenzie per il lavoro e siti carriere letti dal sitemap, con una cache tra una notte e l'altra
// (data-cache/agenzie.json, salvata da actions/cache, non nel repository).
const { agenzie } = leggi('sources/agenzie.json');
await Promise.all([leAziende, ...(RILANCIO ? nuoveDi(agenzie) : agenzie).filter((az) => az.attiva !== false).map((az) => leggiFonte(az.nome, az.fonte === 'agenzia' || !az.fonte ? 'agenzia' : az.fonte, async () => (await LETTORI.sitemap(az, { cache })).map((g) => ({ ...g, controllaLink: true })), Number(process.env.AGENZIE_MINUTI || 40) + 25))]);
{
  const cadute = perFonte.slice(lettePrima).filter((f) => nonRisponde(f) && daRiprovare.has(f.nome));
  if (cadute.length) {
    console.log(`Non hanno risposto: ${cadute.map((f) => f.nome).join(', ')}. Si riprova una volta fra 3 minuti.`);
    await new Promise((r) => setTimeout(r, Number(process.env.RIPROVA_MS ?? 180000)));
    for (const [h, r] of ROBOTS) if ((await r)?.stato === 'errore') ROBOTS.delete(h);
    for (const f of cadute) {
      const [ats, fn, minuti] = daRiprovare.get(f.nome);
      const primaLetti = grezzi.filter((g) => g._az === f.nome);
      for (let i = grezzi.length - 1; i >= 0; i--) if (grezzi[i]._az === f.nome) grezzi.splice(i, 1);
      perFonte.splice(perFonte.indexOf(f), 1); AVVISI_LETTURA.delete(f.nome); TAGLI.delete(f.nome);
      await leggiFonte(f.nome, ats, fn, minuti);
      const ora = perFonte.findLast((x) => x.nome === f.nome);
      if (nonRisponde(ora) && !ora.letti && primaLetti.length) { grezzi.push(...primaLetti); perFonte[perFonte.indexOf(ora)] = f; }
    }
  }
}
const oggiCache = new Date().toISOString().slice(0, 10);
for (const [url, v] of cache) if (!v.visto || (Date.parse(oggiCache) - Date.parse(v.visto)) / 86400000 > 14) cache.delete(url);
mkdirSync(join(root, 'data-cache'), { recursive: true });
writeFileSync(fileCache, JSON.stringify(Object.fromEntries(cache)));
if (!SENZA_TESTI) salvaLetture(FILE_LETTURE, { grezzi, perFonte });

if (!RILANCIO && process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY) {
  const piano = leggi('sources/adzuna.json');
  // alterna aziende e città, così anche con poche chiamate copriamo entrambe
  const aziendeAdz = piano.aziende.map((company) => ({ company, pagine: 1 }));
  const citta = piano.citta.map((where, i) => ({ where, pagine: i < 6 ? 3 : i < 20 ? 2 : 1 }));
  const ricerche = [];
  for (let i = 0; i < Math.max(aziendeAdz.length, citta.length); i++) {
    if (citta[i]) ricerche.push(citta[i]);
    if (aziendeAdz[i]) ricerche.push(aziendeAdz[i]);
  }
  ricerche.push({ pagine: 3 });
  await leggiFonte('Adzuna', 'adzuna', async () => (await adzuna({ appId: process.env.ADZUNA_APP_ID, appKey: process.env.ADZUNA_APP_KEY, ricerche, maxChiamate: Number(process.env.ADZUNA_MAX_CHIAMATE || piano.maxChiamate || 75) })).annunci, 30);
}

if (!RILANCIO && process.env.JOOBLE_API_KEY) {
  const piano = leggi('sources/adzuna.json'); // stesse città e aziende di Adzuna
  const ricerche = [
    ...piano.aziende.map((a) => ({ keywords: a, azienda: a, location: 'Italia', pagine: 1 })),
    ...piano.citta.map((location, i) => ({ location, pagine: i < 10 ? 3 : 1 })),
  ];
  await leggiFonte('Jooble', 'jooble', async () => (await jooble({ chiave: process.env.JOOBLE_API_KEY, ricerche, maxChiamate: Number(process.env.JOOBLE_MAX_CHIAMATE || 80) })).annunci, 30);
}

// Aggiorna il registro: le fonti che ci hanno bloccato stanotte passano a "bloccata" e non si riprovano.
const oggiReg = new Date().toISOString().slice(0, 10);
const cambiateStanotte = [];
for (const f of perFonte.slice(lettePrima)) {
  // 429: una notte saltata non spegne la fonte; dopo 3 notti consecutive diventa "bloccata", con la decisione registrata
  const esito429 = aggiorna429(voceRegistro(registro, f.nome), f, oggiReg);
  if (esito429) { cambiateStanotte.push({ nome: f.nome, motivo: esito429 }); continue; }
  if (!f.bloccata && !(f.robots && !f.letti)) continue;
  let v = voceRegistro(registro, f.nome);
  if (!v) { v = { azienda: f.nome, ats: f.ats }; registro.push(v); }
  if (f.bloccata) {
    v.stato = 'bloccata';
    v.note = `${oggiReg}: ${f.bloccata} durante il giro notturno.${v.note ? ' ' + v.note : ''}`.slice(0, 400);
  } else {
    v.robots_ok = false;
    v.robots_controllato_il = oggiReg;
    v.note = `${oggiReg}: robots.txt vieta il percorso letto (${f.robots}).${v.note ? ' ' + v.note : ''}`.slice(0, 400);
  }
  cambiateStanotte.push({ nome: f.nome, motivo: f.bloccata || `robots: ${f.robots}` });
}
if (cambiateStanotte.length) salvaRegistro(registro);

if (existsSync(join(root, 'data/annunci-manuali.json'))) {
  const manuali = leggi('data/annunci-manuali.json').annunci || [];
  grezzi.push(...manuali.map((m) => ({ fonte: 'diretto', ...m, _az: m.azienda })));
  console.log(`✓ Annunci inviati direttamente: ${manuali.length}`);
}

// come è partito il giro: evento e orari (l'avvio esterno di cron-job.org è un workflow_dispatch alle 3:07)
function avvio() {
  const creato = process.env.RUN_CREATO || null;
  const iniziato = process.env.RUN_INIZIATO || null;
  const ritardo = creato && iniziato ? Math.round((Date.parse(iniziato) - Date.parse(creato)) / 60000) : null;
  return { evento: process.env.GITHUB_EVENT_NAME || 'locale', creato, iniziato, minutiInCoda: ritardo };
}
// aziende con una sola sede (es. Centro Cardiologico Monzino → Milano): il luogo quando l'annuncio non lo dice
const SEDI = new Map([...aziende, ...agenzie].filter((az) => az.sede).map((az) => [az.nome, az.sede]));
const scarti = {};
// Controllo di coerenza sulle cifre (20/12): gli annunci con cifra ambigua non si pubblicano finché
// non c'è una decisione in data/cifre-controllate.json ({ id: { esito: "pubblica"|"scarta", firma, nota, data } }).
const controllate = existsSync(join(root, 'data/cifre-controllate.json')) ? leggi('data/cifre-controllate.json') : {};
const sospesi = [];
const descrizioni = new Map();
const sospettiVariabile = new Map(); // cifra che potrebbe comprendere premi o variabile: da leggere a mano (22/12)
const ingressiLuogo = new Map();
const testiInteri = new Map(); // per togliere dalle competenze la presentazione dell'azienda, uguale in tutti i suoi annunci
const testiSenzaCitta = new Map(); // testo senza le città, solo per gli annunci d'agenzia: lo stesso annuncio in più città conta una volta (23/12)
// testo come lo vede la scelta del luogo (telefoni e nomi già tolti da pulisciDatiPersonali), meno link e righe con referenti; tiene gli a capo, che la scelta del luogo usa
const pulisciPerLuogo = (t) => String(t || '')
  .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, ' ').replace(/https?:\/\/\S+|www\.\S+/g, ' ')
  .replace(/[^\n.]*(?:referente|recruiter|contatt|per informazioni|inviare (?:il )?cv|send (?:your )?cv|contact person|hiring manager:)[^\n.]*[.\n]?/gi, ' ')
  .replace(/[ \t]+/g, ' ').slice(0, 30000);
// da quando un annuncio è sospeso (per l'elenco del lunedì dei sospesi da più di 7 giorni, decisione del 21/12)
const daGuardarePrima = existsSync(join(root, 'data/da-guardare.json')) ? leggi('data/da-guardare.json') : { annunci: [] };
const SOSPESI_PRIMA = new Map((daGuardarePrima.annunci || []).map((x) => [x.id, x.sospesoDal || String(daGuardarePrima.aggiornato || oggiCache).slice(0, 10)]));
const passatiPerFonte = {};
const annunciGia = new Set(); // in un rilancio: annunci online presi come sono, senza testo
const cacheGiro = (f) => (RILANCIO && existsSync(join(root, 'data-cache', f)) ? JSON.parse(readFileSync(join(root, 'data-cache', f), 'utf8')) : {});
const inizi = new Map(); const descrizioniPrima = cacheGiro('descrizioni.json'); const ingressiPrima = cacheGiro('luoghi-ingressi.json');
const visti = new Map(); // chiave -> posizione in annunci
const annunci = [];
let inItalia = 0;
// perché un annuncio pubblicato ieri non c'è oggi (riga "Usciti oggi" del report della sera, decisione del 21/12)
const motivoUscita = new Map();
// Stesso annuncio da più fonti: teniamo una sola scheda.
// Priorità: ATS ufficiale (0) > sito dell'azienda, JobPosting o sitemap (1) > agenzia (2) > aggregatore (3).
const ATS_UFFICIALI = new Set(['greenhouse', 'lever', 'ashby', 'workable', 'recruitee', 'smartrecruiters', 'teamtailor', 'personio', 'breezy', 'inrecruiting', 'oracle', 'successfactors', 'avature', 'amazon', 'capgemini', 'jibe']);
const scartiStage = [];
const pubblicabili = []; // prima di togliere i doppioni: serve al controllo "stesso annuncio, due aziende" (24/12)
const priorita = (a) => (['adzuna', 'jooble'].includes(a.fonte) ? 3 : a.tramite ? 2 : ATS_UFFICIALI.has(a.fonte) ? 0 : 1);
for (const g of grezzi) {
  let r;
  if (g._gia) { r = { annuncio: { ...g._gia, benefit: g._gia.benefit || [], comp: g._gia.comp || [] } }; } else try {
    r = normalizza(SEDI.has(g._az) ? { ...g, sedeUnica: SEDI.get(g._az) } : g);
  } catch (e) {
    console.warn(`! annuncio saltato (${g.url || g.titolo}): ${e.message}`);
    continue;
  }
  if (r.scarto) {
    scarti[r.scarto] = (scarti[r.scarto] || 0) + 1;
    // annunci con parole da stage nel titolo scartati per la cifra: si rileggono a mano (richiesta di Christian del 22/12)
    if (/\b(?:stage|tirocin\w*|internship|intern)\b/i.test(g.titolo || '') && /plausibile|netto/.test(r.scarto)) scartiStage.push({ titolo: String(g.titolo).slice(0, 120), fonte: g._az || g.azienda || g.fonte, motivo: r.scarto, url: g.url });
    motivoUscita.set(idDi(g), `scartato: ${r.scarto}`);
    continue;
  }
  if (candidaturaSpontanea(g.titolo)) { scarti['candidatura spontanea'] = (scarti['candidatura spontanea'] || 0) + 1; motivoUscita.set(r.annuncio.id, 'candidatura spontanea: non è un posto aperto'); continue; }
  inItalia++;
  passatiPerFonte[g._az] = (passatiPerFonte[g._az] || 0) + 1;
  if (r.annuncio.sospeso) {
    const esito = esitoControllato(controllate, r.annuncio);
    if (esito === 'scarta') { scarti['cifra scartata a mano'] = (scarti['cifra scartata a mano'] || 0) + 1; motivoUscita.set(r.annuncio.id, 'cifra scartata a mano'); continue; }
    if (esito !== 'pubblica') {
      const x = r.annuncio;
      motivoUscita.set(x.id, 'sospeso dal controllo delle cifre');
      sospesi.push({ id: x.id, area: x.area, sospesoDal: SOSPESI_PRIMA.get(x.id) || oggiCache, fonte: g._az, azienda: x.tramite && x.cliente ? x.cliente : x.azienda, titolo: x.titolo, url: x.url, cifra: firmaCifra(x.ral), dichiarata: x.ral.dichiarata, motivo: x.sospeso, estratto: x.estrattoSospeso });
      continue;
    }
  }
  delete r.annuncio.sospeso;
  delete r.annuncio.estrattoSospeso;
  if (g._gia) { annunciGia.add(r.annuncio.id); } else if (!r.annuncio.compreso) { const v = sospettoVariabile(entita(`${g.titolo}\n${g.testo || ''}`), r.annuncio.ral); if (v) sospettiVariabile.set(r.annuncio.id, v); }
  if (!g._gia) { const l = linguaTesto(entita(g.testo || '')) || linguaTitolo(g.titolo); if (l) r.annuncio.lingua = l; }
  // inizio della descrizione, ripulito da dati personali: resta nella cache privata del giro (non nel repository)
  // e serve solo alla classificazione del settore (sistema misto del 20/12)
  descrizioni.set(r.annuncio.id, g._gia ? descrizioniPrima[r.annuncio.id]?.d || '' : pulisciDescrizione(r.annuncio.tramite ? g.testo : dalLavoro(g.testo)));
  inizi.set(r.annuncio.id, g._gia ? descrizioniPrima[r.annuncio.id]?.p ?? descrizioniPrima[r.annuncio.id]?.d ?? '' : pulisciDescrizione(g.testo)); // per l'impronta del cancello
  if (!g._gia) testiInteri.set(r.annuncio.id, entita(String(g.testo || '')));
  // ingressi della scelta del luogo (campo della fonte, testo ripulito, indirizzo, sede unica): cache privata,
  // servono a rimisurare il metodo dei luoghi sul set di riferimento senza rileggere le fonti (decisione del 21/12)
  ingressiLuogo.set(r.annuncio.id, g._gia ? ingressiPrima[r.annuncio.id] : { c: g.luogo || '', d: pulisciPerLuogo(pulisciDatiPersonali(entita(String(g.testo || '')))), u: g.url || '', s: SEDI.has(g._az) ? SEDI.get(g._az) : '' });
  if (!g._gia && (r.annuncio.tramite || r.annuncio.internoAgenzia)) testiSenzaCitta.set(r.annuncio.id, improntaTesto(entita(g.testo || ''), [r.annuncio.citta, g.luogo, String(g.luogo || '').split(',')[0]]));
  pubblicabili.push({ id: r.annuncio.id, azienda: r.annuncio.azienda, tramite: r.annuncio.tramite, cliente: r.annuncio.cliente, fonte: g._az, titolo: r.annuncio.titolo, luogo: g.luogo || r.annuncio.luogo, url: r.annuncio.url, testo: g.testo || '', cifra: `${r.annuncio.ral?.da}-${r.annuncio.ral?.a}` });
  // per le agenzie conta l'azienda cliente, se dichiarata: così l'annuncio dell'agenzia e quello dell'azienda coincidono
  const chiave = `${r.annuncio.cliente || r.annuncio.azienda}|${r.annuncio.titolo}|${r.annuncio.citta}`.toLowerCase().replace(/[^a-z0-9|]+/g, '');
  const base = !g._gia && soloFatti(registro, g._az) ? soloFattiAnnuncio(r.annuncio) : r.annuncio;
  const nuovo = { ...base, _verifica: g._gia || (RILANCIO && g._letto) ? false : g.daVerificare === true ? 'aggregatore' : g.controllaLink ? 'sitemap' : false };
  if (visti.has(chiave)) {
    const i = visti.get(chiave);
    if (priorita(nuovo) < priorita(annunci[i])) { motivoUscita.set(annunci[i].id, 'doppione di un annuncio da una fonte migliore'); annunci[i] = nuovo; } else motivoUscita.set(nuovo.id, 'doppione di un annuncio da una fonte migliore');
    continue;
  }
  visti.set(chiave, annunci.length);
  annunci.push(nuovo);
}

// lo stesso annuncio sotto due aziende (Christian, 24/12, 16:12): uno o due si sospendono qui; una fonte che ne porta almeno 3 e metà dei suoi
// ferma la pubblicazione (lo fa il cancello, leggendo questo file); nello stesso gruppo resta l'azienda scritta nel testo
{
  const prima = statsPrima.fonti ? new Set(statsPrima.fonti.filter((f) => f.letti > 0).map((f) => f.nome)) : null;
  const x = stessoAnnuncio(pubblicabili, { ...opzioniStesso(), fontiPrima: prima }); mkdirSync(join(root, 'data/qualita'), { recursive: true });
  writeFileSync(join(root, FILE_STESSO), JSON.stringify({ giorno: oggiRoma(), guardati: pubblicabili.length, ...x }, null, 1) + '\n');
  const via = new Set(x.sospesi.map(chiaveAnnuncio));
  for (let i = annunci.length - 1; i >= 0; i--) if (via.has(chiaveAnnuncio(annunci[i]))) { motivoUscita.set(annunci[i].id, 'stesso annuncio sotto due aziende, sospeso'); annunci.splice(i, 1); }
  if (x.sospesi.length) console.warn(`Stesso annuncio sotto due aziende: ${x.sospesi.length} sospesi`);
  if (x.blocchi.length) console.warn(`⛔ Fonti con gli annunci di altre aziende: ${x.blocchi.map((b) => `${b.fonte} (${b.quanti} su ${b.su}, come ${b.uguale})`).join('; ')}`);
}

// in un rilancio senza testi i sospesi restano sospesi finché non si rileggono di notte
for (const x of sospesiFermi) if (controllate[x.id]?.esito !== 'scarta') { sospesi.push(x); passatiPerFonte[x.fonte] = (passatiPerFonte[x.fonte] || 0) + 1; }

// Gli annunci letti dalle pagine carriere sono aperti per definizione: se l'azienda
// li chiude spariscono dalla lista e quindi anche da qui. Quelli presi da aggregatori
// li controlliamo aprendo il link originale.
// Ogni notte controlliamo anche i link degli annunci letti dai sitemap (la pagina può essere in cache):
// prima gli aggregatori, poi a rotazione un settimo degli annunci da sitemap, così ognuno è controllato almeno una volta a settimana.
for (const a of annunci) registraUrl(a.url, a.fonte); // aziende con dominio proprio: il controllo dei link resta nella fila della piattaforma
const giornoN = Math.floor(Date.now() / 86400000);
const turno = (a) => [...String(a.id)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0) % 7 === giornoN % 7;
const daControllare = [...annunci.filter((a) => a._verifica === 'aggregatore'), ...annunci.filter((a) => a._verifica === 'sitemap' && turno(a))];
let chiusi = 0;
// Stesso dominio una richiesta al secondo (lo fa rete.mjs); piattaforme diverse in parallelo; tetto di 45 minuti (una fila sola per piattaforma: meglio un giro lungo che un blocco).
const fineControlli = Date.now() + Number(process.env.CONTROLLI_MINUTI || 45) * 60000;
const lettaStanotte = (url) => cache.get(url)?.apertoIl === new Date().toISOString().slice(0, 10);
const statiStanotte = new Map(); // indirizzo -> aperto, chiuso o incerto: gli annunci vecchi non si riaprono due volte
{
  const daAprire = daControllare.filter((a) => !lettaStanotte(a.url)); const t0 = Date.now();
  const x = await perSito(daAprire, (a) => a.url, async (a, intempo) => { if (!intempo) return; const s = await statoLink(a.url); statiStanotte.set(a.url, s); if (s === 'chiuso') { a._chiuso = true; chiusi++; } }, { fine: fineControlli });
  if (daControllare.length) console.log(`Link controllati: ${x.fatti} su ${daControllare.length} (${daControllare.length - daAprire.length} già aperti stanotte), chiusi: ${chiusi}, siti ${x.siti}, fila più lunga ${x.filaPiuLunga}, ${Math.round((Date.now() - t0) / 60000)} minuti`);
}
for (let i = annunci.length - 1; i >= 0; i--) {
  if (annunci[i]._chiuso) { motivoUscita.set(annunci[i].id, 'link chiuso'); annunci.splice(i, 1); }
  else delete annunci[i]._verifica;
}

// Esclusioni su richiesta (sources/esclusioni.json, rimozione entro 48 ore): prima del tetto, sempre
const onlineOra = RILANCIO ? new Set((existsSync(join(root, 'data/jobs.json')) ? leggi('data/jobs.json').annunci : []).map((a) => a.id)) : new Set();
const chiusiOggi = [...motivoUscita].filter(([, m]) => m === 'link chiuso').map(([id]) => id);
{
  const fileEscl = join(root, 'sources/esclusioni.json');
  const { tenuti, tolti } = applicaEsclusioni(annunci, existsSync(fileEscl) ? leggi('sources/esclusioni.json').esclusioni : []);
  if (tolti.length) console.log(`Esclusi su richiesta: ${tolti.length} annunci`);
  for (const t of tolti) motivoUscita.set(t.id ?? t.a?.id ?? t.annuncio?.id, 'escluso su richiesta');
  // ritirati a mano perché sbagliati: rientrano da soli quando il dato sbagliato è cambiato (sources/ritirati.json)
  const giusti = senzaRitirati(tenuti, caricaRitirati()); const g = new Set(giusti.map((a) => a.id));
  for (const a of tenuti) if (!g.has(a.id)) motivoUscita.set(a.id, 'ritirato: dato sbagliato');
  if (giusti.length < tenuti.length) console.log(`Ritirati perché sbagliati: ${tenuti.length - giusti.length} annunci`);
  annunci.splice(0, annunci.length, ...giusti);
}

// Lo stesso posto pubblicato in più lingue conta una volta (Christian, 22/12, 19:33): resta l'italiano, poi l'inglese
{
  const doppi = versioniTradotte(annunci); const via = new Set(doppi.map((x) => x.annuncio.id));
  if (via.size) console.log(`Stesso posto in altre lingue: ${via.size} schede tolte`);
  for (const id of via) motivoUscita.set(id, 'stesso posto già pubblicato in un\'altra lingua');
  for (let i = annunci.length - 1; i >= 0; i--) if (via.has(annunci[i].id)) annunci.splice(i, 1);
}

// Lo stesso annuncio di un'agenzia in più città: una scheda sola, con le città elencate (Christian, 23/12, 10:32)
{
  const doppi = unisciCitta(annunci, testiSenzaCitta); const via = new Map(doppi.map((x) => [x.id, x.resta]));
  if (via.size) console.log(`Stesso annuncio d'agenzia in più città: ${via.size} schede unite`);
  for (const id of via.keys()) motivoUscita.set(id, 'stesso annuncio in più città: ora è una scheda sola');
  for (let i = annunci.length - 1; i >= 0; i--) if (via.has(annunci[i].id)) annunci.splice(i, 1);
}

// Annunci aperti da più di 3 mesi: online solo se stanotte la pagina risulta ancora aperta (Christian, 22/12, 19:33). Le fonti che danno
// l'elenco degli annunci aperti (API) lo dicono da sole; per quelle lette da sitemap o pagine si apre il link. Nel dubbio non si mostrano.
{
  const API_APERTI = new Set(['ashby', 'greenhouse', 'lever', 'recruitee', 'workable', 'smartrecruiters', 'oracle', 'amazon', 'personio']);
  const st = existsSync(join(root, 'data/storico.json')) ? leggi('data/storico.json') : {}; const limite = Date.now() - 90 * 86400000;
  const vecchi = annunci.filter((a) => { const i = [a.pubblicato, st[a.id]?.p].filter(Boolean).sort()[0]; return i && Date.parse(i) < limite && !API_APERTI.has(a.fonte) && !annunciGia.has(a.id); });
  const lettiOggi = new Set(RILANCIO ? grezzi.filter((g) => g._letto).map((g) => g.url) : []); // in un rilancio non si riapre la pagina: aspetta il giro della notte
  const fine = Date.now() + Number(process.env.VECCHI_MINUTI || 45) * 60000; const via = new Map();
  await perSito(vecchi, (a) => a.url, async (a, intempo) => { const s = onlineOra.has(a.id) || lettaStanotte(a.url) ? 'aperto' : lettiOggi.has(a.url) ? 'incerto' : statiStanotte.get(a.url) || (intempo ? await statoLink(a.url) : 'incerto'); if (s !== 'aperto') via.set(a.id, s); }, { fine });
  chiusiOggi.push(...via.keys()); // resteranno fuori anche dai rilanci di oggi
  if (!SENZA_TESTI) salvaLetture(FILE_LETTURE, { grezzi: grezzi.map(({ _letto, ...g }) => g), perFonte, chiusi: [...(letture?.chiusi || []), ...chiusiOggi] });
  for (const [id, s] of via) motivoUscita.set(id, s === 'chiuso' ? 'link chiuso' : 'aperto da più di 3 mesi e pagina non verificata stanotte');
  for (let i = annunci.length - 1; i >= 0; i--) if (via.has(annunci[i].id)) annunci.splice(i, 1);
  if (vecchi.length) console.log(`Aperti da più di 3 mesi, pagine controllate: ${vecchi.length}; chiuse o non verificate: ${via.size}`);
}

// Tetto alle agenzie per il lavoro (sources/regole.json; dal 22/12: 5% qualificati, 15% altri, 10% sul totale).
// Priorità: 1) agenzia che dichiara l'azienda cliente; 2) fascia stretta e contratto indicato; 3) gli altri.
// Dentro ogni gruppo alterniamo le agenzie e preferiamo gli annunci più recenti.
const regole = existsSync(join(root, 'sources/regole.json')) ? leggi('sources/regole.json') : {};
const QUOTA = Number(process.env.QUOTA_AGENZIE ?? regole.quotaAgenzie ?? 1);
// il tetto si calcola sul settore che andrà online: quello letto dall'AI, dove c'è già una risposta (22/12)
{
  const ai = existsSync(join(root, 'data/settori-ai.json')) ? leggi('data/settori-ai.json') : {};
  const daClassificare = new Set(); // titoli nuovi: il settore vero lo dice l'AI fra poco, e applica-settori toglie i non qualificati dopo
  for (const a of annunci) { const r = settoreDefinitivo(a, { metodo: regole.metodoSettori, ai }); a.area = r.settore || a.area; if (r.metodo === 'regole') daClassificare.add(a.id); }
  for (const a of togliNonQualificati(annunci, fontiSoloQualificati(leggi), regole.settoriQualificati || [], daClassificare)) motivoUscita.set(a.id, 'fonte entrata solo per i settori qualificati');
}
// Cifre molto lontane dal ruolo: sospese finché non sono lette sulla pagina (Christian, 23/12, 10:32)
{
  const mediane = medianePerRuolo(annunci); let k = 0;
  for (let i = annunci.length - 1; i >= 0; i--) {
    const a = annunci[i]; const l = lontanaDalRuolo(a, mediane); if (!l) continue;
    const esito = esitoControllato(controllate, a);
    if (esito === 'pubblica') continue;
    annunci.splice(i, 1);
    if (esito === 'scarta') { scarti['cifra scartata a mano'] = (scarti['cifra scartata a mano'] || 0) + 1; motivoUscita.set(a.id, 'cifra scartata a mano'); continue; }
    k++; motivoUscita.set(a.id, 'cifra molto lontana dal ruolo, da leggere');
    sospesi.push({ id: a.id, area: a.area, sospesoDal: SOSPESI_PRIMA.get(a.id) || oggiCache, fonte: a.tramite || a.azienda, azienda: a.tramite && a.cliente ? a.cliente : a.azienda, titolo: a.titolo, url: a.url, cifra: firmaCifra(a.ral), dichiarata: a.ral.dichiarata, motivo: l.motivo, estratto: null });
  }
  if (k) console.log(`Cifre molto lontane dal loro ruolo: ${k} annunci sospesi finché non sono letti (data/da-guardare.json)`);
}
// Competenze: via le frasi che l'azienda ripete in annunci di mestieri diversi (Christian, 23/12, 10:32)
{
  const per = new Map(); for (const a of annunci) { const k = a.tramite || a.azienda; if (!per.has(k)) per.set(k, []); per.get(k).push(a); }
  for (const tutti of per.values()) { const l = tutti.filter((a) => testiInteri.has(a.id)); if (!l.length) continue; const r = frasiRicorrenti(l.map((a) => ({ titolo: a.titolo, testo: testiInteri.get(a.id) }))); if (r.size) for (const a of l) a.comp = trovaCompetenze(senzaFrasi(testiInteri.get(a.id), r), { titolo: a.titolo }); }
}
// Agenzie in HR e Legale: solo ruoli scritti chiaramente nel titolo (23/12, 12:55, punto 5)
for (let i = annunci.length - 1; i >= 0; i--) { const a = annunci[i]; if (a.tramite && [HR, LEGALE].includes(a.area) && !ruoloChiaro(a.titolo, a.area)) { motivoUscita.set(a.id, 'agenzia: il ruolo non è chiaro dal titolo'); annunci.splice(i, 1); } }
const totaleSenzaTetto = annunci.length;
const primaDelTetto = new Set(annunci.map((a) => a.id));
// nei settori qualificati il tetto è più basso (15%): lì le agenzie riempirebbero il posto delle aziende dirette
const QUALIFICATI = new Set(regole.settoriQualificati || []);
const quotaDi = process.env.QUOTA_AGENZIE ? QUOTA : quotaDaRegole(regole); // HR e Legale 20%, altri qualificati 5%, il resto 15%
// dal 22/12 anche un massimo sul totale (quotaAgenzieTotale, 10%)
const tetto = regole.quotaAgenzieTotale != null && !process.env.QUOTA_AGENZIE
  ? applicaTettoConTotale(annunci, quotaDi, regole.quotaAgenzieTotale, QUALIFICATI)
  : applicaTetto(annunci, quotaDi, regole.tettoPer || 'totale');
if (tetto.perGruppo) console.log(`Tetto agenzie ${Math.round(QUOTA * 100)}% (${Math.round((regole.quotaQualificati ?? QUOTA) * 100)}% nei settori qualificati${regole.quotaAgenzieTotale != null ? `, massimo ${Math.round(regole.quotaAgenzieTotale * 100)}% sul totale` : ''}): pubblicati ${tetto.agenziePubblicate} annunci di agenzia su ${tetto.agenzieLette} (con cliente dichiarato ${tetto.perGruppo[0]}, solo settore del cliente ${tetto.perGruppo[1]}, fascia stretta e contratto ${tetto.perGruppo[2]}, altri ${tetto.perGruppo[3]})`);
{ const dopo = new Set(annunci.map((a) => a.id)); for (const id of primaDelTetto) if (!dopo.has(id)) motivoUscita.set(id, 'tetto alle agenzie'); }
const quote = {
  azienda: annunci.filter((a) => !a.tramite && !['adzuna', 'jooble'].includes(a.fonte)).length,
  aggregatore: annunci.filter((a) => !a.tramite && ['adzuna', 'jooble'].includes(a.fonte)).length,
  agenzia: annunci.filter((a) => a.tramite).length,
};

// Storico: quando abbiamo visto ogni annuncio la prima e l'ultima volta.
const oggiStorico = new Date().toISOString().slice(0, 10);
const fileStorico = join(root, 'data/storico.json');
const storico = existsSync(fileStorico) ? JSON.parse(readFileSync(fileStorico, 'utf8')) : {};
const giorniFa = (iso) => (Date.parse(oggiStorico) - Date.parse(iso)) / 86400000;
for (const a of annunci) {
  const prima = storico[a.id]?.p || oggiStorico;
  storico[a.id] = { p: prima, u: oggiStorico };
  a.vistoDal = prima;
  const inizio = [a.pubblicato, prima].filter(Boolean).sort()[0];
  a.vecchio = inizio ? giorniFa(inizio) > 90 : false;
}
for (const [id, v] of Object.entries(storico)) if (giorniFa(v.u) > 60) delete storico[id];

const italiaTotale = inItalia + (scarti['senza RAL'] || 0) + (scarti['solo netto'] || 0) + (scarti['cifra non plausibile'] || 0);

annunci.sort((a, b) => String(b.pubblicato).localeCompare(String(a.pubblicato)));

const oggi = new Date().toISOString().slice(0, 10);
if (!annunci.length) {
  console.warn('Nessun annuncio con RAL trovato: lascio invariati i dati pubblicati.');
  console.log('Scartati:', scarti, '\nFonti:', perFonte);
  process.exit(0);
}
mkdirSync(join(root, 'data'), { recursive: true });
// Protezione del registro: se una fonte spenta (condizioni d'uso, blocco, decisione manuale) risulta accesa
// o è stata letta stanotte, NON pubblichiamo: restano i dati di ieri e l'avviso va in cima al riepilogo.
{
  const registroOra = caricaRegistro();
  const problemi = [
    ...violazioni(registroOra, decisioni),
    ...perFonte.filter((f) => f.letti > 0 && spenta(voceRegistro(registroOra, f.nome), decisioni)).map((f) => ({ azienda: f.nome, motivo: `letta stanotte (${f.letti} annunci) ma è spenta: ${voceRegistro(registroOra, f.nome)?.stato}` })),
  ];
  if (problemi.length) {
    const avviso = [`## ⚠️ PUBBLICAZIONE FERMATA: fonti spente risultano accese o lette`, '', 'Restano online i dati di ieri. Da controllare a mano:', '', ...problemi.map((p) => `- **${p.azienda}**: ${p.motivo}`), ''].join('\n');
    console.error(avviso);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, avviso + '\n');
    process.exit(1);
  }
}
// Protezione: se gli annunci crollano di colpo (una fonte grossa che non risponde),
// teniamo i dati di ieri e facciamo fallire il giro, così GitHub manda un avviso.
const filePrec = join(root, 'data/jobs.json');
const prec = existsSync(filePrec) ? JSON.parse(readFileSync(filePrec, 'utf8')) : null;
// Solo tra le fonti ancora accese: scripts/crollo.mjs
if (prec && !prec.esempio && !process.env.FORZA) {
  const statsIeri = existsSync(join(root, 'data/stats.json')) ? JSON.parse(readFileSync(join(root, 'data/stats.json'), 'utf8')) : {};
  const registroOra = caricaRegistro();
  const motivo = crollo({ fontiIeri: statsIeri.fonti || [], fontiOggi: perFonte, annunciIeri: prec.annunci || [], pubblicatiOggi: annunci.length, spenta: (n) => spenta(voceRegistro(registroOra, n), decisioni) });
  if (motivo) {
    console.error(`Annunci crollati (${motivo}): tengo i dati precedenti. Fonti:`, perFonte.filter((f) => f.errore || !f.letti));
    process.exit(1);
  }
}
writeFileSync(fileStorico, JSON.stringify(storico) + '\n');
// file compatto: un annuncio per riga, senza campi vuoti (il sito tratta assente come vuoto)
const compatto = (o) => JSON.stringify(o, (k, v) => (v === null || v === false ? undefined : v));
writeFileSync(join(root, 'data-cache/luoghi-ingressi.json'), JSON.stringify(Object.fromEntries(annunci.map((a) => [a.id, ingressiLuogo.get(a.id)]).filter(([, v]) => v))));
writeFileSync(join(root, 'data/variabile-da-leggere.json'), JSON.stringify({ aggiornato: new Date().toISOString().slice(0, 10), nota: 'Annunci pubblicati dove la cifra potrebbe comprendere premi, bonus, variabile o indennità: solo categoria e indirizzo, si leggono sulla pagina originale.', annunci: annunci.filter((a) => sospettiVariabile.has(a.id)).map((a) => ({ id: a.id, azienda: a.tramite || a.azienda, tipo: sospettiVariabile.get(a.id), variabileMostrato: Boolean(a.extra), url: a.url })) }, null, 1) + '\n');
writeFileSync(join(root, 'data-cache/descrizioni.json'), JSON.stringify(Object.fromEntries(annunci.map((a) => [a.id, { t: a.titolo, d: descrizioni.get(a.id) || '', p: inizi.get(a.id) || '' }]))));
// usciti oggi, per causa (annunci pubblicati ieri che oggi non ci sono)
if (prec && !prec.esempio) {
  const oraIds = new Set(annunci.map((a) => a.id));
  const usciti = (prec.annunci || []).filter((a) => !oraIds.has(a.id)).map((a) => ({ id: a.id, fonte: a.tramite || a.azienda, causa: causaUscita(a, motivoUscita, perFonte) }));
  writeFileSync(join(root, 'data/usciti.json'), JSON.stringify(riepilogoUsciti(usciti, { data: oggi, prima: prec.annunci.length, ora: annunci.length, nuovi: (() => { const ieri = new Set((prec.annunci || []).map((p) => p.id)); return annunci.filter((a) => !ieri.has(a.id)).length; })() }), null, 1) + '\n');
}
writeFileSync(join(root, 'data/jobs.json'), `{"aggiornato":${JSON.stringify(oggi)},"esempio":false,"totaleSenzaTetto":${totaleSenzaTetto},"annunci":[\n${annunci.map(compatto).join(',\n')}\n]}\n`);
scriviDatiSito({ aggiornato: oggi, esempio: false, annunci });
// robots.txt: impronta di ogni dominio letto stanotte, per accorgersi se cambia da una notte all'altra
const fileImpronte = join(root, 'data/robots-impronte.json');
const impronteIeri = existsSync(fileImpronte) ? JSON.parse(readFileSync(fileImpronte, 'utf8')) : {};
const impronte = { ...impronteIeri };
const robotsCambiati = [];
for (const [host, promessa] of ROBOTS) {
  const r = await promessa;
  if (r.stato !== 200) continue;
  const h = createHash('sha1').update(r.testo).digest('hex').slice(0, 12);
  if (impronteIeri[host] && impronteIeri[host].h !== h) robotsCambiati.push(host);
  impronte[host] = { h, visto: oggi };
}
writeFileSync(fileImpronte, JSON.stringify(impronte, null, 1) + '\n');
const fileStats = join(root, 'data/stats.json');
const fontiPrec = existsSync(fileStats) ? JSON.parse(readFileSync(fileStats, 'utf8')).fonti || [] : [];
// annunci sospesi per fonte; ⚠️ sopra il 10% della fonte
const sospesiPerFonte = Object.entries(sospesi.reduce((m, x) => ((m[x.fonte] = (m[x.fonte] || 0) + 1), m), {}))
  .map(([nome, n]) => ({ nome, sospesi: n, totale: passatiPerFonte[nome] || n, quota: Math.round((n / (passatiPerFonte[nome] || n)) * 1000) / 10 }))
  .sort((x, y) => y.sospesi - x.sospesi);
writeFileSync(join(root, 'data/da-guardare.json'), JSON.stringify({ aggiornato: oggi, nota: 'Annunci con cifra ambigua, non pubblicati. Per sbloccarli: data/cifre-controllate.json', perFonte: sospesiPerFonte, annunci: sospesi }, null, 1) + '\n');
// per i primi 7 giorni (fino al 27/12): 20 annunci a caso tra quelli passati con "+ variabile", da controllare a mano
const conExtra = annunci.filter((a) => a.extra);
const seme = [...oggi].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const campioneExtra = oggi <= (regole.campioneExtraFinoAl || '') ? conExtra.map((a, i) => ({ a, k: ((i + 1) * 2654435761 + seme) >>> 0 })).sort((x, y) => x.k - y.k).slice(0, 20).map(({ a }) => ({ azienda: a.tramite && a.cliente ? a.cliente : a.azienda, titolo: a.titolo, cifra: firmaCifra(a.ral), dove: a.dove, url: a.url })) : [];
scriviControlli(annunci, prec?.esempio ? [] : prec?.annunci || [], { fonti: perFonte, fontiPrec, quote, robotsCambiati, tetto, sospesi: { totale: sospesi.length, perFonte: sospesiPerFonte }, conExtra: conExtra.length, campioneExtra, avvio: avvio() });
writeFileSync(join(root, 'data/stats.json'), JSON.stringify({
  aggiornato: oggi,
  letti: SENZA_TESTI ? statsPrima.letti : grezzi.length,
  inItalia: SENZA_TESTI ? statsPrima.inItalia : italiaTotale,
  ...(RILANCIO ? { rilancio: new Date().toISOString() } : {}),
  conRal: annunci.length,
  posti: annunci.filter((a) => !a.stage).length, schede: quanteSchede(annunci.filter((a) => !a.stage)), // un posto = una candidatura; una scheda può raccogliere più città (23/12)
  quotaConRal: SENZA_TESTI ? statsPrima.quotaConRal : italiaTotale ? Math.round((inItalia / italiaTotale) * 100) : null,
  chiusiAlControllo: chiusi,
  quote,
  quotePercento: Object.fromEntries(Object.entries(quote).map(([k, v]) => [k, Math.round((v / annunci.length) * 1000) / 10])),
  tettoAgenzie: tetto,
  fontiCambiate: cambiateStanotte,
  robotsCambiati,
  vecchi: annunci.filter((a) => a.vecchio).length,
  scarti: SENZA_TESTI ? statsPrima.scarti : scarti,
  scartiStage,
  sospesi: sospesi.length,
  sospesiPerFonte,
  conExtra: conExtra.length,
  avvio: avvio(),
  fonti: perFonte,
}, null, 1) + '\n');

console.log(`\nLetti ${grezzi.length}, in Italia ${italiaTotale}, pubblicati ${annunci.length} con RAL.`);
console.log('Scartati:', scarti);

segnaDal(annunci, oggi, join(root, 'data/aziende-dal.json')); // da quando seguiamo ogni azienda (pagine Aziende, 24/12)

// ritmo tenuto e blocchi ricevuti, piattaforma per piattaforma (Christian, 23/12, 22:54)
{
  const r = riassuntoRitmo(); writeFileSync(join(root, 'data/ritmo.json'), JSON.stringify({ aggiornato: new Date().toISOString(), rilancio: RILANCIO, minuti: Math.round(process.uptime() / 60), piattaforme: r }, null, 1) + '\n');
  console.log('\nRitmo per piattaforma (richieste, indirizzi, distanza minima fra due richieste):');
  for (const [f, x] of Object.entries(r).slice(0, 30)) console.log(`  ${f}: ${x.richieste}, ${x.indirizzi}, ${x.minimoMs ?? '-'} ms${x.blocchi ? ` ⛔ ${x.blocchi.join('; ')}` : ''}${x.rallentamenti ? ` 🐢 ${x.rallentamenti.join('; ')}` : ''}`);
}

process.exit(0); // chiude anche eventuali letture rimaste appese
