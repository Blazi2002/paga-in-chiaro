// Errore di Amazon (Christian, 24/12, 15:54): lo stesso annuncio sotto due aziende, o una fonte nuova con gli annunci di un'altra, ferma la pubblicazione
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { stessoAnnuncio, indirizzo, problemi, FILE_STESSO } from '../scripts/stesso-annuncio.mjs';

const T = 'Cerchiamo una persona per il magazzino di Piacenza, con turni a rotazione e formazione iniziale. '.repeat(5);
const a = (azienda, i, altro = {}) => ({ azienda, fonte: azienda, titolo: `Magazziniere ${i}`, luogo: 'Piacenza, Italia', url: `https://www.amazon.jobs/it/jobs/${i}`, testo: `${T} Reparto ${'abcdefghilmno'[i % 13].repeat(5)}.`, cifra: '25000-25000', ...altro });
const cento = (azienda) => Array.from({ length: 172 }, (_, i) => a(azienda, i));

test('il caso vero: i 172 annunci di Amazon dati anche a Fastweb e Zalando', () => {
  const r = stessoAnnuncio([...cento('Amazon'), ...cento('Fastweb'), ...cento('Zalando')], { fontiPrima: new Set(['Amazon']) });
  assert.equal(r.coppie.length, 3); assert.equal(r.coppie[0].quanti, 344 / 2 * 2, 'indirizzo e testo'); assert.deepEqual([...new Set(r.nuove.map((n) => n.fonte))].sort(), ['Fastweb', 'Zalando']);
});
test('basta un annuncio solo, per indirizzo o per testo', () => {
  assert.equal(stessoAnnuncio([a('Alfa', 1), a('Beta', 1, { testo: 'altro' })]).coppie[0].come, 'stesso indirizzo');
  assert.equal(stessoAnnuncio([a('Alfa', 1), a('Beta', 1, { url: 'https://beta.it/lavoro/9' })]).coppie[0].come, 'stesso testo');
  assert.equal(indirizzo('https://www.x.it/job/1/?utm_source=a&id=7'), indirizzo('https://x.it/job/1?id=7')); assert.notEqual(indirizzo('https://x.it/job?id=7'), indirizzo('https://x.it/job?id=8')); assert.notEqual(indirizzo('https://x.it/lavora#uno'), indirizzo('https://x.it/lavora#due'));
});
test('fonte nuova con titoli, luoghi e cifre di un’altra, anche se testo e indirizzo cambiano', () => {
  const copia = Array.from({ length: 6 }, (_, i) => a('Nuova', i, { url: `https://nuova.it/${i}`, testo: `Testo rifatto ${i}` })); const vere = Array.from({ length: 6 }, (_, i) => a('Alfa', i));
  assert.deepEqual(stessoAnnuncio([...vere, ...copia], { fontiPrima: new Set(['Alfa']) }).nuove, [{ fonte: 'Nuova', uguale: 'Alfa', quanti: 6, su: 6 }]);
  assert.equal(stessoAnnuncio([...vere, ...copia], { fontiPrima: new Set(['Alfa', 'Nuova']) }).nuove.length, 0, 'solo le fonti nuove'); assert.equal(stessoAnnuncio([...vere, ...copia.slice(0, 1)], { fontiPrima: new Set(['Alfa']) }).nuove.length, 0, 'uno solo può essere un caso');
});
test('non ferma chi è a posto: stessa azienda scritta in due modi, stesso annuncio in più città, coppie guardate a mano, testi brevi', () => {
  assert.equal(stessoAnnuncio([a('Alfa S.p.A.', 1), a('ALFA', 1)]).coppie.length, 0); assert.equal(stessoAnnuncio([a('Alfa', 1), a('Alfa', 1, { luogo: 'Roma, Italia', url: 'https://x.it/2' })]).coppie.length, 0);
  assert.equal(stessoAnnuncio([a('Alfa', 1), a('Beta', 1)], { ammesse: [['Beta', 'Alfa']] }).coppie.length, 0); assert.equal(stessoAnnuncio([a('Alfa', 1, { testo: 'Commesso', url: 'https://a.it/1' }), a('Beta', 1, { testo: 'Commesso', url: 'https://b.it/1' })]).coppie.length, 0);
});
test('quello che è online oggi è a posto (4.486 controllati anche da Christian)', () => { assert.deepEqual(problemi(JSON.parse(readFileSync('data/jobs.json', 'utf8')), undefined, '/nessuno'), []); });
test('il cancello si ferma davvero e lo scrive; il giro gli passa quello che ha letto prima di togliere i doppioni', () => {
  const d = mkdtempSync(join(tmpdir(), 'st-')); for (const x of ['src', 'scripts', 'package.json']) cpSync(x, join(d, x), { recursive: true }); mkdirSync(join(d, 'data/qualita'), { recursive: true }); mkdirSync(join(d, 'sources')); cpSync('test/dati', join(d, 'test/dati'), { recursive: true }); cpSync('sources/aziende-nomi.json', join(d, 'sources/aziende-nomi.json')); cpSync('sources/regole.json', join(d, 'sources/regole.json'));
  const online = [1, 2].map((i) => ({ id: `z${i}`, titolo: `Contabile ${i}`, azienda: 'Alfa', luogo: 'Milano', url: `https://a.it/${i}`, ral: { da: 1, a: 1 } })); writeFileSync(join(d, 'data/jobs.json'), JSON.stringify({ aggiornato: '2026-12-25', annunci: online }));
  writeFileSync(join(d, FILE_STESSO), JSON.stringify({ giorno: '2026-12-25', coppie: [{ aziende: ['Amazon', 'Fastweb'], come: 'stesso indirizzo', quanti: 172, esempi: [{ titolo: 'Magazziniere', url: [] }] }], nuove: [] }));
  const r = spawnSync('node', ['scripts/controlla-qualita.mjs'], { cwd: d, encoding: 'utf8', env: { ...process.env, GITHUB_STEP_SUMMARY: '' } }); assert.equal(r.status, 1); assert.match(r.stderr, /PUBBLICAZIONE BLOCCATA: lo stesso annuncio[\s\S]*Amazon e Fastweb/);
  const b = JSON.parse(readFileSync(join(d, 'data/qualita/blocchi.json'), 'utf8')).at(-1); assert.deepEqual([b.data, b.indicatori], ['2026-12-25', ['stesso annuncio']]);
  const s = readFileSync('scripts/ingest.mjs', 'utf8'); assert.ok(s.indexOf('pubblicabili.push(') < s.indexOf('if (visti.has(chiave))')); assert.match(s, /writeFileSync\(join\(root, FILE_STESSO\)/);
});
