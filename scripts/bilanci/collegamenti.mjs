// Elenco dei documenti collegati dalle pagine "bilanci" dei siti ufficiali. Uso: node scripts/bilanci/collegamenti.mjs <pagina>...
import { gzipSync } from 'node:zlib';
import { scarica, stampa } from './rete.mjs';
const out = {};
await Promise.all(process.argv.slice(2).map(async (u) => {
  try {
    const h = String(await scarica(u, { nuovo: true, ms: 40000, prove: 1 })); const l = new Map();
    for (const m of h.matchAll(/<a\b[^>]*?href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) { let x; try { x = new URL(m[1].replace(/&amp;/g, '&'), u).href; } catch { continue; } const t = m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); if (/\.(?:pdf|zip|xhtml|xbri|html?)(?:[?/]|$)|download|bilanc|relazion|annual|report|esef/i.test(x + ' ' + t)) l.set(x, t.slice(0, 90)); }
    for (const m of h.replace(/\\?\/|\\u002[fF]/g, '/').matchAll(/(?:https?:\/)?\/[^"'\s<>\\;]+?\.(?:pdf|zip|xbri|xhtml)/gi)) { const y = (() => { try { return new URL(m[0].replace(/&amp;/g, '&'), u).href; } catch { return null; } })(); if (y && !l.has(y)) l.set(y, ''); }
    for (const m of []) if (!l.has(m[0])) l.set(m[0], ''); // indirizzi nei dati della pagina
    out[u] = [...l]; console.log(u, l.size, h.length);
  } catch (e) { out[u] = e.message; console.log(u, 'ERRORE', e.message); }
}));
stampa(out, gzipSync);
