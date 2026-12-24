import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { costoLavori, conto, nottiCheMancano, riga, tariffa, misura } from '../scripts/minuti.mjs';
const R = JSON.parse(readFileSync('sources/regole.json', 'utf8')).spesaGitHub;
const lavoro = (min, labels = ['ubuntu-latest'], altro = {}) => ({ started_at: '2027-01-02T02:00:00Z', completed_at: new Date(Date.parse('2027-01-02T02:00:00Z') + min * 60000).toISOString(), labels, conclusion: 'success', ...altro });
test('spesa GitHub: minuti arrotondati per lavoro, tariffa della macchina, lavori saltati gratis', () => {
  assert.deepEqual(costoLavori([lavoro(90.2), lavoro(0.3, ['ubuntu-slim']), lavoro(0, [], { conclusion: 'skipped' })]), { minuti: 92, costo: 0.548 });
  assert.equal(tariffa(['ubuntu-24.04-arm']), 0.005); assert.equal(tariffa([]), 0.006);
});
test('spesa GitHub: 18 $ compresi e niente extra, a 13 si fermano le prove, a 15 avviso (Christian, 24/12, 14:56)', () => {
  assert.deepEqual([R.tetto, R.fermaProve, R.avviso], [18, 13, 15]);
  const c = (x, g = '2027-01-31') => conto([{ costo: x, minuti: 1 }], R, g); assert.ok(!c(12.9).freno); assert.ok(c(13).freno && !c(13).avviso); assert.ok(c(15).avviso);
  assert.match(riga(c(4.5), R, true), /usati 4,50 \$ dei 18 compresi\./); assert.match(riga(c(13), R, true), /prove sono ferme/); assert.match(riga(c(15), R, true), /^⚠️/); assert.match(riga(c(1), R, false), /0 \$ \(il repo è ancora pubblico/);
});
test('spesa GitHub: il giro della notte ha sempre la precedenza, le prove si fermano prima se le notti che mancano non ci stanno', () => {
  assert.equal(nottiCheMancano('2027-01-01'), 30); assert.equal(nottiCheMancano('2027-02-28'), 0);
  const c = (x, g) => conto([{ costo: x, minuti: 1 }], R, g).freno; assert.ok(!c(3, '2027-01-02')); assert.ok(c(8, '2027-01-02'), '8 $ il 2 del mese: le altre 29 notti non ci starebbero'); assert.ok(!c(8, '2027-01-20'));
  // chi si ferma quando glielo dicono arriva sempre a fine mese sotto i 18 $
  for (let g = 1; g <= 31; g++) for (let x = 0; x < 13; x += 0.1) { const d = `2027-01-${String(g).padStart(2, '0')}`; if (!c(x, d)) assert.ok(x + nottiCheMancano(d) * R.notte < 18); }
});
test('spesa GitHub: prima del repo privato non si conta niente; dopo, i giri già contati non si richiedono', async () => {
  assert.deepEqual((await misura(R, {}, async () => ({ private: false }))).giri, {});
  let chiesti = 0; const leggi = async (p) => (/\/jobs/.test(p) ? (chiesti++, { jobs: [lavoro(10)] }) : /actions\/runs\?/.test(p) ? { workflow_runs: [{ id: 1, status: 'completed' }, { id: 2, status: 'completed' }] } : { private: true });
  const m = await misura(R, { mese: new Date().toISOString().slice(0, 7), giri: { 1: { minuti: 5, costo: 0.03, fine: 1 } } }, leggi); assert.equal(chiesti, 1); assert.equal(Object.values(m.giri).length, 2);
});
test('spesa GitHub: ogni lavoro non necessario ha il freno, il giro della notte e le rimozioni no', () => {
  const senza = new Set(['aggiorna.yml', 'rimuovi.yml', 'dominio.yml', 'verifica.yml']);
  for (const f of readdirSync('.github/workflows')) { const s = readFileSync(`.github/workflows/${f}`, 'utf8'); assert.equal(/minuti\.mjs --freno/.test(s), !senza.has(f), f); }
});

test('giro bloccato dal cancello: gli orari di riserva non lo rifanno, le risposte pagate restano, la spesa si registra (24/12)', () => {
  const y = readFileSync('.github/workflows/aggiorna.yml', 'utf8'); assert.match(y, /"schedule" \] && git show origin\/main:data\/qualita\/blocchi\.json/); assert.match(y, /cp data\/settori-ai\.json data-cache\/settori-ai-pagate\.json/); assert.match(y, /git add data\/qualita\/blocchi\.json data\/settori-ai-uso\.json/);
  assert.match(y, /settori-ai\.mjs --max 4000 --spesa 0\.3 --notte --solo-nuovi/); assert.ok(y.indexOf('settori-ai-pagate') < y.indexOf('Salva la cache delle agenzie'), 'prima di salvare la cache');
});
