// Crea due versioni a file singolo, senza dipendenze:
//   dist/index.html     pagina completa, apribile anche offline
//   dist/artifact.html  solo il contenuto (head + body), per l'anteprima pubblicata
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

const moduli = ['src/ccnl.js', 'src/analyzer.js', 'src/app.js']
  .map((p) => `// ${p}\n` + read(p).replace(/^import .*$/gm, '').replace(/^export /gm, ''))
  .join('\n');

const html = read('index.html').replace(
  '<script type="module" src="src/app.js"></script>',
  () => `<script type="module">\n{\n${moduli}\n}\n</script>`,
);

mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist/index.html'), html);

const head = html.match(/<head>([\s\S]*)<\/head>/)[1]
  .replace(/<meta charset[^>]*>\n?/, '')
  .replace(/<meta name="viewport"[^>]*>\n?/, '');
const body = html.match(/<body>([\s\S]*)<\/body>/)[1];
writeFileSync(join(root, 'dist/artifact.html'), head.trim() + '\n' + body.trim() + '\n');
console.log('dist/index.html e dist/artifact.html creati');
