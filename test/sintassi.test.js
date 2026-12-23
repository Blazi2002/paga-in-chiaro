// Il 23/12 un nome dichiarato due volte in ingest.mjs ha fermato il giro in un minuto, e i test non lo vedevano: ogni script si controlla prima.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { spawn } from 'node:child_process';

test('nessuno script o file del sito ha errori di sintassi', async () => {
  const file = ['scripts', 'src'].flatMap((d) => readdirSync(d, { recursive: true }).map((f) => `${d}/${f}`)).filter((f) => /\.m?js$/.test(f)); assert.ok(file.length > 60);
  const esiti = []; let k = 0;
  await Promise.all(Array.from({ length: 4 }, async () => { while (k < file.length) { const f = file[k++]; await new Promise((r) => { const p = spawn(process.execPath, ['--check', f]); let e = ''; p.stderr.on('data', (x) => { e += x; }); p.on('close', (c) => { if (c) esiti.push(`${f}: ${e.split('\n').find((x) => /Error/.test(x))}`); r(); }); }); } }));
  assert.deepEqual(esiti, []);
});
