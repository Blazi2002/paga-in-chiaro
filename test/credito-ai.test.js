// Credito AI (Christian, 24/12, 13:42): 0,30 $ a notte; se finisce, il giro va avanti con le sole regole e i titoli dubbi restano sospesi
import { after, test } from 'node:test';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { restaStanotte, settoreMisto } from '../src/settori-ai.js';

const oggi = new Date().toISOString().slice(0, 10);
const ann = (id, titolo, area) => ({ id, titolo, azienda: 'Alfa', area, luogo: 'Milano, Italia', citta: 'Milano', provincia: 'MI', regione: 'Lombardia', modalita: 'In sede', contratto: 'Indeterminato', benefit: [], comp: [], url: `https://esempio.it/${id}`, fonte: 'diretto', vistoDal: oggi, ral: { da: 30000, a: 30000, periodo: 'anno', tipo: 'lordo' }, ralAnnua: { da: 30000, a: 30000 } });
// un giro finto in una cartella a parte, con le risposte dell'API decise dalla prova. Anche gli script sono copiati lì: scrivono i dati accanto a sé
function giro(annunci, api, argomenti = ['--max', '4000', '--spesa', '0.3', '--notte', '--solo-nuovi'], uso = []) {
  const d = mkdtempSync(join(tmpdir(), 'ai-')); mkdirSync(join(d, 'data')); for (const x of ['src', 'scripts', 'package.json']) cpSync(x, join(d, x), { recursive: true }); cpSync('sources', join(d, 'sources'), { recursive: true, filter: (x) => !/verifica|lotti/.test(x) }); mkdirSync(join(d, 'docs')); cpSync('docs/settori-definizioni.md', join(d, 'docs/settori-definizioni.md'));
  writeFileSync(join(d, 'data/jobs.json'), JSON.stringify({ aggiornato: oggi, totaleSenzaTetto: annunci.length, annunci })); writeFileSync(join(d, 'data/stats.json'), '{}'); writeFileSync(join(d, 'data/settori-ai-uso.json'), JSON.stringify(uso));
  writeFileSync(join(d, 'finta.mjs'), `let n = 0; globalThis.fetch = async (u, o) => { n++; process.stdout.write('CHIAMATA\\n'); ${api} };`);
  const fai = (s, ...a) => spawnSync('node', ['--import', join(d, 'finta.mjs'), join(d, 'scripts', s), ...a], { cwd: d, encoding: 'utf8', env: { ...process.env, ANTHROPIC_API_KEY: 'finta', NODE_TEST_CONTEXT: '', GITHUB_OUTPUT: '', GITHUB_STEP_SUMMARY: '' } });
  const a = fai('settori-ai.mjs', ...argomenti); const b = fai('applica-settori.mjs'); const leggi = (f) => JSON.parse(readFileSync(join(d, f), 'utf8'));
  return { a, b, chiamate: (a.stdout.match(/CHIAMATA/g) || []).length, online: leggi('data/jobs.json').annunci, guardare: leggi('data/settori-da-guardare.json').annunci, uso: leggi('data/settori-ai-uso.json') };
}
const FINITO = "return new Response(JSON.stringify({ error: { message: 'Your credit balance is too low to access the Anthropic API' } }), { status: 400 });";

const impronta = () => createHash('sha256').update(readFileSync('data/elenco.json')).update(readFileSync('data/jobs.json')).digest('hex'); const PRIMA = impronta();
after(() => assert.equal(impronta(), PRIMA, 'le prove non toccano i dati veri'));

test('credito finito: il giro non si blocca, decidono le regole dal titolo, i titoli dubbi restano fuori dal sito', () => {
  const g = giro([ann('a', 'Contabile fornitori', 'Finanza e amministrazione'), ann('b', 'Figura jolly per la sede', 'Altro'), ann('c', 'Addetto progetti speciali', 'Marketing e design')], FINITO);
  assert.equal(g.a.status, 0, g.a.stderr); assert.equal(g.b.status, 0, g.b.stderr); assert.equal(g.chiamate, 1, 'alla prima risposta "credito finito" non si chiede più');
  const on = g.online.map((x) => x.id); assert.ok(on.includes('a')); assert.ok(!on.includes('b'), 'dubbio: sospeso'); assert.match(g.guardare.find((x) => x.id === 'b').motivo, /sospeso/); assert.ok(g.uso.at(-1).creditoFinito);
});
test('API ferma o chiave sbagliata: stessa cosa, il giro arriva in fondo', () => {
  const g = giro([ann('a', 'Contabile fornitori', 'Finanza e amministrazione'), ann('b', 'Figura jolly per la sede', 'Altro')], "return new Response('no', { status: 401 });");
  assert.equal(g.a.status, 0, g.a.stderr); assert.equal(g.b.status, 0, g.b.stderr); assert.deepEqual(g.online.map((x) => x.id), ['a']);
});
test('0,30 $ a notte in tutto, rilanci compresi: prima di superare il tetto ci si ferma', () => {
  const l = Array.from({ length: 200 }, (_, i) => ann(`n${i}`, `Figura ${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}${'xyz'[i % 3]} per la sede`, 'Altro'));
  // ogni chiamata finta costa circa 0,08 $
  const api = "const q = JSON.parse(o.body).messages[0].content.split('\\n\\n').length; return new Response(JSON.stringify({ usage: { input_tokens: 20000, output_tokens: 1300 }, content: [{ type: 'tool_use', input: { risultati: Array.from({ length: q }, (_, i) => ({ n: i + 1, settore: 'Altro', confidenza: 'alta' })) } }] }));";
  const g = giro(l, api); const speso = g.uso.at(-1).costoDollari; assert.ok(g.chiamate >= 2 && g.chiamate < 10, `chiamate ${g.chiamate}`); assert.ok(speso <= 0.3, `spesi ${speso}`); assert.match(g.a.stdout, /tetto di spesa raggiunto/);
  const h = giro(l, api, undefined, [{ il: `${oggi}T03:20:00.000Z`, notte: true, costoDollari: 0.3 }]); assert.equal(h.chiamate, 0, 'il rilancio dello stesso giorno non ha un tetto nuovo');
  assert.equal(restaStanotte(0.3, [{ il: `${oggi}T03:00:00Z`, notte: true, costoDollari: 0.12 }, { il: `${oggi}T10:00:00Z`, costoDollari: 0.7 }, { il: '2026-01-01T03:00:00Z', notte: true, costoDollari: 0.3 }], oggi), 0.18);
  assert.match(readFileSync('.github/workflows/aggiorna.yml', 'utf8'), /continue-on-error: true\s+env:\s+ANTHROPIC_API_KEY: [^\n]+\n\s+run: node scripts\/settori-ai\.mjs --max 4000 --spesa 0\.3 --notte --solo-nuovi/);
});
test('chi ha già la risposta dell’AI, il reparto o una regola certa non si sospende mai', () => {
  assert.ok(!settoreMisto({ ai: { settore: 'Altro', confidenza: 'bassa' }, dalTitolo: 'Altro' }).sospeso); assert.ok(!settoreMisto({ daReparto: 'Tech e IT', dalTitolo: 'Altro' }).sospeso); assert.ok(!settoreMisto({ forzato: 'Tech e IT', dalTitolo: 'Altro' }).sospeso);
  assert.ok(!settoreMisto({ regole: 'Tech e IT', dalTitolo: 'Tech e IT' }).sospeso); assert.ok(settoreMisto({ regole: 'Tech e IT', dalTitolo: 'Altro' }).sospeso);
});
