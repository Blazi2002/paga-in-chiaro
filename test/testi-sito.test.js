import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// Le frasi del sito descrivono fatti ("cifra non presente nell'annuncio"), mai giudizi su un'azienda (decisione del 21/12)
const GIUDIZI = /\b(?:non conform\w*|illegal\w*|illecit\w*|viol(?:a|ano|azione) (?:la|della) legge|fuorilegge|irregolar\w*|non rispett\w*|scorrett\w*|truff\w*|abusiv\w*|in nero)\b/i;
const FILE = ['index.html', 'privacy.html', 'note-legali.html', 'src/analyzer.js', 'src/controlla.js', 'src/cerca.js', 'src/app.js', 'src/ui.js'];

test('testi del sito: nessun giudizio legale sulle aziende', () => {
  for (const f of FILE) {
    const t = readFileSync(f, 'utf8');
    const m = t.match(GIUDIZI);
    assert.equal(m, null, `${f}: "${m?.[0]}"`);
  }
});

test('ogni pagina del sito ha nel piè di pagina il link a Note legali e rimozione', () => {
  const pagine = readdirSync('.').filter((f) => f.endsWith('.html'));
  assert.ok(pagine.includes('note-legali.html'));
  for (const p of pagine) assert.match(readFileSync(p, 'utf8'), /<footer[\s\S]*href="note-legali\.html"[\s\S]*<\/footer>/, p);
});

test('il sito pubblicato contiene solo pagine, codice del browser e dati pubblici (mai pagine di terzi salvate)', async () => {
  const { FILE_SITO } = await import('../scripts/prepara-sito.mjs');
  for (const f of FILE_SITO) assert.doesNotMatch(f, /^(?:data\/(?:verifica|tos)|sources|docs|scripts|test)\b|^\.$/, f);
  for (const w of ['.github/workflows/aggiorna.yml', '.github/workflows/rimuovi.yml']) {
    const t = readFileSync(w, 'utf8');
    assert.match(t, /prepara-sito\.mjs _site[\s\S]*path: _site/, w);
    assert.doesNotMatch(t, /upload-pages-artifact@v3\s+with:\s+path: \.\s/, w);
  }
});

test('email di contatto: nelle pagine non c\'è in chiaro (la compone il browser), ma c\'è per chi legge', () => {
  for (const p of ['note-legali.html', 'privacy.html']) {
    const t = readFileSync(p, 'utf8');
    assert.doesNotMatch(t, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, `${p}: indirizzo in chiaro nell'HTML`);
    assert.doesNotMatch(t, /mailto:/i, `${p}: mailto in chiaro`);
    const m = t.match(/class="email" data-u="([^"]+)" data-d="([^"]+)">([^<]+)</);
    assert.ok(m, p);
    assert.equal(`${m[1]}@${m[2]}`, 'pagainchiaro.contatti@gmail.com');
    assert.match(m[3], /chiocciola/);
    assert.match(t, /querySelectorAll\('\.email'\)/);
  }
  // dal 23/12 (10:32) niente nome e niente GitHub: solo l'indirizzo di posta
  assert.match(readFileSync('note-legali.html', 'utf8'), /progetto indipendente\. Per parlare con chi lo gestisce scrivi a <span class="email"/);
});

test('dominio definitivo pagainchiaro.it (21/12): canonical su ogni pagina, sitemap e robots.txt', async () => {
  // fino al passaggio (npm run passa-al-dominio) l'indirizzo pubblico resta GitHub Pages (decisione del 21/12, 20:43)
  const { DOMINIO, INDIRIZZO, sitemap, FILE_SITO } = await import('../scripts/prepara-sito.mjs');
  const sito = JSON.parse(readFileSync('sources/sito.json', 'utf8'));
  assert.equal(sito.dominio, 'https://pagainchiaro.it');
  assert.equal(INDIRIZZO, sito.dominioAttivo ? sito.dominio : sito.attuale);
  assert.equal(DOMINIO, INDIRIZZO);
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  for (const [f, p] of [['index.html', '/'], ['privacy.html', '/privacy.html'], ['note-legali.html', '/note-legali.html']]) {
    const html = readFileSync(f, 'utf8');
    assert.match(html, new RegExp(`<link rel="canonical" href="${esc(INDIRIZZO + p)}">`), f);
    if (!sito.dominioAttivo) assert.doesNotMatch(html, /pagainchiaro\.it/, `${f}: nessun indirizzo verso il dominio non ancora attivo`);
  }
  const sm = sitemap(['/'], '2026-12-21');
  assert.ok(sm.includes(`<loc>${INDIRIZZO}/</loc>`));
  const robots = readFileSync('robots.txt', 'utf8');
  assert.match(robots, /Sitemap: https:\/\/pagainchiaro\.it\/sitemap\.xml/);
  assert.match(robots, /User-agent: GPTBot\nDisallow: \//); // niente addestramento AI
  assert.doesNotMatch(robots, /Disallow: \/data/); // i dati servono a Google per vedere gli annunci
  assert.ok(FILE_SITO.includes('robots.txt'));
});

test('passaggio al dominio con un solo comando: cambia tutti gli indirizzi del sito e nient\'altro', async () => {
  const { cambiaIndirizzo, PAGINE_HTML } = await import('../scripts/passa-al-dominio.mjs');
  const sito = JSON.parse(readFileSync('sources/sito.json', 'utf8'));
  for (const f of PAGINE_HTML) {
    // la prova vale anche dopo il passaggio, quando le pagine hanno già l'indirizzo nuovo (22/12: aveva fermato "Passa al dominio")
    const prima = cambiaIndirizzo(readFileSync(f, 'utf8'), sito.dominio, sito.attuale);
    assert.ok(prima.includes(sito.attuale), f);
    const dopo = cambiaIndirizzo(prima, sito.attuale, sito.dominio);
    assert.ok(!dopo.includes(sito.attuale), f);
    assert.match(dopo, /<link rel="canonical" href="https:\/\/pagainchiaro\.it\//, f);
    assert.equal(dopo.replaceAll(sito.dominio, sito.attuale), prima); // cambia solo l'indirizzo
  }
});

test('rinvio dei vecchi indirizzi (21/12): ogni pagina porta alla stessa pagina su pagainchiaro.it, senza codice né dati', async () => {
  const { preparaRinvio, paginaRinvio, pagina404, fileDi, PREFISSO } = await import('../scripts/prepara-rinvio.mjs');
  const { mkdtempSync, readdirSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  assert.equal(PREFISSO, '/paga-in-chiaro');
  assert.equal(fileDi('/'), 'paga-in-chiaro/index.html');
  assert.equal(fileDi('/privacy.html'), 'paga-in-chiaro/privacy.html');
  assert.equal(fileDi('/lavoro/milano/tech-e-it/'), 'paga-in-chiaro/lavoro/milano/tech-e-it/index.html');
  const r = paginaRinvio('https://pagainchiaro.it/privacy.html');
  assert.match(r, /<link rel="canonical" href="https:\/\/pagainchiaro\.it\/privacy\.html">/);
  assert.match(r, /http-equiv="refresh" content="0; url=https:\/\/pagainchiaro\.it\/privacy\.html"/);
  assert.match(r, /location\.search \+ location\.hash/); // parametri e ancore restano
  const p404 = pagina404();
  assert.match(p404, /"\/paga-in-chiaro"/);
  assert.match(p404, /https:\/\/pagainchiaro\.it/);
  const dir = mkdtempSync(join(tmpdir(), 'rinvio-'));
  preparaRinvio(['/', '/privacy.html', '/note-legali.html'], dir);
  const tutti = readdirSync(dir, { recursive: true }).map(String);
  assert.ok(tutti.includes('404.html') && tutti.includes(join('paga-in-chiaro', 'note-legali.html')));
  assert.ok(!tutti.some((f) => /\.(js|json|mjs|css)$/.test(f)), 'niente codice né dati nel repository di rinvio');
});

test('passaggio al dominio: si ferma con il proxy Cloudflare acceso finché HTTPS di GitHub non è pronto', async () => {
  const { esitoDns, dietroCloudflare } = await import('../scripts/passa-al-dominio.mjs');
  const pages = ['185.199.108.153', '185.199.109.153', '185.199.110.153', '185.199.111.153'];
  assert.equal(esitoDns(pages, []).ok, true);
  assert.equal(esitoDns([], ['blazi2002.github.io']).ok, true);
  assert.ok(dietroCloudflare(['104.21.3.4']));
  assert.equal(esitoDns(['104.21.3.4', '172.67.1.2'], []).ok, false); // nuvola arancione prima del certificato
  assert.match(esitoDns(['104.21.3.4'], []).perche, /DNS only/);
  assert.equal(esitoDns(['104.21.3.4'], [], true).ok, true); // certificato emesso e HTTPS imposto
  assert.match(esitoDns(['104.21.3.4'], [], true).perche, /Full \(strict\)/);
  assert.equal(esitoDns(['1.2.3.4'], []).ok, false);
});

test('dominio: il controllo di sola lettura dice il passo che manca', async () => {
  const { passiMancanti } = await import('../scripts/controlla-dominio.mjs'); const { IP_PAGES } = await import('../scripts/passa-al-dominio.mjs');
  const ok = { ns: ['asa.ns.cloudflare.com.', 'wesley.ns.cloudflare.com.'], a: [...IP_PAGES], aaaa: [], www: ['Blazi2002.github.io.'], wwwA: [], txt: ['"x"'], caa: [], sito: true, httpsImposto: true };
  assert.deepEqual(passiMancanti(ok), []);
  const primo = (x) => passiMancanti({ ...ok, ...x })[0] || '';
  assert.match(primo({ ns: ['dns.technorail.com.'] }), /^0\./);
  assert.match(primo({ txt: [] }), /^1\./);
  assert.match(primo({ a: ['104.21.3.4'] }), /nuvola arancione/);
  assert.match(primo({ a: [...IP_PAGES, '62.149.128.40'] }), /solo i quattro/); // il vecchio record di Aruba rimasto
  assert.match(primo({ www: [] }), /www/);
  assert.match(primo({ jolly: ['62.149.128.40'] }), /jolly/);
  assert.match(primo({ caa: ['0 issue "digicert.com"'] }), /CAA/);
  assert.match(primo({ sito: false }), /^3\. GitHub/);
  assert.match(primo({ httpsImposto: false }), /Enforce HTTPS/);
});

test('nessuna richiesta verso server esterni: carattere, pdf.js e icone stanno sul sito (Christian, 22/12, 20:23)', async () => {
  const { readdirSync, existsSync, statSync } = await import('node:fs');
  const { FILE_SITO } = await import('../scripts/prepara-sito.mjs');
  for (const f of ['index.html', 'privacy.html', 'note-legali.html']) {
    const h = readFileSync(f, 'utf8');
    // risorse caricate dalla pagina: link (tranne canonical), script, immagini, url() e @import dei fogli di stile
    const risorse = [...h.matchAll(/<link\b(?![^>]*rel="canonical")[^>]*href="([^"]+)"/g), ...h.matchAll(/<(?:script|img|iframe|source|video|audio)\b[^>]*\ssrc="([^"]+)"/g), ...h.matchAll(/url\(["']?([^"')]+)/g), ...h.matchAll(/@import\s+["']([^"']+)/g)].map((m) => m[1]);
    assert.ok(risorse.length >= 6, f);
    for (const r of risorse) { assert.doesNotMatch(r, /^(?:https?:)?\/\//, `${f}: ${r}`); if (!r.startsWith('data:')) assert.ok(existsSync(r.replace(/[?#].*$/, '')), `${f}: manca ${r}`); }
    assert.match(h, /<meta property="og:image" content="https:\/\/pagainchiaro\.it\/assets\/condivisione\.png">/);
  }
  // nei file del sito gli indirizzi esterni sono solo link da cliccare o fonti citate, mai script, fetch o import
  const { sep } = await import('node:path');
  for (const f of readdirSync('src', { recursive: true }).map(String).filter((x) => x.endsWith('.js') && !x.includes(`settori-ai`)).map((x) => `src${sep}${x}`)) {
    assert.doesNotMatch(readFileSync(f, 'utf8'), /cdnjs|jsdelivr|unpkg|googleapis|gstatic|(?:fetch|import|caricaScript)\(\s*['"`]https?:/, f);
  }
  for (const f of ['favicon.ico', 'assets']) assert.ok(FILE_SITO.includes(f));
  assert.ok(statSync('assets/condivisione.png').size < 300000);
  assert.ok(existsSync('assets/font/LICENZA-Archivo-OFL.txt') && existsSync('assets/pdfjs/LICENZA-pdfjs-Apache-2.0.txt'));
});

test('nessuna pagina del sito può caricare qualcosa da un server esterno (Christian, 22/12, 20:50): vale per ogni pagina, anche futura', async () => {
  const { preparaSito } = await import('../scripts/prepara-sito.mjs');
  const { mkdtempSync, readdirSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { esterniIn, politica } = await import('../scripts/esterni.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'sito-')); preparaSito(dir);
  const tutti = readdirSync(dir, { recursive: true }).map(String);
  const pagine = tutti.filter((f) => f.endsWith('.html')); assert.ok(pagine.length >= 3);
  for (const f of pagine) {
    const h = readFileSync(join(dir, f), 'utf8');
    assert.deepEqual(esterniIn(h), [], f);
    // la regola scritta nella pagina: il browser stesso rifiuta tutto ciò che non sta sul sito, anche uno script aggiunto da altri
    const p = politica(h); assert.ok(p, `${f}: manca la Content-Security-Policy`);
    assert.equal(p['default-src'], "'self'", f);
    for (const [k, v] of Object.entries(p)) assert.match(v, /^(?:'self'|'none')(?: 'unsafe-inline'| data:)*$/, `${f}: ${k} ${v}`);
  }
  for (const f of tutti.filter((x) => x.endsWith('.css') || x.endsWith('.svg'))) assert.deepEqual(esterniIn(readFileSync(join(dir, f), 'utf8')), [], f);
  // il controllo vede davvero i casi vietati
  for (const x of ['<script src="https://static.cloudflareinsights.com/beacon.min.js"></script>', "<script defer src='//cdn.esempio.it/a.js'></script>", '<link rel="preconnect" href="https://fonts.gstatic.com">', '<img src=https://esempio.it/p.gif>', '<style>@import "https://esempio.it/a.css";</style>', '<style>a{background:url(//esempio.it/a.png)}</style>', '<img srcset="https://esempio.it/a.png 2x">', '<iframe src="https://esempio.it"></iframe>']) assert.equal(esterniIn(x).length, 1, x);
  assert.deepEqual(esterniIn('<a href="https://www.inpa.gov.it">inPA</a><link rel="canonical" href="https://pagainchiaro.it/">'), []); // un link da cliccare non carica niente
});

test('controllo dopo il proxy di Cloudflare: vede script inseriti, pagina cambiata, segnalazione degli errori di rete e cookie', async () => {
  const { esito } = await import('../scripts/controlla-cloudflare.mjs');
  const nostro = '<html><body><p>Ciao</p></body></html>';
  assert.deepEqual(esito({ servito: nostro, nostro, intestazioni: { server: 'cloudflare' } }), []);
  const p = esito({ servito: nostro.replace('</body>', '<script defer src="https://static.cloudflareinsights.com/beacon.min.js"></script></body>'), nostro, intestazioni: { nel: '{"report_to":"cf-nel"}', 'set-cookie': '__cf_bm=x' } });
  assert.equal(p.length, 5, p.join('; '));
  assert.match(esito({ servito: nostro, nostro, aperto: '<script src="/cdn-cgi/challenge-platform/scripts/jsd/main.js"></script>' })[0], /cdn-cgi/);
});

test('indirizzi brevi /da/…: stessa anteprima della home, canonical verso la home, fuori dalla sitemap, rinvio senza JavaScript (Christian, 22/12, 21:25)', async () => {
  const { canali, paginaArrivo } = await import('../scripts/arrivi.mjs');
  const { preparaSito, sitemap } = await import('../scripts/prepara-sito.mjs');
  const { mkdtempSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const dir = mkdtempSync(join(tmpdir(), 'arrivi-')); preparaSito(dir);
  const home = readFileSync('index.html', 'utf8');
  const prendi = (h, re) => (h.match(re) || [])[1];
  for (const c of ['reddit', 'linkedin', 'whatsapp']) assert.ok(canali().includes(c), c);
  for (const c of canali()) {
    const h = readFileSync(join(dir, 'da', `${c}.html`), 'utf8');
    for (const re of [/<title>([^<]+)/, /<meta name="description" content="([^"]+)/, /og:title" content="([^"]+)/, /og:description" content="([^"]+)/, /og:image" content="([^"]+)/, /og:image:width" content="([^"]+)/, /og:url" content="([^"]+)/, /twitter:card" content="([^"]+)/]) { assert.ok(prendi(home, re), String(re)); assert.equal(prendi(h, re), prendi(home, re), `${c} ${re}`); }
    assert.match(h, /<link rel="canonical" href="https:\/\/pagainchiaro\.it\/">/);
    assert.match(h, /<meta http-equiv="refresh" content="0; url=\/">/);
    assert.doesNotMatch(h, /<script|noindex/);
    assert.ok(h.indexOf('og:image') < 5000);
  }
  assert.doesNotMatch(readFileSync(join(dir, 'sitemap.xml'), 'utf8') + sitemap(), /\/da\//);
  // chi prepara le anteprime deve poter leggere le pagine
  assert.doesNotMatch(readFileSync('robots.txt', 'utf8'), /Disallow: \/da|User-agent: (?:LinkedInBot|facebookexternalhit|WhatsApp|redditbot|Twitterbot)/i);
  // un canale nuovo è una riga; un nome sbagliato si ferma subito
  const f = join(dir, 'a.json'); writeFileSync(f, JSON.stringify({ canali: ['corriere-della-sera'] })); assert.deepEqual(canali(f), ['corriere-della-sera']);
  writeFileSync(f, JSON.stringify({ canali: ['Il Sole 24 Ore'] })); assert.throws(() => canali(f), /non va bene/);
  assert.ok(paginaArrivo(home).includes('Vai a Paga in chiaro'));
});
