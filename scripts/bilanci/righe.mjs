// Righe di un documento che contengono le parole cercate insieme a una cifra: serve quando il lettore non trova una voce e la si cerca a occhio.
// Uso: node scripts/bilanci/righe.mjs elenco.json 'espressione' [quante]
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { scarica, fileDi } from './rete.mjs';
const [f, rx, n = 14] = process.argv.slice(2); const R = new RegExp(rx, 'i');
await Promise.all(JSON.parse(readFileSync(f)).map(async (u, i) => {
  let o = [];
  try { await scarica(u, { ms: 90000, prove: 1 }); const t = execFileSync('pdftotext', ['-layout', fileDi(u), '-'], { maxBuffer: 3e8 }).toString().split('\f'); t.forEach((p, k) => p.split('\n').forEach((r, j, a) => { const x = r.replace(/\s+/g, ' ').trim(); if (R.test(x) && /\d{2}/.test(x)) o.push(`p${k + 1} ${x.slice(0, 150)}`); })); } catch (e) { o = [`non letto ${String(e.message).slice(0, 80)}`]; }
  const v = [...new Set(o)]; console.log(`=== ${i} ${v.length}\n${v.slice(0, Number(n)).join('\n')}`);
}));
setTimeout(() => process.exit(0), 500);
