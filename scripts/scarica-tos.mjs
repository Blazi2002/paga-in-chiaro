// Scarica, per le aziende scoperte con Common Crawl, tutto quello che serve a decidere se collegarle,
// così le pagine si leggono dai file e non aprendo i siti dalla chat. Per ogni azienda, in privato/tos/<slug>/:
//   - ats.txt: la pagina dell'azienda sull'ATS (identità: nome, sito, sede);
//   - home.txt e carriere.txt: home e pagina carriere del sito dell'azienda;
//   - legale-N.txt: pagine legali (termini, condizioni d'uso, note legali, legal, terms, privacy)
//     trovate nei link della home, nel sitemap e nei percorsi comuni;
//   - annuncio-N.txt: le pagine originali di 10 annunci con RAL, con la cifra letta e l'esito del controllo;
//   - meta.json: riepilogo (pagine trovate, blocchi, cifre verificate).
// Regole: robots.txt, User-Agent dichiarato, 1 richiesta al secondo per dominio (rete.mjs);
// al primo 403/429/verifica anti-bot su un dominio ci fermiamo su quel dominio e lo segnaliamo.
// Uso: node scripts/scarica-tos.mjs <file elenco .json> [quante=60] [minuti=150]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { CARTELLA_TOS } from './privato.mjs';
import { join } from 'node:path';
import { LETTORI } from './fonti.mjs';
import { richiesta, contesto, BLOCCHI, robotsConsente, ROBOTS } from './rete.mjs';
import { normalizza } from '../src/normalizza.js';
import { htmlInTesto } from '../src/extract.js';
import { numeriNelTesto, presente } from './numeri.mjs';

const [fileElenco, quanteArg, minutiArg] = process.argv.slice(2);
const elenco = JSON.parse(readFileSync(fileElenco, 'utf8')).fonti.slice(0, Number(quanteArg || 60));
const FINE = Date.now() + Number(minutiArg || 150) * 60000;
const LEGALE = /termini|condizioni|terms|legal|note-legali|disclaimer|conditions|avvertenze|imprint|impressum|privacy|aviso|mentions/i;
const CARRIERE = /carrier|careers?\b|lavora-con-noi|lavora con noi|work-with-us|join-us|jobs?\b|opportunit/i;
const PERCORSI = ['/terms', '/terms-of-use', '/terms-and-conditions', '/legal', '/legal-notice', '/note-legali', '/termini-e-condizioni', '/condizioni-di-utilizzo', '/termini-di-utilizzo', '/disclaimer', '/privacy-policy', '/it/note-legali', '/it/termini-e-condizioni', '/en/terms', '/en/legal'];
const ESTERNI_NO = /greenhouse|lever\.co|ashbyhq|teamtailor|breezy|recruitee|personio|linkedin|facebook|instagram|twitter|x\.com|youtube|tiktok|glassdoor|indeed|google|gstatic|cloudflare|cookiebot|onetrust|iubenda|apple\.com|microsoft|w3\.org|schema\.org|jsdelivr|unpkg|amazonaws|hubspot|typeform|vimeo|wistia|calendly|cookielaw|trustarc|recaptcha/i;
const testo = (html) => htmlInTesto(String(html).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, ' ')).replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
const mescola = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const slugFile = (s) => String(s).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').slice(0, 80);

async function pagina(url, note) {
  const host = new URL(url).host;
  if (BLOCCHI.has(host)) { note.blocchi[host] ??= BLOCCHI.get(host); return null; }
  try {
    const r = await richiesta(url, { ms: 20000, accetta: 'text/html,application/xhtml+xml,*/*;q=0.8', tentativi: 0 });
    if (r.status >= 400) return null;
    const html = await r.text();
    return { url: r.url || url, html };
  } catch (e) {
    if (e.bloccata) note.blocchi[host] = e.message;
    else if (e.robots) note.robots.push(url);
    return null;
  }
}
function salva(cartella, nome, url, html, extra = '') {
  const t = testo(html);
  writeFileSync(join(cartella, nome), `URL: ${url}\n${extra}${'-'.repeat(60)}\n${t.slice(0, 80000)}\n`);
  return t.length;
}
function link(html, base) {
  const out = [];
  for (const m of String(html).matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]{0,300}?)<\/a>/gi)) {
    try { out.push({ url: new URL(m[1].replace(/&amp;/g, '&'), base).href, testo: m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() }); } catch {}
  }
  return out;
}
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

const riepilogo = [];
for (const c of elenco) {
  if (Date.now() > FINE) { console.log('tempo finito: le altre al prossimo giro'); break; }
  const cartella = join(CARTELLA_TOS, slugFile(`${c.ats}-${c.slug}`));
  if (existsSync(join(cartella, 'meta.json')) && !process.env.RIFAI) continue;
  mkdirSync(cartella, { recursive: true });
  const note = { nome: c.nome, ats: c.ats, slug: c.slug, sito: c.sito || '', blocchi: {}, robots: [], legali: [], carriere: '', ats_pagina: '', annunci: [] };
  const store = {};
  await contesto.run(store, async () => {
    // 1) pagina ATS: identità
    // Greenhouse: la pagina HTML delle bacheche (job-boards.greenhouse.io) ci ha già risposto 429: non la apriamo,
    // usiamo solo l'API ufficiale (boards-api), che ha lo stesso testo degli annunci.
    const b = c.ats === 'greenhouse' ? null : paginaBacheca(c);
    if (/greenhouse\.(com|io)|lever\.co|ashbyhq|teamtailor|breezy|recruitee|personio/i.test(note.sito)) note.sito = '';
    if (b) {
      const p = await pagina(b, note);
      if (p) {
        const esterni = [...new Set(link(p.html, p.url).map((l) => new URL(l.url).host.replace(/^www\./, '')))].filter((h) => !ESTERNI_NO.test(h));
        salva(cartella, 'ats.txt', p.url, p.html, `Link esterni: ${esterni.slice(0, 15).join(', ')}\n`);
        note.ats_pagina = p.url;
        if (!note.sito) note.sito = (p.html.match(/"publicWebsite"\s*:\s*"([^"]+)"/) || [])[1] || esterni[0] || '';
      }
    }
    // 3) 10 annunci con RAL: pagina originale e controllo della cifra
    try {
      const lista = await LETTORI[c.ats]({ nome: c.nome, slug: c.slug, eu: c.eu, dominio: c.dominio }, { maxDettagli: 60 });
      const conRal = [];
      for (const g of lista) { const r = normalizza(g); if (r.annuncio) conRal.push({ ...r.annuncio, _testo: g.testo || '' }); }
      // sito dell'azienda dagli indirizzi degli annunci (es. azienda.com/careers?gh_jid=…), se non l'abbiamo
      if (!note.sito) note.sito = conRal.map((a) => { try { return new URL(a.url).host.replace(/^www\./, ''); } catch { return ''; } }).find((h) => h && !ESTERNI_NO.test(h)) || '';
      note.annunciLetti = lista.length;
      note.conRal = conRal.length;
      let i = 0;
      for (const a of mescola(conRal).slice(0, 10)) {
        const suGreenhouse = /(^|\.)greenhouse\.io$/.test(new URL(a.url).host);
        const p = suGreenhouse ? { url: a.url, html: a._testo.replace(/\n/g, '<br>'), api: true } : await pagina(a.url, note);
        const t = p ? testo(p.html) : '';
        const numeri = numeriNelTesto(t);
        const ok = Boolean(t) && presente(a.ral.da, numeri) && presente(a.ral.a, numeri);
        if (p) salva(cartella, `annuncio-${++i}.txt`, p.url, p.html, `Titolo: ${a.titolo}\nCifra letta: ${a.ral.da ?? ''}-${a.ral.a ?? ''} ${a.ral.periodo} (${a.ral.dichiarata})\nFrase: ${a.dove || ''}\nCifra trovata nella pagina: ${ok ? 'sì' : 'NO, controllare a mano'}\n${p.api ? 'Testo: API ufficiale Greenhouse (boards-api), lo stesso della pagina dell\'annuncio\n' : ''}`);
        note.annunci.push({ titolo: a.titolo, url: a.url, citta: a.citta, area: a.area, cifra: `${a.ral.da ?? ''}-${a.ral.a ?? ''} ${a.ral.periodo}`, dove: (a.dove || '').slice(0, 200), trovata: ok, pagina: Boolean(p) });
      }
    } catch (e) {
      note.erroreAnnunci = String(e.message).slice(0, 120);
    }
    // 3b) sito dell'azienda (dopo gli annunci: a volte il sito si ricava dai loro indirizzi): home, pagine legali, pagina carriere
    if (note.sito) {
      const dom = note.sito.replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '');
      let home = await pagina(`https://www.${dom}/`, note) || await pagina(`https://${dom}/`, note);
      if (home) {
        salva(cartella, 'home.txt', home.url, home.html);
        const base = new URL(home.url).origin;
        const tutti = link(home.html, home.url).filter((l) => new URL(l.url).hostname.replace(/^www\./, '').endsWith(dom.split('/')[0]));
        const legali = new Set(tutti.filter((l) => LEGALE.test(`${l.url} ${l.testo}`) && !/cookie/i.test(l.url)).map((l) => l.url));
        // sitemap dichiarati nel robots.txt o /sitemap.xml: indirizzi con parole legali
        await robotsConsente(home.url);
        const rob = await ROBOTS.get(new URL(home.url).host);
        const sitemaps = [...String(rob?.testo || '').matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1]).slice(0, 2);
        for (const s of (sitemaps.length ? sitemaps : [`${base}/sitemap.xml`])) {
          if (legali.size >= 6) break;
          const p = await pagina(s, note);
          for (const m of String(p?.html || '').matchAll(/<loc>\s*([^<\s]+)/g)) if (LEGALE.test(m[1]) && !/cookie/i.test(m[1]) && !/\.xml/.test(m[1])) legali.add(m[1].replace(/&amp;/g, '&'));
        }
        if (![...legali].some((u) => !/privacy/i.test(u))) for (const pp of PERCORSI) legali.add(base + pp);
        let n = 0;
        // prima termini e condizioni, poi privacy
        for (const u of [...legali].sort((a, b) => /privacy/i.test(a) - /privacy/i.test(b))) {
          if (n >= 6) break;
          const p = await pagina(u, note);
          if (!p) continue;
          const lung = testo(p.html).length;
          if (lung < 300) continue;
          salva(cartella, `legale-${++n}.txt`, p.url, p.html);
          note.legali.push(p.url);
        }
        const car = tutti.find((l) => CARRIERE.test(`${l.url} ${l.testo}`));
        if (car) { const p = await pagina(car.url, note); if (p) { salva(cartella, 'carriere.txt', p.url, p.html); note.carriere = p.url; } }
      }
    }
  });
  note.bloccata = store.bloccata || null;
  writeFileSync(join(cartella, 'meta.json'), JSON.stringify(note, null, 1) + '\n');
  const r = { slug: c.slug, nome: c.nome, legali: note.legali.length, carriere: Boolean(note.carriere), ats: Boolean(note.ats_pagina), annunci: note.annunci.length, cifreTrovate: note.annunci.filter((a) => a.trovata).length, blocchi: note.blocchi };
  riepilogo.push(r);
  console.log(`TOS ${JSON.stringify(r)}`);
}
console.log(`FINE ${JSON.stringify({ aziende: riepilogo.length, senzaLegali: riepilogo.filter((r) => !r.legali).map((r) => r.slug) })}`);
