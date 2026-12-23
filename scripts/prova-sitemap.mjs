// Fase 2 — Configura e prova il lettore "sitemap" per le aziende del censimento che pubblicano
// un sitemap degli annunci (SuccessFactors RMK, Phenom, Radancy, Arca24, siti propri):
// sceglie lo schema degli indirizzi degli annunci, legge un campione, conta annunci italiani e con RAL,
// e controlla 10 cifre (5 se meno) sulla pagina originale. Stampa "PROVA {...}" per azienda.
// Uso: node scripts/prova-sitemap.mjs [nome1,nome2]
import { readFileSync } from 'node:fs';
import { sitemap, urlItaliano } from './fonti.mjs';
import { normalizza } from '../src/normalizza.js';
import { leggiTesto, richiesta, contesto, robotsConsente, ROBOTS } from './rete.mjs';
import { htmlInTesto } from '../src/extract.js';
import { numeriNelTesto, presente } from './numeri.mjs';

// argomenti: [file .json con { fonti: [{ nome, sito | sitemaps, fonte }] }] [nome1,nome2]
const fileLista = process.argv[2]?.endsWith('.json') ? process.argv[2] : null;
const argSolo = fileLista ? process.argv[3] : process.argv[2];
const solo = argSolo ? new Set(argSolo.split(',').map((s) => s.trim().toLowerCase())) : null;
const FINE = Date.now() + Number(process.env.PROVA_MINUTI || 100) * 60000;
const PARALLELI = Number(process.env.PROVA_PARALLELI || 8);
function conTempo(p, ms) {
  let t;
  return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('tempo scaduto')), ms); })]).finally(() => clearTimeout(t));
}
const cens = fileLista ? [] : JSON.parse(readFileSync('data/censimento.json', 'utf8')).aziende;
const candidati = [];
if (fileLista) {
  for (const f of JSON.parse(readFileSync(fileLista, 'utf8')).fonti) {
    if (solo && !solo.has(f.nome.toLowerCase())) continue;
    let sitemaps = f.sitemaps || [];
    if (!sitemaps.length && f.sito) {
      // sitemap dichiarati nel robots.txt del sito vetrina
      try {
        await robotsConsente(f.sito);
        const rob = await ROBOTS.get(new URL(f.sito).host);
        const tutti = [...String(rob?.testo || '').matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1]);
        const it = tutti.filter((u) => /\/it\/it\/|\/it[/_-]|it_IT|ital/i.test(u));
        const glob = tutti.filter((u) => /\/global\/en\/|\/en\/sitemap|sitemap_index|sitemap\.xml$/i.test(u));
        sitemaps = (it.length ? it : glob.length ? glob : tutti).slice(0, 3);
      } catch {}
      if (!sitemaps.length) sitemaps = ['/sitemap.xml', '/sitemap_index.xml', '/jobs-sitemap.xml', '/sitemap-jobs.xml'].map((x) => new URL(x, f.sito).href);
    }
    candidati.push({ nome: f.nome, fonte: f.fonte || 'diretto', sitemaps, ats: f.ats });
  }
}
for (const r of cens) {
  if (['bloccata', 'vietata_tos', 'collegata', 'esclusa'].includes(r.stato) || r.proposta) continue;
  if (solo && !solo.has(r.azienda.toLowerCase())) continue;
  if (r.lettore?.ats === 'successfactors' && r.lettore.url) candidati.push({ nome: r.azienda, fonte: 'successfactors', sitemaps: [`${r.lettore.url}/sitemap.xml`] });
  else if (r.sitemaps?.length) {
    const it = r.sitemaps.filter((u) => /\/it[/_-]|it_IT|ital|\/it\/|-it\b/i.test(u));
    const scelti = (it.length ? it : r.sitemaps).filter((u) => !/hiringmanager|bainonyourcampus|veterans|partner-mdleads/i.test(u)).slice(0, 4);
    const ats = Object.keys(r.ats || {})[0];
    candidati.push({ nome: r.azienda, fonte: ['phenom', 'radancy', 'successfactors', 'avature', 'icims', 'oracle'].includes(ats) ? ats : 'diretto', sitemaps: scelti });
  }
}
console.log(`Candidati: ${candidati.length}`);

const FILTRI = ['/job/', '/jobs/', '/lavoro/', '/offert', '/vacanc', '/position', '/posizion', '/annunc', 'JobDetail', 'view-job', '/careers/job', '/job-', '/jobs-', '/stellenangebot', '/annuncio'];
async function urlDaSitemap(lista) {
  const urls = [];
  const usati = new Set();
  const coda = [...lista];
  let letti = 0;
  while (coda.length && letti < 8 && urls.length < 8000) {
    const s = coda.shift();
    letti++;
    let xml = '';
    try { xml = await leggiTesto(s, { ms: 60000, accetta: 'application/xml,text/xml,*/*' }); } catch (e) { if (e.bloccata) throw e; continue; }
    if (/<sitemapindex/i.test(xml)) {
      const figli = [...xml.matchAll(/<loc>\s*([^<\s]+)/g)].map((m) => m[1].replace(/&amp;/g, '&'));
      const prefer = figli.filter((u) => /job|career|offert|position|vacanc|annunc|lavor/i.test(u));
      coda.push(...(prefer.length ? prefer : figli).slice(0, 6));
      continue;
    }
    let n = 0;
    for (const m of xml.matchAll(/<loc>\s*([^<\s]+)|<link>\s*(?:<!\[CDATA\[)?\s*([^<\s\]]+)/g)) { urls.push((m[1] || m[2]).replace(/&amp;/g, '&')); n++; }
    if (n) usati.add(s);
  }
  return { urls, sitemaps: [...usati] };
}

const mescola = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
async function prova(c) {
  const store = {};
  return contesto.run(store, async () => {
    const { urls, sitemaps } = await urlDaSitemap(c.sitemaps);
    if (!urls.length) return { nome: c.nome, esito: 'sitemap vuoto o non leggibile', sitemaps: c.sitemaps, bloccata: store.bloccata || null, robots: store.robots || null };
    const conteggi = FILTRI.map((f) => [f, urls.filter((u) => u.includes(f)).length]).sort((a, b) => b[1] - a[1]);
    if (conteggi[0][1] < 3) return { nome: c.nome, esito: 'nessuno schema di annunci nel sitemap', urls: urls.length, esempi: urls.slice(0, 3) };
    const filtro = conteggi[0][0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const annunciUrl = urls.filter((u) => u.includes(conteggi[0][0]));
    const italiani = annunciUrl.filter(urlItaliano).length;
    const soloItalia = italiani >= 3 && italiani < annunciUrl.length * 0.9;
    const az = { nome: c.nome, fonte: c.fonte, sitemaps, filtro, ...(soloItalia ? { soloItalia: true } : {}), maxNuovi: 40, minuti: 5 };
    const lista = await conTempo(sitemap(az, { cache: new Map() }), 7 * 60000);
    const conRal = [];
    let italia = 0;
    for (const g of lista) {
      let r;
      try { r = normalizza(g); } catch { continue; }
      if (r.scarto !== 'fuori Italia' && r.scarto !== 'dati mancanti') italia++;
      if (r.annuncio) conRal.push(r.annuncio);
    }
    const quanti = conRal.length >= 10 ? 10 : Math.min(5, conRal.length);
    const esiti = [];
    for (const a of mescola(conRal).slice(0, quanti)) {
      let testo = '';
      try { testo = htmlInTesto(await (await richiesta(a.url, { ms: 20000, accetta: 'text/html,*/*', tentativi: 0 })).text()); } catch {}
      const numeri = numeriNelTesto(testo);
      esiti.push({ ok: presente(a.ral.da, numeri) && presente(a.ral.a, numeri), titolo: a.titolo.slice(0, 60), citta: a.citta, cifra: `${a.ral.da ?? ''}-${a.ral.a ?? ''} ${a.ral.periodo}`, dove: (a.dove || '').slice(0, 150), url: a.url });
    }
    const { maxNuovi, minuti, ...config } = az;
    return { nome: c.nome, config, urlAnnunci: annunciUrl.length, urlItaliani: italiani, campione: lista.length, italia, conRal: conRal.length, conCliente: conRal.filter((a) => a.cliente).length, conJobPosting: lista.filter((g) => 'scade' in g).length, conBaseSalary: lista.filter((g) => g.retribuzione?.origine === 'jsonld').length, clienti: [...new Set(conRal.map((a) => a.cliente).filter(Boolean))].slice(0, 8), settoriQualificati: conRal.filter((a) => ['Tech e IT', 'Ingegneria e R&D', 'Finanza e amministrazione', 'Consulenza e progetti', 'Vendite e business', 'Marketing e design', 'HR e paghe', 'Legale e compliance', 'Segreteria e uffici'].includes(a.area)).length, controllati: esiti.length, corretti: esiti.filter((e) => e.ok).length, errati: esiti.filter((e) => !e.ok), esempi: esiti.filter((e) => e.ok).slice(0, 2), bloccata: store.bloccata || null, robots: store.robots || null };
  });
}

let i = 0;
await Promise.all(Array.from({ length: PARALLELI }, async () => {
  while (i < candidati.length && Date.now() < FINE) {
    const c = candidati[i++];
    try {
      console.log(`PROVA ${JSON.stringify(await conTempo(prova(c), 12 * 60000))}`);
    } catch (e) {
      console.log(`PROVA ${JSON.stringify({ nome: c.nome, errore: String(e.message).slice(0, 160), bloccata: e.bloccata ? e.message : null })}`);
    }
  }
}));
process.exit(0);
