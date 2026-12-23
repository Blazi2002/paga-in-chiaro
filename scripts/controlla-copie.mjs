// Controllo: nel repository pubblico non devono esserci copie integrali di pagine di terzi (decisione del 21/12).
// Vietati: data/tos/**, le cartelle di pagine in data/verifica/<cartella>/, la cartella privato/, e ogni file
// che inizia con l'intestazione delle pagine salvate ("URL: …" + "HTTP: …" + "Origine: pagina originale").
// Usato da: test (npm test), hook pre-commit (.githooks/pre-commit), passo del workflow aggiorna.yml su ogni push.
// Uso: node scripts/controlla-copie.mjs [--staged]   (--staged: solo i file in stage, per il pre-commit)
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync, existsSync } from 'node:fs';

export const PERCORSO_VIETATO = /^(?:privato\/|data\/tos\/|data\/verifica\/[^/]+\/)/;
export const INTESTAZIONE = /^URL: \S+[\s\S]{0,200}?\bHTTP: [\s\S]{0,200}?Origine: pagina originale/;

export function copieVietate(file, leggi = (f) => readFileSync(f, 'utf8').slice(0, 600)) {
  const trovate = [];
  for (const f of file) {
    if (PERCORSO_VIETATO.test(f)) { trovate.push({ file: f, motivo: 'cartella di copie di pagine di terzi' }); continue; }
    if (!/\.(?:txt|html?|md|json)$/i.test(f)) continue;
    let testa = '';
    try { testa = leggi(f); } catch { continue; }
    if (INTESTAZIONE.test(testa)) trovate.push({ file: f, motivo: 'pagina originale salvata' });
  }
  return trovate;
}

if (process.argv[1]?.endsWith('controlla-copie.mjs')) {
  const staged = process.argv.includes('--staged');
  const elenco = execFileSync('git', staged ? ['diff', '--cached', '--name-only', '--diff-filter=ACMR'] : ['ls-files'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const trovate = copieVietate(elenco.filter((f) => existsSync(f) && statSync(f).size < 5e6));
  if (trovate.length) {
    console.error(`Copie integrali di pagine di terzi nel repository pubblico (${trovate.length}): vanno nel repository privato (privato/).`);
    for (const t of trovate.slice(0, 20)) console.error(`  ${t.file}: ${t.motivo}`);
    process.exit(1);
  }
  console.log(`Nessuna copia di pagine di terzi (${elenco.length} file controllati).`);
}
