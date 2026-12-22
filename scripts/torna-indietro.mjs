// Un comando per rimettere online la pagina di prima (Christian, 22/12/2026, 21:58):
//   npm run torna-indietro            → la versione precedente (la prima di VERSIONI)
//   npm run torna-indietro -- NOME    → una più vecchia
//   npm run torna-indietro -- nuova   → di nuovo quella nuova
// Cambia solo quale pagina si pubblica: annunci, fonti e giro della notte restano come sono.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

// versioni a cui si può tornare, dalla più recente: nome (è anche un ramo su GitHub) → commit esatto, così il ramo non può spostare la pagina
export const VERSIONI = {
  'pagina-prima-della-versione-netta': '4d084302f27989db58143d49060e92fc551703e2',
  'pagina-prima-del-nuovo-aspetto': '61784f3e669c139dcf46dd5b3f74612c4c7e6e3f',
  'pagina-prima-del-22-12': '023358e6775e9debaa90d76d7495d0f189a9508d',
};
export const PRIMA = Object.keys(VERSIONI)[0]; // la più recente: ci si torna senza scrivere il nome
const FILE = 'sources/pagina.json';
export const versioneScelta = () => JSON.parse(readFileSync(FILE, 'utf8')).versione;
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });

export function haVersione(versione) { try { git('cat-file', '-e', `${VERSIONI[versione]}^{commit}`); return true; } catch { return false; } }
// copia index.html e src/ di quella versione nella cartella del sito. Su GitHub il checkout ha solo l'ultimo commit: si scarica quello che serve
export function mettiPagina(dest, versione) {
  const sha = VERSIONI[versione]; if (!sha) throw new Error(`versione sconosciuta: ${versione}`);
  if (!haVersione(versione)) git('fetch', '-q', '--depth=1', 'origin', sha);
  const dati = execFileSync('git', ['archive', sha, 'index.html', 'src'], { maxBuffer: 1 << 28 });
  execFileSync('rm', ['-rf', `${dest}/index.html`, `${dest}/src`]);
  execFileSync('tar', ['-x', '-C', dest], { input: dati });
}

if (process.argv[1]?.endsWith('torna-indietro.mjs')) {
  const v = process.argv[2] || PRIMA;
  if (v !== 'nuova' && !VERSIONI[v]) { console.log(`Versione sconosciuta: ${v}. Ci sono: nuova, ${Object.keys(VERSIONI).join(', ')}`); process.exit(1); }
  git('fetch', '-q', 'origin', 'main'); git('checkout', '-q', 'main'); git('pull', '-q', '--rebase', 'origin', 'main');
  const j = JSON.parse(readFileSync(FILE, 'utf8'));
  if (j.versione === v) { console.log(`È già scelta "${v}": niente da fare.`); process.exit(0); }
  writeFileSync(FILE, `${JSON.stringify({ ...j, versione: v }, null, 2)}\n`);
  git('commit', '-q', '-m', v === 'nuova' ? 'Online la pagina nuova' : `Online la pagina di prima (${v})`, '--', FILE);
  git('push', '-q', 'origin', 'HEAD:main');
  console.log(`Fatto: tra un paio di minuti è online "${v}" (chi ha appena aperto il sito può vedere l'altra per altri 10 minuti).`);
}
