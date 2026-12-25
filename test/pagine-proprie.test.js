// /quanto-paga/ e /stipendio-netto/ come pagine vere (Christian, 25/12, 00:39)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { collega, BASE, PROPRIE } from '../scripts/pagine-proprie.mjs';
import { netto, regioneDi } from '../src/netto.js';
import { euro } from '../src/ui.js';

const { preparaSito } = await import('../scripts/prepara-sito.mjs'); const dest = join(mkdtempSync(join(tmpdir(), 'pp-')), 's'); preparaSito(dest, 'nuova'); const leggi = (p) => readFileSync(join(dest, p), 'utf8');

test('pagine proprie: titolo, descrizione, canonical, sitemap, e il contenuto è già nell’HTML', () => {
  const casa = leggi('index.html'); const mappa = leggi('sitemap.xml'); const titoli = new Set([/<title>([^<]*)/.exec(casa)[1], /<title>([^<]*)/.exec(leggi('aziende/index.html'))[1]]);
  for (const n of Object.keys(PROPRIE)) {
    const h = leggi(`${n}/index.html`); const titolo = /<title>([^<]*)/.exec(h)[1]; assert.ok(!titoli.has(titolo)); titoli.add(titolo);
    assert.ok(h.includes(`<link rel="canonical" href="https://pagainchiaro.it/${n}/">`)); assert.ok(h.includes(`<meta property="og:url" content="https://pagainchiaro.it/${n}/">`)); assert.ok(mappa.includes(`<loc>https://pagainchiaro.it/${n}/</loc>`));
    const d = /name="description" content="([^"]*)/.exec(h)[1]; assert.ok(d.length > 60 && d !== /name="description" content="([^"]*)/.exec(casa)[1]); assert.equal((h.match(/<h1/g) || []).length, 1);
    assert.match(h, /<p class="frase">[\s\S]*?<mark class="ev">[\d.]+ €/); assert.ok(!h.includes('Caricamento')); assert.ok(!h.includes('id="vista-cerca"')); assert.ok(h.includes(`aria-current="page" href="/${n}/"`)); assert.doesNotMatch(h, /noindex/); assert.match(h, new RegExp(`<form id="form-\\w+" action="/${n}/"`));
  }
  assert.ok(!casa.includes('id="vista-stipendio-netto"') && casa.includes('href="/stipendio-netto/"') && casa.includes('href="/quanto-paga/"'));
});

test('tabella del netto: 17 RAL da 20K a 100K, ogni cifra uguale al calcolo del sito, ipotesi scritte', () => {
  const h = leggi('stipendio-netto/index.html'); const c = JSON.parse(readFileSync('data/netto/comuni.json', 'utf8')).comuni.find((x) => x[0] === 'Milano' && x[1] === 'MI'); const o = { ...BASE, regione: regioneDi('MI'), comunale: { esente: c[2], al: c[3] } };
  const righe = [...h.matchAll(/<tr><td><a href="\/stipendio-netto\/\?ral=(\d+)">[^<]*<\/a><\/td><td class="n"><mark class="ev">([^<]*)<\/mark><\/td><td class="n">([^<]*)<\/td><td class="n">([^<]*)</g)]; assert.equal(righe.length, 17); assert.equal(righe[0][1], '20000'); assert.equal(righe.at(-1)[1], '100000');
  for (const [, ral, m13, m14, anno] of righe) { const r = netto(+ral, o); assert.equal(m13, euro(Math.round(r.mese))); assert.equal(m14, euro(Math.round(r.annuo / 14))); assert.equal(anno, euro(Math.round(r.annuo))); }
  assert.match(h, /Ipotesi della tabella:<\/b> regole 2026; residenza a Milano[\s\S]*più di 15 dipendenti; nessun familiare a carico/);
});

test('i vecchi collegamenti continuano a funzionare', () => {
  assert.equal(collega('<a href="/?ral=30000#stipendio-netto">'), '<a href="/stipendio-netto/?ral=30000">'); assert.equal(collega('<a href="/?mestiere=contabile#quanto-paga">'), '<a href="/quanto-paga/?mestiere=contabile">');
  assert.equal(collega('<a href="/#quanto-paga"><a href="#stipendio-netto">'), '<a href="/quanto-paga/"><a href="/stipendio-netto/">'); assert.equal(collega('{"x":"<a href=\\"/#quanto-paga\\">"}'), '{"x":"<a href=\\"/quanto-paga/\\">"}');
  assert.match(leggi('index.html'), /quanto-paga\|stipendio-netto\)\$\/\.exec\(location\.hash\);if\(m\)location\.replace\('\/'\+m\[1\]\+'\/'\+location\.search\)/);
  for (const f of ['aziende/index.html', 'aziende/poste-italiane/index.html', 'lavoro/index.html']) if (existsSync(join(dest, f))) assert.doesNotMatch(leggi(f), /#(?:quanto-paga|stipendio-netto)/, f);
});
