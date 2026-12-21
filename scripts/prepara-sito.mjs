// Prepara la cartella pubblicata (_site) con SOLO i file del sito: pagine, codice del browser e dati pubblici.
// Restano fuori le pagine originali salvate per le verifiche (data/verifica), le condizioni d'uso scaricate (data/tos),
// le fonti, i documenti e gli script: il sito non deve servire copie di pagine di terzi (note legali, 21/12).
import { cpSync, existsSync, mkdirSync, rmSync, readdirSync } from 'node:fs';

export const FILE_SITO = ['index.html', 'privacy.html', 'note-legali.html', 'src', 'data/elenco.json', 'data/stats.json', 'data/dettagli'];

export function preparaSito(dest = '_site') {
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(`${dest}/data`, { recursive: true });
  const copiati = [];
  for (const f of FILE_SITO) {
    if (!existsSync(f)) continue;
    cpSync(f, `${dest}/${f}`, { recursive: true });
    copiati.push(f);
  }
  return copiati;
}

if (process.argv[1]?.endsWith('prepara-sito.mjs')) {
  const c = preparaSito(process.argv[2] || '_site');
  const n = (d) => readdirSync(d, { recursive: true }).length;
  console.log(`sito pronto in ${process.argv[2] || '_site'}: ${c.join(', ')} (${n(process.argv[2] || '_site')} voci)`);
}
