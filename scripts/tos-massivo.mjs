// Rilettura delle condizioni d'uso per molte fonti: per ogni dominio aziendale prova la home e i percorsi
// legali più comuni, e stampa solo i passaggi che vietano lettura automatica o estrazione/riutilizzo sistematico.
// Uso: node scripts/tos-massivo.mjs "Nome=dominio;Nome2=dominio2"
import { richiesta } from './rete.mjs';
import { htmlInTesto } from '../src/extract.js';

const PERCORSI = ['/note-legali', '/it/note-legali', '/legal', '/it/legal', '/legal-notice', '/terms', '/terms-of-use', '/termini-e-condizioni', '/it/termini-e-condizioni', '/condizioni-di-utilizzo', '/disclaimer', '/it/disclaimer', '/legal-information', '/note-legali.html', '/it/legal-notes'];
const LINK = /termini|condizioni|terms|legal|note-legali|disclaimer|conditions|avvertenze/i;
const DIVIETO = /(vietat|proibit|non (?:è |e' )?(?:consentit|permess|ammess)|è fatto divieto|divieto|prohibit|not (?:be )?permitted|may not|must not|shall not|agree not to|you will not|forbidden|not allowed|interdit|untersagt)/i;
const AUTOM = /(scrap(?:e|ing)|crawl(?:er|ing)|spider|\brobots?\b(?!\.txt)|mezzi automati|strumenti automati|dispositiv\w* automatic|automated (?:means|tools?|systems?|access|queries|process|software|scripts?)|automatic (?:means|devices?|tools?)|data mining|text and data mining|estrazion\w*|extract\w*|riutilizzazione sistematic|reimpiego|re-?utili[sz]ation|archiviare sistematicamente|systematic(?:ally)? (?:download|retriev|collect))/gi;

async function pagina(url) {
  try {
    const r = await richiesta(url, { ms: 15000, accetta: 'text/html,*/*', tentativi: 0 });
    if (r.status >= 400) return null;
    return { url: r.url || url, html: await r.text() };
  } catch (e) { return e.bloccata ? { url, html: '', bloccata: e.message } : null; }
}
const voci = (process.argv[2] || '').split(';').map((x) => x.split('=')).filter((x) => x[1]);
for (const [nome, dom] of voci) {
  const base = `https://www.${dom.replace(/^www\./, '')}`;
  const lette = [];
  const trovati = [];
  const home = await pagina(base + '/');
  const candidati = new Set();
  if (home?.html) for (const m of home.html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]{0,200}?)<\/a>/gi)) {
    if (LINK.test(m[1] + ' ' + m[2].replace(/<[^>]+>/g, ' ')) && !/privacy|cookie/i.test(m[1] + m[2])) { try { const u = new URL(m[1], home.url); if (u.hostname.endsWith(dom.replace(/^www\./, '').split('/')[0])) candidati.add(u.href); } catch {} }
  }
  if (!candidati.size) for (const p of PERCORSI) candidati.add(base + p);
  for (const u of [...candidati].slice(0, 6)) {
    const p = await pagina(u);
    if (!p?.html) continue;
    const t = htmlInTesto(p.html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ')).replace(/\s+/g, ' ');
    if (t.length < 400) continue;
    lette.push(p.url);
    for (const m of t.matchAll(AUTOM)) {
      const f = t.slice(Math.max(0, m.index - 230), m.index + 230);
      if (DIVIETO.test(f) && !trovati.some((x) => x.includes(m[0]) && x.slice(0, 40) === f.slice(0, 40))) trovati.push(f);
      if (trovati.length >= 3) break;
    }
    if (trovati.length) break;
  }
  console.log(`TOS ${JSON.stringify({ nome, dom, home: Boolean(home?.html), bloccata: home?.bloccata || null, lette, divieti: trovati })}`);
}
process.exit(0);
