import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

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
  assert.match(readFileSync('note-legali.html', 'utf8'), /gestito da Christian \(su GitHub/);
});

test('dominio definitivo pagainchiaro.it (21/12): canonical su ogni pagina, sitemap e robots.txt', async () => {
  const { DOMINIO, sitemap, FILE_SITO } = await import('../scripts/prepara-sito.mjs');
  assert.equal(DOMINIO, 'https://pagainchiaro.it');
  for (const [f, p] of [['index.html', '/'], ['privacy.html', '/privacy.html'], ['note-legali.html', '/note-legali.html']]) {
    assert.match(readFileSync(f, 'utf8'), new RegExp(`<link rel="canonical" href="https://pagainchiaro\\.it${p.replace('.', '\\.')}">`), f);
  }
  const sm = sitemap(['/'], '2026-12-21');
  assert.match(sm, /<loc>https:\/\/pagainchiaro\.it\/<\/loc>/);
  const robots = readFileSync('robots.txt', 'utf8');
  assert.match(robots, /Sitemap: https:\/\/pagainchiaro\.it\/sitemap\.xml/);
  assert.match(robots, /User-agent: GPTBot\nDisallow: \//); // niente addestramento AI
  assert.doesNotMatch(robots, /Disallow: \/data/); // i dati servono a Google per vedere gli annunci
  assert.ok(FILE_SITO.includes('robots.txt'));
});
