// Errore di Amazon (Christian, 24/12, 16:12): uno o due annunci uguali si sospendono, una fonte con almeno 3 e metà dei suoi ferma tutto, nello stesso gruppo resta l'azienda scritta nel testo
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { stessoAnnuncio, indirizzo, problemi, FILE_STESSO } from '../scripts/stesso-annuncio.mjs';

const T = 'Cerchiamo una persona per il magazzino di Piacenza, con turni a rotazione e formazione iniziale. '.repeat(5);
const a = (azienda, i, altro = {}) => ({ id: `${azienda}-${i}`, azienda, fonte: azienda, titolo: `Magazziniere ${i}`, luogo: 'Piacenza, Italia', url: `https://www.amazon.jobs/it/jobs/${i}`, testo: `${T} Reparto ${'abcdefghilmno'[i % 13].repeat(5)}.`, cifra: '25000-25000', ...altro });
const cento = (azienda) => Array.from({ length: 172 }, (_, i) => a(azienda, i));

const chi = (r) => r.sospesi.map((x) => `${x.azienda} ${x.titolo.split(' ')[1]}`).sort();

test('caso 1: uno o due annunci uguali sotto due aziende si sospendono da soli, senza fermare il giro', () => {
  const uno = stessoAnnuncio([...cento('Amazon').slice(0, 20), ...Array.from({ length: 10 }, (_, i) => a('Fastweb', 100 + i)), a('Fastweb', 1)], { fontiPrima: new Set(['Amazon', 'Fastweb']) });
  assert.deepEqual(chi(uno), ['Amazon 1', 'Fastweb 1']); assert.deepEqual(uno.blocchi, []); assert.match(uno.sospesi[0].come, /stesso indirizzo: anche/);
  const due = stessoAnnuncio([a('Alfa', 1), a('Alfa', 2), a('Beta', 1), a('Beta', 2)], { fontiPrima: new Set() }); assert.equal(due.sospesi.length, 4); assert.deepEqual(due.blocchi, [], 'due non bastano a fermare, neanche se sono tutti quelli della fonte');
  // per testo, con indirizzi diversi, e tutte le copie della stessa azienda
  const testo = stessoAnnuncio([a('Alfa', 1), a('Beta', 1, { url: 'https://beta.it/9' }), a('Beta', 1, { id: 'b2', url: 'https://beta.it/10' }), a('Beta', 5)]); assert.equal(testo.sospesi.length, 3); assert.match(testo.sospesi[0].come, /stesso testo/);
});
test('caso 1: tre uguali ma meno della metà della fonte: sospesi, nessun blocco', () => {
  const r = stessoAnnuncio([...cento('Alfa'), ...Array.from({ length: 3 }, (_, i) => a('Beta', i)), ...Array.from({ length: 4 }, (_, i) => a('Beta', 200 + i))]); assert.equal(r.sospesi.length, 6); assert.deepEqual(r.blocchi, []);
});
test('caso 2, quello vero: i 172 annunci di Amazon dati anche a Fastweb e Zalando fermano tutto, e il colpevole è chi è arrivato dopo', () => {
  const r = stessoAnnuncio([...cento('Amazon'), ...cento('Fastweb'), ...cento('Zalando')], { fontiPrima: new Set(['Amazon']) });
  assert.deepEqual(r.blocchi.map((b) => [b.fonte, b.quanti, b.su]).sort(), [['Fastweb', 172, 172], ['Zalando', 172, 172]]);
  const proprio = stessoAnnuncio([...cento('Alfa'), ...[0, 1, 2].map((i) => a('Beta', i)), ...[200, 201, 202].map((i) => a('Beta', i))]); assert.deepEqual(proprio.blocchi.map((b) => b.fonte), ['Beta'], 'tre su sei: metà esatta, si ferma');
});
test('caso 2: fonte nuova con titoli, luoghi e cifre di un’altra, anche se testo e indirizzo cambiano', () => {
  const copia = Array.from({ length: 6 }, (_, i) => a('Nuova', i, { url: `https://nuova.it/${i}`, testo: `Testo rifatto ${i}` })); const vere = Array.from({ length: 6 }, (_, i) => a('Alfa', i));
  const b = stessoAnnuncio([...vere, ...copia], { fontiPrima: new Set(['Alfa']) }).blocchi; assert.deepEqual([b.length, b[0].fonte, b[0].uguale, b[0].quanti, b[0].su], [1, 'Nuova', 'Alfa', 6, 6]);
  assert.equal(stessoAnnuncio([...vere, ...copia], { fontiPrima: new Set(['Alfa', 'Nuova']) }).blocchi.length, 0, 'solo le fonti nuove'); assert.equal(stessoAnnuncio([...vere, ...copia.slice(0, 2)], { fontiPrima: new Set(['Alfa']) }).blocchi.length, 0, 'due possono essere un caso');
});
test('caso 3, stesso gruppo: resta l’azienda scritta nel testo; se non è chiaro si sospendono tutte; non ferma mai', () => {
  const gruppi = [['Poste', 'Poste Italiane', 'Postepay']]; const con = (testo) => ({ testo: `${T} ${testo}` });
  const r = stessoAnnuncio([a('Postepay', 1, con('Entra in Postepay S.p.A.')), a('Poste Italiane', 1, con('Entra in Postepay S.p.A.'))], { gruppi }); assert.deepEqual(chi(r), ['Poste Italiane 1']); assert.match(r.sospesi[0].come, /stesso gruppo: nel testo c'è Postepay/);
  assert.deepEqual(chi(stessoAnnuncio([a('Poste', 1, con('Lavora in Poste Italiane.')), a('Poste Italiane', 1, con('Lavora in Poste Italiane.'))], { gruppi })), ['Poste 1'], 'vale il nome più lungo');
  assert.equal(stessoAnnuncio([a('Postepay', 1), a('Poste Italiane', 1)], { gruppi }).sospesi.length, 2, 'nessun nome nel testo'); assert.equal(stessoAnnuncio([a('Postepay', 1, con('Poste Italiane e Postepay')), a('Poste Italiane', 1, con('Poste Italiane e Postepay'))], { gruppi }).sospesi.length, 2, 'tutti e due i nomi');
  const tanti = stessoAnnuncio([...cento('Postepay').map((x) => ({ ...x, testo: `${x.testo} Postepay` })), ...cento('Poste Italiane').map((x) => ({ ...x, testo: `${x.testo} Postepay` }))], { gruppi, fontiPrima: new Set(['Postepay']) }); assert.equal(tanti.sospesi.length, 172); assert.deepEqual(tanti.blocchi, []);
  assert.equal(stessoAnnuncio([a('Postepay', 1, con('Postepay')), a('Fastweb', 1, con('Postepay'))], { gruppi }).sospesi.length, 2, 'fuori dal gruppo valgono le regole normali');
});
test('non tocca chi è a posto: stessa azienda scritta in due modi, stesso annuncio in più città, coppie guardate a mano, agenzia col cliente dichiarato, testi brevi', () => {
  const zero = (l, o) => { const r = stessoAnnuncio(l, o); assert.equal(r.sospesi.length + r.blocchi.length, 0); };
  zero([a('Alfa S.p.A.', 1), a('ALFA', 1)]); zero([a('Alfa', 1), a('Alfa', 1, { luogo: 'Roma, Italia', url: 'https://x.it/2' })]); zero([a('Alfa', 1), a('Beta', 1)], { ammesse: [['Beta', 'Alfa']] });
  zero([a('Alfa', 1), a('Agenzia', 1, { tramite: 'Agenzia', cliente: 'Alfa S.p.A.' })]); zero([a('Alfa', 1, { testo: 'Commesso', url: 'https://a.it/1' }), a('Beta', 1, { testo: 'Commesso', url: 'https://b.it/1' })]);
  assert.equal(indirizzo('https://www.x.it/job/1/?utm_source=a&id=7'), indirizzo('https://x.it/job/1?id=7')); assert.notEqual(indirizzo('https://x.it/job?id=7'), indirizzo('https://x.it/job?id=8')); assert.notEqual(indirizzo('https://x.it/lavora#uno'), indirizzo('https://x.it/lavora#due'));
});
test('quello che è online oggi è a posto (4.486 controllati anche da Christian)', () => { const r = problemi(JSON.parse(readFileSync('data/jobs.json', 'utf8')), undefined, '/nessuno'); assert.deepEqual(r.blocchi, []); assert.equal(r.via.size, 0); });

function cartella(online, trovati) {
  const d = mkdtempSync(join(tmpdir(), 'st-')); for (const x of ['src', 'scripts', 'package.json']) cpSync(x, join(d, x), { recursive: true }); mkdirSync(join(d, 'data/qualita'), { recursive: true }); mkdirSync(join(d, 'sources')); cpSync('test/dati', join(d, 'test/dati'), { recursive: true }); cpSync('sources/aziende-nomi.json', join(d, 'sources/aziende-nomi.json')); cpSync('sources/regole.json', join(d, 'sources/regole.json'));
  writeFileSync(join(d, 'data/jobs.json'), `{"aggiornato":"2026-12-25","annunci":[\n${online.map((x) => JSON.stringify(x)).join(',\n')}\n]}\n`); writeFileSync(join(d, FILE_STESSO), JSON.stringify({ giorno: '2026-12-25', ...trovati }));
  return { d, r: spawnSync('node', ['scripts/controlla-qualita.mjs'], { cwd: d, encoding: 'utf8', env: { ...process.env, GITHUB_STEP_SUMMARY: '' } }) };
}
const contabile = (i, azienda = 'Alfa') => ({ id: `z${azienda}${i}`, titolo: `Contabile ${i}`, azienda, luogo: 'Milano', url: `https://a.it/${i}`, ral: { da: 1, a: 1 } });
test('il cancello si ferma davvero per una fonte come nel caso Amazon, e lo scrive', () => {
  const { d, r } = cartella([contabile(1), contabile(2)], { blocchi: [{ fonte: 'Fastweb', uguale: 'Amazon', quanti: 172, su: 172, come: 'stesso indirizzo' }], sospesi: [] });
  assert.equal(r.status, 1); assert.match(r.stderr, /PUBBLICAZIONE BLOCCATA: una fonte porta[\s\S]*Fastweb: 172 annunci su 172 uguali a quelli di Amazon/); const b = JSON.parse(readFileSync(join(d, 'data/qualita/blocchi.json'), 'utf8')).at(-1); assert.deepEqual([b.data, b.indicatori], ['2026-12-25', ['stesso annuncio']]);
});
test('il cancello non si ferma per i sospesi, e se uno è rimasto lo toglie e va avanti', () => {
  const { d, r } = cartella([contabile(1), contabile(2), contabile(3), contabile(1, 'Beta')], { blocchi: [], sospesi: [{ id: 'x', azienda: 'Gamma', titolo: 'T', url: 'u', come: 'stesso testo' }] });
  assert.doesNotMatch(r.stderr, /PUBBLICAZIONE BLOCCATA: una fonte/); assert.deepEqual(JSON.parse(readFileSync(join(d, 'data/jobs.json'), 'utf8')).annunci.map((x) => x.id), ['zAlfa2', 'zAlfa3']);
});
test('il giro guarda quello che ha letto prima di togliere i doppioni, sospende e scrive; il report della sera lo dice', () => {
  const s = readFileSync('scripts/ingest.mjs', 'utf8'); assert.ok(s.indexOf('pubblicabili.push(') < s.indexOf('if (visti.has(chiave))')); assert.match(s, /writeFileSync\(join\(root, FILE_STESSO\)/); assert.match(s, /via\.has\(chiaveAnnuncio\(annunci\[i\]\)\)/);
  const py = readFileSync('report/sera.py', 'utf8'); assert.match(py, /Stesso annuncio sotto due aziende: .*sospesi/);
});
