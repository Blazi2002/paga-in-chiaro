// Per capire un cambio di regola: la riga (corta) del testo in cache che parla di sede, contratto o cifra, per gli annunci il cui titolo o azienda contiene un testo.
// Nessuna richiesta ai siti. Uso (workflow Sonda): node scripts/verifica/righe.mjs "<azienda o titolo>" "<regex>" [massimo]
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { normalizza } from '../../src/normalizza.js';
const [chi, re, max = 8] = process.argv.slice(2); const g = [];
if (existsSync('data-cache/agenzie.json')) for (const c of Object.values(JSON.parse(readFileSync('data-cache/agenzie.json', 'utf8')))) if (c?.grezzo) g.push(c.grezzo);
if (existsSync('data-cache/letture.json.gz')) g.push(...JSON.parse(gunzipSync(readFileSync('data-cache/letture.json.gz')).toString('utf8')).grezzi);
let n = 0; for (const x of g) {
  if (!`${x.titolo} ${x.azienda}`.toLowerCase().includes(chi.toLowerCase())) continue; const { annuncio: a } = normalizza(x); if (!a || n++ >= Number(max)) continue;
  console.log(`# ${a.titolo.slice(0, 70)} | ${a.azienda} | campo: ${String(x.luogo).slice(0, 40)} | ${a.citta || 'Italia'}${(a.sedi || []).map((s) => '+' + s.comune).join('')} | ${a.contratto} | ${a.settore || ''}`);
  for (const m of [...String(x.testo || '').matchAll(new RegExp(`.{0,60}(?:${re}).{0,90}`, 'gi'))].slice(0, 3)) console.log('   ' + m[0].replace(/\s+/g, ' '));
}
