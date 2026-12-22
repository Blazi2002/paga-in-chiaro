// Screenshot delle tre sezioni del sito, dal sito costruito in locale con i dati pubblicati (nessuna rete esterna).
// Uso: node report/screenshot.mjs <cartella del sito> <cartella di uscita>
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(join(process.env.NPM_GLOBAL || '/home/claude/.npm-global/lib/node_modules', 'playwright'))); }

const [sito, uscita] = process.argv.slice(2);
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
const server = createServer(async (req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  try {
    const f = join(sito, p.endsWith('/') ? `${p}index.html` : p);
    const corpo = await readFile(f); // prima si legge: un file che manca (concorsi spenti) deve dare 404, non fermare il report
    res.writeHead(200, { 'content-type': TIPI[extname(f)] || 'application/octet-stream' });
    res.end(corpo);
  } catch { res.writeHead(404); res.end(); }
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
// niente richieste verso l'esterno (caratteri di Google, librerie): solo il sito locale
const pagina = async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light', locale: 'it-IT' });
  await ctx.route((u) => !u.href.startsWith(base), (r) => r.abort());
  return ctx.newPage();
};

// 1) Cerca lavoro: settori, filtri e prime schede
let p = await pagina();
await p.goto(base, { waitUntil: 'networkidle' });
await p.waitForSelector('#risultati article, #risultati .card, #risultati li', { timeout: 20000 }).catch(() => {});
await p.locator('#form-cerca').scrollIntoViewIfNeeded();
await p.evaluate(() => window.scrollBy(0, -40));
await p.screenshot({ path: join(uscita, 'sito-cerca.png') });

// 2) Controlla un annuncio: esempio "Sotto il minimo"
p = await pagina();
await p.goto(`${base}#controlla`, { waitUntil: 'networkidle' });
await p.locator('#esempi button', { hasText: 'Sotto il minimo' }).click();
await p.waitForSelector('#esito .verdict', { timeout: 10000 });
await p.locator('#form-controlla').scrollIntoViewIfNeeded();
await p.screenshot({ path: join(uscita, 'sito-controlla.png') });

// 3) Match col CV: CV di prova del repository (test/cv/contabile.txt), letto solo nel browser
p = await pagina();
await p.goto(base, { waitUntil: 'networkidle' });
const cv = await readFile('test/cv/contabile.txt', 'utf8');
await p.click('#cv-incolla-apri').catch(() => {});
await p.fill('#cv-testo', cv);
await p.click('#cv-analizza');
await p.waitForTimeout(1500);
const riquadro = await p.locator('#cv-band').boundingBox();
const scorrimento = await p.evaluate(() => window.scrollY);
const alto = Math.max(0, riquadro.y + scorrimento - 12);
await p.screenshot({ path: join(uscita, 'sito-cv.png'), fullPage: true, clip: { x: 0, y: alto, width: 1280, height: 900 } });

await browser.close();
server.close();
console.log('screenshot pronti in', uscita);
