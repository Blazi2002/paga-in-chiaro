// Studio inPA: legge i bandi aperti dalle pagine pubbliche elencate nella sitemap di www.inpa.gov.it (robots.txt le permette).
// Il servizio dati portale.inpa.gov.it vieta tutto in robots.txt ("Disallow: /"): non si legge, e nemmeno gli allegati PDF, che stanno lì.
// Contenuti CC-BY 3.0 (note legali): si cita la fonte e si collega la pagina originale.
// Salva solo nel repository privato: pa/<data>/inpa-aperti.json.gz. Uso: node scripts/pa/inpa.mjs [massimo]
import { writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { PRIVATO } from '../privato.mjs';
import { leggiTesto, dettaglioErrore } from '../rete.mjs';
import { paginaInpa } from '../../src/pa.js';

const dir = `${PRIVATO}/pa/${new Date().toISOString().slice(0, 10)}`; mkdirSync(dir, { recursive: true });
const max = Number(process.argv[2]) || 5000; const fine = Date.now() + 150 * 60e3;
const xml = await leggiTesto('https://www.inpa.gov.it/sitemap-bandi.xml');
const url = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&').replace('://inpa.gov.it', '://www.inpa.gov.it'));
const bandi = []; let errori = 0;
for (const u of url.slice(0, max)) {
  if (Date.now() > fine) break;
  try { bandi.push({ url: u, ...paginaInpa(await leggiTesto(u, { ms: 40000 })) }); } catch (e) {
    errori++; if (errori <= 5) console.log(`ESITO errore: ${dettaglioErrore(e)}`);
    if (e.bloccata || e.rallentata || errori > 30) break;
  }
}
writeFileSync(`${dir}/inpa-aperti.json.gz`, gzipSync(JSON.stringify({ il: new Date().toISOString(), nellaSitemap: url.length, bandi })));
const etichette = {}; for (const b of bandi) for (const k of Object.keys(b.campi)) etichette[k] = (etichette[k] || 0) + 1;
console.log(`ESITO nella sitemap ${url.length}, letti ${bandi.length}, errori ${errori}, campi ${JSON.stringify(etichette)}`);
process.exit(0);
