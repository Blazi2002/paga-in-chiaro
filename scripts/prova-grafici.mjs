// Prima di ogni pubblicazione della sezione Aziende (Christian, 24/12, 22:40): apre tutte le schede a 360, 393 e 1280 px, preme tutti i pulsanti del
// grafico degli ultimi anni e tocca tutte le colonne. Fallisce se due numeri sono a meno di 4 px, se un numero esce dal margine, se è sotto 12 px o se manca.
// Uso: node scripts/prova-grafici.mjs <cartella del sito già preparato>      (serve playwright o playwright-core, e Chrome)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createRequire } from 'node:module';
const sito = process.argv[2]; const require = createRequire(import.meta.url); let chromium;
for (const m of ['playwright', 'playwright-core', '/home/claude/.npm-global/lib/node_modules/playwright']) try { ({ chromium } = require(m)); break; } catch { /* il prossimo */ }
if (!sito || !chromium) { console.error('prova-grafici: manca la cartella del sito o playwright'); process.exit(2); }
const schede = readdirSync(join(sito, 'aziende'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).filter((s) => { const f = join(sito, 'aziende', s, 'index.html'); return existsSync(f) && readFileSync(f, 'utf8').includes('id="dati-anni"'); });
if (schede.length < 100) { console.error(`prova-grafici: solo ${schede.length} schede con il grafico, ne aspettavo almeno 100`); process.exit(1); }
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const s = createServer(async (q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; try { const c = await readFile(join(sito, p)); r.writeHead(200, { 'content-type': TIPI[extname(p)] || 'application/octet-stream' }); r.end(c); } catch { r.writeHead(404); r.end(); } }).listen(0);
const chrome = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync); const b = await chromium.launch({ ...(chrome ? { executablePath: chrome } : {}), args: ['--no-sandbox'] }); const errori = []; let viste = 0; const coda = [360, 393, 1280].flatMap((w) => schede.map((x) => [w, x]));
// dentro la pagina: preme tutto e misura i numeri come si vedono davvero
const misura = async () => {
  await document.fonts.ready; const out = []; let prove = 0; const pausa = () => new Promise((r) => requestAnimationFrame(() => r()));
  const largo = document.documentElement.clientWidth; const box = document.getElementById('colonne'); const guarda = (dove) => {
    prove++; const bordo = box.getBoundingClientRect(); const v = [...box.querySelectorAll('.val')].filter((x) => getComputedStyle(x).visibility === 'visible').map((x) => { const g = document.createRange(); g.selectNodeContents(x); const r = [...g.getClientRects()].filter((z) => z.width); return { t: x.firstChild.textContent, l: Math.min(...r.map((z) => z.left)), r: Math.max(...r.map((z) => z.right)), a: Math.min(...r.map((z) => z.top)), b: Math.max(...r.map((z) => z.bottom)), px: parseFloat(getComputedStyle(x).fontSize) }; });
    if (!v.length) out.push(`${dove}: nessun numero`); if (!box.querySelector('[aria-pressed=true] .val') || getComputedStyle(box.querySelector('[aria-pressed=true] .val')).visibility !== 'visible') out.push(`${dove}: manca il numero dell'anno scelto`);
    v.forEach((x, i) => { if (x.px < 12) out.push(`${dove}: ${x.t} a ${x.px} px`); if (x.l < bordo.left - 1 || x.r > bordo.right + 1 || x.r > largo) out.push(`${dove}: ${x.t} esce dal margine di ${Math.round(Math.max(x.r - bordo.right, bordo.left - x.l))} px`); const y = v[i + 1]; if (y && y.l - x.r < 4) out.push(`${dove}: ${x.t} e ${y.t} a ${(y.l - x.r).toFixed(1)} px`); });
    if (new Set(v.map((x) => x.px)).size > 1) out.push(`${dove}: caratteri di grandezza diversa`);
  };
  for (const k of [...document.querySelectorAll('.scelte [data-q]')]) { k.click(); await pausa(); guarda(k.textContent); for (let i = 0; i < box.children.length; i++) { box.children[i].click(); await pausa(); guarda(`${k.textContent}, colonna ${i + 1}`); } }
  if (document.documentElement.scrollWidth > largo) out.push(`la pagina scorre di lato di ${document.documentElement.scrollWidth - largo} px`);
  return { out: [...new Set(out)], prove };
};
let prove = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  const ctx = {}; for (;;) {
    const x = coda.shift(); if (!x) break; const [w, nome] = x; ctx[w] ||= await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce', isMobile: w < 700, hasTouch: w < 700 }); const p = await ctx[w].newPage();
    try { await p.goto(`http://127.0.0.1:${s.address().port}/aziende/${nome}/`, { waitUntil: 'load' }); const r = await p.evaluate(misura); prove += r.prove; viste++; for (const e of r.out) errori.push(`${nome} a ${w} px, ${e}`); } catch (e) { errori.push(`${nome} a ${w} px: ${String(e.message).slice(0, 120)}`); } finally { await p.close(); }
  }
}));
await b.close(); s.close(); console.log(`prova-grafici: ${schede.length} schede, ${viste} aperture, ${prove} misure, ${errori.length} errori`); if (errori.length) { console.error(errori.slice(0, 40).join('\n')); process.exit(1); }
process.exit(viste === schede.length * 3 ? 0 : 1);
