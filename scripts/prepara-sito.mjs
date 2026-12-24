// Prepara la cartella pubblicata (_site) con SOLO i file del sito: pagine, codice del browser e dati pubblici.
// Restano fuori le fonti, i documenti e gli script (le copie di pagine di terzi sono solo nel repository privato),
// le fonti, i documenti e gli script: il sito non deve servire copie di pagine di terzi (note legali, 21/12).
import { scriviArrivi } from './arrivi.mjs';
import { togliSezioni, sezioni } from './sezione.mjs';
import { scriviAziende } from './aziende.mjs';
import { scriviNuove } from './aziende-nuove.mjs';
import { scriviPagine } from './pagine-seo.mjs';
import { scriviProprie } from './pagine-proprie.mjs';
import { mettiPagina, versioneScelta } from './torna-indietro.mjs';
import { cpSync, existsSync, mkdirSync, rmSync, readdirSync, writeFileSync, readFileSync } from 'node:fs';

export const FILE_SITO = ['index.html', 'privacy.html', 'note-legali.html', 'robots.txt', 'favicon.ico', 'assets', 'src', 'data/elenco.json', 'data/stats.json', 'data/dettagli', 'data/concorsi-sito.json', 'data/netto'];
// indirizzo pubblico (sources/sito.json): GitHub Pages finché pagainchiaro.it non risponde, poi il dominio
// (npm run passa-al-dominio). Canonical, sitemap e dati strutturati usano questo.
const SITO = JSON.parse(readFileSync(new URL('../sources/sito.json', import.meta.url), 'utf8'));
export const INDIRIZZO = SITO.dominioAttivo ? SITO.dominio : SITO.attuale;
export const DOMINIO = INDIRIZZO; // nome vecchio, stesso valore
export const PAGINE = ['/', '/privacy.html', '/note-legali.html'];
// nella sitemap mai una pagina che dice a Google di non guardarla (24/12)
export const soloVisibili = (dest, l) => l.filter((p) => { const f = `${dest}${p}index.html`; return existsSync(f) && !/name="robots" content="noindex"/.test(readFileSync(f, 'utf8')); });
export function sitemap(pagine = PAGINE, oggi = new Date().toISOString().slice(0, 10)) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pagine.map((p) => `  <url><loc>${INDIRIZZO}${p}</loc><lastmod>${oggi}</lastmod></url>`).join('\n')}\n</urlset>\n`;
}

export function preparaSito(dest = '_site', versione = versioneScelta(), accese = sezioni()) {
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(`${dest}/data`, { recursive: true });
  const copiati = [];
  for (const f of FILE_SITO) {
    if (!existsSync(f)) continue;
    cpSync(f, `${dest}/${f}`, { recursive: true });
    copiati.push(f);
  }
  if (versione !== 'nuova') mettiPagina(dest, versione); // npm run torna-indietro
  // pagine delle aziende (24/12): solo con la sezione accesa. Se qualcosa va storto il sito esce lo stesso, senza la sezione.
  let aziende = [];
  if (accese.aziende === true && existsSync('data/elenco.json')) try { aziende = scriviAziende(dest, { sito: INDIRIZZO }); } catch (e) { console.log(`::warning::Sezione Aziende non preparata: ${e.message}`); rmSync(`${dest}/aziende`, { recursive: true, force: true }); }
  // seconda versione (24/12, 16:12), sopra la prima: se è spenta o va storta restano le pagine di prima
  if (aziende.length && accese['aziende-nuove'] === true) try { const r = scriviNuove(dest, { sito: INDIRIZZO }); aziende = soloVisibili(dest, [...new Set([...r.sitemap, ...aziende])]); console.log(`Aziende: livello A ${r.A}, livello B ${r.B}`); } catch (e) { console.log(`::warning::Aziende, seconda versione non preparata: ${e.message}`); rmSync(`${dest}/aziende`, { recursive: true, force: true }); rmSync(`${dest}/data/az`, { recursive: true, force: true }); aziende = scriviAziende(dest, { sito: INDIRIZZO }); }
  // pagine per Google: stessa regola
  let pagine = [];
  if (accese['pagine-google'] === true && existsSync('data/elenco.json')) try { pagine = scriviPagine(dest, { sito: INDIRIZZO, accese: { ...accese, aziende: aziende.length > 0 } }); } catch (e) { console.log(`::warning::Pagine per Google non preparate: ${e.message}`); for (const d of ['lavoro', 'stipendi']) rmSync(`${dest}/${d}`, { recursive: true, force: true }); }
  for (const f of ['index.html', 'note-legali.html']) writeFileSync(`${dest}/${f}`, togliSezioni(readFileSync(`${dest}/${f}`, 'utf8'), { ...accese, aziende: aziende.length > 0, 'pagine-google': pagine.length > 0 })); // npm run sezione
  // /quanto-paga/ e /stipendio-netto/ (25/12): se non riescono restano le sezioni nella home
  let proprie = [];
  if (versione === 'nuova' && existsSync('data/elenco.json')) try { proprie = scriviProprie(dest, { sito: INDIRIZZO, accese }); } catch (e) { console.log(`::warning::Pagine proprie non preparate: ${e.message}`); for (const n of ['quanto-paga', 'stipendio-netto']) rmSync(`${dest}/${n}`, { recursive: true, force: true }); }
  if (proprie.length) copiati.push(`pagine proprie (${proprie.join(' ')})`);
  if (pagine.length) copiati.push(`pagine per Google (${pagine.length})`);
  if (aziende.length) copiati.push(`aziende (${readdirSync(`${dest}/aziende`).length - 2} pagine, ${aziende.length} nella sitemap)`);
  writeFileSync(`${dest}/sitemap.xml`, sitemap([...PAGINE, ...proprie, ...aziende, ...pagine]));
  scriviArrivi(dest); // indirizzi brevi /da/reddit…: fuori dalla sitemap
  // dominio attivo: file CNAME per GitHub Pages (con deploy da Actions il dominio va anche impostato nelle impostazioni Pages)
  if (SITO.dominioAttivo) writeFileSync(`${dest}/CNAME`, new URL(SITO.dominio).hostname + '\n');
  copiati.push('sitemap.xml');
  return copiati;
}

if (process.argv[1]?.endsWith('prepara-sito.mjs')) {
  const { togliSpente, togliConcorsi } = await import('./togli-spente.mjs');
  if (togliConcorsi()) console.log('inPA spenta: concorsi tolti dal sito');
  const tolti = togliSpente();
  if (tolti) console.log(`tolti ${tolti} annunci di fonti spente o ritirati perché sbagliati`);
  const c = preparaSito(process.argv[2] || '_site');
  const n = (d) => readdirSync(d, { recursive: true }).length;
  console.log(`sito pronto in ${process.argv[2] || '_site'}: ${c.join(', ')} (${n(process.argv[2] || '_site')} voci)`);
}
