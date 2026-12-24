// Scarica i bilanci di sources/aziende/documenti.json e ne legge le tavole. Uso: node scripts/bilanci/raccogli.mjs [azienda,azienda]
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { delGruppoEscluso } from '../../src/gruppo-escluso.js';
import { scarica, fileDi, stampa } from './rete.mjs';
const D = JSON.parse(readFileSync(process.env.DOCUMENTI || 'sources/aziende/documenti.json', 'utf8')); const solo = process.argv[2]?.split(','); const out = {};
await Promise.all(Object.entries(D).filter(([a]) => (!solo || solo.includes(a)) && !delGruppoEscluso(a.replace(/-/g, ' '))).map(async ([a, anni]) => {
  for (const [anno, l] of Object.entries(anni)) for (const u of l) try {
    const b = await scarica(u, { ms: 300000, prove: 2 }); const tipo = b.subarray(0, 4).toString() === '%PDF' ? 'pdf' : b.subarray(0, 2).toString() === 'PK' || b.includes('nonFraction') ? 'esef' : null;
    if (!tipo) { console.log(a, anno, 'non è un bilancio', b.length, u); continue; }
    const r = spawnSync('python3', ['scripts/bilanci/leggi.py', tipo, fileDi(u)], { maxBuffer: 1e9 }); if (r.status) { console.log(a, anno, tipo, 'errore', String(r.stderr).slice(-300)); continue; }
    ((out[a] ||= {})[anno] ||= {})[tipo] = { url: u, byte: b.length, letto: JSON.parse(r.stdout) }; const n = out[a][anno][tipo].letto; if (tipo === 'pdf' && process.env.FUOCO) { const q = spawnSync('python3', ['scripts/bilanci/leggi.py', 'fuoco', fileDi(u)], { maxBuffer: 1e9 }); out[a][anno].fuoco = JSON.parse(q.stdout).pagine; }
    console.log(a, anno, tipo, Math.round(b.length / 1e5) / 10, 'MB', tipo === 'pdf' ? `${n.pagine} pagine, ${n.righe.length} righe` : `${n.length} valori`);
  } catch (e) { console.log(a, anno, 'ERRORE', e.message, u); }
}));
stampa(out, gzipSync);
