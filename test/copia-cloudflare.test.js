import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { LIMITI, campione, chiudi, elenca, limiti, via } from '../scripts/copia-cloudflare.mjs';

test('copia di prova: chiusa ai motori di ricerca, senza CNAME, e il sito di partenza non cambia', () => {
  const d = mkdtempSync(join(tmpdir(), 'cf-')); const sito = join(d, 'sito'); mkdirSync(join(sito, 'aziende'), { recursive: true });
  for (const [f, t] of [['index.html', 'casa'], ['CNAME', 'pagainchiaro.it'], ['robots.txt', 'User-agent: *\nAllow: /\n'], ['aziende/a.html', 'a']]) writeFileSync(join(sito, f), t);
  chiudi(sito, join(d, 'copia')); assert.match(readFileSync(join(d, 'copia', 'robots.txt'), 'utf8'), /Disallow: \/\n/); assert.match(readFileSync(join(d, 'copia', '_headers'), 'utf8'), /noindex/);
  assert.equal(existsSync(join(d, 'copia', 'CNAME')), false); assert.match(readFileSync(join(sito, 'robots.txt'), 'utf8'), /Allow: \//); assert.equal(existsSync(join(sito, '_headers')), false);
  assert.deepEqual(campione(elenca(sito)).sort(), ['aziende/a.html', 'index.html']); assert.equal(via('index.html'), '/'); assert.equal(via('aziende/index.html'), '/aziende/');
});
test('copia di prova: i limiti di Cloudflare fermano tutto prima di pubblicare', () => {
  assert.equal(limiti([{ nome: 'a', peso: 10 }]).length, 0); assert.equal(limiti([{ nome: 'a', peso: LIMITI.peso + 1 }]).length, 1);
  assert.equal(limiti(Array.from({ length: LIMITI.file + 1 }, () => ({ nome: 'x', peso: 1 }))).length, 1);
});
test('copia di prova: parla solo con Cloudflare e con il nostro sito', () => {
  const s = readFileSync('scripts/copia-cloudflare.mjs', 'utf8'); assert.deepEqual([...new Set([...s.matchAll(/https:\/\/([^/`'"\s]+)/g)].map((m) => m[1]))].sort(), ['api.cloudflare.com', 'prova.${p.dati.subdomain}']);
});
