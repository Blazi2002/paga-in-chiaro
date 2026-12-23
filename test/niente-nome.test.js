// Niente nome di chi gestisce il sito e niente link al suo GitHub nelle pagine e nei file pubblicati (decisione del 23/12, 10:32)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { preparaSito } from '../scripts/prepara-sito.mjs';
import { UA } from '../scripts/rete.mjs';

test('la cartella pubblicata non contiene il nome né link a GitHub', () => {
  const dir = mkdtempSync(join(tmpdir(), 'nome-'));
  try {
    preparaSito(dir, 'nuova'); let letti = 0;
    for (const f of readdirSync(dir, { recursive: true }).map(String)) {
      // i dati sono testi degli annunci: lì "GitHub" o "Christian Dior" sono parole dell'azienda
      if (!/\.(?:html|js|mjs|css|txt|xml|json)$/.test(f) || /^data[/\\]/.test(f) || /pdf(?:js|\.)|\.min\.|LICENZA/i.test(f)) continue;
      letti++;
      const t = readFileSync(join(dir, f), 'utf8').replace(/licenza MIT, Christian Visintin/, ''); // autore dei dati dei Comuni: la licenza chiede di citarlo
      assert.doesNotMatch(t, /christian|blazi2002|github\.com\//i, f);
    }
    assert.ok(letti > 20);
    for (const p of ['index.html', 'note-legali.html', 'privacy.html']) assert.match(readFileSync(join(dir, p), 'utf8'), /data-u="pagainchiaro\.contatti" data-d="gmail\.com"/, p);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('anche il nome con cui ci presentiamo ai siti porta al sito e alla posta, non a GitHub', () => {
  assert.equal(UA, 'PagaInChiaroBot/1.0 (+https://pagainchiaro.it/; contatto: pagainchiaro.contatti@gmail.com)');
});
