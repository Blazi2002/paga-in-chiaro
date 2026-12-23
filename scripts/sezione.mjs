// Un comando per togliere o rimettere una sezione del sito (Christian, 23/12/2026, 00:16: "ogni pezzo si annulla con un comando"):
//   npm run sezione -- quanto-paga spegni
//   npm run sezione -- quanto-paga accendi
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = 'sources/sezioni.json';
export const sezioni = () => Object.fromEntries(Object.entries(JSON.parse(readFileSync(FILE, 'utf8'))).filter(([k]) => k !== 'nota'));
// toglie dalla pagina quello che sta tra <!-- sezione:NOME --> e <!-- /sezione:NOME --> per le sezioni spente
export function togliSezioni(html, accese = sezioni()) {
  return html.replace(/<!-- sezione:([\w-]+) -->([\s\S]*?)<!-- \/sezione:\1 -->\n?/g, (m, nome) => (accese[nome] === true ? m : ''));
}
if (process.argv[1]?.endsWith('sezione.mjs')) {
  const [nome, cosa] = process.argv.slice(2); const j = JSON.parse(readFileSync(FILE, 'utf8'));
  if (!(nome in j) || nome === 'nota' || !['spegni', 'accendi'].includes(cosa)) { console.log(`Uso: npm run sezione -- NOME spegni|accendi. Sezioni: ${Object.keys(sezioni()).join(', ')}`); process.exit(1); }
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  git('fetch', '-q', 'origin', 'main'); git('checkout', '-q', 'main'); git('pull', '-q', '--rebase', 'origin', 'main');
  const ora = JSON.parse(readFileSync(FILE, 'utf8')); if (ora[nome] === (cosa === 'accendi')) { console.log(`"${nome}" è già così: niente da fare.`); process.exit(0); }
  ora[nome] = cosa === 'accendi'; writeFileSync(FILE, `${JSON.stringify(ora, null, 2)}\n`);
  git('commit', '-q', '-m', `Sezione ${nome}: ${cosa === 'accendi' ? 'accesa' : 'spenta'}`, '--', FILE); git('push', '-q', 'origin', 'HEAD:main');
  console.log(`Fatto: tra un paio di minuti "${nome}" è ${cosa === 'accendi' ? 'online' : 'fuori dal sito'}.`);
}
