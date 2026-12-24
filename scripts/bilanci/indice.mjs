// Indice dei bilanci in formato ESEF delle società italiane (filings.xbrl.org). Uso: node scripts/bilanci/indice.mjs
import { gzipSync } from 'node:zlib';
import { scarica, stampa } from './rete.mjs';
const out = { anni: {}, it: [] };
for (const p of ['https://filings.xbrl.org/', 'https://filings.xbrl.org/docs/api', 'https://filings.xbrl.org/about']) try { out[p] = String(await scarica(p)).replace(/<(script|style)[\s\S]*?<\/\1>|<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 9000); } catch (e) { out[p] = `errore ${e.message}`; console.log(p, e.message); }
for (const a of [2020, 2021, 2022, 2023, 2024, 2025, 2026]) try {
  const j = JSON.parse(await scarica(`https://filings.xbrl.org/indexes/filings-${a}.json`)); const l = Array.isArray(j) ? j : j.filings || j.data || Object.values(j); out.anni[a] = l.length; if (!out.esempio) out.esempio = l[0];
  for (const f of l) if (JSON.stringify(f).includes('"IT"')) out.it.push(f); console.log(a, l.length, out.it.length);
} catch (e) { console.log(a, e.message); out.anni[a] = e.message; }
stampa(out, gzipSync);
