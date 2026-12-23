// La macchina ARM legge i siti come quella di sempre? Un annuncio pubblicato per ognuno dei siti più usati, una richiesta l'uno.
// Uso (workflow Sonda, macchina ubuntu-24.04-arm): node scripts/verifica/macchina.mjs [quanti siti]
import { readFileSync } from 'node:fs';
import { statoLink } from '../fonti.mjs';
import { perSito } from '../per-sito.mjs';
import { BLOCCHI, riassuntoRitmo } from '../rete.mjs';
const per = new Map(); for (const a of JSON.parse(readFileSync('data/jobs.json', 'utf8')).annunci) { const h = new URL(a.url).host; per.set(h, { n: (per.get(h)?.n || 0) + 1, url: a.url }); }
const siti = [...per].filter(([h]) => !/workable/.test(h)).sort((a, b) => b[1].n - a[1].n).slice(0, Number(process.argv[2] || 60)); const esiti = {};
await perSito(siti, ([, x]) => x.url, async ([h, x]) => { const s = await statoLink(x.url); (esiti[s] ||= []).push(h); });
console.log(process.arch, Object.fromEntries(Object.entries(esiti).map(([k, v]) => [k, v.length])), 'non aperti:', [...(esiti.incerto || []), ...(esiti.chiuso || [])].join(', '), 'bloccati:', [...BLOCCHI].map((x) => x.join(' ')).join(', '));
for (const [f, x] of Object.entries(riassuntoRitmo())) console.log(`RITMO ${f}: ${x.richieste} richieste, ${x.indirizzi} indirizzi, minimo ${x.minimoMs ?? '-'} ms${x.blocchi ? ` ⛔ ${x.blocchi}` : ''}${x.rallentamenti ? ` 🐢 ${x.rallentamenti}` : ''}`);
