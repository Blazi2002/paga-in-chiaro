import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { costoLavori, conto, invioAmmesso, nelLancio, nottiCheMancano, riga, tariffa, turnoScoperta, misura } from '../scripts/minuti.mjs';
const R = JSON.parse(readFileSync('sources/regole.json', 'utf8')).spesaGitHub;
const lavoro = (min, labels = ['ubuntu-latest'], altro = {}) => ({ started_at: '2027-01-02T02:00:00Z', completed_at: new Date(Date.parse('2027-01-02T02:00:00Z') + min * 60000).toISOString(), labels, conclusion: 'success', ...altro });
test('spesa GitHub: minuti arrotondati per lavoro, tariffa della macchina, lavori saltati gratis', () => {
  assert.deepEqual(costoLavori([lavoro(90.2), lavoro(0.3, ['ubuntu-slim']), lavoro(0, [], { conclusion: 'skipped' })]), { minuti: 92, costo: 0.548 });
  assert.equal(tariffa(['ubuntu-24.04-arm']), 0.005); assert.equal(tariffa([]), 0.006);
});
const c = (x, g = '2027-03-31') => conto([{ costo: x, minuti: 1 }], R, g);
test('spesa GitHub: 18 $ compresi e niente extra; saltano nell’ordine scoperta, prove, pubblicazioni non urgenti (Christian, 24/12, 15:28)', () => {
  assert.equal(R.tetto, 18); assert.equal(R.saltano.prove.ferma, 13); assert.equal(R.avviso, 15); assert.deepEqual(Object.keys(R.saltano), ['scoperta', 'prove', 'pubblicazioni']);
  assert.deepEqual([c(11.9).ferme, c(12).ferme, c(13).ferme, c(15).ferme], [[], ['scoperta'], ['scoperta', 'prove'], ['scoperta', 'prove', 'pubblicazioni']]); assert.ok(!c(14.9).avviso && c(15).avviso);
  assert.match(riga(c(4.5), R, true), /usati 4,50 \$ dei 18 compresi\.$/); assert.match(riga(c(15), R, true), /^⚠️.*Fermi fino a fine mese: scoperta, prove, pubblicazioni non urgenti/); assert.match(riga(c(1), R, false), /0 \$ \(il repo è ancora pubblico/);
});
test('spesa GitHub: il giro della notte non resta mai senza soldi, in ogni giorno del mese e con ogni spesa', () => {
  assert.equal(nottiCheMancano('2027-01-01'), 30); assert.equal(nottiCheMancano('2027-02-28'), 0);
  for (let g = 1; g <= 31; g++) for (let x = 0; x < 18; x += 0.1) {
    const d = `2027-03-${String(g).padStart(2, '0')}`; const f = c(x, d).ferme; assert.deepEqual(f, ['scoperta', 'prove', 'pubblicazioni'].slice(0, f.length), 'sempre in quest’ordine');
    if (f.length < 3) assert.ok(x + nottiCheMancano(d) * R.notte < 18, `${d}, ${x}`);
  }
});
test('spesa GitHub: mese normale sotto i 15 $ con la scoperta una domenica sì e una no', () => {
  const lavori = { notte: 0.337 * 31, riserva: 3 * 0.008 * 31, pubblicazioni: 5 * 31 * 0.007, controlli: 0.5, scoperta: 2 * 165 * 0.005 }; assert.ok(Object.values(lavori).reduce((a, b) => a + b) < 15);
});
test('scoperta: il 27/12 sì, da gennaio una domenica sì e una no, mai dal 15 al 31 gennaio', () => {
  const s = ['2026-12-27', '2027-01-03', '2027-01-10', '2027-01-17', '2027-01-24', '2027-01-31', '2027-02-07', '2027-02-14', '2027-02-21']; assert.deepEqual(s.filter((d) => turnoScoperta(R, d)), ['2026-12-27', '2027-01-10', '2027-02-07', '2027-02-21']);
  const y = readFileSync('.github/workflows/scoperta-cc.yml', 'utf8'); assert.match(y, /--turno-scoperta/); assert.match(y, /--freno scoperta/);
  assert.ok(nelLancio(R, '2027-01-15') && nelLancio(R, '2027-01-31') && !nelLancio(R, '2027-02-01'));
});
test('pubblicazioni ferme: rimozioni, annunci sbagliati e documenti passano sempre', () => {
  const f = ['scoperta', 'prove', 'pubblicazioni']; assert.ok(!invioAmmesso(['src/app.js'], 'x', f)); assert.ok(invioAmmesso(['src/app.js'], 'x', ['scoperta', 'prove'])); assert.ok(invioAmmesso(['src/app.js'], 'x [skip ci]', f)); assert.ok(invioAmmesso(['src/app.js'], 'x [urgente]', f));
  for (const u of ['sources/ritirati.json', 'sources/esclusioni.json', 'data/decisioni_manuali.json', 'data/registro_fonti.yaml', 'docs/a.md']) assert.ok(invioAmmesso([u], 'x', f), u);
});
test('spesa GitHub: prima del repo privato non si conta niente; dopo, i giri già contati non si richiedono', async () => {
  assert.deepEqual((await misura(R, {}, async () => ({ private: false }))).giri, {});
  let chiesti = 0; const leggi = async (p) => (/\/jobs/.test(p) ? (chiesti++, { jobs: [lavoro(10)] }) : /actions\/runs\?/.test(p) ? { workflow_runs: [{ id: 1, status: 'completed' }, { id: 2, status: 'completed' }] } : { private: true });
  const m = await misura(R, { mese: new Date().toISOString().slice(0, 7), giri: { 1: { minuti: 5, costo: 0.03, fine: 1 } } }, leggi); assert.equal(chiesti, 1); assert.equal(Object.values(m.giri).length, 2);
});
test('spesa GitHub: ogni lavoro non necessario ha il freno, il giro della notte e le rimozioni no', () => {
  const senza = new Set(['aggiorna.yml', 'rimuovi.yml', 'dominio.yml', 'verifica.yml']);
  for (const f of readdirSync('.github/workflows')) { const s = readFileSync(`.github/workflows/${f}`, 'utf8'); assert.equal(/minuti\.mjs --freno/.test(s), !senza.has(f), f); if (!senza.has(f) && !['sonda.yml', 'settori-ai.yml'].includes(f)) assert.match(s, /--freno (?:pesante|scoperta)/, f); }
});

test('giro bloccato dal cancello: gli orari di riserva non lo rifanno, le risposte pagate restano, la spesa si registra (24/12)', () => {
  const y = readFileSync('.github/workflows/aggiorna.yml', 'utf8'); assert.match(y, /"schedule" \] && git show origin\/main:data\/qualita\/blocchi\.json/); assert.match(y, /cp data\/settori-ai\.json data-cache\/settori-ai-pagate\.json/); assert.match(y, /git add data\/qualita\/blocchi\.json data\/settori-ai-uso\.json/);
  assert.match(y, /settori-ai\.mjs --max 4000 --spesa 0\.3 --notte --solo-nuovi/); assert.ok(y.indexOf('settori-ai-pagate') < y.indexOf('Salva la cache delle agenzie'), 'prima di salvare la cache');
});
