// Rimozione immediata su richiesta, senza rileggere le fonti: aggiunge la voce a sources/esclusioni.json
// (se data) e toglie subito gli annunci esclusi dai dati pubblicati (data/jobs.json, elenco e dettagli del sito).
// Uso:
//   node scripts/escludi.mjs --azienda "Nome Azienda" --motivo "richiesta dell'azienda del 22/12"
//   node scripts/escludi.mjs --annuncio <id o indirizzo> --motivo "..."
//   node scripts/escludi.mjs                 (riapplica soltanto il file)
import { readFileSync, writeFileSync } from 'node:fs';
import { applicaEsclusioni, voceValida } from '../src/esclusioni.js';
import { scriviDatiSito } from './dati-sito.mjs';

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const FILE = 'sources/esclusioni.json';
const file = JSON.parse(readFileSync(FILE, 'utf8'));
const oggi = new Date().toISOString().slice(0, 10);
if (arg('--azienda') || arg('--annuncio')) {
  const val = arg('--annuncio');
  const voce = arg('--azienda')
    ? { tipo: 'azienda', azienda: arg('--azienda').trim(), motivo: arg('--motivo'), data: oggi }
    : { tipo: 'annuncio', ...(/^https?:\/\//.test(val) ? { url: val.trim() } : { id: val.trim() }), motivo: arg('--motivo'), data: oggi };
  const errore = voceValida(voce);
  if (errore) { console.error(`Voce non valida: ${errore}`); process.exit(1); }
  file.esclusioni.push(voce);
  writeFileSync(FILE, JSON.stringify(file, null, 1) + '\n');
  console.log('aggiunta:', JSON.stringify(voce));
}
const dati = JSON.parse(readFileSync('data/jobs.json', 'utf8'));
const { tenuti, tolti } = applicaEsclusioni(dati.annunci, file.esclusioni);
const compatto = (o) => JSON.stringify(o, (k, v) => (v === null || v === false ? undefined : v));
writeFileSync('data/jobs.json', `{"aggiornato":${JSON.stringify(dati.aggiornato)},"esempio":false,"totaleSenzaTetto":${dati.totaleSenzaTetto},${dati.ripubblicato ? `"ripubblicato":${JSON.stringify(dati.ripubblicato)},` : ''}"annunci":[\n${tenuti.map(compatto).join(',\n')}\n]}\n`);
scriviDatiSito({ aggiornato: dati.aggiornato, esempio: false, annunci: tenuti });
console.log(`esclusioni: ${file.esclusioni.length}; annunci tolti ora: ${tolti.length}; pubblicati: ${tenuti.length}`);
for (const t of tolti) console.log(`  - ${t.azienda} — ${t.titolo} (${t.motivo})`);
