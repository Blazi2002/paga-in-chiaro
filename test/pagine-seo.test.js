// Pagine per Google: soglia, doppioni, dati strutturati, canonical, dati personali
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pagineLavoro, pagineStipendi, mestieriDi } from '../src/pagine.js';
import { scriviPagine, inPosto } from '../scripts/pagine-seo.mjs';
import { codifica } from '../src/formato.js';
import { togliSezioni } from '../scripts/sezione.mjs';

let n = 0; const ann = (altro = {}) => { n++; return { id: `s${n}`, titolo: `Impiegato ${n}`, azienda: `Azienda ${n % 4}`, citta: 'Milano', provincia: 'MI', regione: 'Lombardia', modalita: 'In sede', area: 'Tech e IT', contratto: 'Indeterminato', benefit: [], comp: [], url: `https://esempio.it/${n}`, fonte: 'diretto', ...altro, ral: { da: 30000 + n, a: 30000 + n, periodo: 'anno', tipo: 'lordo', ...(altro.ral || {}) } }; };
const tanti = (q, altro) => Array.from({ length: q }, () => ann(altro));

test('soglia: 8 schede di 3 aziende; un annuncio in tante città vale una scheda; niente stage, concorsi o "Altro"', () => {
  assert.equal(pagineLavoro(tanti(7)).length, 0); assert.equal(pagineLavoro(tanti(8)).length, 1); assert.equal(pagineLavoro(tanti(12, { azienda: 'Una' })).length, 0);
  assert.equal(pagineLavoro([...tanti(7), ...tanti(5, { stage: true }), ...tanti(5, { pubblico: true })]).length, 0); assert.equal(pagineLavoro(tanti(20, { area: 'Altro' })).length, 0);
  assert.equal(pagineLavoro([...tanti(6), ...tanti(20, { g: 1, gt: 'Commesso', titolo: 'Commesso' })]).length, 0);
});
test('niente pagine doppie: la regione fatta quasi tutta da una città non esce, quella con altre città sì', () => {
  assert.deepEqual(pagineLavoro(tanti(10)).map((p) => p.slug), ['milano/tech-e-it']);
  assert.deepEqual(pagineLavoro([...tanti(10), ...tanti(6, { citta: 'Bergamo', provincia: 'BG' })]).map((p) => p.slug), ['milano/tech-e-it', 'lombardia/tech-e-it']);
});
test('stipendi: regole di Quanto paga, almeno 8 annunci di 3 aziende, un gruppo vale uno, "variabile compreso" fuori', () => {
  assert.deepEqual(pagineStipendi(tanti(8)).map((p) => p.slug), ['tech-e-it', 'milano']); assert.equal(pagineStipendi([...tanti(7), ...tanti(9, { compreso: true }), ...tanti(9, { partTime: true })]).length, 0);
  assert.equal(pagineStipendi([...tanti(7), ...tanti(1, { g: 2 }), ...tanti(30, { g: 2 })])[0].stato.n, 8);
});
test('un mestiere sta nel suo settore, non dove capita qualche annuncio', () => {
  const hr = tanti(9, { titolo: 'HR specialist', area: 'HR e paghe' }); const l = [...hr, ...tanti(3, { titolo: 'HR specialist' })]; const id = (x) => mestieriDi(l.filter((a) => a.area === x), l).map((m) => m.nome);
  assert.deepEqual(id('Tech e IT'), []); assert.equal(id('HR e paghe').length, 1);
});
test('come si dice il posto', () => { assert.deepEqual([['Ancona', 'citta'], ['Milano', 'citta'], ['Bolzano/Bozen', 'citta'], ['Lazio', 'regione'], ['Marche', 'regione'], ['Puglia', 'regione']].map(([luogo, tipo]) => inPosto({ luogo, tipo })), ['ad Ancona', 'a Milano', 'a Bolzano', 'nel Lazio', 'nelle Marche', 'in Puglia']); });
test('le pagine scritte: titoli unici, canonical sul dominio, nessun JobPosting sugli elenchi, niente dati personali, link che esistono', () => {
  const d = mkdtempSync(join(tmpdir(), 'seo-')); const l = [...tanti(12), ...tanti(9, { citta: 'Bergamo', provincia: 'BG' }), ...tanti(9, { area: 'Legale e compliance' }), ...tanti(9, { azienda: 'Agenzia X', tramite: 'Agenzia X' })]; writeFileSync(join(d, 'e.json'), JSON.stringify(codifica(l, { aggiornato: '2026-12-24' })));
  const s = join(d, 'sito'); const pagine = scriviPagine(s, { sito: 'https://pagainchiaro.it', elenco: join(d, 'e.json'), viste: {} }); assert.ok(pagine.length > 6); const titoli = new Set(); const descrizioni = new Set();
  for (const u of pagine) {
    const h = readFileSync(join(s, u, 'index.html'), 'utf8'); titoli.add(h.match(/<title>(.*?)<\/title>/)[1]); descrizioni.add(h.match(/name="description" content="(.*?)"/)[1]);
    assert.ok(h.includes(`<link rel="canonical" href="https://pagainchiaro.it${u}">`), u); assert.doesNotMatch(h, /JobPosting/, 'Google ammette JobPosting solo su pagine con un solo annuncio'); assert.doesNotMatch(h, /[\w.+-]+@[\w-]+\.[a-z]{2,}|\+39/i);
    for (const x of h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) assert.equal(JSON.parse(x[1])['@type'], 'BreadcrumbList');
    for (const x of h.matchAll(/href="(\/(?:lavoro|stipendi)\/[^"]*\/)"/g)) assert.ok(existsSync(join(s, x[1], 'index.html')), `${u} → ${x[1]}`);
  }
  assert.equal(titoli.size, pagine.length); assert.equal(descrizioni.size, pagine.length); assert.match(readFileSync(join(s, 'lavoro/milano/tech-e-it/index.html'), 'utf8'), /Agenzia X, tramite agenzia/); assert.ok(readdirSync(join(s, 'lavoro')).includes('stile.css'));
});
test('sezione spenta: nessun link alle pagine', () => { assert.doesNotMatch(togliSezioni(readFileSync('index.html', 'utf8'), {}), /href="(?:lavoro|stipendi)\//); });

test('combinazione scesa sotto il minimo: 60 giorni con "nessun annuncio al momento" e noindex, fuori da indici e sitemap (Christian, 24/12, 13:42)', () => {
  const d = mkdtempSync(join(tmpdir(), 'seo-')); writeFileSync(join(d, 'e.json'), JSON.stringify(codifica([...tanti(12), ...tanti(3, { citta: 'Bergamo', provincia: 'BG' })], { aggiornato: '2027-01-10' }))); const s = join(d, 'sito');
  const viste = { lavoro: { 'milano/tech-e-it': { tipo: 'citta', luogo: 'Milano', area: 'Tech e IT', vista: '2026-12-24' }, 'bergamo/tech-e-it': { tipo: 'citta', luogo: 'Bergamo', area: 'Tech e IT', vista: '2026-12-24' }, 'roma/tech-e-it': { tipo: 'citta', luogo: 'Roma', area: 'Tech e IT', vista: '2026-12-24' }, 'pisa/tech-e-it': { tipo: 'citta', luogo: 'Pisa', area: 'Tech e IT', vista: '2026-10-01' } }, stipendi: { bergamo: { tipo: 'citta', nome: 'Bergamo', vista: '2026-12-24' } } };
  const pagine = scriviPagine(s, { sito: 'https://pagainchiaro.it', elenco: join(d, 'e.json'), viste, oggi: '2027-01-10' }); assert.doesNotMatch(pagine.join(), /bergamo|roma|pisa/);
  const p = (u) => readFileSync(join(s, u, 'index.html'), 'utf8'); assert.match(p('lavoro/roma/tech-e-it'), /Nessun annuncio al momento\./); assert.match(p('lavoro/roma/tech-e-it'), /noindex/); assert.match(p('lavoro/bergamo/tech-e-it'), /ci sono solo 3 annunci/); assert.match(p('stipendi/bergamo'), /troppo pochi per calcolare/); assert.match(p('stipendi/bergamo'), /noindex/);
  assert.doesNotMatch(p('lavoro/milano/tech-e-it'), /noindex/); assert.ok(!existsSync(join(s, 'lavoro/pisa')), 'dopo 60 giorni sparisce'); assert.doesNotMatch(p('lavoro'), /roma\/tech|bergamo\/tech/);
});
