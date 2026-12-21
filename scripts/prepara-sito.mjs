// Prepara la cartella pubblicata (_site) con SOLO i file del sito: pagine, codice del browser e dati pubblici.
// Restano fuori le fonti, i documenti e gli script (le copie di pagine di terzi sono solo nel repository privato),
// le fonti, i documenti e gli script: il sito non deve servire copie di pagine di terzi (note legali, 21/12).
import { cpSync, existsSync, mkdirSync, rmSync, readdirSync, writeFileSync } from 'node:fs';

export const FILE_SITO = ['index.html', 'privacy.html', 'note-legali.html', 'robots.txt', 'src', 'data/elenco.json', 'data/stats.json', 'data/dettagli'];
// indirizzo definitivo (decisione del 21/12): canonical, sitemap, robots.txt e dati strutturati usano questo
export const DOMINIO = 'https://pagainchiaro.it';
export const PAGINE = ['/', '/privacy.html', '/note-legali.html'];
export function sitemap(pagine = PAGINE, oggi = new Date().toISOString().slice(0, 10)) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pagine.map((p) => `  <url><loc>${DOMINIO}${p}</loc><lastmod>${oggi}</lastmod></url>`).join('\n')}\n</urlset>\n`;
}

export function preparaSito(dest = '_site') {
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(`${dest}/data`, { recursive: true });
  const copiati = [];
  for (const f of FILE_SITO) {
    if (!existsSync(f)) continue;
    cpSync(f, `${dest}/${f}`, { recursive: true });
    copiati.push(f);
  }
  writeFileSync(`${dest}/sitemap.xml`, sitemap());
  copiati.push('sitemap.xml');
  return copiati;
}

if (process.argv[1]?.endsWith('prepara-sito.mjs')) {
  const c = preparaSito(process.argv[2] || '_site');
  const n = (d) => readdirSync(d, { recursive: true }).length;
  console.log(`sito pronto in ${process.argv[2] || '_site'}: ${c.join(', ')} (${n(process.argv[2] || '_site')} voci)`);
}
