// Ricerca del lunedì: il 21/12 dava i 172 annunci di Amazon a decine di altre aziende (24/12)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cerca, PIATTAFORME_CON_NOME } from '../scripts/scopri.mjs';
import { LETTORI } from '../scripts/fonti.mjs';

test('solo piattaforme dove l’azienda si trova dal suo nome; un lettore di un’azienda sola non risponde per tutte', async () => {
  for (const a of ['amazon', 'capgemini', 'jibe', 'workable', 'smartrecruiters', 'sitemap']) assert.ok(!PIATTAFORME_CON_NOME.includes(a), a);
  const chiesti = []; const finti = Object.fromEntries(Object.keys(LETTORI).map((k) => [k, async (az) => { chiesti.push(k); if (k === 'amazon') return [{ titolo: 'Magazziniere', luogo: 'Milano, Italia' }]; if (k === 'lever' && az.slug === 'alfa') return [{ titolo: 'Contabile', luogo: 'Torino, Italia' }]; throw new Error('HTTP 404'); }]));
  const l = await cerca(['Alfa', 'Beta', 'Già Nostra'], [{ nome: 'Già Nostra', ats: 'lever', slug: 'gianostra' }], finti); assert.deepEqual(l.map((x) => [x.nome, x.ats, x.italia]), [['Alfa', 'lever', 1]]); assert.ok(!chiesti.includes('amazon'));
});
test('non accende niente: scrive un elenco da guardare, mai le fonti; e dopo il 28/12 è spenta', () => {
  const s = readFileSync('scripts/scopri.mjs', 'utf8'); assert.doesNotMatch(s, /writeFileSync\([^)]*aziende\.json/); const y = readFileSync('.github/workflows/scopri.yml', 'utf8');
  assert.match(y, /git add data\/scoperta\/lunedi\.json/); assert.doesNotMatch(y, /sources\/aziende\.json|\* \* 1'/); assert.match(y, /date -u \+%Y\)" = "2026"/);
});
