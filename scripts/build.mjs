// Crea due versioni a file singolo, con gli annunci dentro:
//   dist/index.html     pagina completa, apribile anche offline
//   dist/artifact.html  solo il contenuto (head + body), per l'anteprima pubblicata
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

const ORDINE = ['src/ccnl.js', 'src/analyzer.js', 'src/ui.js', 'src/formato.js', 'src/settori.js', 'src/competenze.js', 'src/match.js', 'src/cv.js', 'src/controlla.js', 'src/cerca.js', 'src/app.js'];
const moduli = ORDINE
  .map((p) => `// ${p}\n` + read(p).replace(/^import [^;]*;$/gm, '').replace(/^export /gm, ''))
  .join('\n');

const json = (p) => JSON.stringify(JSON.parse(read(p))).replace(/</g, '\\u003c');
import { readdirSync } from 'node:fs';
const cartellaDett = join(root, 'data/dettagli');
const tuttiDettagli = Object.assign({}, ...readdirSync(cartellaDett).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(read('data/dettagli/' + f))));
const datiInline = `<script>window.__DATI__=${json('data/elenco.json')};window.__STATS__=${json('data/stats.json')};window.__DETTAGLI__=${JSON.stringify(tuttiDettagli).replace(/</g, '\\u003c')};</script>`;

const html = read('index.html').replace(
  '<script type="module" src="src/app.js"></script>',
  () => `${datiInline}\n<script type="module">\n{\n${moduli}\n}\n</script>`,
);

mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist/index.html'), html);

const head = html.match(/<head>([\s\S]*)<\/head>/)[1]
  .replace(/<meta charset[^>]*>\n?/, '')
  .replace(/<meta name="viewport"[^>]*>\n?/, '');
const body = html.match(/<body>([\s\S]*)<\/body>/)[1];
writeFileSync(join(root, 'dist/artifact.html'), head.trim() + '\n' + body.trim() + '\n');
console.log('dist/index.html e dist/artifact.html creati');
