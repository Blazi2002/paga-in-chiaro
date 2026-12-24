// Toglie subito dal sito un annuncio che sappiamo sbagliato, senza aspettare il giro della notte (Christian, 24/12):
//   npm run ritira -- cifra "compenso per 21 mesi mostrato come annuo" ID [ID…]
// campo: cifra, luogo, settore, contratto (l'annuncio rientra da solo quando quel dato cambia) oppure tutto (non rientra).
// Scrive sources/ritirati.json, salva e invia: il sito si ripubblica in circa tre minuti. Con --solo-file non salva e non invia.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { CAMPI, caricaRitirati } from './ritirati.mjs';

const FILE = 'sources/ritirati.json';
export function voci(annunci, ids, campo, motivo, data) {
  if (!CAMPI[campo]) throw new Error(`campo sconosciuto: ${campo}. Ci sono: ${Object.keys(CAMPI).join(', ')}`);
  if (!String(motivo || '').trim()) throw new Error('manca il motivo');
  return ids.map((id) => { const a = annunci.find((x) => x.id === id); if (!a) throw new Error(`annuncio non pubblicato: ${id}`); return { id, azienda: a.azienda, titolo: a.titolo, campo, valore: CAMPI[campo](a), motivo, data }; });
}
if (process.argv[1]?.endsWith('ritira.mjs')) {
  const [campo, motivo, ...ids] = process.argv.slice(2).filter((x) => x !== '--solo-file');
  if (!ids.length) { console.log('Uso: npm run ritira -- cifra|luogo|settore|contratto|tutto "motivo" ID [ID…]'); process.exit(1); }
  const nuove = voci(JSON.parse(readFileSync('data/jobs.json', 'utf8')).annunci, ids, campo, motivo, new Date().toISOString().slice(0, 10));
  const altre = caricaRitirati().filter((r) => !nuove.some((n) => n.id === r.id && n.campo === r.campo));
  const nota = 'Annunci tolti perché sbagliati, prima del giro della notte. Si aggiungono con: npm run ritira. Regola: docs/decisioni-operative.md.';
  writeFileSync(FILE, JSON.stringify({ nota, ritirati: [...altre, ...nuove] }, null, 1) + '\n');
  for (const n of nuove) console.log(`ritirato: ${n.azienda} | ${n.titolo} | ${n.campo} ${n.valore}`);
  if (!process.argv.includes('--solo-file')) {
    const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
    git('commit', '-q', '-m', `Ritirati ${nuove.length} annunci sbagliati (${campo})`, '--', FILE); git('pull', '-q', '--rebase=merges', 'origin', 'main'); git('push', '-q', 'origin', 'HEAD:main');
    console.log('Inviato: tra circa tre minuti sono fuori dal sito.');
  }
}
