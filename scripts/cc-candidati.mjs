// Fase 3 per le aziende scoperte con Common Crawl: per ogni azienda confermata con annunci con RAL
// legge gli annunci dall'API ufficiale dell'ATS, conta gli annunci con RAL per settore (qualificati prima),
// trova il sito dell'azienda dalla pagina dell'ATS (per controllare che lo slug sia davvero quell'azienda)
// e scrive sources/prova-cc.json in ordine di priorità, pronto per scripts/verifica.mjs.
// Stampa una riga "CAND {...}" per azienda.
// Uso: node scripts/cc-candidati.mjs [minuti]
import { readFileSync, writeFileSync } from 'node:fs';
import { LETTORI } from './fonti.mjs';
import { leggiTesto, contesto } from './rete.mjs';
import { normalizza } from '../src/normalizza.js';
import { caricaRegistro, voceRegistro, caricaDecisioni, spenta } from './registro.mjs';

const QUALIFICATI = new Set(['Tech e IT', 'Ingegneria e R&D', 'Finanza e amministrazione', 'Consulenza e progetti', 'Vendite e business', 'Marketing e design', 'HR e paghe', 'Legale e compliance', 'Segreteria e uffici']);
const FINE = Date.now() + Number(process.argv[2] || 50) * 60000;
const conf = JSON.parse(readFileSync('data/scoperta/confermate.json', 'utf8')).confermate;
const registro = caricaRegistro();
const decisioni = caricaDecisioni();
const ATS_HOST = /greenhouse\.io|lever\.co|ashbyhq\.com|workable\.com|recruitee\.com|personio\.(de|com)|teamtailor(-cdn)?\.com|breezy\.hr|smartrecruiters\.com|linkedin\.com|facebook\.com|instagram\.com|twitter\.com|x\.com|youtube\.com|tiktok\.com|glassdoor|indeed|google|gstatic|cloudflare|cookiebot|onetrust|iubenda|apple\.com|microsoft\.com|w3\.org|schema\.org|jsdelivr|unpkg|fonts\.|cdn\.|amazonaws|hubspot|typeform|vimeo|wistia|calendly/i;

function paginaBacheca(c) {
  if (c.ats === 'greenhouse') return `https://${c.eu ? 'job-boards.eu' : 'job-boards'}.greenhouse.io/${c.slug}`;
  if (c.ats === 'lever') return `https://jobs.${c.eu ? 'eu.' : ''}lever.co/${c.slug}`;
  if (c.ats === 'ashby') return `https://jobs.ashbyhq.com/${c.slug}`;
  if (c.ats === 'teamtailor') return `https://${c.slug}.teamtailor.com/`;
  if (c.ats === 'breezy') return `https://${c.slug}.breezy.hr/`;
  if (c.ats === 'recruitee') return `https://${c.slug}.recruitee.com/`;
  if (c.ats === 'personio') return `https://${c.slug}.jobs.personio.${c.dominio || 'de'}/`;
  return null;
}
// Sito dell'azienda dichiarato nella pagina dell'ATS (logo, "sito web dell'azienda", publicWebsite di Ashby)
function sitoDa(html, base) {
  const diretto = (html.match(/"publicWebsite"\s*:\s*"([^"]+)"/) || html.match(/"websiteUrl"\s*:\s*"([^"]+)"/) || [])[1];
  if (diretto) return diretto;
  const conteggi = new Map();
  for (const m of html.matchAll(/href="(https?:\/\/[^"#?]+)[^"]*"/gi)) {
    let u;
    try { u = new URL(m[1]); } catch { continue; }
    if (ATS_HOST.test(u.host) || u.host === new URL(base).host) continue;
    const h = u.host.replace(/^www\./, '');
    conteggi.set(h, (conteggi.get(h) || 0) + 1 + (/logo|header|website|sito/i.test(html.slice(Math.max(0, m.index - 200), m.index)) ? 5 : 0));
  }
  return [...conteggi].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
}

// CC_SALTA=1: salta le aziende già nell'elenco sources/cc-ordine.json (per aggiungerne altre in coda)
const giaInElenco = process.env.CC_SALTA ? new Set(JSON.parse(readFileSync('sources/cc-ordine.json', 'utf8')).fonti.map((f) => `${f.ats}:${f.slug}`)) : new Set();
const lista = Object.values(conf).filter((c) => c.ral > 0 && c.ats !== 'workable' && !giaInElenco.has(`${c.ats}:${c.slug}`)).sort((a, b) => b.ral - a.ral);
const risultati = [];
for (const c of lista) {
  if (Date.now() > FINE) break;
  const v = voceRegistro(registro, c.nome) || voceRegistro(registro, c.slug);
  if (v && (spenta(v, decisioni) || v.stato === 'collegata')) { console.log(`SALTA ${JSON.stringify({ slug: c.slug, stato: v.stato })}`); continue; }
  const store = {};
  const r = { ats: c.ats, slug: c.slug, ...(c.eu ? { eu: true } : {}), ...(c.dominio ? { dominio: c.dominio } : {}), nome: c.nome };
  try {
    await contesto.run(store, async () => {
      const annunci = await LETTORI[c.ats]({ nome: '', slug: c.slug, eu: c.eu, dominio: c.dominio }, { maxDettagli: 60 });
      r.nome = annunci.find((g) => g.azienda && g.azienda !== c.slug)?.azienda || c.nome;
      const perSettore = {};
      let ral = 0;
      let qual = 0;
      for (const g of annunci) {
        const n = normalizza(g);
        if (!n.annuncio || n.annuncio.stage) continue;
        ral++;
        perSettore[n.annuncio.area] = (perSettore[n.annuncio.area] || 0) + 1;
        if (QUALIFICATI.has(n.annuncio.area)) qual++;
      }
      Object.assign(r, { letti: annunci.length, ral, qualificati: qual, perSettore, titoli: annunci.slice(0, 4).map((g) => g.titolo) });
      // Greenhouse: niente pagine HTML delle bacheche (ci hanno risposto 429): il sito si ricava dagli indirizzi degli annunci
      if (c.ats === 'greenhouse') r.sito = annunci.map((g) => { try { return new URL(g.url).host.replace(/^www\./, ''); } catch { return ''; } }).find((h) => h && !/greenhouse/.test(h)) || '';
      const pagina = c.ats === 'greenhouse' ? null : paginaBacheca(c);
      if (pagina) {
        try { r.sito = sitoDa(await leggiTesto(pagina, { ms: 20000, accetta: 'text/html,*/*' }), pagina); } catch (e) { r.sitoErrore = String(e.message).slice(0, 80); }
      }
    });
  } catch (e) {
    r.errore = String(e.message).slice(0, 120);
  }
  r.bloccata = store.bloccata || null;
  r.robots = store.robots || null;
  risultati.push(r);
  console.log(`CAND ${JSON.stringify(r)}`);
}
// ordine: prima chi ha annunci qualificati con RAL, poi gli altri (non esclusi)
risultati.sort((a, b) => (b.qualificati || 0) - (a.qualificati || 0) || (b.ral || 0) - (a.ral || 0));
writeFileSync('sources/prova-cc.json', JSON.stringify({ fonti: risultati.filter((r) => !r.errore && !r.bloccata && r.ral > 0).map(({ nome, ats, slug, eu, dominio }) => ({ nome, ats, slug, ...(eu ? { eu } : {}), ...(dominio ? { dominio } : {}) })) }, null, 1) + '\n');
console.log(`FINE ${JSON.stringify({ candidati: lista.length, letti: risultati.length, conRal: risultati.filter((r) => r.ral > 0).length, conQualificati: risultati.filter((r) => r.qualificati > 0).length })}`);
