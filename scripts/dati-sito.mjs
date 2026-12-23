// Scrive i file che il sito carica: data/elenco.json (compatto) e data/dettagli/NN.json.
// Uso diretto: node scripts/dati-sito.mjs   (li rigenera da data/jobs.json)
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { codifica, dettagli } from '../src/formato.js';
import { gruppi } from './gruppi.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export function scriviDatiSito({ aggiornato, esempio, annunci }) {
  writeFileSync(join(root, 'data/elenco.json'), JSON.stringify(codifica(annunci, { aggiornato, esempio: Boolean(esempio), gruppi: gruppi(annunci) })) + '\n');
  const cartella = join(root, 'data/dettagli');
  rmSync(cartella, { recursive: true, force: true });
  mkdirSync(cartella, { recursive: true });
  for (const [k, v] of Object.entries(dettagli(annunci))) writeFileSync(join(cartella, `${k}.json`), JSON.stringify(v) + '\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dati = JSON.parse(readFileSync(join(root, 'data/jobs.json'), 'utf8'));
  for (const a of dati.annunci) if (a.url) a.url = a.url.replace(/&amp;/g, '&');
  scriviDatiSito(dati);
  console.log('data/elenco.json e data/dettagli/ scritti');
}
