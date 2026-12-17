// Rilettura mirata delle condizioni d'uso di un sito: trova le pagine legali dai link della home
// e stampa i passaggi su lettura automatica, riproduzione e riutilizzo, da leggere a mano.
// Uso: node scripts/tos.mjs https://sito1/ https://sito2/ ...
import { richiesta } from './rete.mjs';
import { htmlInTesto } from '../src/extract.js';

const LINK = /termini|condizioni|terms|legal|note-legali|disclaimer|conditions|avvertenze|copyright/i;
const CHIAVI = /(scrap|crawl|spider|robot|\bbot\b|automat|data mining|estrazion|extract|harvest|riproduzion|reproduc|riutilizz|re-?use|copia|copy|framing|deep.?link|link)/gi;

async function testo(url) {
  try {
    const r = await richiesta(url, { ms: 20000, accetta: 'text/html,*/*', tentativi: 0 });
    return { stato: r.status, finale: r.url || url, html: await r.text() };
  } catch (e) { return { stato: e.bloccata ? 'bloccata' : e.robots ? 'robots' : 'errore', finale: url, html: '', errore: e.message }; }
}

for (const arg of process.argv.slice(2)) {
  // "=URL": pagina legale da leggere direttamente
  const diretta = arg.startsWith('=');
  const sito = diretta ? arg.slice(1) : arg;
  const home = await testo(sito);
  console.log(`\n===== ${sito} (${home.stato})`);
  const link = new Set(diretta ? [sito] : []);
  if (!diretta) for (const m of home.html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]{0,200}?)<\/a>/gi)) {
    const t = m[2].replace(/<[^>]+>/g, ' ');
    if (LINK.test(m[1] + ' ' + t) && !/privacy|cookie/i.test(m[1] + ' ' + t)) { try { link.add(new URL(m[1], home.finale).href); } catch {} }
  }
  for (const u of [...link].slice(0, 5)) {
    const p = await testo(u);
    const t = htmlInTesto(p.html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ')).replace(/\s+/g, ' ');
    console.log(`\n--- ${u} (${p.stato}, ${t.length} caratteri)`);
    const visti = [];
    for (const m of t.matchAll(CHIAVI)) {
      if (visti.some((v) => Math.abs(v - m.index) < 300)) continue;
      visti.push(m.index);
      console.log(`  > …${t.slice(Math.max(0, m.index - 220), m.index + 260)}…`);
      if (visti.length >= 8) break;
    }
  }
}
process.exit(0);
