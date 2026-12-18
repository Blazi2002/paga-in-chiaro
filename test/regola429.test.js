import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { aggiorna429 } from '../scripts/regola429.mjs';

test('429: tre notti consecutive per diventare "bloccata", con decisione registrata; una notte buona azzera', () => {
  const dir = mkdtempSync(join(tmpdir(), 'r429-'));
  const decisioniFile = join(dir, 'decisioni.json');
  writeFileSync(decisioniFile, JSON.stringify({ decisioni: [] }));
  const v = { azienda: 'Bacheca X', stato: 'collegata' };
  const f429 = { nome: 'Bacheca X', letti: 0, rallentata: 'rallentata: jobs.x.com (HTTP 429, Retry-After 60 s)' };
  aggiorna429(v, f429, '2026-12-18', { decisioniFile });
  assert.equal(v.notti_429, 1); assert.equal(v.stato, 'collegata'); assert.equal(v.host_429, 'jobs.x.com');
  aggiorna429(v, f429, '2026-12-19', { decisioniFile });
  assert.equal(v.notti_429, 2); assert.equal(v.stato, 'collegata');
  // una notte letta bene azzera
  aggiorna429(v, { nome: 'Bacheca X', letti: 120 }, '2026-12-20', { decisioniFile });
  assert.equal(v.notti_429, 0);
  // tre notti di fila: bloccata e decisione scritta
  for (const g of ['2026-12-21', '2026-12-22']) aggiorna429(v, f429, g, { decisioniFile });
  assert.equal(v.stato, 'collegata');
  const esito = aggiorna429(v, f429, '2026-12-23', { decisioniFile });
  assert.equal(v.stato, 'bloccata');
  assert.match(esito, /3 notti consecutive con HTTP 429 da jobs\.x\.com/);
  const d = JSON.parse(readFileSync(decisioniFile, 'utf8')).decisioni;
  assert.equal(d.length, 1);
  assert.equal(d[0].azione, 'spenta'); assert.equal(d[0].stato, 'bloccata'); assert.equal(d[0].automatica, true);
  // notti non consecutive non si sommano
  const w = { azienda: 'Y', stato: 'collegata' };
  aggiorna429(w, f429, '2026-12-18', { decisioniFile });
  aggiorna429(w, f429, '2026-12-20', { decisioniFile });
  assert.equal(w.notti_429, 1);
});
