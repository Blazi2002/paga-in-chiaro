// Esplorazione mirata di un elenco di aziende (richiesta di Christian del 21/12/2026): per ognuna, partendo dagli
// indirizzi ufficiali, legge robots.txt, pagine carriere e pagine legali e riconosce il sistema di selezione.
// Non accende niente e non scrive il registro: salva le copie SOLO nel repository privato (privato/aziende/<slug>/).
// Regole della rete educata (rete.mjs): robots.txt e Crawl-delay, User-Agent dichiarato, 1 richiesta al secondo,
// stop al primo 403/429/verifica anti-bot. Mai myworkdayjobs.com: per Workday solo il sito carriere dell'azienda.
// Uso: node scripts/esplora-aziende.mjs <elenco.json> <gruppo1|gruppo2|nome,nome> [pagine per azienda]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { PRIVATO } from './privato.mjs';
import { richiesta, robotsConsente, sembraProtezione, BLOCCHI, blocca, ROBOTS } from './rete.mjs';
import { htmlInTesto } from '../src/extract.js';
import { delGruppoEscluso } from '../src/gruppo-escluso.js';

const [file, quali, maxArg] = process.argv.slice(2);
const dati = JSON.parse(readFileSync(file, 'utf8'));
const tutte = [...(dati.gruppo1 || []), ...(dati.gruppo2 || [])];
// il gruppo escluso per conflitto di interessi non si esplora nemmeno (23/12: era successo, il blocco c'era solo nei lettori)
const lista = (dati[quali] || tutte.filter((a) => quali.toLowerCase().split(',').map((s) => s.trim()).includes(a.nome.toLowerCase()))).filter((a) => !delGruppoEscluso(a.nome, ...a.partenza));
const MAX = Number(maxArg || 16);
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const MAI = /myworkday(?:jobs|site)\.com|linkedin\.|indeed\.|infojobs|glassdoor|monster\.|subito\.it|facebook|instagram|twitter|youtube|tiktok/i;
const SISTEMI = /(?:[a-z0-9-]+\.)+(?:myworkdayjobs\.com|successfactors\.(?:eu|com)|sapsf\.(?:eu|com)|oraclecloud\.com|avature\.net|taleo\.net|csod\.com|intervieweb\.it|allibo\.com|inrecruiting\.com|teamtailor\.com|greenhouse\.io|lever\.co|ashbyhq\.com|workable\.com|recruitee\.com|smartrecruiters\.com|personio\.(?:de|com)|icims\.com|eightfold\.ai|phenompeople\.com|jobs2web\.com|bamboohr\.com|altamirahrm\.com|allibo\.com|arca24\.com|cezannehr\.com|factorialhr\.[a-z]+|join\.com|softgarden\.io|emply\.com|hr-manager\.net|varbi\.com|jobylon\.com|zucchetti[a-z.]*|ncorehr\.com|traffit\.com|harri\.com|hireology\.com|breezy\.hr|gestmax\.eu|talentsoft\.com|jobvite\.com|umantis\.com)[^"'\s<>\\)]*/gi;
const CARR = /posizion|opportunit|lavora|career|carrier|\bjobs?\b|vacanc|candidat|annunc|offert|join-?us|work-with-us|selezion|recruit|concors|avvis/i;
const NO = /investor|press|news|prodott|product|shop|store|blog|\.(?:pdf|jpe?g|png|svg|zip|docx?|css|js)(?:\?|$)|privacy|cookie|login|passwor|account|recovery|cdn-cgi|accessibility/i;
const LEG = /termini|condizioni|terms|legal|note-legali|disclaimer|conditions|imprint|impressum/i;
const base2 = (u) => new URL(u).hostname.split('.').slice(-2).join('.');

async function pagina(url) {
  try {
    if (delGruppoEscluso(url)) return { stato: 'non si legge' };
    if (MAI.test(url)) return { stato: 'non si legge' };
    const r = await richiesta(url, { ms: 20000, accetta: 'text/html,application/xhtml+xml,application/xml,*/*;q=0.8', tentativi: 0 });
    const finale = r.url || url;
    if (MAI.test(finale)) return { stato: 'rimanda a un sito che non si legge', finale };
    if (new URL(finale).host !== new URL(url).host && !(await robotsConsente(finale))) return { stato: 'robots', finale };
    const html = (await r.text()).slice(0, 1_500_000);
    if (sembraProtezione(html)) { blocca(new URL(finale).host, 'verifica anti-bot'); return { stato: 'verifica anti-bot', finale }; }
    return { stato: r.status, finale, html };
  } catch (e) { return { stato: e.bloccata ? 'bloccata' : e.rallentata ? 'rallentata' : e.robots ? 'robots' : 'errore', errore: String(e.message).slice(0, 160) }; }
}

for (const az of lista) {
  const dir = join(PRIVATO, 'aziende', slug(az.nome) + (/^giro\d$/.test(quali) ? `-${quali}` : ''));
  mkdirSync(dir, { recursive: true });
  const meta = { nome: az.nome, il: new Date().toISOString(), pagine: [], sistemi: {}, robots: {}, legali: [], jobPosting: 0 };
  const coda = az.partenza.map((url, i) => ({ url, peso: 20 - i }));
  const domini = new Set(az.partenza.map(base2));
  const visti = new Set(); let legali = 0; let n = 0;
  while (coda.length && visti.size < MAX) {
    coda.sort((a, b) => b.peso - a.peso);
    const { url, legale } = coda.shift();
    const k = url.replace(/#.*$/, '').replace(/\/$/, '');
    if (visti.has(k)) continue;
    visti.add(k);
    const p = await pagina(url);
    meta.pagine.push({ url, stato: p.stato, ...(p.finale && p.finale !== url ? { finale: p.finale } : {}), ...(p.errore ? { errore: p.errore } : {}) });
    if (!p.html || p.stato >= 400) continue;
    for (const m of p.html.replace(/\\\//g, '/').matchAll(SISTEMI)) { const h = m[0].replace(/&amp;/g, '&').slice(0, 160); const host = h.split('/')[0]; (meta.sistemi[host] ||= []).length < 4 && !meta.sistemi[host].includes(h) && meta.sistemi[host].push(h); }
    meta.jobPosting += (p.html.match(/"JobPosting"|schema\.org\/JobPosting/g) || []).length;
    const testo = htmlInTesto(p.html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, ' ')).replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n');
    const nome = legale ? `legale-${++legali}` : `pagina-${String(++n).padStart(2, '0')}`;
    if (legale) meta.legali.push(p.finale);
    writeFileSync(join(dir, `${nome}.txt`), `URL: ${p.finale}\n${'-'.repeat(60)}\n${testo.slice(0, 100000)}\n`);
    if (!legale) writeFileSync(join(dir, `${nome}.html`), p.html.slice(0, 600000));
    domini.add(base2(p.finale));
    for (const m of p.html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]{0,300}?)<\/a>/gi)) {
      let u; try { u = new URL(m[1].replace(/&amp;/g, '&'), p.finale); } catch { continue; }
      if (!/^https?:/.test(u.protocol) || MAI.test(u.href)) continue;
      u.hash = '';
      const t = `${u.href} ${m[2].replace(/<[^>]+>/g, ' ')}`;
      const suo = domini.has(base2(u.href)); SISTEMI.lastIndex = 0; const ats = SISTEMI.test(u.href); SISTEMI.lastIndex = 0;
      if (suo && LEG.test(t) && !/privacy|cookie/i.test(u.href) && !/\.pdf/i.test(u.href)) coda.push({ url: u.href, peso: legali < 3 ? 12 : 1, legale: true });
      else if (ats && !NO.test(u.href)) coda.push({ url: u.href, peso: 11 });
      else if (suo && CARR.test(t) && !NO.test(u.href)) coda.push({ url: u.href, peso: /posizioni aperte|offerte di lavoro|open positions|job openings|vacanc|search|cerca|annunci/i.test(t) ? 9 : 5 });
      else if (CARR.test(new URL(u.href).hostname)) coda.push({ url: u.href, peso: 8 });
    }
  }
  for (const [h, pr] of ROBOTS) {
    const r = await pr; if (!meta.pagine.some((p) => (p.finale || p.url).includes(`//${h}/`) || new URL(p.url).host === h)) continue;
    meta.robots[h] = { stato: r.stato, pausaS: (r.pausaMs || 0) / 1000 };
    writeFileSync(join(dir, `robots-${h.replace(/[^a-z0-9.-]/gi, '_')}.txt`), r.testo || `(stato ${r.stato})`);
  }
  writeFileSync(join(dir, 'meta.json'), JSON.stringify(meta, null, 1) + '\n');
  console.log(`AZIENDA ${az.nome}: ${meta.pagine.length} pagine, sistemi ${Object.keys(meta.sistemi).join(', ') || '–'}, legali ${meta.legali.length}, JobPosting ${meta.jobPosting}, stati ${JSON.stringify(meta.pagine.reduce((m, p) => ((m[p.stato] = (m[p.stato] || 0) + 1), m), {}))}`);
}
