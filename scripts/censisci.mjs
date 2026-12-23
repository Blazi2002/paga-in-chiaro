// Fase 1 — Censimento delle fonti dirette (niente codice di produzione: legge e registra, non accende nulla).
// Per ogni azienda: trova il sito carriere, riconosce l'ATS, controlla robots.txt (ATS e azienda),
// cerca le condizioni d'uso, fa una richiesta di prova e, se c'è un lettore, legge un campione
// di annunci italiani (quanti, quanti con RAL, quante cifre sospette). Poi propone uno stato.
// Uscite: data/censimento.json (tutto il dettaglio) e data/registro_fonti.yaml (una voce per fonte).
// Uso: node scripts/censisci.mjs [nome1,nome2]   (CENSIMENTO_MINUTI, CENSIMENTO_PARALLELI)
import { delGruppoEscluso } from '../src/gruppo-escluso.js';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { richiesta, robotsConsente, sembraProtezione, contesto, BLOCCHI, blocca, ROBOTS } from './rete.mjs';
import { LETTORI } from './fonti.mjs';
import { normalizza } from '../src/normalizza.js';
import { caricaRegistro, salvaRegistro, voceRegistro } from './registro.mjs';

const OGGI = new Date().toISOString().slice(0, 10);
const FINE = Date.now() + Number(process.env.CENSIMENTO_MINUTI || 110) * 60000;
const solo = process.argv[2] ? new Set(process.argv[2].split(',').map((s) => s.trim().toLowerCase())) : null;
const leggi = (p) => JSON.parse(readFileSync(p, 'utf8'));
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
function conTempo(p, ms) {
  let t;
  return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error(`oltre ${Math.round(ms / 1000)} s`)), ms); })]).finally(() => clearTimeout(t));
}

// --- Firme degli ATS (dall'indirizzo o dal codice della pagina)
const FIRME = [
  ['greenhouse', /(?:boards|job-boards)(?:\.eu)?\.greenhouse\.io\/(?:embed\/job_board(?:\/js)?\?for=)?[a-z0-9_-]+/i],
  ['lever', /jobs\.(?:eu\.)?lever\.co\/[a-z0-9_.-]+/i],
  ['ashby', /jobs\.ashbyhq\.com\/[A-Za-z0-9_.%-]+/i],
  ['workable', /apply\.workable\.com\/[a-z0-9_-]+/i],
  ['smartrecruiters', /(?:careers|jobs)\.smartrecruiters\.com\/[A-Za-z0-9_-]+/i],
  ['recruitee', /[a-z0-9-]+\.recruitee\.com/i],
  ['personio', /[a-z0-9-]+\.jobs\.personio\.(?:de|com)/i],
  ['teamtailor', /[a-z0-9-]+\.teamtailor\.com|teamtailor-cdn|scripts\.teamtailor/i],
  ['breezy', /[a-z0-9-]+\.breezy\.hr/i],
  ['inrecruiting', /[a-z0-9-]+\.(?:intervieweb\.it|inrecruiting\.com)\/[a-z0-9_-]+/i],
  ['workday', /[a-z0-9-]+\.wd\d+\.myworkday(?:jobs|site)\.com[^"'\s<>]*/i],
  ['successfactors', /rmkcdn\.successfactors\.com|career\d*\.successfactors\.(?:eu|com)[^"'\s<>]*|career\d*\.sapsf\.(?:eu|com)[^"'\s<>]*|jobs2web/i],
  ['oracle', /[a-z0-9-]+\.fa\.[a-z0-9-]+\.oraclecloud\.com[^"'\s<>]*/i],
  ['avature', /[a-z0-9-]+\.avature\.net[^"'\s<>]*|https?:\/\/[a-z0-9.-]+\/(?:[a-z]{2}_[A-Z]{2}\/)?careers\/(?:JobDetail|SearchJobs)[^"'\s<>]*/i],
  ['phenom', /cdn\.phenompeople\.com|phenompeople|"phApp"/i],
  ['taleo', /[a-z0-9-]+\.taleo\.net[^"'\s<>]*/i],
  ['eightfold', /[a-z0-9-]+\.eightfold\.ai[^"'\s<>]*/i],
  ['icims', /[a-z0-9-]+\.icims\.com[^"'\s<>]*/i],
  ['jibe', /jibecdn\.com|"jibe"|jibe-/i],
  ['cornerstone', /[a-z0-9-]+\.csod\.com[^"'\s<>]*/i],
  ['jobvite', /jobs\.jobvite\.com\/[a-z0-9_-]+/i],
  ['beamery', /beamery/i],
  ['bamboohr', /[a-z0-9-]+\.bamboohr\.com/i],
  ['brassring', /brassring\.com[^"'\s<>]*/i],
  ['radancy', /tmpwebeng\.com|radancy/i],
  ['softgarden', /[a-z0-9-]+\.softgarden\.io/i],
  ['altamira', /altamirahrm\.com|altamira-?recruiting/i],
  ['zucchetti', /zucchetti[^"'\s<>]*(?:recruit|selezione|candidat)[^"'\s<>]*/i],
  ['factorial', /[a-z0-9-]+\.factorialhr\.[a-z]+/i],
  ['join', /join\.com\/companies\/[a-z0-9_-]+/i],
];
// Condizioni d'uso degli ATS che hanno un'interfaccia pubblica documentata per mostrare gli annunci altrove
const TOS_ATS = {
  greenhouse: ['https://developers.greenhouse.io/job-board.html', 'consentito', 'Job Board API pubblica e documentata: "pull your jobs from Greenhouse ... to display on your careers page" (GET senza autenticazione).'],
  lever: ['https://github.com/lever/postings-api', 'consentito', 'Postings API pubblica e documentata per elencare gli annunci pubblicati (GET senza chiave).'],
  ashby: ['https://developers.ashbyhq.com/docs/public-job-posting-api', 'consentito', 'Public Job Posting API documentata: "list all published jobs" senza autenticazione.'],
  smartrecruiters: ['https://developers.smartrecruiters.com/docs/posting-api', 'consentito', 'Posting API pubblica e documentata per mostrare gli annunci pubblicati.'],
  recruitee: ['https://docs.recruitee.com/reference/intro-to-careers-site-api', 'consentito', 'Careers Site API pubblica e documentata ("public, no authentication").'],
  personio: ['https://developer.personio.de/docs/retrieving-open-job-positions', 'consentito', 'Feed XML pubblico documentato per pubblicare le posizioni aperte su altri siti.'],
  workable: ['https://help.workable.com/hc/en-us/articles/115012771647', 'silente', 'API pubblica del sito carriere Workable (widget): nessuna clausola trovata che la vieti.'],
  teamtailor: ['https://support.teamtailor.com/', 'silente', 'Feed RSS pubblico del sito carriere.'],
  breezy: ['https://breezy.hr/terms', 'silente', 'Feed JSON pubblico del portale carriere.'],
};

// --- Elenco da censire
function elencoDaTesto() {
  const out = [];
  let categoria = '';
  for (const riga of readFileSync('sources/censimento.txt', 'utf8').split('\n')) {
    if (riga.startsWith('## ')) { categoria = riga.slice(3).trim(); continue; }
    if (!riga.trim() || riga.startsWith('#')) continue;
    const [nome, dominio, settore, gruppo, carriere] = riga.split('|').map((s) => (s || '').trim());
    out.push({ nome, dominio, settore, gruppo, carriere: carriere ? [carriere] : [], categoria, tipo: 'da_censire' });
  }
  return out;
}
const BLOCCATE_NOTE = ['Leonardo', 'Accenture', 'Thales', 'Telespazio', 'MBDA', 'Engineering', 'Prysmian', 'Menarini', 'Snam', 'Fastweb', 'Sky', 'PwC', 'NTT Data', 'Eni', 'Plenitude', 'Poste', 'A2A', 'CDP', 'Allianz', 'Hera', 'Calzedonia', 'Carrefour', 'Moncler', 'MSC', 'Gruppo San Donato'];
const chiave = (n) => String(n || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');
function elencoBloccate() {
  const grandi = leggi('sources/grandi-aziende.json').aziende;
  return BLOCCATE_NOTE.map((n) => {
    const g = grandi.find((x) => chiave(x.nome) === chiave(n) || chiave(x.nome).startsWith(chiave(n)));
    const carriere = g ? [g.carriere, ...(g.altri || [])] : [];
    let dominio = '';
    try { dominio = new URL(carriere[0]).hostname.replace(/^www\./, ''); } catch {}
    return { nome: n, dominio, settore: '', gruppo: '', carriere, categoria: 'Già note come bloccate', tipo: 'ricontrollo_bloccata' };
  });
}
// Fonti già collegate: non le rileggiamo per intero, controlliamo robots, condizioni d'uso e una richiesta di prova
function endpointDi(az) {
  if (az.sitemaps?.length) return az.sitemaps[0];
  if (az.elenchi?.length) return az.elenchi[0];
  if (az.paginaElenco) return az.paginaElenco.replace('{n}', '1');
  switch (az.ats) {
    case 'greenhouse': return `https://boards-api${az.eu ? '.eu' : ''}.greenhouse.io/v1/boards/${az.slug}/jobs`;
    case 'lever': return `https://api${az.eu ? '.eu' : ''}.lever.co/v0/postings/${az.slug}?mode=json`;
    case 'ashby': return `https://api.ashbyhq.com/posting-api/job-board/${az.slug}`;
    case 'workable': return `https://apply.workable.com/api/v3/accounts/${az.slug}/jobs`;
    case 'recruitee': return `https://${az.slug}.recruitee.com/api/offers/`;
    case 'smartrecruiters': return `https://api.smartrecruiters.com/v1/companies/${az.slug}/postings?country=it`;
    case 'teamtailor': return `${(az.url || `https://${az.slug}.teamtailor.com`).replace(/\/$/, '')}/jobs.rss`;
    case 'personio': return `https://${az.slug}.jobs.personio.${az.dominio || 'de'}/xml?language=it`;
    case 'breezy': return `https://${az.slug}.breezy.hr/json`;
    case 'inrecruiting': return `https://${az.host || 'zinrec.intervieweb.it'}/${az.slug}/it/career`;
    case 'oracle': return `https://${az.host}/hcmRestApi/resources/latest/recruitingCEJobRequisitions?onlyData=true&finder=findReqs;siteNumber=${az.site},limit=25`;
    case 'successfactors': return `${az.url.replace(/\/$/, '')}/sitemap.xml`;
    case 'avature': return `${az.url.replace(/\/$/, '')}/SearchJobs/feed/`;
    case 'amazon': return 'https://www.amazon.jobs/it/search.json?country=ITA';
    case 'capgemini': return 'https://cg-jobstream-api.azurewebsites.net/api/job-search?country_code=it-it';
    case 'jibe': return `${az.url.replace(/\/$/, '')}/api/jobs?country=Italy`;
    default: return '';
  }
}
function elencoCollegate() {
  const conteggi = {};
  try {
    const righe = readFileSync('data/jobs.json', 'utf8').split('\n');
    for (const r of righe) {
      const m = r.match(/"azienda":"([^"]+)"/);
      if (m) conteggi[chiave(m[1])] = (conteggi[chiave(m[1])] || 0) + 1;
    }
  } catch {}
  const az = leggi('sources/aziende.json').aziende.map((a) => ({ ...a, tipoFonte: 'azienda' }));
  const ag = leggi('sources/agenzie.json').agenzie.map((a) => ({ ...a, tipoFonte: !a.fonte || a.fonte === 'agenzia' ? 'agenzia' : 'azienda', ats: a.fonte && a.fonte !== 'agenzia' ? a.fonte : 'sitemap' }));
  return [...az, ...ag].map((a) => {
    const endpoint = endpointDi(a);
    let dominio = '';
    try { dominio = new URL(endpoint || a.url).hostname.replace(/^(www|careers?|jobs|lavora|lavoro|carriere|api|boards-api)\./, ''); } catch {}
    return { nome: a.nome, dominio, settore: '', gruppo: '', carriere: [], categoria: a.tipoFonte === 'agenzia' ? 'Agenzie' : 'Già collegate', tipo: 'collegata', fonte: a, endpoint, annunciIeri: conteggi[chiave(a.nome)] || 0, attiva: a.attiva !== false };
  });
}

// --- Rete
async function scarica(url, accetta = 'text/html,application/xhtml+xml,*/*;q=0.8') {
  try {
    const r = await richiesta(url, { ms: 15000, accetta, tentativi: 0 });
    const testo = (await r.text()).slice(0, 2_000_000);
    if (r.url && new URL(r.url).host !== new URL(url).host && !(await robotsConsente(r.url).catch(() => true))) return { stato: 'robots', finale: r.url, testo: '' };
    if (sembraProtezione(testo)) { blocca(new URL(r.url || url).host, 'verifica anti-bot'); return { stato: 'protezione', finale: r.url || url, testo: '' }; }
    return { stato: r.status, finale: r.url || url, testo };
  } catch (e) {
    return { stato: e.bloccata || e.rallentata ? 'bloccata' : e.robots ? 'robots' : 'errore', finale: url, testo: '', errore: String(e.message).slice(0, 120) };
  }
}
const dominioBase = (u) => { try { return new URL(u).hostname.split('.').slice(-2).join('.'); } catch { return ''; } };
function linkDi(html, base) {
  const out = [];
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]{0,300}?)<\/a>/gi)) {
    try { out.push({ url: new URL(m[1].replace(/&amp;/g, '&'), base).href, testo: m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) }); } catch {}
  }
  return out;
}
const CHIAVI = /posizion|opportunit|lavora|career|carrier|\bjobs?\b|job-|vacanc|candidat|annunc|offerte-di-lavoro|join-?us|work-with-us|selezion|recruit|talent|unisciti/i;
const NO = /research|ricerca-e-|investor|press|news|prodott|product|shop|store|\/media\/|blog|\.(pdf|jpe?g|png|zip|docx?)(\?|$)/i;
const TOS_LINK = /termini|condizioni|terms|legal|note-legali|disclaimer|conditions|nutzungsbedingungen|avvertenze/i;

// --- Condizioni d'uso: cerchiamo un divieto esplicito di lettura automatica o di riutilizzo
const DIVIETO = /(vietat|proibit|non (?:è |e' )?(?:consentit|permess|ammess)|è fatto divieto|divieto|prohibit|not (?:be )?permitted|may not|must not|shall not|agree not to|you will not|forbidden|not allowed|untersagt|interdit)/i;
const AUTOMATICO = /(scrap(?:e|ing)|crawl(?:er|ing)|spider|\brobots?\b(?!\.txt)|\bbots?\b|mezzi automati|strumenti automati|sistemi automati|software automati|procedur[ae] automatic|automated (?:means|tools?|systems?|access|queries|process|software|scripts?)|automatic (?:means|devices?|tools?)|data mining|text and data mining|estrazione (?:automatica|sistematica|massiva)|estrazione (?:o|e\/o|e) (?:riutilizzazione|reimpiego|riutilizzo) sistematic|riutilizzazione sistematic|reimpiego sistematic|extraction (?:and\/or|or|and) re-?utili[sz]ation|systematic (?:extraction|retrieval)|harvest)/i;
const RIUSO = /(riproduzion|riutilizz|reproduc|re-?use|redistribu|copia(?:re)?\b|duplica)/i;
function analizzaTos(testo) {
  const t = testo.replace(/\s+/g, ' ');
  let generico = null;
  for (const m of t.matchAll(new RegExp(AUTOMATICO.source, 'gi'))) {
    const fin = t.slice(Math.max(0, m.index - 260), m.index + 260);
    if (DIVIETO.test(fin) && !/robots\.txt/i.test(m[0])) return { esito: 'vietato', estratto: fin.trim().slice(0, 400), tipo: 'lettura automatica' };
  }
  for (const m of t.matchAll(new RegExp(RIUSO.source, 'gi'))) {
    const fin = t.slice(Math.max(0, m.index - 200), m.index + 240);
    if (DIVIETO.test(fin) || /senza (?:il )?(?:preventiv[oa] )?(?:consenso|autorizzazione)|without (?:the )?(?:prior )?(?:written )?(?:consent|permission)/i.test(fin)) { generico = fin.trim().slice(0, 400); break; }
  }
  if (generico) return { esito: 'silente', estratto: generico, tipo: 'diritto d\'autore generico' };
  return { esito: 'silente', estratto: '', tipo: '' };
}

// --- Configurazione del lettore dall'indirizzo trovato
function configDa(ats, m, pagina) {
  const s = m.split(/[?#]/)[0];
  const ultimo = (re) => (s.match(re) || [])[1];
  switch (ats) {
    case 'greenhouse': { const slug = (m.match(/for=([a-z0-9_-]+)/i) || [])[1] || ultimo(/greenhouse\.io\/([a-z0-9_-]+)/i); return slug && slug !== 'embed' ? { ats, slug, eu: /\.eu\.greenhouse/i.test(m) } : null; }
    case 'lever': return { ats, slug: ultimo(/lever\.co\/([a-z0-9_.-]+)/i), eu: /eu\.lever/i.test(m) };
    case 'ashby': return { ats, slug: decodeURIComponent(ultimo(/ashbyhq\.com\/([A-Za-z0-9_.%-]+)/i) || '') };
    case 'workable': return { ats, slug: ultimo(/workable\.com\/([a-z0-9_-]+)/i) };
    case 'smartrecruiters': return { ats, slug: ultimo(/smartrecruiters\.com\/([A-Za-z0-9_-]+)/i) };
    case 'recruitee': { const slug = ultimo(/([a-z0-9-]+)\.recruitee\.com/i); return slug && slug !== 'app' && slug !== 'cdn' ? { ats, slug } : null; }
    case 'personio': { const x = m.match(/([a-z0-9-]+)\.jobs\.personio\.(de|com)/i); return x ? { ats, slug: x[1], dominio: x[2] } : null; }
    case 'teamtailor': { const slug = ultimo(/([a-z0-9-]+)\.teamtailor\.com/i); if (slug && !/^(scripts|cdn|assets|app|www)$/.test(slug)) return { ats, slug }; return pagina ? { ats, url: new URL(pagina).origin } : null; }
    case 'breezy': { const slug = ultimo(/([a-z0-9-]+)\.breezy\.hr/i); return slug && slug !== 'app' ? { ats, slug } : null; }
    case 'inrecruiting': { const x = m.match(/([a-z0-9-]+\.(?:intervieweb\.it|inrecruiting\.com))\/([a-z0-9_-]+)/i); return x && !/^(it|en|app|js|css|img)$/.test(x[2]) ? { ats, host: x[1], slug: x[2] } : null; }
    case 'successfactors': return /rmkcdn|jobs2web/i.test(m) && pagina ? { ats, url: new URL(pagina).origin } : { ats: 'successfactors-classico', url: m };
    case 'oracle': { const host = (m.match(/([a-z0-9-]+\.fa\.[a-z0-9-]+\.oraclecloud\.com)/i) || [])[1]; const site = (m.match(/sites\/(CX_?\d+)/i) || pagina?.match(/sites\/(CX_?\d+)/i) || [])[1]; return host && site ? { ats, host, site } : { ats: 'oracle-senza-sito', host }; }
    case 'avature': { const x = m.match(/https?:\/\/([a-z0-9-]+\.avature\.net\/[a-z0-9_-]+)/i) || m.match(/([a-z0-9-]+\.avature\.net\/[a-z0-9_-]+)/i); if (x) return { ats, url: `https://${x[1].replace(/^https?:\/\//, '')}` }; const y = m.match(/(https?:\/\/[a-z0-9.-]+\/(?:[a-z]{2}_[A-Z]{2}\/)?careers)\/(?:JobDetail|SearchJobs)/i); return y ? { ats, url: y[1] } : null; }
    default: return { ats, indirizzo: m.slice(0, 160) };
  }
}

// --- Campione di qualità con il lettore esistente
async function campione(cfg, nome) {
  const lettore = LETTORI[cfg.ats];
  if (!lettore) return null;
  const store = {};
  const t0 = Date.now();
  try {
    const lista = await contesto.run(store, () => conTempo(lettore({ nome, ...cfg }, { maxDettagli: 25 }), 4 * 60000));
    const scarti = {};
    const ok = [];
    const sospette = [];
    for (const g of lista) {
      let r;
      try { r = normalizza(g); } catch (e) { r = { scarto: 'errore' }; }
      if (r.annuncio) ok.push(r.annuncio);
      else {
        scarti[r.scarto] = (scarti[r.scarto] || 0) + 1;
        if (r.scarto === 'cifra non plausibile') sospette.push(`${g.titolo} | ${JSON.stringify(g.retribuzione || '')} | ${(g.testo || '').match(/.{0,70}(?:€|euro|RAL).{0,70}/i)?.[0] || ''}`.slice(0, 220));
      }
    }
    const italia = lista.length - (scarti['fuori Italia'] || 0) - (scarti['dati mancanti'] || 0);
    return { letti: lista.length, italia, conRal: ok.length, sospette: sospette.length, esempiSospetti: sospette.slice(0, 3), scarti, sec: Math.round((Date.now() - t0) / 1000), bloccata: store.bloccata || store.rallentata || null, robots: store.robots || null, esempi: ok.slice(0, 5).map((a) => ({ titolo: a.titolo, citta: a.citta, ral: `${a.ralAnnua.da}-${a.ralAnnua.a}`, dove: (a.dove || '').slice(0, 160), url: a.url })) };
  } catch (e) {
    return { errore: String(e.message).slice(0, 160), bloccata: store.bloccata || (e.bloccata || e.rallentata ? e.message : null), robots: store.robots || (e.robots ? e.url : null), sec: Math.round((Date.now() - t0) / 1000) };
  }
}

// --- Prova degli indirizzi "a slug" quando il sito non mostra l'ATS
const SLUG_ATS = ['greenhouse', 'lever', 'ashby', 'smartrecruiters', 'workable', 'recruitee', 'personio', 'teamtailor'];
function slugDi(az) {
  const b = az.nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\b(italia|italy|group|gruppo|spa|s\.p\.a\.)\b/g, '').trim();
  const dom = (az.dominio || '').split('.')[0];
  return [...new Set([b.replace(/[^a-z0-9]+/g, ''), b.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), dom].filter((s) => s && s.length > 2))].slice(0, 2);
}
async function provaSlug(az) {
  const trovati = [];
  await Promise.all(SLUG_ATS.map(async (ats) => {
    for (const slug of slugDi(az)) {
      try {
        const lista = await conTempo(LETTORI[ats]({ nome: az.nome, slug }, { maxDettagli: 0 }), 30000);
        if (lista.length) { trovati.push({ ats, slug, annunci: lista.length }); return; }
      } catch {}
    }
  }));
  return trovati.sort((a, b) => b.annunci - a.annunci);
}

// --- Censimento di un'azienda
async function censisci(az) {
  const r = { azienda: az.nome, gruppo: az.gruppo || '', settore: az.settore || '', categoria: az.categoria, tipo: az.tipo, dominio: az.dominio, pagine: [], ats: {}, note: [] };
  if (delGruppoEscluso(az.nome)) return { ...r, stato: 'esclusa', note: ['Gruppo escluso per conflitto di interessi'] };
  const home = az.dominio ? `https://www.${az.dominio.replace(/^www\./, '')}/` : '';
  const inizio = [...az.carriere];
  if (home) inizio.push(home);
  const coda = inizio.map((u, i) => ({ url: u, peso: 10 - i }));
  const visti = new Set();
  const domini = new Set(inizio.map(dominioBase).filter(Boolean));
  const tosLink = new Map();
  let jsonld = 0;
  let homeEsito = null;
  while (coda.length && visti.size < 14 && Date.now() < FINE) {
    coda.sort((a, b) => b.peso - a.peso);
    const { url } = coda.shift();
    if (visti.has(url)) continue;
    visti.add(url);
    const p = await scarica(url);
    r.pagine.push(`${p.stato} ${p.finale.slice(0, 120)}`);
    if (url === home) homeEsito = p.stato;
    if (!p.testo) continue;
    jsonld += (p.testo.match(/"JobPosting"/g) || []).length;
    for (const [ats, re] of FIRME) {
      const m = p.finale.match(re) || p.testo.match(re);
      if (m && !r.ats[ats]) r.ats[ats] = { trovato: m[0].slice(0, 160), pagina: p.finale };
    }
    for (const l of linkDi(p.testo, p.finale)) {
      if (visti.has(l.url) || NO.test(l.url) || !/^https?:/.test(l.url)) continue;
      if (TOS_LINK.test(l.url + ' ' + l.testo) && !/privacy|cookie/i.test(l.url + ' ' + l.testo) && domini.has(dominioBase(l.url))) tosLink.set(l.url, l.testo);
      const suAts = FIRME.slice(0, 18).some(([, re]) => re.test(l.url));
      const stessoDom = domini.has(dominioBase(l.url));
      const ok = CHIAVI.test(l.url) || CHIAVI.test(l.testo);
      if (suAts) coda.push({ url: l.url, peso: 9 });
      else if (stessoDom && ok) coda.push({ url: l.url, peso: /posizioni aperte|offerte di lavoro|open positions|job openings|search jobs|all jobs|cerca (?:le )?offert|vedi (?:le |tutte le )?(?:posizioni|offerte)|annunci/i.test(l.testo) ? 8 : /posizioni|open|offert|jobs|search|cerca|vacanc/i.test(l.url + ' ' + l.testo) ? 6 : /culture|cultura|benefit|valori|values|stories|storie|diversity|inclusion|well-?being|learning/i.test(l.url) ? 1 : 3 });
      else if (ok && /^(jobs|careers?|carriere|lavora\w*|lavoro|recruiting|talent)\./i.test(new URL(l.url).hostname)) coda.push({ url: l.url, peso: 7 });
    }
  }
  // pagine carriere su sottodominio o percorsi comuni, se dalla home non è uscito niente
  if (!Object.keys(r.ats).length && az.dominio && Date.now() < FINE) {
    const www = `https://www.${az.dominio}`;
    for (const u of [`https://careers.${az.dominio}/`, `https://jobs.${az.dominio}/`, `https://lavoraconnoi.${az.dominio}/`, `${www}/careers`, `${www}/it/careers`, `${www}/lavora-con-noi`, `${www}/it/lavora-con-noi`, `${www}/carriere`, `${www}/it/carriere`]) {
      if (visti.has(u)) continue;
      const p = await scarica(u);
      if (!p.testo) continue;
      r.pagine.push(`${p.stato} ${p.finale.slice(0, 120)}`);
      jsonld += (p.testo.match(/"JobPosting"/g) || []).length;
      for (const [ats, re] of FIRME) {
        const m = p.finale.match(re) || p.testo.match(re);
        if (m && !r.ats[ats]) r.ats[ats] = { trovato: m[0].slice(0, 160), pagina: p.finale };
      }
      if (Object.keys(r.ats).length) break;
    }
  }
  r.jsonld = jsonld;
  // sitemap degli annunci dichiarati in robots.txt (servono al lettore sitemap)
  r.sitemaps = [];
  for (const host of new Set(r.pagine.map((x) => { try { return new URL(x.split(' ')[1]).origin; } catch { return null; } }).filter(Boolean))) {
    try {
      await robotsConsente(host + '/');
      const rob = await ROBOTS.get(new URL(host).host);
      for (const m of String(rob?.testo || '').matchAll(/^\s*sitemap:\s*(\S+)/gim)) if (/job|career|carrier|offert|posizion|vacanc|lavor|annunc|position/i.test(m[1])) r.sitemaps.push(m[1]);
    } catch {}
  }
  r.home = homeEsito;
  const carrierePagina = r.pagine.map((x) => x.split(' ')[1]).find((u) => CHIAVI.test(u || '')) || az.carriere[0] || home;
  r.sito_carriere = carrierePagina || '';

  // lettore: dal primo ATS con lettore, altrimenti prova degli slug
  let cfg = null;
  for (const [ats, v] of Object.entries(r.ats)) {
    const c = configDa(ats, v.trovato, v.pagina);
    if (c && LETTORI[c.ats] && (c.slug || c.url || c.host)) { cfg = c; break; }
  }
  if (!cfg && Date.now() < FINE && !r.ats.workday) {
    const s = await provaSlug(az);
    r.provaSlug = s;
    if (s[0]) { cfg = { ats: s[0].ats, slug: s[0].slug }; r.note.push(`ATS trovato provando l'indirizzo "${s[0].slug}" su ${s[0].ats}: da confermare che sia proprio questa azienda`); }
  }
  // Workday: una sola richiesta di prova all'interfaccia pubblica, senza insistere
  if (!cfg && r.ats.workday) {
    const m = r.ats.workday.trovato.match(/([a-z0-9-]+)\.(wd\d+)\.myworkday(?:jobs|site)\.com\/(?:[a-z]{2}-[A-Z]{2}\/)?([A-Za-z0-9_-]+)/);
    if (m) {
      const url = `https://${m[1]}.${m[2]}.myworkdayjobs.com/wday/cxs/${m[1]}/${m[3]}/jobs`;
      try {
        const res = await richiesta(url, { metodo: 'POST', corpo: JSON.stringify({ limit: 1, offset: 0, searchText: 'Italia', appliedFacets: {} }), intestazioni: { 'Content-Type': 'application/json' }, accetta: 'application/json', tentativi: 0 });
        r.workday = { endpoint: url, stato: res.status };
      } catch (e) {
        r.workday = { endpoint: url, stato: e.bloccata || e.rallentata ? 'bloccata' : e.robots ? 'robots' : 'errore', errore: String(e.message).slice(0, 100) };
      }
    }
  }
  r.lettore = cfg;
  r.endpoint = cfg ? endpointDi(cfg) : r.workday?.endpoint || '';
  if (cfg && Date.now() < FINE) r.campione = await campione(cfg, az.nome);

  // robots.txt: dominio dell'ATS e dominio dell'azienda
  r.robots = {};
  for (const u of [r.endpoint, r.sito_carriere, home].filter(Boolean)) {
    try { r.robots[new URL(u).host] = await robotsConsente(u); } catch { r.robots[u] = null; }
  }
  // condizioni d'uso: quelle dell'ATS (se note) e quelle del sito dell'azienda
  r.tos = [];
  if (cfg && TOS_ATS[cfg.ats]) r.tos.push({ url: TOS_ATS[cfg.ats][0], esito: TOS_ATS[cfg.ats][1], estratto: TOS_ATS[cfg.ats][2], di: 'ATS' });
  const candidati = [...tosLink.keys()].sort((a, b) => (/termini|condizioni|terms|conditions/i.test(b) ? 1 : 0) - (/termini|condizioni|terms|conditions/i.test(a) ? 1 : 0)).slice(0, 2);
  for (const u of candidati) {
    const p = await scarica(u);
    if (!p.testo) continue;
    const a = analizzaTos(p.testo.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' '));
    r.tos.push({ url: p.finale, esito: a.esito, estratto: a.estratto, tipo: a.tipo, di: 'azienda' });
  }
  return decidi(r);
}

function decidi(r) {
  const c = r.campione;
  const robotsOk = Object.values(r.robots).every((v) => v !== false);
  const vietato = r.tos.find((t) => t.esito === 'vietato');
  const bloccata = c?.bloccata || (r.workday && ['bloccata', 429, 403].includes(r.workday.stato) ? `Workday: ${r.workday.stato}` : null) || (r.pagine.length && r.pagine.every((p) => /^(bloccata|protezione)/.test(p)) ? 'sito carriere: 403/429 o verifica anti-bot' : null);
  r.robots_ok = robotsOk;
  if (bloccata) { r.stato = 'bloccata'; r.note.push(String(bloccata)); }
  else if (!robotsOk) { r.stato = 'bloccata'; r.note.push(`robots.txt vieta: ${Object.entries(r.robots).filter(([, v]) => v === false).map(([h]) => h).join(', ')}`); }
  else if (vietato) { r.stato = 'vietata_tos'; }
  else if (c && !c.errore) {
    if (c.conRal >= 1 || c.italia >= 10) { r.stato = 'da_fare'; r.proposta = 'collegare'; }
    else { r.stato = 'in_attesa'; r.note.push(`lecita, ${c.italia} annunci in Italia, 0 con RAL: ricontrollo settimanale`); }
  } else if (c?.errore) { r.stato = 'da_fare'; r.note.push(`lettore ${r.lettore.ats}: ${c.errore}`); }
  else if (Object.keys(r.ats).length) { r.stato = 'da_fare'; r.note.push(`ATS ${Object.keys(r.ats).join(', ')}: serve un connettore o la configurazione`); }
  else if (r.jsonld || r.sitemaps?.length) { r.stato = 'da_fare'; r.note.push(`${r.jsonld ? `pagine con dati strutturati JobPosting (${r.jsonld})` : 'sitemap degli annunci in robots.txt'}${r.sitemaps?.length ? ` [${r.sitemaps.slice(0, 2).join(' ')}]` : ''}: leggibile col lettore sitemap, da configurare`); }
  else r.stato = 'portale_non_trovato';
  if (r.tos.some((t) => t.tipo === "diritto d'autore generico")) r.note.push("condizioni d'uso: clausola generica sulla riproduzione dei contenuti (noi mostriamo solo cifra, ruolo, luogo e una frase, con link all'originale)");
  return r;
}

// Fonti già collegate: robots e condizioni d'uso, una richiesta di prova, niente lettura completa
async function controllaCollegata(az) {
  const r = { azienda: az.nome, gruppo: '', settore: '', categoria: az.categoria, tipo: 'collegata', dominio: az.dominio, endpoint: az.endpoint, pagine: [], note: [], ats: {} };
  r.lettore = { ats: az.fonte.ats };
  r.robots = {};
  const home = az.dominio ? `https://www.${az.dominio}/` : '';
  for (const u of [az.endpoint, home].filter(Boolean)) {
    try { r.robots[new URL(u).host] = await robotsConsente(u); } catch { r.robots[u] = null; }
  }
  if (az.endpoint && !/adzuna|jooble/.test(az.endpoint)) {
    const p = await scarica(az.endpoint, 'application/json, application/xml, text/xml, text/html, */*');
    r.pagine.push(`${p.stato} ${p.finale.slice(0, 120)}`);
    r.prova = p.stato;
  }
  r.tos = [];
  if (TOS_ATS[az.fonte.ats]) r.tos.push({ url: TOS_ATS[az.fonte.ats][0], esito: TOS_ATS[az.fonte.ats][1], estratto: TOS_ATS[az.fonte.ats][2], di: 'ATS' });
  if (home) {
    const p = await scarica(home);
    const link = p.testo ? linkDi(p.testo, p.finale).filter((l) => TOS_LINK.test(l.url + ' ' + l.testo) && !/privacy|cookie/i.test(l.url + ' ' + l.testo)) : [];
    for (const l of link.slice(0, 2)) {
      const q = await scarica(l.url);
      if (!q.testo) continue;
      const a = analizzaTos(q.testo.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' '));
      r.tos.push({ url: q.finale, esito: a.esito, estratto: a.estratto, tipo: a.tipo, di: 'azienda' });
    }
  }
  r.robots_ok = Object.values(r.robots).every((v) => v !== false);
  r.annunciIeri = az.annunciIeri;
  r.stato = !az.attiva ? 'bloccata' : ['bloccata', 'protezione'].includes(r.prova) ? 'bloccata' : !r.robots_ok ? 'bloccata' : r.tos.some((t) => t.esito === 'vietato') ? 'vietata_tos' : 'collegata';
  if (!az.attiva) r.note.push('spenta da prima del censimento: protezione anti-bot');
  if (r.stato !== 'collegata' && az.attiva) r.note.push(`ATTENZIONE: fonte attiva fino a ieri, il censimento propone "${r.stato}"`);
  if (r.tos.some((t) => t.tipo === "diritto d'autore generico")) r.note.push("condizioni d'uso: clausola generica sulla riproduzione dei contenuti");
  return r;
}

// --- Giro
const collegate = elencoCollegate();
const giaDentro = new Set(collegate.map((a) => chiave(a.nome)));
const lista = [...collegate, ...elencoBloccate(), ...elencoDaTesto().filter((a) => !giaDentro.has(chiave(a.nome)))].filter((a) => !solo || solo.has(a.nome.toLowerCase()))
  .filter((a) => !process.env.CENSIMENTO_CATEGORIA || new RegExp(process.env.CENSIMENTO_CATEGORIA, 'i').test(a.categoria || ''));
const fileOut = 'data/censimento.json';
// anche un giro parziale (solo alcune aziende) si unisce ai risultati precedenti: non li cancella
const precedenti = existsSync(fileOut) ? leggi(fileOut).aziende || [] : [];
const risultati = [];
let i = 0;
const paralleli = Number(process.env.CENSIMENTO_PARALLELI || 12);
console.log(`Censimento di ${lista.length} fonti, ${paralleli} alla volta, fino a ${new Date(FINE).toISOString()}`);
await Promise.all(Array.from({ length: paralleli }, async () => {
  while (i < lista.length) {
    const az = lista[i++];
    if (Date.now() > FINE) { risultati.push({ azienda: az.nome, categoria: az.categoria, tipo: az.tipo, stato: 'da_fare', note: ['non censita: tempo finito, riprende al prossimo giro'] }); continue; }
    try {
      const t0 = Date.now();
      const r = az.tipo === 'collegata' ? await controllaCollegata(az) : await conTempo(censisci(az), 12 * 60000);
      r.secondi = Math.round((Date.now() - t0) / 1000);
      risultati.push(r);
      console.log(`CENS ${JSON.stringify({ azienda: r.azienda, stato: r.stato, ats: r.lettore?.ats || Object.keys(r.ats || {}).join('+'), italia: r.campione?.italia, ral: r.campione?.conRal, robots: r.robots_ok, tos: (r.tos || []).map((t) => t.esito).join('+'), note: r.note, sec: r.secondi })}`);
      if (process.env.CENSIMENTO_DETTAGLI) console.log(`DETT ${JSON.stringify({ azienda: r.azienda, pagine: r.pagine, ats: r.ats, provaSlug: r.provaSlug, sitemaps: r.sitemaps, robots: r.robots, tos: r.tos, workday: r.workday, campione: r.campione })}`);
    } catch (e) {
      risultati.push({ azienda: az.nome, categoria: az.categoria, tipo: az.tipo, stato: 'da_fare', note: [`errore del censimento: ${String(e.message).slice(0, 120)}`] });
      console.log(`CENS ${JSON.stringify({ azienda: az.nome, errore: e.message })}`);
    }
  }
}));

// unisce con i risultati precedenti (un giro parziale non cancella quelli già fatti)
const perNome = new Map(precedenti.map((r) => [chiave(r.azienda), r]));
for (const r of risultati) if (!(r.note || []).some((n) => n.startsWith('non censita')) || !perNome.has(chiave(r.azienda))) perNome.set(chiave(r.azienda), r);
const tutti = [...perNome.values()];
writeFileSync(fileOut, JSON.stringify({ aggiornato: new Date().toISOString(), aziende: tutti }, null, 1) + '\n');

// registro: una voce per fonte; le scelte già fatte a mano (verifica_manuale, stato collegata) restano
// solo le aziende censite in questo giro: i risultati vecchi del file non devono sovrascrivere scelte fatte dopo
const registro = caricaRegistro();
for (const r of risultati.filter((x) => !(x.note || []).some((n) => n.startsWith('non censita')))) {
  let v = voceRegistro(registro, r.azienda);
  if (!v) { v = { azienda: r.azienda }; registro.push(v); }
  const tosAz = (r.tos || []).find((t) => t.di === 'azienda' && t.esito === 'vietato') || (r.tos || []).find((t) => t.di === 'azienda' && t.estratto) || (r.tos || []).find((t) => t.di === 'azienda');
  const tosAts = (r.tos || []).find((t) => t.di === 'ATS');
  const peggiore = (r.tos || []).find((t) => t.esito === 'vietato') || tosAz || tosAts;
  Object.assign(v, {
    gruppo: r.gruppo || v.gruppo || '',
    settore: r.settore || v.settore || '',
    sito_carriere: r.sito_carriere || v.sito_carriere || '',
    ats: r.lettore?.ats || Object.keys(r.ats || {})[0] || v.ats || '',
    endpoint: r.endpoint || v.endpoint || '',
    robots_ok: r.robots_ok !== false,
    robots_controllato_il: OGGI,
    tos_url: [tosAts?.url, tosAz?.url].filter(Boolean).join(' ; '),
    tos_esito: peggiore?.esito || 'silente',
    tos_estratto: (peggiore?.estratto || '').slice(0, 400),
    stato: v.verifica_manuale && v.stato === 'collegata' && r.stato === 'da_fare' ? 'collegata' : r.stato,
    annunci_italia: r.campione?.italia ?? (r.tipo === 'collegata' ? r.annunciIeri ?? 0 : 0),
    tasso_ral: r.campione?.italia ? Math.round((r.campione.conRal / r.campione.italia) * 100) / 100 : (r.tipo === 'collegata' ? null : 0),
    verifica_manuale: v.verifica_manuale || '',
    note: [r.tipo === 'collegata' ? `fonte già collegata (${r.categoria}); annunci con RAL nell'ultimo giro: ${r.annunciIeri}` : '', r.proposta ? `PROPOSTA: collegare (${r.campione?.italia} in Italia, ${r.campione?.conRal} con RAL nel campione)` : '', ...(r.note || [])].filter(Boolean).join(' | ').slice(0, 600),
  });
  if (r.tipo === 'collegata') v.tipo_fonte = r.categoria === 'Agenzie' ? 'agenzia' : 'azienda';
  else v.tipo_fonte = /Agenzie/.test(r.categoria || '') ? 'agenzia' : 'azienda';
  v.categoria = r.categoria;
}
salvaRegistro(registro);

// riepilogo
process.exitCode = 0;
const per = (f) => tutti.reduce((m, r) => { const k = f(r) || '—'; m[k] = (m[k] || 0) + 1; return m; }, {});
console.log('\nPER STATO ' + JSON.stringify(per((r) => r.stato)));
console.log('PER ATS ' + JSON.stringify(per((r) => r.lettore?.ats || Object.keys(r.ats || {})[0])));
const proposte = tutti.filter((r) => r.proposta);
console.log(`PROPOSTE DA COLLEGARE ${proposte.length}: annunci in Italia nel campione ${proposte.reduce((s, r) => s + (r.campione?.italia || 0), 0)}, con RAL ${proposte.reduce((s, r) => s + (r.campione?.conRal || 0), 0)}`);
if (process.env.GITHUB_STEP_SUMMARY) {
  const righe = ['## Censimento fonti', '', `Fonti censite: ${tutti.length}`, '', '| Stato | Fonti |', '|---|---|', ...Object.entries(per((r) => r.stato)).map(([k, n]) => `| ${k} | ${n} |`)];
  writeFileSync(process.env.GITHUB_STEP_SUMMARY, righe.join('\n') + '\n', { flag: 'a' });
}
process.exit(0);
