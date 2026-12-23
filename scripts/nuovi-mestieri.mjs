// "Quanto paga", regola 7: titoli contati oggi che nessuno ha ancora letto a mano. Si lancia nella verifica settimanale: node scripts/nuovi-mestieri.mjs
import { readFileSync } from 'node:fs';
import { decodifica } from '../src/formato.js';
import { MESTIERI, contati } from '../src/mestieri.js';
const A = decodifica(JSON.parse(readFileSync('data/elenco.json', 'utf8'))).annunci; const visti = JSON.parse(readFileSync('test/dati/mestieri-controllati.json', 'utf8')).giusti;
let n = 0; let tutti = 0; for (const x of MESTIERI) { const gia = new Set(visti[x.id] || []); const l = contati(A, x); tutti += l.length; const nuovi = [...new Set(l.map((a) => a.titolo.trim()).filter((t) => !gia.has(t)))]; n += nuovi.length; if (nuovi.length) console.log(`${x.nome}: ${nuovi.join(' | ')}`); }
console.log(`${n} titoli da leggere, su ${tutti} annunci contati`);
