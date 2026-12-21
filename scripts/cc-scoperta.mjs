// Scoperta delle aziende sugli ATS attraverso l'indice pubblico di Common Crawl.
// Common Crawl serve SOLO a sapere quali aziende esistono su un ATS: gli annunci si leggono poi dalle API ufficiali.
//
// Uso:
//   node scripts/cc-scoperta.mjs conta                 -> pagine dell'indice per ogni schema (nessun download)
//   node scripts/cc-scoperta.mjs raccogli [minuti]     -> slug per ATS in data/scoperta/slug-cc.json
//   node scripts/cc-scoperta.mjs conferma [minuti]     -> chiama le API degli ATS, scrive data/scoperta/confermate.json
//
// Ritmo verso index.commoncrawl.org: una richiesta alla volta, 3 secondi di pausa, attesa lunga se il server è carico.
import { delGruppoEscluso } from '../src/gruppo-escluso.js';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { richiesta, robotsConsente, ROBOTS, Bloccata, VietataRobots } from './rete.mjs';
// nella scoperta un 429 vale come blocco: ci si ferma al primo (regola di Christian per i giri della domenica)
const ferma = (e) => e instanceof Bloccata || Boolean(e?.rallentata);

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const CARTELLA = join(root, 'data/scoperta');
mkdirSync(CARTELLA, { recursive: true });
const FILE_SLUG = join(CARTELLA, 'slug-cc.json');
const FILE_CONF = join(CARTELLA, 'confermate.json');
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const INDICE = 'https://index.commoncrawl.org';

// Schemi da interrogare. slug(u) riceve un URL e restituisce l'identificativo dell'azienda (o null).
const primo = (u) => decodeURIComponent(u.pathname.split('/')[1] || '').trim();
const sotto = (dominio) => (u) => (u.hostname.endsWith(dominio) ? u.hostname.slice(0, -dominio.length).replace(/\.$/, '').split('.').pop() : null);
const NO = new Set(['', 'embed', 'v1', 'api', 'j', 'jobs', 'www', 'app', 'careers', 'career', 'static', 'assets', 'login', 'signin', 'robots.txt', 'favicon.ico', 'sitemap.xml', 'privacy', 'terms', 'help', 'support', 'blog', 'status', 'cdn', 'images', 'search', 'oauth', 'auth', 'admin', 'en', 'de', 'it', 'fr', 'es']);
export const SCHEMI = [
  { ats: 'greenhouse', url: 'boards.greenhouse.io/*', slug: (u) => u.searchParams.get('for') || primo(u) },
  { ats: 'greenhouse', url: 'job-boards.greenhouse.io/*', slug: (u) => u.searchParams.get('for') || primo(u) },
  { ats: 'greenhouse', eu: true, url: 'job-boards.eu.greenhouse.io/*', slug: (u) => u.searchParams.get('for') || primo(u) },
  { ats: 'lever', url: 'jobs.lever.co/*', slug: primo },
  { ats: 'lever', eu: true, url: 'jobs.eu.lever.co/*', slug: primo },
  { ats: 'ashby', url: 'jobs.ashbyhq.com/*', slug: primo },
  { ats: 'workable', url: 'apply.workable.com/*', slug: primo },
  { ats: 'smartrecruiters', url: 'jobs.smartrecruiters.com/*', slug: primo },
  { ats: 'smartrecruiters', url: 'careers.smartrecruiters.com/*', slug: primo },
  { ats: 'recruitee', url: '*.recruitee.com', slug: sotto('recruitee.com') },
  { ats: 'personio', dominio: 'de', url: '*.jobs.personio.de', slug: sotto('jobs.personio.de') },
  { ats: 'personio', dominio: 'com', url: '*.jobs.personio.com', slug: sotto('jobs.personio.com') },
  { ats: 'teamtailor', url: '*.teamtailor.com', slug: sotto('teamtailor.com') },
  { ats: 'bamboohr', url: '*.bamboohr.com', slug: sotto('bamboohr.com'), filtro: /\/careers/ },
  { ats: 'join', url: 'join.com/companies/*', slug: (u) => decodeURIComponent(u.pathname.split('/')[2] || '') },
  { ats: 'breezy', url: '*.breezy.hr', slug: sotto('breezy.hr') },
  // domini da verificare: se l'indice non ha righe, lo schema è sbagliato o non usato
  { ats: 'inrecruiting', url: 'zinrec.intervieweb.it/*', slug: primo },
  { ats: 'inrecruiting', url: '*.intervieweb.it', slug: (u) => (u.hostname === 'zinrec.intervieweb.it' ? primo(u) : sotto('intervieweb.it')(u)) },
  { ats: 'altamira', url: '*.altamirarecruiting.com', slug: sotto('altamirarecruiting.com') },
  { ats: 'altamira', url: '*.altamirahrm.com', slug: sotto('altamirahrm.com') },
  { ats: 'factorial', url: '*.factorialhr.com', slug: sotto('factorialhr.com') },
  { ats: 'factorial', url: '*.factorialhr.it', slug: sotto('factorialhr.it') },
  { ats: 'zoho', url: '*.zohorecruit.eu', slug: sotto('zohorecruit.eu') },
  { ats: 'zoho', url: '*.zohorecruit.com', slug: sotto('zohorecruit.com') },
];

// Parole che fanno pensare all'Italia (solo prefiltro: la conferma arriva dall'API dell'ATS)
export const ITALIA = /\b(ital(y|ia|ian[oa]?|ien)|milan[oe]?|rom[ae]|turin|torino|bologna|firenze|florence|napoli|naples|padova|padua|verona|bergamo|brescia|genova|genoa|bari|catania|palermo|venezia|venice|trieste|modena|parma|pisa|cagliari|lecce|ancona|perugia|trento|bolzano|vicenza|treviso|udine|monza|como|varese|pescara|salerno|reggio|remote[-_ ]?(eu|emea|europe)|emea|europe|srl|s-r-l|spa|s-p-a|italiana|lavora-con-noi|lavoro|stage|tirocinio|sviluppatore|ingegnere|commerciale|impiegat[oa]|addett[oa]|responsabile)\b/i;

// La CDX API si usa solo se l'indice Parquet non basta (decisione di Christian del 17/12).
// robots.txt di index.commoncrawl.org vieta tutto ai crawler, ma lo stesso file dice:
// "this file is for crawlers, and doesn't mean that you should not talk to the CDX API."
// Controlliamo la frase a ogni esecuzione: se sparisce, ci fermiamo.
const FRASE_CDX = "doesn't mean that you should not talk to the CDX API";
let permessoApi = null;
async function apiPermessa() {
  if (permessoApi !== null) return permessoApi;
  await robotsConsente(`${INDICE}/collinfo.json`);
  const r = await ROBOTS.get(new URL(INDICE).host);
  permessoApi = String(r?.testo || '').includes(FRASE_CDX);
  console.log(permessoApi ? `robots.txt di Common Crawl: permesso esplicito per la CDX API ("${FRASE_CDX}")` : 'robots.txt di Common Crawl: la frase che permette la CDX API non c\'è più: mi fermo');
  return permessoApi;
}

async function chiama(url, tentativi = 6) {
  const cdx = url.startsWith(`${INDICE}/CC-MAIN-`);
  if (cdx && !(await apiPermessa())) throw new VietataRobots(url);
  for (let t = 0; ; t++) {
    await pausa(3000);
    try {
      const res = await richiesta(url, { ms: 120000, tentativi: 0, accetta: 'application/json,text/plain', rispettaRobots: !cdx });
      if (res.status === 404) return '';
      if (res.status >= 500) throw new Error(`HTTP ${res.status}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (e) {
      if (ferma(e) || e instanceof VietataRobots) throw e;
      if (t >= tentativi) throw e;
      const attesa = Math.min(300000, 20000 * 2 ** t);
      console.log(`  indice lento (${e.message}): aspetto ${attesa / 1000}s`);
      await pausa(attesa);
    }
  }
}

async function raccolte(n = 4) {
  const lista = JSON.parse(await chiama(`${INDICE}/collinfo.json`));
  return lista.slice(0, n).map((c) => c.id);
}

async function pagine(crawl, schema) {
  const t = await chiama(`${INDICE}/${crawl}-index?url=${encodeURIComponent(schema.url)}&output=json&showNumPages=true`);
  try { return JSON.parse(t).pages ?? 0; } catch { return 0; }
}

const chiaveSlug = (s, slug) => `${s.ats}${s.eu ? '-eu' : ''}${s.dominio ? '-' + s.dominio : ''}:${slug.toLowerCase()}`;

async function conta() {
  const crawl = await raccolte(4);
  console.log('raccolte:', crawl.join(', '));
  for (const s of SCHEMI) {
    const p = await pagine(crawl[0], s);
    console.log(`CONTA ${JSON.stringify({ ats: s.ats, url: s.url, crawl: crawl[0], pagine: p })}`);
  }
}

async function raccogli(minuti = 300) {
  const fine = Date.now() + minuti * 60000;
  const crawl = await raccolte(4);
  const stato = existsSync(FILE_SLUG) ? JSON.parse(readFileSync(FILE_SLUG, 'utf8')) : { fatti: {}, slug: {} };
  console.log('raccolte:', crawl.join(', '));
  let nuove = 0;
  for (const c of crawl) {
    for (const s of SCHEMI) {
      const k = `${c}|${s.url}`;
      if (stato.fatti[k]?.finito) continue;
      let tot;
      try { tot = stato.fatti[k]?.pagine ?? await pagine(c, s); } catch (e) { console.log(`ERRORE ${k}: ${e.message}`); if (ferma(e)) return salva(stato); continue; }
      stato.fatti[k] = stato.fatti[k] || { pagine: tot, lette: 0 };
      for (let p = stato.fatti[k].lette; p < tot; p++) {
        if (Date.now() > fine) { console.log('tempo finito: riprendo alla prossima esecuzione'); return salva(stato); }
        let testo;
        try {
          testo = await chiama(`${INDICE}/${c}-index?url=${encodeURIComponent(s.url)}&output=json&fl=url,status&filter=status:200&page=${p}`);
        } catch (e) { console.log(`ERRORE ${k} p${p}: ${e.message}`); if (ferma(e)) return salva(stato); break; }
        for (const riga of testo.split('\n')) {
          if (!riga) continue;
          let u;
          try { u = new URL(JSON.parse(riga).url); } catch { continue; }
          if (s.filtro && !s.filtro.test(u.pathname)) continue;
          let slug = s.slug(u);
          if (!slug) continue;
          slug = slug.replace(/[?#].*$/, '');
          if (delGruppoEscluso(slug, u.hostname)) continue; // gruppo escluso per conflitto di interessi: nemmeno negli elenchi
          if (NO.has(slug.toLowerCase()) || slug.length > 80 || /\s{2}|[<>"]/.test(slug)) continue;
          const ck = chiaveSlug(s, slug);
          const v = stato.slug[ck] || (stato.slug[ck] = { ats: s.ats, slug, ...(s.eu ? { eu: true } : {}), ...(s.dominio ? { dominio: s.dominio } : {}), url: 0, italia: 0, esempi: [] });
          if (v.url === 0) nuove++;
          v.url++;
          const testoUrl = decodeURIComponent(u.pathname + ' ' + u.search).replace(/[-_+/]/g, ' ');
          if (ITALIA.test(testoUrl) || ITALIA.test(slug)) { v.italia++; if (v.esempi.length < 3) v.esempi.push(u.href.slice(0, 200)); }
        }
        stato.fatti[k].lette = p + 1;
        if (p % 10 === 9) salva(stato);
      }
      stato.fatti[k].finito = true;
      console.log(`FATTO ${k}: ${tot} pagine, slug totali ${Object.keys(stato.slug).length}`);
      salva(stato);
    }
  }
  console.log(`nuovi slug: ${nuove}`);
  salva(stato);
}
function salva(stato) { writeFileSync(FILE_SLUG, JSON.stringify(stato) + '\n'); }

// --- Conferma dalle API ufficiali degli ATS -------------------------------------------------
export const PRUDENTI = new Set(['workable', 'personio', 'recruitee']);
export const daRiprovareCC = (ats, errore) => PRUDENTI.has(ats) && /HTTP 4(?:29|03)|bloccat|challenge|captcha/i.test(errore || '');

async function conferma(minuti = 300) {
  const { LETTORI } = await import('./fonti.mjs');
  const { inItalia } = await import('../src/extract.js');
  const { analizza } = await import('../src/analyzer.js');
  const stato = JSON.parse(readFileSync(FILE_SLUG, 'utf8'));
  const conf = existsSync(FILE_CONF) ? JSON.parse(readFileSync(FILE_CONF, 'utf8')) : { provate: {}, confermate: {} };
  const fine = Date.now() + minuti * 60000;
  const supportati = new Set(Object.keys(LETTORI));
  // prima gli slug con indizi italiani, poi quelli più presenti nell'indice
  // Workable, Personio e Recruitee ci hanno risposto 429/403 al primo giro (17/12): niente riprove in massa.
  // Si riprovano le singole aziende, una alla volta, con una pausa lunga tra l'una e l'altra,
  // e al primo 429/403/challenge ci si ferma su tutto l'ATS fino al giro successivo.
  const PAUSA_PRUDENTI = Number(process.env.CC_PAUSA_PRUDENTI || 30000);
  const daRiprovare = (k, v) => daRiprovareCC(v.ats, conf.provate[k]?.errore);
  const lista = Object.entries(stato.slug).filter(([k, v]) => supportati.has(v.ats) && v.ats !== 'inrecruiting' && (!conf.provate[k] || daRiprovare(k, v)))
    .sort((a, b) => (b[1].italia > 0) - (a[1].italia > 0) || b[1].url - a[1].url);
  console.log(`da provare: ${lista.length} (con indizi italiani: ${lista.filter(([, v]) => v.italia > 0).length})`);
  // una coda per ATS, gli ATS in parallelo (domini diversi), ogni ATS al suo ritmo
  const perAts = {};
  for (const x of lista) (perAts[x[1].ats] = perAts[x[1].ats] || []).push(x);
  const bloccati = new Set();
  const SOTTODOMINI = new Set(['personio', 'recruitee', 'teamtailor', 'breezy']);
  await Promise.all(Object.entries(perAts).map(async ([ats, voci]) => {
    for (const [k, v] of voci) {
      if (Date.now() > fine || bloccati.has(ats)) return;
      if (PRUDENTI.has(ats)) await new Promise((r) => setTimeout(r, PAUSA_PRUDENTI));
      try {
        const annunci = await LETTORI[ats]({ nome: '', slug: v.slug, eu: v.eu, dominio: v.dominio }, { maxDettagli: 0 });
        const ita = annunci.filter((g) => inItalia(g.luogo) || (g.remoto && /europe|emea|\beu\b|ital|anywhere|worldwide/i.test(g.luogo || '')));
        const conRal = ita.filter((g) => g.retribuzione || (g.testo && analizza(`${g.titolo}\n${g.testo}`).cifra));
        conf.provate[k] = { annunci: annunci.length, italia: ita.length, ral: conRal.length };
        if (ita.length) {
          conf.confermate[k] = { ...v, esempi: undefined, nome: annunci.find((g) => g.azienda && g.azienda !== v.slug)?.azienda || v.slug, annunci: annunci.length, italia: ita.length, ral: conRal.length, titoli: ita.slice(0, 5).map((g) => g.titolo), il: new Date().toISOString().slice(0, 10) };
          console.log(`+ ${k}: ${ita.length} in Italia, ${conRal.length} con cifra`);
        }
      } catch (e) {
        conf.provate[k] = { errore: String(e.message).slice(0, 80) };
        // ATS con un sottodominio per azienda (Personio, Recruitee, Teamtailor, Breezy): il blocco vale solo per quell'azienda.
        // ATS con un host unico (Workable, Greenhouse, Lever, Ashby, SmartRecruiters): ci fermiamo su tutto l'ATS.
        if (ferma(e) && (!SOTTODOMINI.has(ats) || PRUDENTI.has(ats))) { bloccati.add(ats); console.log(`ATS ${ats} BLOCCATO (${e.message}): mi fermo su questo ATS fino al prossimo giro`); }
        else if (ferma(e)) console.log(`  ${k}: ${e.message} (solo questa azienda)`);
      }
      if (Object.keys(conf.provate).length % 50 === 0) writeFileSync(FILE_CONF, JSON.stringify(conf) + '\n');
    }
  }));
  writeFileSync(FILE_CONF, JSON.stringify(conf) + '\n');
  const c = Object.values(conf.confermate);
  console.log(`RIEPILOGO ${JSON.stringify({ provate: Object.keys(conf.provate).length, confermate: c.length, conRal: c.filter((x) => x.ral > 0).length, annunciItalia: c.reduce((s, x) => s + x.italia, 0), annunciRal: c.reduce((s, x) => s + x.ral, 0), bloccati: [...bloccati] })}`);
}

// --- Le aziende confermate (annunci italiani oggi) entrano nel registro come da_fare -----------
async function registra() {
  const { caricaRegistro, salvaRegistro, voceRegistro } = await import('./registro.mjs');
  const conf = JSON.parse(readFileSync(FILE_CONF, 'utf8'));
  const registro = caricaRegistro();
  const config = JSON.parse(readFileSync(join(root, 'sources/aziende.json'), 'utf8')).aziende;
  const giaSlug = new Set([...config.map((a) => `${a.ats}:${String(a.slug || '').toLowerCase()}`), ...registro.map((v) => `${v.ats}:${String(v.endpoint || '').toLowerCase()}`)]);
  let nuove = 0;
  for (const c of Object.values(conf.confermate)) {
    if (giaSlug.has(`${c.ats}:${c.slug.toLowerCase()}`)) continue;
    const nome = c.nome && c.nome !== c.slug ? c.nome : c.slug;
    if (voceRegistro(registro, nome)) continue;
    registro.push({ azienda: nome, ats: c.ats, endpoint: c.slug, stato: 'da_fare', tipo_fonte: 'azienda', categoria: 'Scoperta Common Crawl', annunci_italia: c.italia, note: `Scoperta con Common Crawl il ${c.il}: ${c.italia} annunci in Italia oggi, ${c.ral} con cifra (API ufficiale ${c.ats}${c.eu ? ' eu' : ''}${c.dominio ? ' ' + c.dominio : ''}, slug "${c.slug}"). Da fare: condizioni d'uso, robots.txt, campione, verifica a mano. Esempi: ${(c.titoli || []).slice(0, 3).join(' | ')}`.slice(0, 600) });
    nuove++;
  }
  salvaRegistro(registro);
  console.log(`REGISTRA ${JSON.stringify({ nuove, confermate: Object.keys(conf.confermate).length })}`);
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === 'conta') await conta();
else if (cmd === 'raccogli') await raccogli(Number(arg) || 300);
else if (cmd === 'conferma') await conferma(Number(arg) || 300);
else if (cmd === 'registra') await registra();
else console.log('uso: conta | raccogli [minuti] | conferma [minuti]');
