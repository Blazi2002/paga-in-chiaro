// Pagine intere di un documento, per leggerle a occhio. Uso: node scripts/bilanci/pagine.mjs elenco.json, con [[indirizzo, "22,60-61", righe al massimo], …]
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { scarica, fileDi } from './rete.mjs';
for (const [u, pp, max = 60] of JSON.parse(readFileSync(process.argv[2]))) {
  console.log(`#### ${u.slice(-60)}`);
  try {
    await scarica(u, { ms: 90000, prove: 1 });
    for (const x of String(pp).split(',')) {
      const [a, b = a] = x.split('-').map(Number);
      for (let p = a; p <= b; p += 1) { console.log(`#p${p}`); console.log(execFileSync('pdftotext', ['-layout', '-f', p, '-l', p, fileDi(u), '-'], { maxBuffer: 3e8, stdio: ['ignore', 'pipe', 'ignore'] }).toString().split('\n').map((r) => r.replace(/\s+/g, ' ').trim()).filter((r) => /\d/.test(r) || r.length < 60).filter(Boolean).slice(0, max).map((r) => `> ${r.slice(0, 170)}`).join('\n')); }
    }
  } catch (e) { console.log(`non letto ${String(e.message).slice(0, 80)}`); }
}
setTimeout(() => process.exit(0), 500);
