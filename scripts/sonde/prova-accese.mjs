// Legge le aziende indicate (per nome, da sources/aziende.json) con il lettore notturno e conta gli annunci
// in Italia con RAL dopo la normalizzazione, con 3 esempi di cifra e luogo.
import { readFileSync } from 'node:fs';
import { LETTORI } from '../fonti.mjs';
import { normalizza } from '../../src/normalizza.js';
const nomi = new Set(process.argv.slice(2).join(' ').split('|').map((s) => s.trim()));
const az = JSON.parse(readFileSync('sources/aziende.json', 'utf8')).aziende.filter((a) => nomi.has(a.nome));
let tot = 0;
for (const a of az) {
  try {
    const lista = await LETTORI[a.ats](a, { maxDettagli: 80 });
    const ok = lista.map((g) => normalizza({ ...g, ...(a.agenzia ? { agenzia: true } : {}) }).annuncio).filter(Boolean);
    tot += ok.length;
    console.log(`PROVA ${JSON.stringify({ nome: a.nome, letti: lista.length, conRal: ok.length, esempi: ok.slice(0, 3).map((x) => `${x.citta || x.regione || x.luogo} ${x.ral?.da}-${x.ral?.a} ${x.ral?.periodo}`) })}`);
  } catch (e) { console.log(`PROVA ${JSON.stringify({ nome: a.nome, errore: e.message.slice(0, 100) })}`); }
}
console.log(`PROVA ${JSON.stringify({ totale: tot })}`);
