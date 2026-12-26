// Lettori delle fonti di annunci. Ogni lettore riceve la voce di
// sources/aziende.json e restituisce annunci "grezzi" in un formato comune:
//
//   { fonte, idEsterno, titolo, azienda, luogo, testo, url, pubblicato,
//     retribuzione?: { da, a, periodo: 'anno'|'mese'|'ora', valuta },
//     remoto?: boolean, ibrido?: boolean }
//
// Usiamo solo pagine e API pubbliche che gli ATS mettono a disposizione
// proprio per mostrare gli annunci altrove. Niente scraping di bacheche.

import { htmlInTesto, inItalia, tempoParziale } from '../src/extract.js';
import { PROVINCE } from '../src/geo-dati.js';
import { comuneEsatto, luogoDalTitolo } from '../src/geo.js';
import { delGruppoEscluso } from '../src/gruppo-escluso.js';

import { richiesta, leggiTesto, Bloccata, senzaSegreti, robotsConsente, ROBOTS, dettaglioErrore, pagina as paginaLetta } from './rete.mjs';
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url, opzioni = {}) {
  const res = await richiesta(url, { metodo: opzioni.method, corpo: opzioni.body, intestazioni: opzioni.headers, accetta: 'application/json' });
  if (!res.ok) throw new Error(`HTTP ${res.status} su ${senzaSegreti(url)}`);
  // al posto dei dati è arrivata una pagina: conta tra quelle senza quello che ci aspettiamo (24/12)
  if (Object.hasOwn(res, 'json')) return res.json(); // risposte finte delle prove
  const t = await res.text(); try { return JSON.parse(t); } catch { paginaLetta({ url }); throw new Error(`risposta senza dati su ${senzaSegreti(url)}`); }
}
// atteso: il titolo dell'elenco. Se il dettaglio riporta quel titolo ma il testo manca (Brembo, annunci esteri), è un annuncio vuoto e non un blocco
const daApi = (url, titolo, testo, atteso) => paginaLetta({ url, titolo, testo, dati: true, ...(atteso ? { atteso, pagina: titolo || '' } : {}) });
// Un dettaglio non letto non può restare muto: il 25/12 la fila di Oracle si è fermata per Brembo e 55 annunci di Amplifon sono usciti come "senza RAL"
const nonLetti = new Map();
function dettaglioPerso(nome, e) {
  if (!(e?.ferma || e?.bloccata || e?.rallentata)) return;
  nonLetti.set(nome, (nonLetti.get(nome) || 0) + 1); AVVISI_LETTURA.set(nome, `${nonLetti.get(nome)} annunci senza dettaglio: ${e.message}`);
}

function periodoDa(stringa) {
  const s = String(stringa || '').toLowerCase();
  if (/hour|ora/.test(s)) return 'ora';
  if (/month|mese/.test(s)) return 'mese';
  return 'anno';
}

export function retribuzione(da, a, periodo, valuta) {
  if (valuta && String(valuta).toUpperCase() !== 'EUR') return null;
  // campo a 0 (Leonardo, 21/12) o con il minimo a 0: non è una cifra, decide il testo dell'annuncio
  if (da != null && da !== '' && Number(da) === 0) return null;
  const min = Number(da) || null;
  const max = Number(a) || null;
  if (!min && !max) return null;
  // un estremo solo nel campo: è un minimo o un massimo, non una cifra esatta (Christian, 22/12 09:06)
  return { da: min, a: max, periodo, valuta: 'EUR' };
}

// errori di rete gestiti dentro un lettore (che poi restituisce 0 annunci): finiscono nel riepilogo della fonte
export const AVVISI_LETTURA = new Map();
// Elenchi tagliati (Christian, 23/12, 10:32): i feed di Teamtailor si fermavano a 100, InRecruiting a 15, Deloitte a 20, e nessuno lo diceva.
// Ogni volta che un lettore si ferma per un suo limite (pagine, dettagli, tempo) lo scrive qui; i controlli del giro lo mostrano.
export const TAGLI = new Map();
export const segnaTaglio = (nome, motivo) => { if (!TAGLI.has(nome)) TAGLI.set(nome, motivo); };
function primi(lista, max, nome, cosa = 'annunci') { if (lista.length > max) segnaTaglio(nome, `letti i primi ${max} ${cosa} su ${lista.length}`); return lista.slice(0, max); }

// Reparto o team dichiarato dall'ATS ("Engineering", "Finance", "Sales / EMEA"): serve a scegliere il settore (20/12)
const reparto = (...v) => [...new Set(v.flat().filter((x) => typeof x === 'string' && x.trim()).map((x) => htmlInTesto(x).trim()))].join(' / ').slice(0, 120) || null;

// --- Greenhouse -------------------------------------------------------------
export async function greenhouse(az) {
  const base = az.eu ? 'https://boards-api.eu.greenhouse.io' : 'https://boards-api.greenhouse.io';
  const dati = await getJson(`${base}/v1/boards/${az.slug}/jobs?content=true&pay_transparency=true`);
  return (dati.jobs || []).map((j) => {
    // le fasce "OTE" (fisso + variabile a obiettivo) non sono la RAL
    const r = (j.pay_input_ranges || []).find((p) => p.currency_type === 'EUR' && !/\bOTE\b|on[- ]target/i.test(`${p.title || ''} ${p.blurb || ''}`));
    return {
      fonte: 'greenhouse',
      idEsterno: String(j.id),
      titolo: j.title,
      azienda: az.nome || j.company_name,
      luogo: [j.location?.name, ...(j.offices || []).map((o) => o.location || o.name)].filter(Boolean).join(' | '),
      testo: htmlInTesto(j.content),
      url: j.absolute_url,
      pubblicato: j.first_published || j.updated_at,
      retribuzione: r ? retribuzione(r.min_cents / 100, r.max_cents / 100, 'anno', r.currency_type) : null,
      reparto: reparto((j.departments || []).map((d) => d.name)),
    };
  });
}

// --- Lever ------------------------------------------------------------------
export async function lever(az) {
  const base = az.eu ? 'https://api.eu.lever.co' : 'https://api.lever.co';
  const dati = await getJson(`${base}/v0/postings/${az.slug}?mode=json`);
  return (dati || []).map((j) => {
    const testo = [j.openingPlain, j.descriptionPlain, ...(j.lists || []).map((l) => `${l.text}\n${htmlInTesto(l.content)}`), j.additionalPlain].filter(Boolean).join('\n');
    const s = j.salaryRange;
    return {
      fonte: 'lever',
      idEsterno: j.id,
      titolo: j.text,
      azienda: az.nome,
      luogo: [j.categories?.location, ...(j.categories?.allLocations || []), j.country].filter(Boolean).join(' | '),
      testo,
      url: j.hostedUrl,
      pubblicato: j.createdAt ? new Date(j.createdAt).toISOString() : null,
      retribuzione: s ? retribuzione(s.min, s.max, periodoDa(s.interval), s.currency) : null,
      remoto: j.workplaceType === 'remote',
      contrattoCampo: j.categories?.commitment || null,
      ibrido: j.workplaceType === 'hybrid',
      reparto: reparto(j.categories?.department, j.categories?.team),
    };
  });
}

// --- Ashby ------------------------------------------------------------------
export async function ashby(az) {
  const dati = await getJson(`https://api.ashbyhq.com/posting-api/job-board/${az.slug}?includeCompensation=true`);
  return (dati.jobs || []).filter((j) => j.isListed !== false).map((j) => {
    // "€96.6K – €150K • OTE 50/50": la cifra è fisso + variabile a obiettivo, non la RAL
    // Lexroom (verifica del 20/12): il campo dice "€40K – €65K", il testo dice "€40.000 - 65.000 OTE"
    const ote = /\bOTE\b|on[- ]target/i.test(j.compensation?.compensationTierSummary || '') || oteNelTesto(j.descriptionPlain || htmlInTesto(j.descriptionHtml || ''));
    const c = ote ? null : (j.compensation?.summaryComponents || []).find((x) => x.compensationType === 'Salary');
    const indirizzo = j.address?.postalAddress || {};
    return {
      fonte: 'ashby',
      idEsterno: j.id,
      titolo: j.title,
      azienda: az.nome,
      luogo: [j.location, ...(j.secondaryLocations || []).map((l) => l.location), indirizzo.addressLocality, indirizzo.addressCountry].filter(Boolean).join(' | '),
      testo: j.descriptionPlain || htmlInTesto(j.descriptionHtml),
      url: j.jobUrl,
      pubblicato: j.publishedAt,
      retribuzione: c ? retribuzione(c.minValue, c.maxValue, periodoDa(c.interval), c.currencyCode) : null,
      remoto: j.isRemote === true || j.workplaceType === 'Remote',
      ibrido: j.workplaceType === 'Hybrid',
      reparto: reparto(j.department, j.team),
    };
  });
}

// --- Workable ---------------------------------------------------------------
// Prima gli annunci in Italia o da remoto: i dettagli si leggono uno al secondo, meglio non sprecarli su Berlino
const primaItalia = (lista, luogo) => [...lista].sort((x, y) => Number(prioritario(luogo(y))) - Number(prioritario(luogo(x))));
const prioritario = (l) => inItalia(l) || /remote|remoto|europe|emea|\beu\b/i.test(l);

export async function workable(az, { maxDettagli = 300 } = {}) {
  const elenco = [];
  let token;
  // 10 annunci per pagina: con 10 pagine Ali Professional si fermava a 100 (23/12)
  for (let pagina = 0; pagina < 40; pagina++) {
    const corpo = { query: '', location: [], department: [], worktype: [], remote: [] };
    if (token) corpo.token = token;
    const d = await getJson(`https://apply.workable.com/api/v3/accounts/${az.slug}/jobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
    });
    elenco.push(...(d.results || []));
    token = d.nextPage;
    if (!token) break;
  }
  if (maxDettagli === 0) {
    return elenco.map((j) => ({ fonte: 'workable', idEsterno: j.shortcode, titolo: j.title, azienda: az.nome, reparto: reparto(j.department), luogo: [j.location?.city, j.location?.country, ...(j.locations || []).map((l) => `${l.city || ''} ${l.country || ''}`)].filter(Boolean).join(' | '), testo: '', url: `https://apply.workable.com/${az.slug}/j/${j.shortcode}/` }));
  }
  const out = [];
  const luogoW = (j) => [j.location?.city, j.location?.country, ...(j.locations || []).map((l) => `${l.city || ''} ${l.country || ''}`), j.remote ? 'remote' : ''].join(' ');
  if (token) segnaTaglio(az.nome, `letti ${elenco.length} annunci: il sito ne ha altre pagine`);
  for (const j of primi(primaItalia(elenco, luogoW).filter((j) => prioritario(luogoW(j))), maxDettagli, az.nome)) {
    const loc = j.location || {};
    let testo = '';
    try {
      const det = await getJson(`https://apply.workable.com/api/v2/accounts/${az.slug}/jobs/${j.shortcode}`);
      testo = [det.description, det.requirements, det.benefits].map(htmlInTesto).filter(Boolean).join('\n');
      daApi(`https://apply.workable.com/${j.shortcode}`, j.title, testo);
    } catch (e) {
      dettaglioPerso(az.nome, e); // senza dettaglio l'annuncio resta senza testo e verrà scartato se non ha RAL
    }
    out.push({
      fonte: 'workable',
      idEsterno: j.shortcode,
      titolo: j.title,
      azienda: az.nome,
      luogo: [loc.city, loc.region, loc.country, loc.countryCode, ...(j.locations || []).map((l) => `${l.city || ''} ${l.country || ''}`)].filter(Boolean).join(' | '),
      testo,
      url: `https://apply.workable.com/${az.slug}/j/${j.shortcode}/`,
      pubblicato: j.published,
      remoto: j.remote === true || j.workplace === 'remote',
      ibrido: j.workplace === 'hybrid',
      reparto: reparto(j.department),
    });
    await pausa(250);
  }
  return out;
}

// --- Recruitee --------------------------------------------------------------
export async function recruitee(az) {
  const dati = await getJson(`${az.url || `https://${az.slug}.recruitee.com`}/api/offers/`);
  return (dati.offers || []).map((j) => ({
    fonte: 'recruitee',
    idEsterno: String(j.id),
    titolo: j.title,
    azienda: az.nome || j.company_name,
    luogo: [j.location, j.city, j.country, j.country_code].filter(Boolean).join(' | '),
    testo: [htmlInTesto(j.description), htmlInTesto(j.requirements)].filter(Boolean).join('\n'),
    url: j.careers_url,
    pubblicato: j.published_at || j.created_at,
    retribuzione: j.salary ? retribuzione(j.salary.min, j.salary.max, periodoDa(j.salary.period), j.salary.currency) : null,
    remoto: j.remote === true,
    ibrido: j.hybrid === true,
    reparto: reparto(j.department, j.category_code),
    contrattoCampo: j.employment_type_code || null,
  }));
}

// --- SmartRecruiters --------------------------------------------------------
export async function smartrecruiters(az, { maxDettagli = 300 } = {}) {
  const d = { content: [] };
  for (let offset = 0; offset < 1000; offset += 100) {
    const p = await getJson(`https://api.smartrecruiters.com/v1/companies/${az.slug}/postings?country=it&limit=100&offset=${offset}`);
    d.content.push(...(p.content || []));
    if ((p.content || []).length < 100 || d.content.length >= (p.totalFound || 0)) break;
  }
  if (maxDettagli === 0) {
    return (d.content || []).map((j) => ({ fonte: 'smartrecruiters', idEsterno: j.id, titolo: j.name, azienda: az.nome, luogo: [j.location?.city, j.location?.country].filter(Boolean).join(' | '), testo: '', url: `https://jobs.smartrecruiters.com/${az.slug}/${j.id}` }));
  }
  const out = [];
  for (const j of primi(d.content || [], maxDettagli, az.nome)) {
    let testo = '';
    try {
      const det = await getJson(j.ref || `https://api.smartrecruiters.com/v1/companies/${az.slug}/postings/${j.id}`);
      const s = det.jobAd?.sections || {};
      testo = ['jobDescription', 'qualifications', 'additionalInformation'].map((k) => htmlInTesto(s[k]?.text)).filter(Boolean).join('\n');
      daApi(`https://api.smartrecruiters.com/${j.id}`, j.name, testo);
    } catch (e) {
      dettaglioPerso(az.nome, e); // vedi Workable
    }
    out.push({
      fonte: 'smartrecruiters',
      idEsterno: j.id,
      titolo: j.name,
      azienda: az.nome || j.company?.name,
      luogo: [j.location?.city, j.location?.region, j.location?.country].filter(Boolean).join(' | '),
      testo,
      url: `https://jobs.smartrecruiters.com/${az.slug}/${j.id}`,
      pubblicato: j.releasedDate,
      remoto: j.location?.remote === true,
      reparto: reparto(j.department?.label, j.function?.label),
    });
    await pausa(250);
  }
  return out;
}

// --- Adzuna (serve una chiave gratuita: ADZUNA_APP_ID e ADZUNA_APP_KEY) -----
// "ricerche" è una lista di { where?, company?, what?, pagine }. Ci fermiamo a maxChiamate
// per restare nei limiti del piano gratuito.
export async function adzuna({ appId, appKey, ricerche = [{ pagine: 5 }], maxChiamate = 75 }) {
  const out = [];
  let chiamate = 0;
  for (const r of ricerche) {
    for (let p = 1; p <= (r.pagine || 1); p++) {
      if (chiamate >= maxChiamate) return { annunci: out, chiamate };
      const q = new URLSearchParams({ app_id: appId, app_key: appKey, results_per_page: '50', salary_include_unknown: '0', sort_by: 'date', 'content-type': 'application/json' });
      for (const k of ['where', 'company', 'what']) if (r[k]) q.set(k, r[k]);
      chiamate++;
      let d;
      let soloAzienda = null;
      try {
        d = await getJson(`https://api.adzuna.com/v1/api/jobs/it/search/${p}?${q}`);
      } catch (e) {
        // il filtro "company" vuole il nome esatto: se non lo riconosce, cerchiamo il nome come parola
        if (r.company && /HTTP 400/.test(e.message) && chiamate < maxChiamate) {
          q.delete('company');
          q.set('what', r.company);
          chiamate++;
          try {
            d = await getJson(`https://api.adzuna.com/v1/api/jobs/it/search/${p}?${q}`);
            soloAzienda = r.company.toLowerCase().split(/\s+/)[0];
          } catch (e2) {
            console.warn(`  Adzuna ${JSON.stringify(r)} p${p}: ${e2.message}`);
            break;
          }
        } else {
          console.warn(`  Adzuna ${JSON.stringify(r)} p${p}: ${e.message}`);
          break;
        }
      }
      for (const j of d.results || []) {
        if (soloAzienda && !String(j.company?.display_name || '').toLowerCase().includes(soloAzienda)) continue;
        if (String(j.salary_is_predicted) === '1') continue; // solo cifre scritte dall'azienda
        out.push({
          fonte: 'adzuna',
          idEsterno: String(j.id),
          titolo: j.title?.replace(/<[^>]+>/g, ''),
          azienda: j.company?.display_name,
          luogo: `${j.location?.display_name || ''} | ${(j.location?.area || []).join(' | ')} | Italia`,
          testo: htmlInTesto(j.description || ''),
          url: j.redirect_url,
          pubblicato: j.created,
          retribuzione: retribuzione(j.salary_min, j.salary_max, 'anno', 'EUR'),
          daVerificare: true,
        });
      }
      if ((d.results || []).length < 50) break;
      await pausa(2500); // massimo circa 25 chiamate al minuto
    }
  }
  return { annunci: out, chiamate };
}

// Controlla che il link di un annuncio risponda ancora. Torna false solo se
// la pagina dice chiaramente che non esiste più (404 o 410).
// L'annuncio rimanda alla home o a una pagina generica del sito (es. /it/ o /careers): è chiuso
export function rimandaAllaHome(originale, finale) {
  if (!finale || finale === originale) return false;
  try {
    const o = new URL(originale);
    const f = new URL(finale);
    const prof = (u) => u.pathname.split('/').filter(Boolean).length;
    if (prof(o) < 2) return false;
    return prof(f) === 0 || (prof(f) === 1 && /^\/?([a-z]{2}(-[a-z]{2})?|careers?|carriere|jobs|lavora-con-noi|home)\/?$/i.test(f.pathname));
  } catch {
    return false;
  }
}
// 'aperto', 'chiuso' oppure 'incerto' (errore di rete o risposta che non dice niente)
const DICE_CHIUSO = /(annuncio|offerta|posizione) (non è più disponibile|scadut|chius)|job (is )?no longer available|this job has expired|position (has been )?(filled|closed)/;
export async function statoLink(url) {
  try {
    const res = await richiesta(url, { ms: 12000, accetta: 'text/html,*/*' });
    if (res.status === 404 || res.status === 410) return 'chiuso';
    if (rimandaAllaHome(url, res.url)) return 'chiuso';
    if (res.ok) {
      const t = (await res.text()).slice(0, 200000).toLowerCase();
      if (DICE_CHIUSO.test(t)) return 'chiuso';
      return 'aperto';
    }
    return 'incerto';
  } catch {
    return 'incerto';
  }
}
// nel dubbio lo teniamo: un errore di rete non vuol dire chiuso
export const linkAperto = async (url) => (await statoLink(url)) !== 'chiuso';

// --- Bacheca pubblica di Workable: tutti gli annunci in Italia di tutte le aziende che usano Workable
export async function workableBacheca({ pagineMax = 200 } = {}) {
  const out = [];
  let token = '';
  for (let p = 0; p < pagineMax; p++) {
    const q = new URLSearchParams({ location: 'Italy' });
    if (token) q.set('pageToken', token);
    const d = await getJson(`https://jobs.workable.com/api/v1/jobs?${q}`);
    for (const j of d.jobs || []) {
      const loc = j.location || {};
      out.push({
        fonte: 'workable',
        idEsterno: j.id,
        titolo: j.title,
        azienda: j.company?.title,
        luogo: [loc.city, loc.subregion, loc.countryName, ...(j.locations || [])].filter(Boolean).join(' | '),
        testo: [j.description, j.requirementsSection, j.benefitsSection].map(htmlInTesto).filter(Boolean).join('\n'),
        url: j.url,
        pubblicato: j.created,
        remoto: j.workplace === 'remote',
        ibrido: j.workplace === 'hybrid',
      });
    }
    token = d.nextPageToken;
    if (!token || !(d.jobs || []).length) break;
    await pausa(300);
  }
  return out;
}

// --- piccoli aiuti per XML/RSS, senza dipendenze
async function getTesto(url, ms = 25000, accept = 'application/xml, text/xml, application/rss+xml, */*') {
  return leggiTesto(url, { ms, accetta: accept });
}
const blocchi = (xml, tag) => [...xml.matchAll(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'g'))].map((m) => m[1]);
const campo = (xml, tag) => {
  const m = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  return m ? m[1].replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, '$1').trim() : '';
};

// <tt:locations> contiene altri tag: se ne prendono solo i testi (prima finiva nel luogo anche "<tt:location>")
export function luogoTeamtailor(it) {
  const pulito = (x) => htmlInTesto(String(x || '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
  // la sede si chiama "Varese" ma il posto è a Ispra, "Udine" ma il negozio è a Martignacco: la città dichiarata va prima del nome (WSP, 22/12)
  const sedi = [...it.matchAll(/<tt:location>([\s\S]*?)<\/tt:location>/g)].map((m) => { const v = (k) => pulito((m[1].match(new RegExp(`<tt:${k}[^>]*>([^<]*)<`)) || [])[1]); return { nome: v('name'), citta: v('city') }; });
  const prima = sedi.length === 1 && sedi[0].citta && sedi[0].nome !== sedi[0].citta && comuneEsatto(sedi[0].nome) && comuneEsatto(sedi[0].citta) ? [sedi[0].citta] : [];
  const luoghi = [...it.matchAll(/<tt:(?:city|country|name|address)[^>]*>([^<]*)<\/tt:[a-z]+>/g)].map((m) => m[1]);
  return [...new Set([...prima, ...(luoghi.length ? luoghi : [campo(it, 'tt:location')]).map(pulito)].filter(Boolean))].join(' | ');
}

// titolo con il segnaposto del modello (Engie): ora lo corregge normalizza() per tutte le fonti
export { titoloDaSegnaposto as titoloSuccessFactors } from '../src/normalizza.js';

// "€40.000 - 65.000 OTE", "OTE €70,000 – €90,000", "30,000 OTE": una cifra con OTE accanto
export const oteNelTesto = (t) => /\d[\d.,]*\s*(?:k|€)?\s*(?:€\s*)?[(\-–—]?\s*\bOTE\b|\bOTE\b\s*:?\s*(?:€|eur)?\s*\d|on[- ]target earnings?\D{0,20}\d/i.test(String(t || ''));

// --- Teamtailor (feed RSS pubblico della pagina carriere)
// "Tipo di occupazione: Part-time" sta solo nella pagina, non nel feed (Leroy Merlin, misura del 22/12): si legge quando il
// testo nomina il part-time senza dire se il posto lo è ("Per i contratti part-time, la retribuzione sarà proporzionata")
export const partTimeDaPagina = (html) => /(?:tipo di occupazione|tipo di impiego|employment type)\s*:?\s*part[\s-]?time/i.test(htmlInTesto(String(html).replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')).replace(/\s+/g, ' '));
export async function teamtailor(az) {
  const lista = await feedTeamtailor(az);
  for (const g of lista) {
    if (!g.url || !/part[\s-]?time/i.test(g.testo) || !CIFRA_PAGA.test(g.testo) || tempoParziale(g.titolo, g.testo) || !inItalia(g.luogo)) continue;
    try { if (partTimeDaPagina(await getTesto(g.url))) g.tempoParziale = true; } catch (e) { if (e.bloccata || e.rallentata) break; }
  }
  return lista;
}
const CIFRA_PAGA = /€|\beuro?\b/i;
const PASSO_TT = 200;
export async function pagineTeamtailor(leggi, passo = PASSO_TT) {
  const visti = new Set(); const voci = [];
  for (let da = 0; da < 3000; da += passo) {
    const p = blocchi(await leggi(da), 'item');
    const nuovi = p.filter((it) => { const k = campo(it, 'guid') || campo(it, 'link'); if (k && visti.has(k)) return false; visti.add(k); return true; });
    voci.push(...nuovi);
    if (p.length < passo || !nuovi.length) break;
  }
  return voci;
}
// soloItalia: gruppi che aprono lo stesso posto in più paesi con una cifra sola, che non è quella italiana (SD Worx, 23/12)
export const soloSediItaliane = (it) => { const p = [...it.matchAll(/<tt:country[^>]*>([^<]*)</g)].map((m) => m[1].trim()).filter(Boolean); return p.length > 0 && p.every((x) => /^ital/i.test(x)); };
async function feedTeamtailor(az) {
  const base = az.url || `https://${az.slug}.teamtailor.com`;
  // senza parametri il feed si ferma a 100 annunci (Cigierre, Club del Sole, Axpo, SD Worx: 23/12): si leggono tutte le pagine
  const voci = await pagineTeamtailor((da) => getTesto(`${base.replace(/\/$/, '')}/jobs.rss?per_page=${PASSO_TT}${da ? `&offset=${da}` : ''}`));
  return voci.filter((it) => !az.soloItalia || soloSediItaliane(it)).map((it) => {
    return {
      fonte: 'teamtailor',
      idEsterno: campo(it, 'guid') || campo(it, 'link'),
      titolo: htmlInTesto(campo(it, 'title')),
      azienda: az.nome,
      luogo: luogoTeamtailor(it),
      testo: htmlInTesto(campo(it, 'description')),
      url: campo(it, 'link'),
      pubblicato: campo(it, 'pubDate') ? new Date(campo(it, 'pubDate')).toISOString() : null,
      remoto: /<remoteStatus>fully|remote_status[^>]*>fully/i.test(it),
      ibrido: /<remoteStatus>hybrid|remote_status[^>]*>hybrid/i.test(it),
      reparto: reparto(campo(it, 'teamtailor:department'), campo(it, 'department'), campo(it, 'tt:department')),
    };
  });
}

// --- Personio (feed XML pubblico)
export async function personio(az) {
  const dominio = az.dominio || 'de';
  const xml = await getTesto(`https://${az.slug}.jobs.personio.${dominio}/xml?language=it`);
  return blocchi(xml, 'position').map((p) => {
    const id = campo(p, 'id');
    const descr = blocchi(p, 'jobDescription').map((d) => `${campo(d, 'name')}\n${htmlInTesto(campo(d, 'value'))}`).join('\n');
    return {
      fonte: 'personio',
      idEsterno: id,
      titolo: htmlInTesto(campo(p, 'name')),
      azienda: az.nome || htmlInTesto(campo(p, 'subcompany')),
      luogo: [campo(p, 'office'), ...blocchi(p, 'office')].filter(Boolean).join(' | '),
      testo: `${descr}\n${campo(p, 'employmentType')} ${campo(p, 'schedule')}`,
      url: campo(p, 'applyUrl') || `https://${az.slug}.jobs.personio.${dominio}/job/${id}`,
      pubblicato: campo(p, 'createdAt'),
      reparto: reparto(campo(p, 'department'), campo(p, 'recruitingCategory'), campo(p, 'occupationCategory')),
    };
  });
}

// --- Breezy HR (JSON pubblico, con campo stipendio testuale)
export async function breezy(az) {
  const dati = await getJson(`https://${az.slug}.breezy.hr/json`);
  // l'elenco non ha il testo: per gli annunci con la cifra si legge la pagina, che dice anche contratto e orario (FAAC, Il Gabbiano: 23/12)
  const testi = new Map(); for (const j of (dati || []).filter((x) => x.salary && x.url).slice(0, 80)) { try { const jp = jobPostingDa(await getTesto(j.url, 12000, 'text/html,application/xhtml+xml,*/*;q=0.8')); daApi(j.url, jp?.title, htmlInTesto(jp?.description || '')); if (jp?.description) testi.set(j.id, { testo: htmlInTesto(jp.description), parziale: /part/i.test([jp.employmentType].flat().join(' ')) }); } catch (e) { if (e.bloccata) break; } }
  return (dati || []).map((j) => ({
    fonte: 'breezy',
    idEsterno: j.id,
    titolo: j.name,
    azienda: az.nome || j.company?.name,
    luogo: [j.location?.city, j.location?.state?.name, j.location?.country?.name, j.location?.country?.id].filter(Boolean).join(' | '),
    testo: j.salary ? `Retribuzione: ${String(j.salary).replace(/\/\s*year/i, 'lordi all’anno').replace(/\/\s*month/i, 'al mese').replace(/\/\s*hour/i, 'all’ora')}${testi.has(j.id) ? `\n${testi.get(j.id).testo}` : ''}` : '',
    ...(testi.get(j.id)?.parziale ? { tempoParziale: true } : {}),
    url: j.url,
    pubblicato: j.published_date,
    remoto: j.location?.is_remote === true,
    reparto: reparto(j.department),
  }));
}

// --- Dati strutturati JobPosting (schema.org) dentro una pagina annuncio
export function jobPostingDa(html) {
  for (const m of String(html).matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      let grezzo = m[1].trim();
      let j;
      try {
        j = JSON.parse(grezzo);
      } catch {
        // alcuni siti lasciano commenti // o virgole finali: li togliamo e riproviamo
        grezzo = grezzo.replace(/(^|[,{\s])\/\/[^\n]*/g, '$1').replace(/,\s*([}\]])/g, '$1');
        j = JSON.parse(grezzo);
      }
      const lista = [j].flat().flatMap((x) => x?.['@graph'] || [x]);
      const jp = lista.find((x) => [x?.['@type']].flat().includes('JobPosting'));
      if (jp) return jp;
    } catch {
      // JSON non valido: proviamo il prossimo blocco
    }
  }
  return null;
}
export function luogoJsonLd(jp) {
  return [jp.jobLocation].flat().filter(Boolean).map((l) => {
    // OHB Italia: l'indirizzo è una parola sola ("Milano"), non un oggetto
    if (typeof l.address === 'string') return l.address.trim();
    const a = l.address || {};
    // Manpower scrive la regione in addressLocality e il comune in streetAddress ("Puglia" / "BA" / "Castellana Grotte"):
    // se la località non è un comune e la "via" è esattamente un comune, il comune è quello (luoghi del 21/12)
    const via = typeof a.streetAddress === 'string' ? a.streetAddress.trim() : '';
    const sigla = /^[A-Z]{2}$/.test(a.addressRegion || '') ? a.addressRegion : null;
    const comuneVia = via && !/\d|\b(?:via|viale|v\.le|piazza|p\.za|corso|c\.so|strada|largo|vicolo|loc\.|localit)/i.test(via)
      && !comuneEsatto(a.addressLocality || '') && comuneEsatto(via, sigla) ? via : null;
    return [comuneVia, a.addressLocality, a.addressRegion, a.addressCountry?.name || a.addressCountry].filter(Boolean).join(', ');
  }).join(' | ');
}
// la pagina in cache ha un luogo senza comune ("Puglia, BA, IT"): la rileggiamo una volta con il lettore nuovo
// pagina in memoria da prima del 22/12, quando si è imparato a leggere il contratto scritto nella testata: si rilegge una volta sola.
// Senza questo, le fonti riaperte uscivano col contratto "non indicato" (Chiesi, 4 errori: il cancello ha bloccato il giro del 23/12)
export const contrattoDaRileggere = (c) => Boolean(c?.grezzo && !c.cc && !('contrattoCampo' in c.grezzo));
export const luogoDaRileggere = (c) => Boolean(c?.grezzo && !c.rl && /^[^,|]+,\s*[A-Z]{2},\s*IT$/.test(String(c.grezzo.luogo || '').trim()) && !comuneEsatto(String(c.grezzo.luogo).split(',')[0]));
// "Retribuzione Lorda Minimo 9.75 all'ora" (Synergie): nei dati strutturati c'è solo un valore, la pagina dice che è un minimo
export function estremoDaPagina(html, r) {
  if (!r || r.da == null || r.da !== r.a) return r;
  const t = htmlInTesto(String(html).replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')).replace(/\s+/g, ' ');
  const v = (t.match(/Retribuzione Lorda\s*:?\s*(Minim[oa]|Massim[oa])\s+\d/i) || [])[1];
  return !v ? r : /^min/i.test(v) ? { ...r, a: null } : { ...r, da: null };
}
function salarioJsonLd(jp) {
  const b = jp.baseSalary;
  if (!b) return null;
  const v = typeof b.value === 'object' && b.value ? b.value : { value: b.value };
  const r = retribuzione(v.minValue ?? v.value, v.maxValue ?? v.value, periodoDa(v.unitText || b.unitText || 'YEAR'), b.currency || v.currency);
  return r && { ...r, origine: 'jsonld' };
}
// Annunci "da remoto" nei dati strutturati: jobLocationType TELECOMMUTE + paesi ammessi
function remotoJsonLd(jp) {
  if (!/telecommute/i.test(String(jp.jobLocationType || ''))) return null;
  const paesi = [jp.applicantLocationRequirements].flat().filter(Boolean).map((x) => (typeof x === 'string' ? x : x.name || x.address?.addressCountry || '')).filter(Boolean);
  return `Remote${paesi.length ? ' | ' + paesi.join(' | ') : ''}`;
}
const unici = (xs) => [...new Set(xs)];

// --- InRecruiting (Intervieweb): ATS italiano molto diffuso. Elenco dalla pagina carriere,
// dettaglio dai dati strutturati di ogni annuncio.
// Tre forme: zinrec.intervieweb.it/<slug>/it/career; <azienda>.intervieweb.it/<qualcosa>/it/career (az.elenco);
// elenco sul sito dell'azienda con gli annunci su un altro dominio Intervieweb (az.elenchi + az.slug: Bauli, Sintesia).
// Il gruppo escluso per conflitto di interessi usa lo stesso sistema: le sue pagine non si aprono nemmeno.
// Le pagine dopo la prima (Christian, 23/12, 10:32): la prima ne mostra 15, le altre arrivano solo con la richiesta che fa il pulsante
// "avanti" (non c'è sitemap né feed: controllato su 21 siti). Stesso codice che la pagina dà a ogni visitatore, una richiesta al secondo,
// col nostro nome. 403, 429 e captcha fermano il sito per tutto il giro (rete.mjs): non si insiste.
export function richiestaAvanti(html) {
  const h = String(html || '');
  const url = (h.match(/id="url-for-announces"\s+value="([^"]+)"/i) || [])[1]?.replace(/&amp;/g, '&');
  const pagine = Number((h.match(/Pagina\s+1\s+di\s+(\d+)|Page\s+1\s+of\s+(\d+)/i) || []).slice(1).find(Boolean) || 1);
  const sezione = (h.match(/'section'\s*:\s*'([^']+)'/) || [])[1];
  const ordine = (h.match(/researchAnnounces\(\s*2\s*,\s*'([^']*)'/) || [])[1];
  if (!url || pagine < 2 || !sezione || ordine == null) return pagine > 1 ? { pagine, manca: true } : null;
  return { url, pagine: Math.min(pagine, 40), corpo: (n) => new URLSearchParams({ act1: 'vacancyListCareer', section: sezione, order: ordine, page: String(n), country: '', region: '', function: '', project: '', text: '', division: '', company: '' }).toString() };
}
async function* altrePagineIntervieweb(html) {
  const r = richiestaAvanti(html); if (!r) return;
  if (r.manca) throw new Error(`Intervieweb: ${r.pagine} pagine ma la richiesta per le altre non è leggibile`);
  for (let n = 2; n <= r.pagine; n++) {
    const t = await leggiTesto(r.url, { metodo: 'POST', corpo: r.corpo(n), accetta: 'application/json', intestazioni: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest' } });
    let dati; try { dati = JSON.parse(t); } catch { dati = null; }
    if (!dati?.success || typeof dati.data !== 'string') throw new Error(`Intervieweb: la pagina ${n} di ${r.pagine} non è arrivata`);
    yield dati.data.replace(/\\\//g, '/');
  }
}

export async function inrecruiting(az, { maxDettagli = 250 } = {}) {
  const suoi = az.elenchi || null;
  const elenchi = suoi || [az.elenco || `https://${az.host || 'zinrec.intervieweb.it'}/${az.slug}/it/career`];
  if (delGruppoEscluso(az.nome, az.slug, ...elenchi)) return [];
  let link = [];
  for (const elenco of elenchi) {
    const host = suoi ? '[a-z0-9-]+\\.intervieweb\\.it' : new URL(elenco).host.replace(/\./g, '\\.');
    const prefisso = az.elenco || (suoi && !az.slug) ? '' : `${az.slug}/`;
    const html = (await getTesto(elenco)).replace(/\\\//g, '/');
    const suoiLink = (h) => h.match(new RegExp(`https://${host}/${prefisso}jobs/[^"'\\s<>\\\\]+`, 'gi')) || [];
    link.push(...suoiLink(html));
    for await (const pagina of altrePagineIntervieweb(html)) link.push(...suoiLink(pagina));
  }
  link = unici(link.map((u) => u.replace(/&amp;/g, '&'))).filter((u) => !delGruppoEscluso(u) && !/candidatura[-_]spontanea/i.test(u));
  if (maxDettagli === 0) return link.map((url) => ({ fonte: 'inrecruiting', idEsterno: url, titolo: url, azienda: az.nome, luogo: 'Italia', testo: '', url }));
  const out = [];
  for (const url of primi(link, maxDettagli, az.nome)) {
    try {
      const html = await getTesto(url); const x = paginaIntervieweb(html);
      paginaLetta({ url, titolo: x?.titolo, testo: x?.testo, dati: true, chiuso: DICE_CHIUSO.test(html.slice(0, 200000).toLowerCase()) });
      if (x?.titolo) {
        const { datore, ...campi } = x;
        // gruppi con più società (Schnell): in scheda il datore scritto nell'annuncio
        out.push({ fonte: 'inrecruiting', idEsterno: url, azienda: az.datoreDaAnnuncio && datore ? datore : az.nome, datore, url, ...campi });
      }
    } catch {
      // annuncio non leggibile: lo saltiamo
    }
    await pausa(300);
  }
  return out;
}

// Più annunci scritti per intero in una pagina sola (23/12: Banca Profilo, Mater Olbia, Technital). az.pagina: l'indirizzo; az.inizio: regola
// sull'HTML che trova l'inizio di ogni annuncio (gruppo 1: il titolo; gruppo "ancora", se c'è: il suo segnalibro nella pagina); az.fine: dove
// finisce l'ultimo; az.luogoHtml: il campo del luogo dentro il blocco; az.luogoPredefinito: l'unica sede. Il link porta al punto esatto:
// segnalibro, o ricerca del testo (#:~:text=) sul codice o sul titolo. Senza nemmeno un inizio la pagina è cambiata: errore, non "zero annunci".
export async function paginaUnica(az) {
  if (delGruppoEscluso(az.nome, az.pagina)) return [];
  return annunciInPagina(await getTesto(az.pagina, 60000, 'text/html,application/xhtml+xml,*/*;q=0.8'), az);
}
export function annunciInPagina(html, az) {
  const h = String(html || '').replace(/<!--[\s\S]*?-->/g, ' ');
  const inizi = [...h.matchAll(new RegExp(az.inizio, 'gi'))];
  if (!inizi.length) throw new Error('pagina cambiata: nessun annuncio riconosciuto');
  const out = []; const visti = new Set();
  inizi.forEach((m, i) => {
    let blocco = h.slice(m.index + m[0].length, inizi[i + 1]?.index ?? h.length);
    if (az.fine) blocco = blocco.split(new RegExp(az.fine, 'i'))[0];
    const titolo = htmlInTesto(m.groups?.titolo ?? m[1]).replace(/\s+/g, ' ').trim();
    const testo = htmlInTesto(blocco.replace(/<(script|style|form|select|button|noscript)\b[\s\S]*?<\/\1>/gi, ' ')).slice(0, 12000).trim();
    if (!titolo || !testo || /candidatura spontanea/i.test(titolo)) return;
    const luogo = (az.luogoHtml && htmlInTesto(blocco.match(new RegExp(az.luogoHtml, 'i'))?.[1] || '').trim()) || az.luogoPredefinito || '';
    const codice = az.codiceHtml ? htmlInTesto(blocco.match(new RegExp(az.codiceHtml, 'i'))?.[1] || '').trim() : '';
    const url = `${az.pagina}#${(m.groups?.ancora && encodeURIComponent(htmlInTesto(m.groups.ancora))) || `:~:text=${encodeURIComponent(codice || titolo).replace(/-/g, '%2D')}`}`;
    if (visti.has(url)) return;
    visti.add(url); out.push({ fonte: 'diretto', idEsterno: url, titolo, azienda: az.nome, luogo, url, testo, punto: true }); // punto: il link porta al punto della pagina, non è un link generico
  });
  return out;
}

// Allibo (23/12): il sito dell'azienda mostra le posizioni con un riquadro pubblico (data-allibo="…/Widget/connector.aspx?…") che risponde
// in JSON; joblink.allibo.com/robots.txt permette tutto. az.connettori: gli indirizzi scritti nella pagina dell'azienda. Un "in manutenzione"
// della piattaforma è un errore, non un elenco vuoto: altrimenti in una notte sparirebbero tutti gli annunci.
export async function allibo(az, { maxDettagli = 250 } = {}) {
  if (delGruppoEscluso(az.nome, ...(az.connettori || []))) return [];
  const voci = new Map();
  for (const url of az.connettori) {
    const j = await getJson(url);
    if (j?.ReturnCode !== 0) throw new Error(`Allibo: ${String(j?.ReturnMessage || 'risposta senza elenco').slice(0, 80)}`);
    for (const v of j.Content?.WidgetData?.AdsList || []) {
      const id = String(v.DetailLink || '').match(/^https:\/\/joblink\.allibo\.com\/ats\d+\/job-offer\.aspx\?DM=\d+&ID=\d+/)?.[0];
      if (id && !/candidatura spontanea/i.test(v.Title) && !voci.has(id)) voci.set(id, v);
    }
  }
  const out = [];
  for (const [id, v] of primi([...voci], maxDettagli, az.nome)) {
    const luogo = luogoAllibo(v.ListPlaces);
    try {
      const html = await getTesto(`${id}&LN=IT`); const testo = testoAllibo(html);
      const v2 = paginaLetta({ url: id, titolo: v.Title, testo, atteso: htmlInTesto(v.Title), pagina: htmlInTesto(html), chiuso: DICE_CHIUSO.test(html.toLowerCase()) });
      if (v2.esito === 'inattesa' && v2.ferma) { const via = new Set(v2.dubbi.map((u) => `${u}&LN=IT`)); return out.filter((x) => !via.has(x.url)); }
      if (testo) out.push({ fonte: 'allibo', idEsterno: id.replace(/^.*\?/, ''), titolo: htmlInTesto(v.Title), azienda: az.nome, luogo, ...(luogo === 'Italia' && (v.ListPlaces || []).length > 1 ? { piuRegioni: true } : {}), url: `${id}&LN=IT`, testo });
    } catch { /* annuncio non leggibile: lo saltiamo */ }
    await pausa(300);
  }
  return out;
}
// Un posto: "Maranello (MO), Italia". Più comuni: tutti. Più province senza comune: la regione se è una sola, altrimenti "Italia"
// (GPI, 23/12: 18 province, da Genova a Palermo, diventavano "Liguria")
export function luogoAllibo(places) {
  const l = (places || []).filter((p) => p.CountryCode || p.PlaceName); if (!l.length) return 'Italia';
  const estero = l.find((p) => p.CountryCode && p.CountryCode !== 'IT');
  if (estero && !l.some((p) => p.CountryCode === 'IT')) return `${estero.PlaceName || ''}, ${estero.CountryName}`;
  const it = l.filter((p) => p.CountryCode === 'IT' || !p.CountryCode);
  if (it.length === 1) return `${[it[0].PlaceName, it[0].ProvinceCode && `(${it[0].ProvinceCode})`].filter(Boolean).join(' ')}, Italia`;
  if (it.every((p) => p.PlaceName)) return it.map((p) => p.PlaceName).join(', ');
  const regioni = new Set(it.map((p) => PROVINCE[p.ProvinceCode]?.[1])); return regioni.size === 1 && !regioni.has(undefined) ? `${[...regioni][0]}, Italia` : 'Italia';
}
// Il testo sta tra il titolo della pagina e "Segnala ad un amico"; sotto ci sono gli altri annunci dell'azienda, con altre città
export function testoAllibo(html) {
  const h = String(html || '').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<input\b[^>]*>/gi, '');
  const i = h.search(/<\/h1>/i); if (i < 0) return '';
  return htmlInTesto(h.slice(i + 5).split(/<div class="social-box|Segnala ad un amico|Altre posizioni aperte/i)[0]).trim();
}

// Pagina di un annuncio Intervieweb: dati strutturati JobPosting se ci sono, altrimenti i campi della pagina
// (molti annunci non li hanno: il 21/12 erano 6 su 10 di Banco BPM). La riga "Retribuzione: Intervallo 30.000,00-37.000,00
// EUR all'anno" è un campo a parte, che nei dati strutturati non compare mai.
export function paginaIntervieweb(html) {
  const h = String(html || '');
  const voce = (nome) => {
    const m = h.match(new RegExp(`<span class="subtitle__informations" title="${nome}"[^>]*>([\\s\\S]*?)</span>\\s*(?=<span class="subtitle__informations"|</div>)`, 'i'));
    return m ? htmlInTesto(m[1].replace(/<span class="sr-only">[\s\S]*?<\/span>/gi, ' ')).replace(/\s+/g, ' ').trim() : '';
  };
  const retribuzioneCampo = retribuzioneIntervieweb(voce('Retribuzione'));
  const jp = jobPostingDa(h);
  const datore = voce('Azienda') || htmlInTesto(jp?.hiringOrganization?.name || '').trim();
  const tipoSede = voce('Tipo di sede di lavoro');
  const modalitaCampo = /ibrido/i.test(tipoSede) ? 'Ibrido' : /distanza|remoto|da casa/i.test(tipoSede) ? 'Da remoto' : /in presenza/i.test(tipoSede) ? 'In sede' : null;
  const comuni = { datore, ...(modalitaCampo ? { modalitaCampo } : {}), ...(modalitaCampo === 'Da remoto' ? { remoto: true } : {}) };
  // il testo della pagina è completo: nei dati strutturati manca la sezione "Altre informazioni", dove spesso c'è la RAL
  const i = h.search(/id="description__body"/i);
  let corpo = i < 0 ? '' : h.slice(h.indexOf('>', i) + 1);
  const fine = corpo.search(/id="description__apply-button"|id="vacancy__form"/i);
  if (fine > 0) corpo = corpo.slice(0, fine).replace(/<[^<>]*$/, '');
  const testoPagina = htmlInTesto(corpo.replace(/<(script|style|template)[\s\S]*?<\/\1>/gi, ' ')).slice(0, 15000);
  if (jp) {
    return { ...comuni, titolo: htmlInTesto(jp.title), luogo: luogoJsonLd(jp) || voce('Sede') || 'Italia', testo: testoPagina.trim() || htmlInTesto(jp.description), pubblicato: jp.datePosted, retribuzione: salarioJsonLd(jp) || retribuzioneCampo };
  }
  const titolo = htmlInTesto((h.match(/id="description__vacancy-title"[^>]*>([\s\S]*?)<\/h\d>/i) || [])[1] || '').trim();
  if (!titolo || !testoPagina.trim()) return null;
  return { ...comuni, titolo, luogo: voce('Sede') || 'Italia', testo: testoPagina, pubblicato: null, retribuzione: retribuzioneCampo };
}
// "Intervallo 30.000,00-37.000,00 EUR all'anno" · "A partire da 25.000,00 EUR all'anno" · "800,00-1.000,00 EUR al mese"
export function retribuzioneIntervieweb(riga) {
  const t = String(riga || '');
  if (!/\bEUR\b|€/.test(t)) return null;
  if (/fino a|massim|max/i.test(t)) return null; // solo il tetto: decide il testo
  const n = [...t.matchAll(/\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:,\d{1,2})?/g)].map((m) => Number(m[0].replace(/\./g, '').replace(',', '.'))).filter((x) => x > 0);
  if (!n.length || n.length > 2) return null;
  const periodo = /all['’]anno|annu/i.test(t) ? 'anno' : /al mese|mensil/i.test(t) ? 'mese' : /all['’]ora|orari/i.test(t) ? 'ora' : null;
  return periodo && { da: n[0], a: n[1] ?? n[0], periodo, valuta: 'EUR', origine: 'campo pagina' };
}

// --- Oracle Recruiting Cloud (API pubblica del sito candidati)
export async function oracle(az, { maxDettagli = 400 } = {}) {
  const base = `https://${az.host}/hcmRestApi/resources/latest`;
  const lista = [];
  for (let offset = 0; offset < 2000; offset += 25) {
    const d = await getJson(`${base}/recruitingCEJobRequisitions?onlyData=true&expand=requisitionList.secondaryLocations&finder=findReqs;siteNumber=${az.site},limit=25,offset=${offset}`);
    const it = d.items?.[0] || {};
    lista.push(...(it.requisitionList || []));
    if ((it.requisitionList || []).length < 25 || lista.length >= (it.TotalJobsCount || 0)) break;
    await pausa(300);
  }
  const out = [];
  const luogoO = (r) => [r.PrimaryLocation, r.PrimaryLocationCountry, ...(r.secondaryLocations || []).map((l) => l.Name)].join(' ');
  for (const [i, r] of primaItalia(lista, luogoO).entries()) {
    let testo = r.ShortDescriptionStr || '';
    if (i < maxDettagli) {
      try {
        const d = await getJson(`${base}/recruitingCEJobRequisitionDetails?expand=all&onlyData=true&finder=ById;Id=%22${r.Id}%22,siteNumber=${az.site}`);
        const x = d.items?.[0] || {};
        testo = [x.ExternalDescriptionStr, x.ExternalResponsibilitiesStr, x.ExternalQualificationsStr, x.CorporateDescriptionStr].map(htmlInTesto).filter(Boolean).join('\n') || testo;
        daApi(`https://${az.host}/${r.Id}`, x.Title, [x.ExternalDescriptionStr, x.ExternalResponsibilitiesStr, x.ExternalQualificationsStr].some(Boolean) ? testo : '', r.Title);
      } catch (e) {
        dettaglioPerso(az.nome, e); // resta la descrizione breve
      }
      await pausa(250);
    }
    out.push({
      fonte: 'oracle', idEsterno: r.Id, titolo: r.Title, azienda: az.nome,
      luogo: [r.PrimaryLocation, r.PrimaryLocationCountry, ...(r.secondaryLocations || []).map((l) => l.Name)].filter(Boolean).join(' | '),
      testo, url: `https://${az.host}/hcmUI/CandidateExperience/it/sites/${az.site}/job/${r.Id}`, pubblicato: r.PostedDate,
    });
  }
  return out;
}

// città all'inizio dell'indirizzo di un annuncio SuccessFactors: le prime 1-4 parole che sono esattamente un comune
export function cittaDaUrlSf(url) {
  const m = String(url || '').match(/\/job\/([^/?#]+)\/\d+\/?(?:[?#].*)?$/);
  if (!m) return '';
  let slug = m[1].replace(/&apos;|&#39;/g, "'");
  try { slug = decodeURIComponent(slug); } catch { /* indirizzo con % non valido: lo usiamo com'è */ }
  const parole = slug.replace(/\([^)]*\)/g, ' ').split(/-+/).filter(Boolean);
  for (let k = Math.min(4, parole.length - 1); k >= 1; k--) {
    const nome = parole.slice(0, k).join(' ');
    const l = comuneEsatto(nome);
    if (l) return l.comune;
  }
  return '';
}

// --- SAP SuccessFactors, siti "Career Site Builder" (feed pubblico degli annunci)
export async function successfactors(az) {
  const base = az.url.replace(/\/$/, '');
  let xml = await getTesto(`${base}/sitemap.xml`).catch(() => '');
  if (!/<item>/.test(xml)) xml = await getTesto(`${base}/services/rss/job/?locale=it_IT&keywords=`);
  return blocchi(xml, 'item').map((it) => {
    const titolo = htmlInTesto(campo(it, 'title'));
    const luogoTitolo = (titolo.match(/\(([^()]+)\)\s*$/) || [])[1] || '';
    // il comune nell'indirizzo dell'annuncio (".../job/Milano-Junior-Consultant.../123/") viene dal campo città del sito:
    // va per primo (EY: il titolo del feed dava "Roma, IT, 00187" per un lavoro a Milano, luoghi del 21/12)
    const luogoUrl = cittaDaUrlSf(campo(it, 'link'));
    const testo = htmlInTesto(campo(it, 'description'));
    return {
      fonte: 'successfactors', idEsterno: campo(it, 'link'), titolo: titolo.replace(/\s*\([^()]+\)\s*$/, ''), azienda: az.nome,
      luogo: [luogoUrl, luogoTitolo, (testo.match(/Job Location:\s*([^\n]+)/i) || [])[1]].filter(Boolean).join(' | '),
      testo, url: campo(it, 'link'),
      pubblicato: campo(it, 'pubDate') ? new Date(campo(it, 'pubDate')).toISOString() : null,
      reparto: reparto(campo(it, 'category'), (testo.match(/(?:Job Category|Categoria|Area|Function|Funzione)\s*:\s*([^\n]{2,60})/i) || [])[1]),
    };
  });
}

// elenco "JobOpenings" di Avature: titolo, indirizzo e luogo di ogni riga
export function vociAvature(html) {
  return String(html || '').split(/<(?:div|article) class="article article--result"/).slice(1).map((r) => {
    const a = r.match(/<a[^>]*href="([^"]*\/JobDetail\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    const luogo = htmlInTesto((r.match(/subtitle--location"[^>]*>([\s\S]*?)<\/span>/i) || [])[1] || '').replace(/\s+/g, ' ').trim();
    return a && { titolo: htmlInTesto(a[2]).replace(/\s+/g, ' ').trim(), url: a[1].replace(/&amp;/g, '&').replace(/\?.*$/, ''), luogo };
  }).filter(Boolean);
}

// --- Avature (feed RSS pubblico + pagina di ogni annuncio)
// ctx.cache: le pagine già lette si tengono 5 giorni, così ogni notte si aprono solo quelle nuove (Deloitte: 426 pagine)
export async function avature(az, { maxDettagli = 150, cache = null } = {}) {
  const oggi = new Date().toISOString().slice(0, 10);
  const base = az.url.replace(/\/$/, '');
  let voci = [];
  if (az.elencoPagine) {
    // siti senza feed completo (Enel): elenco a pagine "JobOpenings", solo gli annunci con sede in Italia
    for (let da = 0, n = 0; n < (az.pagineMax || 40); n++) {
      const pagina = vociAvature(await getTesto(`${base}/${az.elencoPagine}/?jobOffset=${da}`, 25000, 'text/html,*/*'));
      const nuove = pagina.filter((v) => !voci.some((x) => x.url === v.url));
      if (!nuove.length) break;
      voci.push(...nuove);
      da += pagina.length;
      if (n + 1 === (az.pagineMax || 40)) segnaTaglio(az.nome, `lette ${n + 1} pagine dell'elenco, il massimo impostato`);
    }
    // Deloitte (23/12) non scrive la sede nell'elenco: si guarda nella pagina dell'annuncio
    voci = voci.filter((v) => !v.luogo || /\bital(?:y|ia)\b/i.test(v.luogo));
  } else {
    const xml = await getTesto(`${base}/SearchJobs/feed/?jobRecordsPerPage=500`);
    voci = blocchi(xml, 'item').map((it) => ({ titolo: htmlInTesto(campo(it, 'title')), url: campo(it, 'link'), data: campo(it, 'pubDate') }));
  }
  if (maxDettagli === 0) return voci.map((v) => ({ fonte: 'avature', idEsterno: v.url, titolo: v.titolo, azienda: az.nome, luogo: v.luogo || '', testo: '', url: v.url }));
  const out = [];
  for (const v of primi(voci, az.maxDettagli || maxDettagli, az.nome)) {
    const c = az.elencoPagine && cache?.get(v.url);
    if (c?.grezzo && c.letto && (Date.parse(oggi) - Date.parse(c.letto)) / 86400000 < 5) { c.visto = oggi; out.push(c.grezzo); continue; }
    let testo = '';
    let luogo = '';
    let retr = null;
    let extra = {};
    try {
      const html = await getTesto(v.url);
      const jp = jobPostingDa(html);
      if (jp) {
        testo = htmlInTesto(jp.description);
        const campoPagina = (nome) => (htmlInTesto(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')).match(new RegExp(`(?:^|\\n)\\s*(?:${nome})\\s*\\n\\s*([^\\n]{2,60})`)) || [])[1]?.trim() || '';
        // Enel: nei dati strutturati il luogo è vuoto, sta nei campi della pagina (Città, Regione) e nell'elenco
        const citta = campoPagina('Città|City');
        luogo = [luogoJsonLd(jp) || citta, v.luogo].filter(Boolean).join(', ');
        const modo = campoPagina('Modalità di lavoro|Work mode');
        extra = { ...(/ibrid|hybrid/i.test(modo) ? { modalitaCampo: 'Ibrido' } : /in sede|presenza|on.?site/i.test(modo) ? { modalitaCampo: 'In sede' } : {}) };
        retr = salarioJsonLd(jp);
      } else {
        const corpo = html.replace(/<(script|style|nav|header|footer)[\s\S]*?<\/\1>/gi, ' ');
        testo = htmlInTesto(corpo).slice(0, 15000);
        luogo = (testo.match(/(?:Location|Sede|Luogo)\s*:?\s*([^\n]{2,80})/i) || [])[1] || '';
      }
      const v2 = paginaLetta({ url: v.url, titolo: v.titolo, testo, dati: Boolean(jp), atteso: v.titolo, pagina: htmlInTesto(html), chiuso: DICE_CHIUSO.test(html.slice(0, 200000).toLowerCase()) });
      if (v2.esito === 'inattesa' && v2.ferma) { testo = ''; luogo = ''; for (const u of v2.dubbi) { cache?.delete(u); const x = out.find((y) => y.url === u); if (x) x.testo = ''; } }
    } catch {
      // saltiamo il dettaglio
    }
    const grezzo = { fonte: 'avature', idEsterno: v.url, titolo: v.titolo, azienda: az.nome, luogo: luogo || v.luogo || '', testo, url: v.url, pubblicato: v.data ? new Date(v.data).toISOString() : null, retribuzione: retr, ...extra };
    out.push(grezzo);
    if (az.elencoPagine && cache && testo) cache.set(v.url, { lastmod: '', grezzo, visto: oggi, letto: oggi });
    await pausa(300);
  }
  return out;
}

// --- Amazon (ricerca pubblica di amazon.jobs, solo Italia)
export async function amazon(az) {
  const out = [];
  for (let offset = 0; offset < 1000; offset += 100) {
    const d = await getJson(`https://www.amazon.jobs/it/search.json?country=ITA&result_limit=100&offset=${offset}`);
    for (const j of d.jobs || []) {
      out.push({
        fonte: 'amazon', idEsterno: j.id_icims || j.id, titolo: j.title, azienda: az.nome || j.company_name || 'Amazon',
        luogo: `${j.city || ''} | ${j.location || ''} | ${j.country_code === 'ITA' ? 'Italia' : j.country_code}`,
        testo: [j.description, j.basic_qualifications, j.preferred_qualifications].map(htmlInTesto).filter(Boolean).join('\n'),
        url: `https://www.amazon.jobs${j.job_path}`, pubblicato: j.posted_date ? new Date(j.posted_date).toISOString() : null,
      });
    }
    if ((d.jobs || []).length < 100 || offset + 100 >= (d.hits || 0)) break;
    await pausa(500);
  }
  return out;
}

// --- Jooble (serve una chiave gratuita: JOOBLE_API_KEY)
// "ricerche" è una lista di { keywords?, location?, pagine }. Teniamo solo gli annunci
// con uno stipendio scritto (campo salary o cifra nel testo breve).
export async function jooble({ chiave, ricerche = [{ location: 'Italia', pagine: 3 }], maxChiamate = 100 }) {
  const out = [];
  let chiamate = 0;
  for (const r of ricerche) {
    for (let p = 1; p <= (r.pagine || 1); p++) {
      if (chiamate >= maxChiamate) return { annunci: out, chiamate };
      chiamate++;
      let d;
      try {
        d = await getJson(`https://${process.env.JOOBLE_HOST || 'it.jooble.org'}/api/${chiave}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ keywords: r.keywords || '', location: r.location || 'Italia', page: String(p) }),
        });
      } catch (e) {
        console.warn(`  Jooble ${JSON.stringify(r)} p${p}: ${e.message}`);
        if (/HTTP 40[13]/.test(e.message)) return { annunci: out, chiamate }; // chiave non valida per l'Italia: inutile insistere
        break;
      }
      for (const j of d.jobs || []) {
        if (r.azienda && !String(j.company || '').toLowerCase().includes(r.azienda.toLowerCase().split(/\s+/)[0])) continue;
        const stipendio = String(j.salary || '').trim();
        out.push({
          fonte: 'jooble',
          idEsterno: String(j.id),
          titolo: htmlInTesto(j.title),
          azienda: j.company,
          luogo: j.location || '',
          testo: [stipendio ? `Retribuzione: ${stipendio}` : '', htmlInTesto(j.snippet)].filter(Boolean).join('\n'),
          url: j.link,
          pubblicato: j.updated,
          daVerificare: true,
        });
      }
      if (!(d.jobs || []).length) break;
      await pausa(800);
    }
  }
  return { annunci: out, chiamate };
}

// --- Agenzie per il lavoro e grandi siti con sitemap pubblico degli annunci.
// Configurazione: { nome, sitemaps: [...], filtro: "regex sugli URL degli annunci", maxNuovi }.
// Cambia questo numero quando cambia il modo di leggere le pagine: la cache si rilegge.
const VERSIONE_LETTORE = 7;

// ctx.cache: Map url -> { lastmod, grezzo, visto } condivisa tra le notti (actions/cache),
// così rileggiamo solo gli annunci nuovi o cambiati.
// Per i siti con annunci di tutto il mondo: teniamo solo gli URL che nominano un capoluogo italiano o l'Italia.
const CAPOLUOGHI = new RegExp(`(^|[^a-z])(${[...new Set(Object.values(PROVINCE).map(([n]) => n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[\s/-]+/)[0]).filter((n) => n.length > 3))].join('|')}|milan|rome|turin|naples|florence|venice|genoa|italy|italia)([^a-z]|$)`, 'i');
export function urlItaliano(url) {
  let p = url;
  try { p = decodeURIComponent(new URL(url).pathname); } catch {}
  // sedi che non sono capoluoghi ('/job/Maranello-Cost-Engineering-Analyst…'): comune italiano all'inizio dell'indirizzo
  return CAPOLUOGHI.test(p.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')) || /-IT\/\d+\/?$/.test(p) || Boolean(cittaDaUrlSf(url));
}

export async function sitemap(az, ctx = {}) {
  const cache = ctx.cache || new Map();
  const oggi = new Date().toISOString().slice(0, 10);
  const filtro = new RegExp(az.filtro || 'offert|annunci|lavoro|job', 'i');
  const voci = new Map();
  if (az.sitemapDaRobots) {
    // sitemap dichiarati nel robots.txt del sito (es. Phenom: uno per sezione, cambiano nel tempo)
    const { sito, filtro: fs } = az.sitemapDaRobots;
    await robotsConsente(sito);
    const rob = await ROBOTS.get(new URL(sito).host);
    const trovati = [...String(rob?.testo || '').matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1]).filter((u) => new RegExp(fs).test(u));
    az = { ...az, sitemaps: [...new Set([...(az.sitemaps || []), ...trovati])] };
  }
  if (az.paginaElenco) {
    // elenco a pagine (es. Arca24: jobs.php?page=N): ci fermiamo quando una pagina non porta link nuovi
    az = { ...az, elenchi: [...(az.elenchi || [])] };
    for (let n = 1; n <= (az.pagineMax || 150); n++) {
      const u = az.paginaElenco.replace('{n}', n);
      let html = '';
      try { html = await getTesto(u, 30000, 'text/html,application/xhtml+xml,*/*;q=0.8'); } catch { break; }
      const prima = voci.size;
      for (const m of html.matchAll(/href=["']([^"']+)["']/g)) {
        let x;
        try { x = new URL(m[1].replace(/&amp;/g, '&'), u).href; } catch { continue; }
        if (filtro.test(x)) voci.set(az.senzaQuery ? x.split('?')[0] : x, '');
      }
      if (voci.size === prima) break;
      if (n === (az.pagineMax || 150)) segnaTaglio(az.nome, `lette ${n} pagine dell'elenco, il massimo impostato`);
      await pausa(800);
    }
  }
  const daLeggere = [...(az.sitemaps || []), ...(az.elenchi || [])];
  for (let i = 0; i < daLeggere.length && i < 40; i++) {
    let xml = '';
    // i sitemap grandi a volte si interrompono: fino a 3 tentativi, con più tempo
    for (let tentativo = 1; tentativo <= 3 && !xml; tentativo++) {
      try {
        xml = await getTesto(daLeggere[i], 90000, az.elenchi?.includes(daLeggere[i]) ? 'text/html,application/xhtml+xml,*/*;q=0.8' : undefined);
        if (!az.elenchi?.includes(daLeggere[i]) && !/<(urlset|sitemapindex|rss)/i.test(xml)) { console.warn(`  ${az.nome}: il sitemap non è XML (protezione anti-bot?)`); xml = ''; break; }
      } catch (e) {
        // la causa di rete nel log e nel riepilogo (Moncler, controllo del 21/12: "fetch failed" non diceva niente)
        console.warn(`  ${az.nome}: sitemap ${daLeggere[i]} tentativo ${tentativo}: ${dettaglioErrore(e)}`);
        AVVISI_LETTURA.set(az.nome, `sitemap non letto dopo ${tentativo} tentativi: ${dettaglioErrore(e)}`);
        await pausa(5000 * tentativo);
      }
    }
    if (!xml) continue;
    if (az.elenchi?.includes(daLeggere[i])) {
      // pagina HTML con l'elenco degli annunci (siti senza sitemap degli annunci)
      for (const m of xml.matchAll(/href=["']([^"']+)["']/g)) { // Factorial (D-Orbit) scrive href='…'
        let u;
        try { u = new URL(m[1].replace(/&amp;/g, '&'), daLeggere[i]).href; } catch { continue; }
        if (filtro.test(u)) voci.set(az.senzaQuery ? u.split('?')[0] : u, '');
      }
      continue;
    }
    // alcuni siti (SuccessFactors) pubblicano come sitemap un feed RSS: prendiamo i link degli annunci
    for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
      const loc = (m[1].match(/<link>\s*(?:<!\[CDATA\[)?\s*([^<\s\]]+)/) || [])[1]?.replace(/&amp;/g, '&');
      if (loc && filtro.test(loc) && (!az.soloItalia || urlItaliano(loc))) voci.set(loc, '');
    }
    for (const m of xml.matchAll(/<(url|sitemap)>([\s\S]*?)<\/\1>/g)) {
      const loc = (m[2].match(/<loc>\s*([^<\s]+)/) || [])[1]?.replace(/&amp;/g, '&');
      if (!loc) continue;
      const lastmod = (m[2].match(/<lastmod>\s*([^<\s]+)/) || [])[1] || '';
      if (m[1] === 'sitemap' || /\.xml(\?|$)/.test(loc)) {
        if (az.filtroSitemap ? new RegExp(az.filtroSitemap, 'i').test(loc) : filtro.test(loc)) daLeggere.push(loc);
      } else if (filtro.test(loc) && (!az.soloItalia || urlItaliano(loc))) voci.set(loc, lastmod);
    }
    await pausa(500);
  }
  if (daLeggere.length > 40) segnaTaglio(az.nome, `letti 40 elenchi su ${daLeggere.length}`);
  if (voci.size === 0) {
    // sitemap vuoto o irraggiungibile stanotte: teniamo gli annunci visti aperti negli ultimi 2 giorni,
    // così un intoppo di una notte non svuota il sito; dopo 2 giorni senza conferma escono.
    const host = new Set([...(az.sitemaps || []), ...(az.elenchi || [])].map((u) => new URL(u).host));
    const limite = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);
    const tenuti = [];
    for (const [url, c] of cache) {
      if (!c.grezzo || !c.visto || c.visto < limite || !filtro.test(url)) continue;
      try { if (!host.has(new URL(url).host)) continue; } catch { continue; }
      if (c.grezzo.scade && c.grezzo.scade.slice(0, 10) < oggi) continue;
      tenuti.push(c.grezzo);
    }
    console.warn(`  ${az.nome}: sitemap vuoto stanotte, tengo ${tenuti.length} annunci confermati negli ultimi 2 giorni`);
    return tenuti;
  }
  const out = [];
  // az.elencoInstabile: l'elenco del sito perde annunci ancora aperti da una notte all'altra (Marsh, 26/12: 11, 6, 8 annunci, e tre pagine
  // aperte che non c'erano più). Chi manca dall'elenco si riapre: se la pagina risponde e ha i dati dell'annuncio, resta. Quelle chiuse danno 410.
  if (az.elencoInstabile) {
    const host = new Set((az.sitemaps || []).map((u) => new URL(u).host)); let riaperte = 0;
    for (const [url, c] of cache) {
      if (voci.has(url) || !c?.grezzo || !filtro.test(url) || riaperte >= 60) continue;
      try { if (!host.has(new URL(url).host)) continue; } catch { continue; }
      riaperte++;
      let html = '';
      try { html = await getTesto(url, 12000, 'text/html,application/xhtml+xml,*/*;q=0.8'); } catch (e) { if (e.bloccata || e.rallentata || e.ferma) throw e; continue; }
      if (!/JobPosting/.test(html) || DICE_CHIUSO.test(html.slice(0, 200000).toLowerCase()) || (c.grezzo.scade && c.grezzo.scade.slice(0, 10) < oggi)) continue;
      c.visto = oggi; c.apertoIl = oggi; out.push(c.grezzo);
    }
    if (riaperte) console.log(`  ${az.nome}: ${riaperte} annunci spariti dall'elenco, ${out.length} hanno la pagina ancora aperta e restano`);
  }
  let nuovi = 0;
  let nonLetti = 0; // pagine nuove rimaste fuori per tempo o per numero: si leggono la notte dopo
  let scaduti = 0;
  let erroriDiFila = 0;
  let protezioniDiFila = 0;
  const vecchie = new Map(); // com'erano in memoria le pagine rilette stanotte
  let bloccato = false;
  const max = Number(process.env.AGENZIE_MAX_NUOVI || az.maxNuovi || 2500);
  // tetto di tempo per agenzia: il resto lo leggiamo la notte dopo
  const fine = Date.now() + Number(process.env.AGENZIE_MINUTI || az.minuti || 40) * 60000;
  // Prima gli annunci nuovi o cambiati; poi, col tempo che resta, le pagine da rileggere solo per un campo in più (prima quelle con la cifra)
  const turno = ([url, lastmod]) => { const c = cache.get(url); return !c || (lastmod && c.lastmod !== lastmod) ? 0 : !contrattoDaRileggere(c) ? 1 : c.grezzo.retribuzione ? 2 : 3; };
  const inOrdine = [...voci].map((v) => [turno(v), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
  for (const [url, lastmod] of inOrdine) {
    let c = cache.get(url);
    // le pagine lette dai dati strutturati (hanno 'scade') non cambiano con la versione del lettore di testo
    const superata = c && c.v !== VERSIONE_LETTORE && !(c.grezzo && 'scade' in c.grezzo);
    const rileggiLuogo = luogoDaRileggere(c) || Boolean(az.luogoPrima && c?.grezzo && !c.grezzo.luogoLetto && !c.rl);
    // si rilegge solo questa fonte quando il lettore impara un campo nuovo della sua pagina (Campari e CNH: modalità, 22/12)
    // (az.rileggiEsatte: solo le pagine con una cifra sola; Synergie, 22/12)
    const rileggiCampi = Boolean(c && az.versioneCampi && c.vc !== az.versioneCampi && (!az.rileggiEsatte || (c.grezzo?.retribuzione && c.grezzo.retribuzione.da === c.grezzo.retribuzione.a)));
    const rileggiContratto = contrattoDaRileggere(c);
    if (!c || superata || rileggiLuogo || rileggiCampi || rileggiContratto || (lastmod && c.lastmod !== lastmod)) {
      if (nuovi >= max || Date.now() > fine || erroriDiFila >= 15 || bloccato) {
        if (!c) nonLetti++;
        // una cifra letta col lettore vecchio può mostrare come esatto un "Minimo 28.000" (Synergie, 2 su 133 il 23/12): finché non si rilegge resta fuori
        if (c?.grezzo && !rileggiCampi) out.push(c.grezzo); // vecchia versione, ancora nel sitemap: la aggiorniamo la notte dopo
        continue;
      }
      nuovi++;
      let grezzo = null;
      let html = '';
      try {
        html = await getTesto(url, 12000, 'text/html,application/xhtml+xml,*/*;q=0.8');
        erroriDiFila = 0;
      } catch (e) {
        if (e.bloccata || e.rallentata || e.ferma) throw e; // 403, 429, verifica anti-bot o sito che risponde male di fila: la fonte si ferma e non insistiamo
        if (e.robots) continue; // percorso vietato da robots.txt: non lo leggiamo
        erroriDiFila++; // pagina sparita o lenta: l'annuncio non entra
      }
      if (html && paginaDiProtezione(html)) {
        // il sito ci chiede di fermarci: non insistiamo e non aggiriamo la protezione
        // una pagina di verifica certa ferma subito; una pagina quasi vuota può essere un annuncio sparito: tre di fila (23/12, 21:23)
        if (++protezioniDiFila >= 3 || verificaCerta(html) || paginaLetta({ url }).ferma) bloccato = true;
        if (c?.grezzo) out.push(c.grezzo);
        await pausa(Number(process.env.AGENZIE_PAUSA_MS || 0));
        continue;
      }
      protezioniDiFila = 0;
      // az.soloSe: segno che c'è solo negli annunci, quando il sito mette offerte e pagine dei servizi allo stesso livello (Digital360, 23/12:
      // la pagina di un servizio diventava "2.024 € al mese")
      if (html && !(az.soloSe && !new RegExp(az.soloSe, 'i').test(html))) grezzo = daPaginaAnnuncio(html, url, az);
      if (html) {
        // la regola generale (24/12): titolo e testo dell'annuncio ci sono? Alla terza pagina di fila senza, la piattaforma si ferma e quelle tre
        // si dimenticano: non entrano e non si ricordano come lette. Restano gli annunci delle notti prima, se il sito li elenca ancora
        const x = grezzo || (az.soloSe ? daPaginaAnnuncio(html, url, az) : null); vecchie.set(url, c);
        const v = paginaLetta({ url, titolo: x?.titolo, testo: x?.testo, dati: Boolean(x && 'scade' in x && /JobPosting/.test(html)), estranea: !grezzo, chiuso: DICE_CHIUSO.test(html.slice(0, 200000).toLowerCase()) });
        if (v.esito === 'inattesa' && v.ferma) {
          bloccato = true;
          for (const u of v.dubbi) {
            const prima = vecchie.get(u); if (prima) { prima.visto = oggi; cache.set(u, prima); } else cache.delete(u);
            const k = out.findIndex((y) => y.idEsterno === u); if (k >= 0) out.splice(k, 1); if (prima?.grezzo) out.push(prima.grezzo);
          }
          continue;
        }
      }
      if (grezzo && az.elencoSedi) grezzo.elencoSedi = true; // il campo luogo è un elenco di città, tutte vere (Whitelab)
      c = { lastmod, grezzo, v: VERSIONE_LETTORE, ...(az.versioneCampi ? { vc: az.versioneCampi } : {}), ...(rileggiLuogo ? { rl: 1 } : {}), ...(rileggiContratto ? { cc: 1 } : {}) };
      // la pagina appena aperta dice già se l'annuncio è attivo: il controllo dei link non la riapre nella stessa notte (23/12)
      if (grezzo && html && !DICE_CHIUSO.test(html.slice(0, 200000).toLowerCase())) c.apertoIl = oggi;
      cache.set(url, c);
      await pausa(Number(process.env.AGENZIE_PAUSA_MS || 0));
    }
    c.visto = oggi;
    if (!c.grezzo) continue;
    if (c.grezzo.scade && c.grezzo.scade.slice(0, 10) < oggi) {
      scaduti++;
      continue;
    }
    out.push(c.grezzo);
  }
  if (nonLetti) segnaTaglio(az.nome, `${nonLetti} pagine nuove su ${voci.size} non lette (${nuovi >= max ? `massimo di ${max} a notte` : Date.now() > fine ? 'tempo finito' : 'troppi errori'})`);
  console.log(`  ${az.nome}: ${voci.size} annunci nel sitemap, ${nuovi} letti stanotte, ${scaduti} scaduti${erroriDiFila >= 15 ? ', fermato per troppi errori di fila' : ''}${Date.now() > fine ? ', fermato per tempo' : ''}${bloccato ? ', FERMATO: il sito mostra una protezione anti-bot, riprovo la notte dopo' : ''}`);
  return out;
}

// Campo stipendio scritto nella pagina ma non nei dati strutturati (JYSK: "Salary : EUR 50.000 - EUR 55.000 - yearly").
// az.salarioRe: espressione con i gruppi "da", "a", "periodo".
export function salarioDaPagina(html, az) {
  if (!az.salarioRe) return null;
  const g = htmlInTesto(String(html).replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')).replace(/\s+/g, ' ').match(new RegExp(az.salarioRe, 'i'))?.groups;
  if (!g?.da) return null;
  const num = (x) => (x ? Number(x.replace(/[.\s](?=\d{3}(?!\d))/g, '').replace(',', '.')) : null);
  const r = retribuzione(num(g.da), num(g.a ?? g.da), /year|ann/i.test(g.periodo || '') ? 'anno' : /month|mes|mens/i.test(g.periodo || '') ? 'mese' : /hour|or[ae]/i.test(g.periodo || '') ? 'ora' : 'anno', 'EUR');
  return r && { ...r, origine: 'campo pagina' };
}

// "Contract Type: Permanent" scritto nella testata della pagina, fuori dalla descrizione (Chiesi, 41 annunci: 22/12)
export function contrattoDaPagina(html) {
  const t = htmlInTesto(String(html).replace(/<(script|style|nav|footer)[\s\S]*?<\/\1>/gi, ' ')).replace(/\s+/g, ' ');
  return (t.match(/(?:contract type|tipologia (?:di )?contratt(?:o|uale)|tipo (?:di )?contratto)\s*:?\s*((?:tempo |a tempo |contratto (?:a tempo )?)?(?:indeterminato|determinato|permanent|fixed[- ]term|temporary contract|apprendistato|somministrazione)\b[^.;|]{0,60})/i) || [])[1] || null;
}

// modalità scritta in un campo della pagina, fuori dal testo dell'annuncio: "Workplace Type: Hybrid" (Campari),
// "Working Mode for Job Posting: Hybrid" (CNH). Misura alla cieca del 22/12
export function modalitaDaPagina(html) {
  const t = htmlInTesto(String(html).replace(/<(script|style|nav|footer)[\s\S]*?<\/\1>/gi, ' ')).replace(/\s+/g, ' ');
  const v = (t.match(/(?:workplace type|work(?:ing)? mode(?: for job posting)?|tipo di sede di lavoro)\s*:?\s*(hybrid|ibrid[oa]|h[ií]brido|on-?\s?site|in presenza|in sede|remote|da remoto)(?![a-z])/i) || [])[1];
  return !v ? null : /ibrid|hybrid|h[ií]brid/i.test(v) ? 'Ibrido' : /remot/i.test(v) ? 'Da remoto' : 'In sede';
}

export function daPaginaAnnuncio(html, url, az) {
  const fonte = az.fonte || 'agenzia';
  const jp = jobPostingDa(html);
  if (jp) {
    // Apleona Italy: il titolo nei dati è un modello in tedesco o inglese ("Technische/r Leiter/in") e il luogo è la sede
    // legale ("Mailand"); titolo e posto veri sono nella prima riga del testo ("Caposquadra elettricista - Verona/Isola della Scala")
    const primaRiga = az.titoloPrimaRiga ? htmlInTesto(jp.description).split('\n').map((r) => r.trim()).find(Boolean) || '' : '';
    const titoloVero = primaRiga.length >= 8 && primaRiga.length <= 110 ? primaRiga : htmlInTesto(jp.title);
    if (az.titoloPrimaRiga && luogoDalTitolo(titoloVero)) jp.jobLocation = { address: { addressCountry: 'IT' } };
    return {
      fonte, idEsterno: url, titolo: titoloVero, azienda: az.nome,
      luogo: [remotoJsonLd(jp), luogoJsonLd(jp)].filter(Boolean).join(' | ') || luogoDaRegex(html, az) || az.luogoPredefinito || (az.paese === 'estero' ? '' : 'Italia'), testo: htmlInTesto(jp.description), url,
      ...(remotoJsonLd(jp) ? { remoto: true } : {}),
      // az.orarioDaDati: il sito indica bene tempo pieno/parziale nei dati strutturati (JYSK)
      ...(az.orarioDaDati && /^(?:FULL|PART)_TIME$/.test([jp.employmentType].flat().join()) ? { tempoParziale: [jp.employmentType].flat().join() === 'PART_TIME' } : {}),
      pubblicato: jp.datePosted, scade: isoOppure(jp.validThrough), retribuzione: estremoDaPagina(html, salarioJsonLd(jp) || salarioDaPagina(html, az)),
      reparto: reparto([jp.occupationalCategory].flat(), [jp.industry].flat()),
      contrattoCampo: contrattoDaPagina(html) || (/\bpermanent\b/i.test([jp.employmentType].flat().join(' ')) ? 'permanent' : null),
      ...(modalitaDaPagina(html) ? { modalitaCampo: modalitaDaPagina(html) } : {}),
    };
  }
  const md = microdatiJobPosting(html);
  if (md) {
    // luogoPrima: il luogo scritto nella pagina ("Location: Milano Other locations: …") vale più dei campi nascosti, che possono dire altro
    // (EY, 23/12: "Roma" nei campi per lavori a Milano, 21 annunci su 84)
    const scritto = az.luogoPrima && luogoDaRegex(html, az); if (scritto) { md.luogo = `${scritto}, Italia`; md.luogoLetto = true; }
    if (!md.luogo && az.soloItalia) md.luogo = `${decodeURIComponent(url).replace(/^.*\/job\//, '').replace(/[-_/]+/g, ' ').slice(0, 80)}, Italia`;
    if (!md.luogo) md.luogo = luogoDaRegex(html, az);
    if (!md.luogo && az.luogoPredefinito) md.luogo = az.luogoPredefinito;
    return { fonte, idEsterno: url, azienda: az.nome, url, ...md, contrattoCampo: contrattoDaPagina(html), ...(modalitaDaPagina(html) ? { modalitaCampo: modalitaDaPagina(html) } : {}) };
  }
  // niente dati strutturati: titolo e testo della pagina
  let titolo = htmlInTesto((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || html.match(/<meta property="og:title" content="([^"]+)"/i) || [])[1] || '');
  if (az.titoloRe) titolo = ((htmlInTesto(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')).replace(/\s+/g, ' ').match(new RegExp(az.titoloRe, 'i')) || [])[1] || '').trim();
  if (!titolo) return null;
  let pagina = html;
  // le schede di altri annunci in fondo alla pagina non devono finire nel testo di questo
  for (const segno of ['class="info-location"', ...(az.tagliaHtml || [])]) {
    const i = pagina.indexOf(segno, Math.max(0, pagina.search(/<h1/i)));
    if (i > 0) pagina = pagina.slice(0, i);
  }
  const corpo = (pagina.match(/<main[\s\S]*?<\/main>/i) || pagina.match(/<article[\s\S]*?<\/article>/i) || [pagina])[0]
    .replace(/<(script|style|nav|header|footer|noscript)[\s\S]*?<\/\1>/gi, ' ')
    // i siti ASP.NET mettono tutta la pagina dentro un <form>: togliamo solo i moduli piccoli
    .replace(/<form[\s\S]*?<\/form>/gi, (m) => (m.length > 20000 ? m : ' '));
  let testo = htmlInTesto(corpo);
  // "offerte simili" può comparire anche nel menu: tagliamo solo dopo il titolo dell'annuncio
  const dopoTitolo = Math.max(0, testo.indexOf(titolo.slice(0, 40)));
  const simili = testo.slice(dopoTitolo + 200).search(/\b(Offerte simili|Annunci simili|Offerte correlate|Lavori simili|Potrebbero interessarti|Ti potrebbero interessare)\b/i);
  if (simili >= 0) testo = testo.slice(0, dopoTitolo + 200 + simili);
  const scadeTesto = (testo.match(/(?:Data Scadenza|Scadenza|Scade il)\s*:?\s*(\d{1,2}\/\d{1,2}\/\d{4})/i) || [])[1];
  const scade = scadeTesto ? scadeTesto.split('/').reverse().map((x) => x.padStart(2, '0')).join('-') : null;
  let luogo = luogoDaHtml(html);
  if (az.luogoRe) {
    const m = testo.replace(/\s+/g, ' ').match(new RegExp(az.luogoRe, 'i'));
    luogo = m ? m.slice(1).filter(Boolean).join(', ') : '';
  }
  return { fonte, idEsterno: url, titolo, azienda: az.nome, luogo, testo: testo.slice(0, 12000), url, pubblicato: pubblicatoDaTesto(testo), ...(scade ? { scade } : {}) };
}

// Luogo scritto nella pagina: campo "offer-location" o classi "job-offer-location-<città>".
// Pagine di verifica anti-bot (Incapsula, Cloudflare, ricarica JavaScript): non sono annunci.
// Data in ISO (AAAA-MM-GG…) da formati come "Wed Dec 16 23:00:00 UTC 2026"; null se illeggibile.
function isoOppure(v) {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

// Pagine con dati strutturati in microdati schema.org (SuccessFactors Career Site Builder).
export function microdatiJobPosting(html) {
  if (!/itemtype="https?:\/\/schema\.org\/JobPosting"/i.test(html)) return null;
  const meta = (p) => (html.match(new RegExp(`itemprop="${p}"[^>]*content="([^"]*)"`, 'i')) || [])[1] || '';
  // il titolo dell'annuncio, mai il nome dell'azienda (alcuni siti mettono itemprop="title" sull'azienda)
  const org = (meta('hiringOrganization') || htmlInTesto((html.match(/itemprop="hiringOrganization"[\s\S]{0,300}?itemprop="name"[^>]*(?:content="([^"]*)"|>([^<]*)<)/i) || []).slice(1).find(Boolean) || '')).trim().toLowerCase();
  const candidati = [
    htmlInTesto((html.match(/itemprop="title"[^>]*>([\s\S]*?)<\//i) || [])[1] || ''),
    htmlInTesto((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || ''),
    meta('title'),
    htmlInTesto((html.match(/<meta property="og:title" content="([^"]+)"/i) || [])[1] || ''),
  ].map((t) => t.trim()).filter((t) => t && t.toLowerCase() !== org && !/^(gruppo |)[a-z .&']+ (s\.?p\.?a\.?|spa|srl|s\.r\.l\.)$/i.test(t));
  let titolo = candidati[0] || '';
  // Arca24: "Azienda \n Titolo Invia" nello stesso elemento
  titolo = titolo.split(/\n+/).map((r) => r.replace(/\s+(Invia|Candidati( ora)?|Apply( now)?)\s*$/i, '').trim()).filter((r) => r && r.toLowerCase() !== org && !/^(gruppo |)[a-z .&']+ (s\.?p\.?a\.?|spa|srl|s\.r\.l\.)$/i.test(r)).join(' ') || titolo;
  if (!titolo) titolo = htmlInTesto((html.match(/<meta property="og:title" content="([^"]+)"/i) || html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '').replace(/\s*[|–-]\s*[^|–-]*$/, '');
  const i = html.search(/itemprop="description"/i);
  let corpo = i > 0 ? html.slice(i, i + 60000) : '';
  const fine = corpo.search(/<div class="joblayouttoken[^"]*"[^>]*>\s*<div[^>]*>\s*<a[^>]*apply|id="similar|<footer|class="applylink/i);
  if (fine > 0) corpo = corpo.slice(0, fine);
  let luogo = [meta('addressLocality'), meta('addressRegion'), meta('streetAddress'), meta('addressCountry')].filter(Boolean).join(', ');
  if (!luogo) {
    // campi del Career Site Builder (città, sede, paese) scritti nella pagina
    luogo = [...html.matchAll(/data-careersite-propertyid="(?:city|location|state|country|customfield\d*)"[^>]*>([^<]{2,80})</gi)].map((m) => htmlInTesto(m[1]).trim()).filter(Boolean).slice(0, 4).join(', ');
  }
  return {
    titolo: entitaTitolo(titolo), luogo: luogo || '', testo: htmlInTesto(corpo.replace(/^[^>]*>/, '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')).slice(0, 15000),
    pubblicato: isoOppure(meta('datePosted')), scade: isoOppure(meta('validThrough')),
  };
}
const entitaTitolo = (t) => htmlInTesto(t).trim();

function luogoDaRegex(html, az) {
  if (!az.luogoRe) return '';
  const t = htmlInTesto(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')).replace(/\s+/g, ' ');
  const m = t.match(new RegExp(az.luogoRe, 'i'));
  return m ? m.slice(1).filter(Boolean).join(', ') : '';
}

export const verificaCerta = (html) => /_Incapsula_Resource|cf-challenge|challenge-platform|Just a moment\.\.\.|Attention Required|window\.location\.reload\(\)/i.test(String(html).slice(0, 4000));
export function paginaDiProtezione(html) {
  if (/_Incapsula_Resource|cf-challenge|challenge-platform|Just a moment\.\.\.|Attention Required|window\.location\.reload\(\)/i.test(html.slice(0, 4000))) return true;
  return html.length < 1500 && !/<h1|JobPosting/i.test(html);
}

export function luogoDaHtml(html) {
  const campo = html.match(/class="offer-location"[^>]*>(?:\s*<i[^>]*>\s*<\/i>)?\s*([^<]+)</i);
  if (campo) return `${htmlInTesto(campo[1]).trim()}, Italia`;
  const classi = html.match(/class="[^"]*\bjob-offer-location-[^"]*"/i);
  if (classi) {
    const posti = [...classi[0].matchAll(/job-offer-location-([a-z0-9-]+)/gi)].map((m) => m[1]).filter((x) => !/^(europa|italia|estero|world)$/i.test(x));
    if (posti.length) return `${posti.map((x) => x.replace(/-/g, ' ')).join(', ')}, Italia`;
  }
  return 'Italia';
}

// "Pubblicato il 03/09/25" oppure "Pubblicato 3 mesi 1 settimana fa"
export function pubblicatoDaTesto(testo, oggi = new Date()) {
  const fisso = testo.match(/Pubblicat[oa] il (\d{1,2})\/(\d{1,2})\/(\d{2,4})/i);
  if (fisso) {
    const anno = fisso[3].length === 2 ? 2000 + Number(fisso[3]) : Number(fisso[3]);
    return `${anno}-${fisso[2].padStart(2, '0')}-${fisso[1].padStart(2, '0')}`;
  }
  const rel = testo.match(/Pubblicat[oa]((?:\s+\d+\s+(?:minut[oi]|or[ae]|giorn[oi]|settiman[ae]|mes[ei]|ann[oi]))+)\s+fa/i);
  if (!rel) return null;
  const giorni = { minut: 0, or: 0, giorn: 1, settiman: 7, mes: 30, ann: 365 };
  let tot = 0;
  for (const m of rel[1].matchAll(/(\d+)\s+(minut|or|giorn|settiman|mes|ann)/gi)) tot += Number(m[1]) * giorni[m[2].toLowerCase()];
  return new Date(oggi.getTime() - tot * 86400000).toISOString().slice(0, 10);
}

// --- Capgemini (API pubblica del loro motore di ricerca annunci, solo Italia)
export async function capgemini(az) {
  const out = [];
  for (let pagina = 1; pagina <= 20; pagina++) {
    const d = await getJson(`https://cg-jobstream-api.azurewebsites.net/api/job-search?page=${pagina}&size=100&country_code=it-it`);
    for (const j of d.data || []) {
      out.push({
        fonte: 'capgemini', idEsterno: j.id, titolo: j.title, azienda: az.nome || j.brand || 'Capgemini',
        luogo: `${j.location || ''} | Italia`, testo: htmlInTesto(j.description) || j.description_stripped || '',
        url: j.apply_job_url || j.wp_url, pubblicato: j.updated_at || null,
      });
    }
    if ((d.data || []).length < 100 || out.length >= (d.count || 0)) break;
    await pausa(500);
  }
  return out;
}

// --- Siti carriere "Jibe" (iCIMS), es. careers.axa.com: API pubblica /api/jobs
export async function jibe(az) {
  const base = az.url.replace(/\/$/, '');
  const out = [];
  for (let pagina = 1; pagina <= 20; pagina++) {
    const d = await getJson(`${base}/api/jobs?${az.filtri || 'country=Italy'}&page=${pagina}&limit=100`);
    for (const { data: j } of d.jobs || []) {
      out.push({
        fonte: 'jibe', idEsterno: j.req_id || j.slug, titolo: j.title, azienda: az.nome,
        luogo: [j.city, j.state, j.country, j.location_name, j.full_location].filter(Boolean).join(' | '),
        testo: htmlInTesto([j.description, j.responsibilities, j.qualifications].filter(Boolean).join('\n')),
        url: `${base}/jobs/${j.slug}`, pubblicato: j.posted_date || j.create_date || null,
      });
    }
    if ((d.jobs || []).length < 100 || out.length >= (d.totalCount || 0)) break;
    if (pagina === 20) segnaTaglio(az.nome, `lette 20 pagine da 100`);
    await pausa(500);
  }
  return out;
}

export const LETTORI = { jibe, capgemini, sitemap, greenhouse, lever, ashby, workable, recruitee, smartrecruiters, teamtailor, personio, breezy, inrecruiting, allibo, paginaUnica, oracle, successfactors, avature, amazon };
