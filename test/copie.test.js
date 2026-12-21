import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { copieVietate } from '../scripts/controlla-copie.mjs';

test('il controllo riconosce le copie di pagine di terzi (cartelle e intestazione)', () => {
  const finti = {
    'note.md': 'Appunti del progetto',
    'data/altro/pagina.txt': 'URL: https://esempio.it/annuncio/1\nHTTP: 200 Origine: pagina originale Scaricata: 2026-12-21\n----',
  };
  const t = copieVietate(['data/tos/ashby-x/legale-1.txt', 'data/verifica/2026-12-21-luoghi/001.txt', 'privato/x.txt', 'data/verifica/misura-luoghi.json', 'note.md', 'data/altro/pagina.txt'], (f) => finti[f] || '');
  assert.deepEqual(t.map((x) => x.file), ['data/tos/ashby-x/legale-1.txt', 'data/verifica/2026-12-21-luoghi/001.txt', 'privato/x.txt', 'data/altro/pagina.txt']);
});

test('nel repository pubblico non ci sono copie integrali di pagine di terzi', () => {
  const file = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  assert.deepEqual(copieVietate(file).map((x) => x.file), []);
  const ign = readFileSync('.gitignore', 'utf8');
  for (const r of ['privato/', 'data/tos/', 'data/verifica/*/']) assert.ok(ign.includes(r), r);
});
