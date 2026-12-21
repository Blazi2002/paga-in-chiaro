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
