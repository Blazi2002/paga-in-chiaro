// Scarica i documenti di un gruppo letto a occhio. Uso: node scripts/bilanci/scarica-elenco.mjs file.json...
import { readFileSync } from 'node:fs';
import { delGruppoEscluso } from '../../src/gruppo-escluso.js';
import { scarica } from './rete.mjs';
const u = new Set(); for (const f of process.argv.slice(2)) { const j = JSON.parse(readFileSync(f, 'utf8')); for (const x of Array.isArray(j) ? j : Object.entries(j).map(([n, a]) => [n, a.url])) if (!delGruppoEscluso(x[0], x[1])) u.add(x[1]); }
const per = new Map(); for (const x of u) { const h = new URL(x).host; per.set(h, [...(per.get(h) || []), x]); }
const siti = [...per.values()]; // al massimo 40 siti insieme: con 198 il runner non riusciva ad aprire le connessioni (25/12)
await Promise.all(Array.from({ length: 40 }, async () => { for (let l = siti.shift(); l; l = siti.shift()) for (const x of l) try { await scarica(x, { ms: 120000, prove: 1 }); } catch (e) { console.log('non scaricato', x.slice(0, 80), e.message.slice(0, 60)); } })); console.log('documenti', u.size); process.exit(0);
