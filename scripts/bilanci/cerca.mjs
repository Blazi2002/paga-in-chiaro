// Pezzi di una pagina intorno a un'espressione. Uso: node scripts/bilanci/cerca.mjs <espressione> <raggio> <pagina>...
import { scarica } from './rete.mjs';
const [re, r, ...pagine] = process.argv.slice(2);
for (const u of pagine) try { const h = String(await scarica(u, { ms: 60000, prove: 1 })); let n = 0; console.log('=====', u, h.length); for (const m of h.matchAll(new RegExp(re, 'gi'))) { if (++n > 40) break; console.log('·', h.slice(Math.max(0, m.index - r), m.index + m[0].length + +r).replace(/\s+/g, ' ')); } } catch (e) { console.log(u, 'ERRORE', e.message); }
