// Rilettura delle condizioni d'uso (richieste di Christian del 21/12/2026, sera): fonti collegate, aziende su Workday, gruppo 3.
// Per ogni azienda legge le pagine di partenza (sito, sito carriere, condizioni già note), segue solo i link legali e salva
// i testi SOLO nel repository privato (privato/ricontrollo/<gruppo>/<slug>/). Non legge annunci, non accende e non spegne niente.
// "robots": elenco di host di cui serve solo il robots.txt (per *.myworkdayjobs.com si legge quello e nient'altro).
// Uso: node scripts/ricontrollo-tos.mjs <elenco.json> <gruppo> [minuti]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { PRIVATO } from './privato.mjs';
import { richiesta, robotsConsente, sembraProtezione, ROBOTS, dettaglioErrore } from './rete.mjs';
import { htmlInTesto } from '../src/extract.js';

const [file, gruppo, minuti = '100'] = process.argv.slice(2);
const FINE = Date.now() + Number(minuti) * 60000;
const dati = JSON.parse(readFileSync(file, 'utf8'));
const lista = dati[gruppo] || [];
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const MAI = /myworkday(?:jobs|site)\.com|linkedin\.|indeed\.|infojobs|glassdoor|monster\.|subito\.it|facebook|instagram|twitter|\/\/(?:www\.)?x\.com|youtube|tiktok|onetrust|iubenda|google\./i;
const LEG = /termini|condizioni|\bterms?\b|terms[-_ ]?(?:of|and)|\blegal|note[-_ ]?legal|disclaimer|conditions|imprint|impressum|avvertenze|informazioni[-_ ]legali|copyright|aviso|mentions/i;
const VENDITA = /vendita|sale|shipping|spediz|reso|return|gift|promo|concors|fornitor|supplier|purchase|acquisto|loyalty|fidelity|warranty|garanzia/i;
const NOLEG = /privacy|cookie|whistle|accessib|\.(?:zip|docx?|jpg|png)(?:\?|$)/i;
const PERCORSI = ['/note-legali', '/it/note-legali', '/termini-e-condizioni', '/legal', '/terms-of-use', '/disclaimer'];
const base2 = (u) => new URL(u).hostname.split('.').slice(-2).join('.');
const testo = (h) => htmlInTesto(String(h).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, ' ')).replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

async function leggi(url) {
  if (MAI.test(url)) return { stato: 'non si legge' };
  try {
    const r = await richiesta(url, { ms: 20000, tentativi: 0, accetta: 'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8' });
    if (/pdf/i.test(r.headers.get('content-type') || '')) return { stato: r.status, finale: r.url, pdf: Buffer.from(await r.arrayBuffer()) };
    const html = (await r.text()).slice(0, 1_500_000);
    if (sembraProtezione(html)) return { stato: 'verifica anti-bot', finale: r.url };
    return { stato: r.status, finale: r.url, html };
  } catch (e) { return { stato: e.bloccata ? 'bloccata' : e.rallentata ? 'rallentata' : e.robots ? 'robots' : 'errore', errore: dettaglioErrore(e).slice(0, 140) }; }
}

async function azienda(az) {
  const dir = join(PRIVATO, 'ricontrollo', gruppo, slug(az.nome));
  if (existsSync(join(dir, 'meta.json')) && !process.env.RIFAI) return;
  mkdirSync(dir, { recursive: true });
  const meta = { nome: az.nome, il: new Date().toISOString(), pagine: [], robots: {} };
  const visti = new Set(); const legali = new Map(); let n = 0;
  const salva = (p, tipo) => {
    const t = p.html ? testo(p.html) : null;
    const nome = `${tipo}-${++n}`;
    if (p.pdf) writeFileSync(join(dir, `${nome}.pdf`), p.pdf); else writeFileSync(join(dir, `${nome}.txt`), `URL: ${p.finale}\n${'-'.repeat(60)}\n${t.slice(0, 200000)}\n`);
    return nome;
  };
  const raccogli = (p) => {
    const suo = base2(p.finale);
    for (const m of p.html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]{0,300}?)<\/a>/gi)) {
      let u; try { u = new URL(m[1].replace(/&amp;/g, '&'), p.finale); } catch { continue; }
      if (!/^https?:/.test(u.protocol) || MAI.test(u.href)) continue;
      u.hash = ''; const etichetta = m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const t = `${decodeURIComponent(u.pathname.replace(/%(?![0-9a-f]{2})/gi, ''))} ${etichetta}`;
      if (!LEG.test(t) || NOLEG.test(u.href)) continue;
      const peso = (VENDITA.test(t) ? -5 : 0) + (/uso|use|note.?legal|legal.?notice|disclaimer|sito|website|imprint|impressum/i.test(t) ? 5 : 0) + (base2(u.href) === suo ? 1 : -2);
      if (!legali.has(u.href)) legali.set(u.href, { peso, etichetta });
    }
  };
  for (const url of az.partenza) {
    if (visti.has(url) || Date.now() > FINE) continue; visti.add(url);
    const p = await leggi(url);
    const nome = (p.html || p.pdf) && p.stato < 400 ? salva(p, LEG.test(url) ? 'legale' : 'partenza') : null;
    meta.pagine.push({ url, stato: p.stato, finale: p.finale !== url ? p.finale : undefined, errore: p.errore, file: nome });
    if (p.html && p.stato < 400) raccogli(p);
  }
  let presi = 0;
  const prendi = async (url, etichetta) => {
    if (visti.has(url) || Date.now() > FINE) return; visti.add(url);
    const p = await leggi(url); const ok = (p.html || p.pdf) && p.stato < 400;
    if (ok) presi++;
    meta.pagine.push({ url, etichetta, stato: p.stato, finale: p.finale !== url ? p.finale : undefined, errore: p.errore, file: ok ? salva(p, 'legale') : null });
    if (ok && p.html) raccogli(p);
  };
  for (let giro = 0; giro < 8 && presi < 5; giro++) {
    const prossimo = [...legali].filter(([u]) => !visti.has(u)).sort((a, b) => b[1].peso - a[1].peso)[0];
    if (!prossimo || prossimo[1].peso < 0) break;
    await prendi(prossimo[0], prossimo[1].etichetta);
  }
  if (!meta.pagine.some((p) => /^legale/.test(p.file || ''))) for (const x of PERCORSI) { const b = az.partenza.find((u) => !/pdf/.test(u)); if (b && presi < 1) await prendi(new URL(x, b).href, 'percorso comune'); }
  for (const p of meta.pagine) { const h = new URL(p.finale || p.url).host; if (!meta.robots[h]) { const r = await ROBOTS.get(h); if (r) { meta.robots[h] = { stato: r.stato, ms: r.pausaMs || 0 }; writeFileSync(join(dir, `robots-${h}.txt`), r.testo || `(stato ${r.stato})`); } } }
  writeFileSync(join(dir, 'meta.json'), JSON.stringify(meta, null, 1) + '\n');
  // i log dei workflow sono pubblici: con un elenco riservato (nel repository privato) niente nomi
  const nomeLog = dati.riservato ? `azienda ${lista.indexOf(az) + 1}` : az.nome;
  console.log(`TOS ${nomeLog}: ${meta.pagine.length} pagine, legali ${meta.pagine.filter((p) => /^legale/.test(p.file || '')).length}, stati ${JSON.stringify(meta.pagine.reduce((m, p) => ((m[p.stato] = (m[p.stato] || 0) + 1), m), {}))}`);
}

let i = 0;
await Promise.all(Array.from({ length: 10 }, async () => { while (i < lista.length && Date.now() < FINE) await azienda(lista[i++]); }));

// solo robots.txt
if (dati.robots?.[gruppo]) {
  const dir = join(PRIVATO, 'ricontrollo', gruppo, '_robots'); mkdirSync(dir, { recursive: true });
  for (const h of dati.robots[gruppo]) {
    // Workday: tutti i siti *.myworkdayjobs.com stanno sulla stessa infrastruttura e contano come un dominio solo.
    // Una richiesta al minuto; al primo 429 ci si ferma e non si riprova nello stesso giro.
    if (/lento/.test(gruppo) && h !== dati.robots[gruppo][0]) await new Promise((r) => setTimeout(r, 60000));
    await robotsConsente(`https://${h}/`); const r = await ROBOTS.get(h);
    writeFileSync(join(dir, `${h}.txt`), `stato: ${r.stato}\nletto il: ${new Date().toISOString()}\n${'-'.repeat(40)}\n${r.testo}\n`);
    console.log(`ROBOTS ${h}: ${r.stato}, ${r.testo.length} caratteri`);
    if (r.stato === 429 && /lento/.test(gruppo)) { console.log('429: ci si ferma qui'); break; }
  }
}
process.exit(0);
