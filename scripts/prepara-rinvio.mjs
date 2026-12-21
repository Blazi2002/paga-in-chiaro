// Sito di rinvio per i vecchi indirizzi (decisione di Christian del 21/12, 21:00). Quando il repository principale
// diventa privato e passa a Cloudflare Pages, GitHub Pages smette di servire blazi2002.github.io/paga-in-chiaro/… e i
// vecchi indirizzi darebbero 404. Questo script prepara un piccolo repository PUBBLICO separato, solo con pagine di
// rinvio (nessun codice del progetto, nessun dato), che rimanda ogni vecchio indirizzo alla stessa pagina su
// pagainchiaro.it, con canonical verso il dominio.
//
// Dove: il repository del sito utente Blazi2002/blazi2002.github.io (GitHub Pages lo serve su blazi2002.github.io/ e la
// sottocartella paga-in-chiaro/ risponde agli stessi indirizzi di oggi). Così il repository principale non cambia nome
// e i lavori di cron-job.org restano validi. Va attivato nello stesso momento in cui il repository principale diventa
// privato (prima no: finché il progetto ha Pages attivo, l'indirizzo /paga-in-chiaro/ è servito da lui).
//
// Per ogni pagina pubblicata (sitemap del sito: pagine fisse e pagine per Google) c'è un file vero con rinvio
// immediato (meta refresh 0, che Google tratta come un rinvio permanente) e canonical; tutti gli altri indirizzi
// (vecchie pagine sparite, parametri, #ancore) passano dalla pagina 404 del sito utente, che rimanda con lo stesso
// percorso, parametri e ancora.
// Uso: node scripts/prepara-rinvio.mjs [cartella]   (default: rinvio-sito; poi si copia nel repository di rinvio)
import { mkdirSync, writeFileSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

const SITO = JSON.parse(readFileSync(new URL('../sources/sito.json', import.meta.url), 'utf8'));
export const DOMINIO = SITO.dominio;
export const PREFISSO = new URL(SITO.attuale).pathname.replace(/\/$/, ''); // "/paga-in-chiaro"

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
export function paginaRinvio(destinazione) {
  const d = esc(destinazione);
  return `<!doctype html>
<html lang="it"><head><meta charset="utf-8">
<title>Paga in chiaro si è spostato su pagainchiaro.it</title>
<link rel="canonical" href="${d}">
<meta http-equiv="refresh" content="0; url=${d}">
<script>location.replace(${JSON.stringify(destinazione)} + location.search + location.hash)</script>
</head><body><p>Paga in chiaro ora è su <a href="${d}">${d}</a>.</p></body></html>
`;
}

export function pagina404(dominio = DOMINIO, prefisso = PREFISSO) {
  return `<!doctype html>
<html lang="it"><head><meta charset="utf-8">
<title>Paga in chiaro si è spostato su pagainchiaro.it</title>
<meta name="robots" content="noindex">
<script>
(function () {
  var p = location.pathname, pre = ${JSON.stringify(prefisso)};
  if (p === pre || p.indexOf(pre + '/') === 0) location.replace(${JSON.stringify(dominio)} + (p.slice(pre.length) || '/') + location.search + location.hash);
})();
</script>
</head><body><p>Pagina non trovata. Paga in chiaro è su <a href="${esc(dominio)}/">${esc(dominio)}</a>.</p></body></html>
`;
}

// percorso pubblicato ("/", "/privacy.html", "/lavoro/milano/tech-e-it/") → file nella cartella del sito utente
export function fileDi(percorso, prefisso = PREFISSO) {
  const p = percorso.endsWith('/') ? `${percorso}index.html` : percorso;
  return `${prefisso.replace(/^\//, '')}${p}`;
}

export function preparaRinvio(percorsi, dest = 'rinvio-sito') {
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  for (const p of percorsi) {
    const f = join(dest, fileDi(p));
    mkdirSync(dirname(f), { recursive: true });
    writeFileSync(f, paginaRinvio(`${DOMINIO}${p}`));
  }
  writeFileSync(join(dest, '404.html'), pagina404());
  writeFileSync(join(dest, 'index.html'), paginaRinvio(`${DOMINIO}/`));
  writeFileSync(join(dest, '.nojekyll'), '');
  writeFileSync(join(dest, 'README.md'), `# Rinvio di Paga in chiaro

Questo repository contiene solo pagine di rinvio: i vecchi indirizzi ${SITO.attuale}/… portano alla stessa pagina su ${DOMINIO}.
Nessun codice del progetto e nessun dato. Generato da scripts/prepara-rinvio.mjs (${percorsi.length} pagine).
`);
  return percorsi.length;
}

if (process.argv[1]?.endsWith('prepara-rinvio.mjs')) {
  const { PAGINE } = await import('./prepara-sito.mjs');
  // anche le pagine per Google, se il sito pubblicato le ha (sitemap in _site)
  const extra = existsSync('_site/sitemap.xml')
    ? [...readFileSync('_site/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname.replace(PREFISSO, '') || '/')
    : [];
  const percorsi = [...new Set([...PAGINE, ...extra])];
  const dest = process.argv[2] || 'rinvio-sito';
  console.log(`rinvio pronto in ${dest}: ${preparaRinvio(percorsi, dest)} pagine + 404 per tutti gli altri indirizzi`);
}
