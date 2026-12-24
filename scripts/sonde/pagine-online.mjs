// Controllo delle nostre pagine dopo una pubblicazione (24/12): solo pagainchiaro.it, una richiesta al secondo.
//   node scripts/sonde/pagine-online.mjs aziende | pagine-google
import { readFileSync } from 'node:fs';
import { decodifica } from '../../src/formato.js';
import { richiesta } from '../rete.mjs';
const S = JSON.parse(readFileSync('sources/sito.json', 'utf8')).dominio.replace(/\/$/, ''); const cosa = process.argv[2] || 'aziende'; let male = 0;
const leggi = async (u) => { const r = await richiesta(S + u); return { stato: r.status, testo: await r.text() }; };
const dico = (t, ok, nota = '') => { if (!ok) male++; console.log(`STATO ${ok ? 'ok' : 'NO'} | ${t}${nota === '' ? '' : ` | ${nota}`}`); };
const home = await leggi('/'); dico('home', home.stato === 200); const elenco = decodifica(JSON.parse((await leggi('/data/elenco.json')).testo)).annunci;
const ritirati = JSON.parse(readFileSync('sources/ritirati.json', 'utf8')).ritirati.map((r) => r.id); dico('annunci ritirati fuori', !elenco.some((a) => ritirati.includes(a.id)), `${elenco.length} annunci`);
const mappa = [...(await leggi('/sitemap.xml')).testo.matchAll(/<loc>([^<]+)</g)].map((m) => m[1]); dico('sitemap', mappa.length > 3, `${mappa.length} indirizzi`);
const gruppi = cosa === 'aziende' ? ['aziende'] : ['aziende', 'lavoro', 'stipendi'];
for (const g of gruppi) {
  const l = mappa.filter((u) => u.startsWith(`${S}/${g}/`)); const i = await leggi(`/${g}/`); dico(`/${g}/`, i.stato === 200 && /<main class="azp">/.test(i.testo), `${l.length} nella sitemap`);
  const link = [...new Set([...i.testo.matchAll(new RegExp(`href="(/${g}/[^"#?]+/)"`, 'g'))].map((m) => m[1]))]; const passo = Math.max(1, Math.floor(link.length / 25)); let no = 0; let senza = 0; let lette = 0;
  for (const u of link.filter((_, k) => k % passo === 0).slice(0, 30)) { const p = await leggi(u); lette++; if (p.stato !== 200 || !/<main class="azp">/.test(p.testo)) { no++; console.log('  non va', u, p.stato); } const ni = /name="robots" content="noindex"/.test(p.testo); if (ni) senza++; if (ni === l.includes(S + u)) { no++; console.log('  noindex e sitemap non coincidono', u); } }
  dico(`${g}: pagine a campione`, no === 0, `${lette} lette su ${link.length}, ${senza} fuori da Google`);
}
process.exit(male ? 1 : 0);
