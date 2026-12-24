// Una cifra contestata sparisce subito e torna solo dopo la verifica (Christian, 24/12, 16:12, punto o).
//   npm run contesta -- leonardo 2025 utile      nasconde (voce: ricavi, utile, personale, patrimonio, dipendenti, medi, oppure tutte)
//   npm run contesta -- leonardo 2025 utile ok   ricontrollata, torna
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { VOCI } from '../src/bilanci.js';
const FILE = 'sources/aziende/contestate.json';
export function cambia(lista, [azienda, anno, voce, ok], oggi, aziende) {
  if (!aziende.includes(azienda)) throw new Error(`azienda sconosciuta: ${azienda}. Ci sono: ${aziende.join(', ')}`); if (!/^20\d\d$/.test(anno || '')) throw new Error('manca l’anno'); if (voce !== 'tutte' && !VOCI.includes(voce)) throw new Error(`voce sconosciuta: ${voce}`);
  const altre = lista.filter((x) => !(x.azienda === azienda && x.anno === anno && x.voce === voce)); return ok === 'ok' ? altre : [...altre, { azienda, anno, voce, dal: oggi }];
}
if (process.argv[1]?.endsWith('contesta.mjs')) {
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); const a = process.argv.slice(2);
  try {
    git('fetch', '-q', 'origin', 'main'); git('checkout', '-q', 'main'); git('pull', '-q', '--rebase', 'origin', 'main'); const aziende = Object.keys(JSON.parse(readFileSync('sources/aziende/anagrafica.json', 'utf8')).aziende);
    writeFileSync(FILE, `${JSON.stringify(cambia(JSON.parse(readFileSync(FILE, 'utf8')), a, new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }), aziende), null, 1)}\n`);
    if (!git('status', '--porcelain', '--', FILE).trim()) { console.log('È già così: niente da fare.'); process.exit(0); }
    git('commit', '-q', '-m', `Aziende: ${a.slice(0, 3).join(' ')} ${a[3] === 'ok' ? 'ricontrollata' : 'contestata, nascosta'}`, '--', FILE); git('push', '-q', 'origin', 'HEAD:main'); console.log(a[3] === 'ok' ? 'Fatto: tra un paio di minuti torna.' : 'Fatto: tra un paio di minuti non si vede più.');
  } catch (e) { console.error(e.message); process.exit(1); }
}
