// Controllo delle nostre pagine dopo una pubblicazione (24/12): solo pagainchiaro.it, una richiesta al secondo.
//   node scripts/sonde/pagine-online.mjs aziende | pagine-google
import { anagraficaTutta, bilanciTutti } from '../bilanci/tutte.mjs';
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
  const l = mappa.filter((u) => u.startsWith(`${S}/${g}/`)); const i = await leggi(`/${g}/`); dico(`/${g}/`, i.stato === 200 && /<main class="az(?:p|2(?: casa)?)">/.test(i.testo), `${l.length} nella sitemap`);
  const link = [...new Set([...i.testo.matchAll(new RegExp(`href="(/${g}/[^"#?]+/)"`, 'g'))].map((m) => m[1]))]; const passo = Math.max(1, Math.floor(link.length / 25)); let no = 0; let senza = 0; let lette = 0;
  for (const u of link.filter((_, k) => k % passo === 0).slice(0, 30)) { const p = await leggi(u); lette++; if (p.stato !== 200 || !/<main class="az(?:p|2(?: casa)?)">/.test(p.testo)) { no++; console.log('  non va', u, p.stato); } const ni = /name="robots" content="noindex"/.test(p.testo); if (ni) senza++; if (ni === l.includes(S + u)) { no++; console.log('  noindex e sitemap non coincidono', u); } }
  dico(`${g}: pagine a campione`, no === 0, `${lette} lette su ${link.length}, ${senza} fuori da Google`);
}
// bilanci: ogni cifra scritta online è quella verificata, con il suo link; ricerca, confronto e scheda rispondono
if (cosa === 'bilanci' || cosa === 'aziende') {
  const D = bilanciTutti().aziende; const A = anagraficaTutta(); const N = (v) => new Intl.NumberFormat('it-IT', { useGrouping: 'always', maximumFractionDigits: 3 }).format(v); let cifre = 0; let sbagliate = 0;
  const tutteA = Object.entries(A).filter(([k, a]) => D[a.bilancio || k]); const passoA = Math.max(1, Math.ceil(tutteA.length / 90)); const giorno = Math.floor(Date.now() / 864e5);
  for (const [slug, a] of tutteA.filter(([k], n) => !process.env.SOLO ? (n + giorno) % passoA === 0 : process.env.SOLO.split(',').includes(k))) { const b = D[a.bilancio || slug]; const p = (await leggi(`/aziende/${slug}/`)).testo.replace(/&amp;/g, '&'); for (const l of Object.values(b.cifre)) for (const [v, c] of Object.entries(l)) { cifre++; const t = ['dipendenti', 'medi'].includes(v) ? new Intl.NumberFormat('it-IT', { useGrouping: 'always', maximumFractionDigits: 1 }).format(c.v) : Math.abs(c.v) >= 1e11 ? N(Math.round(c.v / 1e6)) : N(c.v / 1e6); const u = (b.documenti[c.doc] || Object.values(b.documenti)[0]).pdf; if (!p.includes(`>${t.replace('-', '-')}${['dipendenti', 'medi'].includes(v) ? '' : ' mln'}</a>`) || !p.includes(u.split('?')[0])) { sbagliate++; console.log('  cifra diversa', slug, v, t); } } }
  dico('cifre dei bilanci online uguali a quelle verificate', sbagliate === 0, `${cifre} cifre`); const num = JSON.parse((await leggi('/data/az/numeri.json')).testo); dico('numeri del confronto', num.l.length > 100, num.l.length); const i = JSON.parse((await leggi('/data/az/i/le.json')).testo); dico('ricerca, blocco "le"', i.some((x) => x[0] === 'Leonardo'), `${i.length} aziende`);
  for (const u of ['/aziende/confronto/', '/aziende/scheda/', '/src/aziende-casa-browser.js', '/src/aziende-pagina-browser.js', '/src/aziende-confronto-browser.js', '/src/aziende-scheda-browser.js']) dico(u, (await leggi(u)).stato === 200);
}
process.exit(male ? 1 : 0);
