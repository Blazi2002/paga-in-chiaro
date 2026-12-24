import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { costoLavori, conto, riga, tariffa, misura } from '../scripts/minuti.mjs';
const R = JSON.parse(readFileSync('sources/regole.json', 'utf8')).spesaGitHub;
const lavoro = (min, labels = ['ubuntu-latest'], altro = {}) => ({ started_at: '2027-01-02T02:00:00Z', completed_at: new Date(Date.parse('2027-01-02T02:00:00Z') + min * 60000).toISOString(), labels, conclusion: 'success', ...altro });
test('spesa GitHub: minuti arrotondati per lavoro, tariffa della macchina, lavori saltati gratis', () => {
  assert.deepEqual(costoLavori([lavoro(90.2), lavoro(0.3, ['ubuntu-slim']), lavoro(0, [], { conclusion: 'skipped' })]), { minuti: 92, costo: 0.548 });
  assert.equal(tariffa(['ubuntu-24.04-arm']), 0.005); assert.equal(tariffa([]), 0.006);
});
test('spesa GitHub: i 12 $ compresi non contano, a 15 si fermano le prove, a 22 avviso (Christian, 23/12)', () => {
  assert.deepEqual([R.tetto, R.fermaProve, R.avviso, R.compresi], [30, 15, 22, 12]);
  const c = (x) => conto([{ costo: x, minuti: 1 }], R); assert.equal(c(11).spesi, 0); assert.ok(!c(26.9).freno); assert.ok(c(27).freno && !c(27).avviso); assert.ok(c(34).avviso);
  assert.match(riga(c(16.5), R, true), /spesi 4,50 \$ su 30/); assert.match(riga(c(1), R, true), /spesi 0,00 \$ su 30 \(usati 1,00 dei 12 \$ gratuiti\)/); assert.match(riga(c(1), R, false), /spesi 0 \$ su 30/);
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
