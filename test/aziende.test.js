// Sezione "Aziende" (24/12, 01:47)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { chiaveNome, slugNome, nomiVicini, perAzienda, riassunto, tipico } from '../src/aziende.js';
import { paginaAzienda, paginaElenco, cornice, titoloPagina, aggiornaDal, segnaDal, scriviAziende } from '../scripts/aziende.mjs';
import { codifica } from '../src/formato.js';
import { togliSezioni, sezioni } from '../scripts/sezione.mjs';
import { aggiornaViste, inAttesa, puoRestare } from '../scripts/pagine-viste.mjs';
import { scheda, impostaAziende } from '../src/cerca.js';

let n = 0; const ann = (azienda, da, a, altro = {}) => ({ id: `z${n++}`, titolo: `Impiegato ${n}`, azienda, citta: 'Milano', provincia: 'MI', regione: 'Lombardia', modalita: 'In sede', area: 'Finanza e amministrazione', contratto: 'Indeterminato', benefit: ['Buoni pasto'], comp: [], url: `https://esempio.it/${n}`, fonte: 'diretto', ...altro, ral: { da, a, periodo: 'anno', tipo: 'lordo', ...(altro.ral || {}) } });
const uno = (l) => riassunto(perAzienda(l)[0], l);
const C = cornice(togliSezioni(readFileSync('index.html', 'utf8'), { ...sezioni(), aziende: true })); const opz = { aggiornato: '2026-12-24', dal: '2026-12-16', c: C, sito: 'https://pagainchiaro.it' };

test('nomi scritti in modi diversi: una sola azienda; nomi simili ma diversi si segnalano', () => {
  for (const x of ['Ferrero S.p.A.', 'FERRERO SPA', 'Ferrero, S.p.A', 'ferrero']) assert.equal(chiaveNome(x), 'ferrero', x);
  assert.equal(chiaveNome('AWM SRL'), 'awm'); assert.equal(slugNome('Dolce & Gabbana'), 'dolce-e-gabbana'); assert.equal(slugNome("McDonald's Italia"), slugNome('McDonald’s Italia')); assert.equal(slugNome('Obicà Mozzarella Bar'), 'obica-mozzarella-bar');
  assert.equal(chiaveNome('Spa Experience'), 'experience', 'solo la forma si toglie'); assert.equal(chiaveNome('SPA'), 'spa', 'un nome fatto solo della forma resta');
  const l = [ann('Var Group', 1, 1), ann('Var Group S.p.A.', 1, 1), ann('Var', 1, 1)]; assert.equal(perAzienda(l).length, 2);
  assert.equal(perAzienda(l, { uguali: { 'Var Group': ['Var'] } }).length, 1); assert.equal(perAzienda(l, { uguali: { 'Var Group': ['Var'] } })[0].nome, 'Var Group');
  assert.deepEqual(nomiVicini(['Avio', 'Avio Aero', 'Terna']), [['Avio', 'Avio Aero']]); assert.deepEqual(nomiVicini(['Avio', 'Avio Aero'], { diverse: [['Avio', 'Avio Aero']] }), []);
});
test('stipendio tipico con le regole di Quanto paga: sotto 5 annunci "dati insufficienti"', () => {
  const l = [20000, 30000, 40000, 50000].map((x) => ann('Alfa', x, x)); const fuori = [ann('Alfa', 90000, 90000, { stage: true }), ann('Alfa', 90000, 90000, { partTime: true }), ann('Alfa', 90000, null), ann('Alfa', 90000, 90000, { compreso: true }), ann('Alfa', 2000, 2000, { ral: { periodo: 'mese' } }), ann('Alfa', 90000, 90000, { ral: { minimoCcnl: true } }), ann('Alfa', 90000, 90000, { ral: { tipo: 'netto' } })];
  assert.equal(tipico([...l, ...fuori]).basta, false); assert.equal(tipico([...l, ...fuori]).mediana, null);
  const p = paginaAzienda(uno([...l, ...fuori]), opz); assert.match(p, /dati insufficienti/); assert.doesNotMatch(p, /class="ev"/);
  const t = tipico([...l, ann('Alfa', 60000, 80000), ...fuori]); assert.deepEqual([t.n, t.mediana, t.min, t.max], [5, 40000, 20000, 80000]);
  assert.match(paginaAzienda(uno([...l, ann('Alfa', 60000, 80000)]), opz), /<mark class="ev">40\.000 €<\/mark>/);
});
test('lo stesso annuncio in più città conta una volta, ma ruoli diversi con la stessa cifra restano', () => {
  const g = Array.from({ length: 20 }, (_, i) => ann('Beta', 22000, 22000, { titolo: 'Commesso', gt: 'Commesso', g: 1, citta: `Città ${i}` })); assert.equal(tipico(g).n, 1);
  assert.equal(tipico([...g, ...[1, 2, 3, 4].map(() => ann('Beta', 40000, 40000))]).mediana, 40000);
  const r = uno(g); assert.deepEqual([r.lavori, r.schede], [20, 1]); assert.equal((paginaAzienda(r, opz).match(/class="link-posti"/g) || []).length, 1);
});
test('chi non scrive "lordo" si confronta con lo stesso mestiere, non con gli altri ruoli dell’azienda', () => {
  const dir = [80000, 85000, 90000, 95000, 100000].map((x) => ann('Gamma', x, x, { titolo: 'Direttore generale' })); const nd = ann('Gamma', 26000, 26000, { titolo: 'Contabile', ral: { tipo: 'non indicato' } });
  assert.equal(tipico([...dir, nd]).n, 6); const cont = [30000, 31000, 32000, 33000, 34000].map((x) => ann('Delta', x, x, { titolo: 'Contabile' }));
  assert.equal(tipico([...dir, { ...nd, ral: { ...nd.ral, da: 170000, a: 170000 } }], [...dir, ...cont]).n, 5);
});
test('la pagina: titolo per Google, non ufficiale, contatto, niente giudizi, voti, loghi o email in chiaro', () => {
  const r = uno([ann('Alfa', 30000, 30000), ann('Alfa', 30000, 30000), ann('Alfa', 500, 500, { stage: true, contratto: 'Stage', ral: { periodo: 'mese' } })]); const p = paginaAzienda(r, opz);
  assert.match(p, /<title>Lavorare in Alfa: stipendi e annunci aperti<\/title>/); assert.equal(titoloPagina('Alfa'), 'Lavorare in Alfa: stipendi e annunci aperti'); assert.match(p, /<link rel="canonical" href="https:\/\/pagainchiaro\.it\/aziende\/alfa\/">/);
  assert.match(p, /Pagina non ufficiale, dati dagli annunci pubblici/); assert.match(p, /class="email" data-u="pagainchiaro\.contatti"/); assert.match(p, /16 dicembre 2026/);
  assert.match(p, /<h2>Stage<\/h2>[\s\S]*500 €[\s\S]*al mese/); assert.match(p, /href="\/note-legali\.html"/); assert.match(p, /aria-current="page" href="\/aziende\/"/);
  assert.doesNotMatch(p, /[\w.+-]+@[\w-]+\.[a-z]{2,}|mailto:/i); assert.doesNotMatch(p, /<img|recension|\bvoto\b|stelle|\brating\b|consigliat|migliore|peggiore/i); assert.doesNotMatch(p, /(?:src|href)="https?:\/\/(?!esempio\.it|pagainchiaro\.it)/, 'nessuna richiesta fuori, a parte i link agli annunci');
});
test('agenzie segnate come agenzie, con gli annunci per sé contati a parte', () => {
  const l = [...[1, 2, 3].map(() => ann('Agenzia X', 25000, 25000, { tramite: 'Agenzia X' })), ann('Agenzia X', 25000, 25000)]; const r = uno(l); assert.deepEqual([r.agenzia, r.perSe], [true, 1]);
  assert.match(paginaAzienda(r, opz), /<b>Agenzia\.<\/b> Tranne 1, gli annunci sono per aziende clienti/); assert.match(paginaElenco([r], [], opz), /agenzia, 4 annunci/); assert.doesNotMatch(paginaAzienda(uno([1, 2, 3].map(() => ann('Alfa', 1, 1))), opz), /Agenzia/);
});
test('concorsi fuori; il gruppo escluso non ha mai una pagina, nemmeno come cliente di un’agenzia', () => {
  assert.equal(perAzienda([ann('Comune di Prova', 1, 1, { pubblico: true })]).length, 0);
  assert.match(readFileSync('src/aziende.js', 'utf8'), /delGruppoEscluso\(a\.azienda, a\.cliente, a\.tramite\)/); assert.match(readFileSync('scripts/aziende.mjs', 'utf8'), /!delGruppoEscluso\(n\)/);
});
test('i testi degli annunci entrano come testo, mai come codice', () => {
  const p = paginaAzienda(uno([1, 2, 3].map(() => ann('A<b>&"', 30000, 30000, { titolo: '<script>x</script>', citta: '<i>' }))), opz); assert.doesNotMatch(p, /<script>x|<i>|A<b>/);
});
test('da quando la seguiamo: un giorno scritto non cambia, le nuove partono da oggi', () => {
  assert.deepEqual(aggiornaDal({ Alfa: '2026-12-16' }, ['Alfa', 'Beta'], '2026-12-24'), { Alfa: '2026-12-16', Beta: '2026-12-24' });
  const f = join(mkdtempSync(join(tmpdir(), 'az-')), 'dal.json'); writeFileSync(f, '{"nota":"x","dal":{"Alfa":"2026-12-16"}}'); segnaDal([{ azienda: 'Beta' }], '2026-12-24', f); assert.deepEqual(JSON.parse(readFileSync(f, 'utf8')), { nota: 'x', dal: { Alfa: '2026-12-16', Beta: '2026-12-24' } });
});
test('pagine solo da 3 annunci in su; le altre nell’elenco; link dal nome nelle schede solo se la pagina esiste', () => {
  const d = mkdtempSync(join(tmpdir(), 'az-')); writeFileSync(join(d, 'elenco.json'), JSON.stringify(codifica([...[1, 2, 3].map(() => ann('Alfa S.p.A.', 30000, 30000)), ann('Beta', 30000, 30000)], { aggiornato: '2026-12-24' }))); const s = join(d, 'sito'); const fuori = join(s, 'data');
  const pagine = scriviAziende(s, { sito: 'https://pagainchiaro.it', elenco: join(d, 'elenco.json'), viste: {} }); assert.deepEqual(pagine, ['/aziende/'], 'Alfa ha 3 annunci e dati insufficienti: visibile, fuori dalla sitemap (Christian, 24/12, 13:42)');
  assert.deepEqual(readdirSync(join(s, 'aziende')).sort(), ['alfa', 'index.html', 'stile.css']); assert.deepEqual(JSON.parse(readFileSync(join(s, 'data/aziende.json'), 'utf8')), { 'Alfa S.p.A.': 'alfa' });
  assert.match(readFileSync(join(s, 'aziende/index.html'), 'utf8'), /Con uno o due annunci[\s\S]*Beta/); assert.doesNotMatch(readFileSync(join(s, 'aziende/stile.css'), 'utf8'), /url\(assets/);
  const a = ann('Alfa S.p.A.', 30000, 30000); impostaAziende(null); assert.doesNotMatch(scheda(a), /\/aziende\//); impostaAziende({ 'Alfa S.p.A.': 'alfa' }); assert.match(scheda(a), /<a href="\/aziende\/alfa\/">Alfa S\.p\.A\.<\/a>/); assert.doesNotMatch(scheda(ann('Beta', 1, 1)), /\/aziende\//); impostaAziende(null);
});
test('sezione spenta: nel menu e nella pagina non c’è niente', () => {
  const h = togliSezioni(readFileSync('index.html', 'utf8'), { 'quanto-paga': true }); assert.doesNotMatch(h, /href="\/aziende|pagine-aziende/); assert.match(togliSezioni(readFileSync('index.html', 'utf8'), { aziende: true }), /<a href="\/aziende\/">Aziende<\/a>/);
});
test('se gli annunci scrivono solo il minimo del contratto, la pagina lo dice', () => {
  const m = [1, 2, 3].map(() => ann('Alfa', 30000, null, { ral: { minimoCcnl: true } })); assert.match(paginaAzienda(uno(m), opz), /Tutti gli annunci scrivono il minimo del contratto collettivo, non la paga offerta/);
  assert.match(paginaAzienda(uno([...m, ann('Alfa', 30000, 30000)]), opz), /3 annunci scrivono il minimo/); assert.doesNotMatch(paginaAzienda(uno([m[0], ann('Alfa', 1, 1), ann('Alfa', 1, 1)]), opz), /minimo del contratto collettivo/);
});

test('meno di 5 annunci e dati insufficienti: visibile, ma noindex e fuori dalla sitemap (Christian, 24/12, 13:42)', () => {
  const d = mkdtempSync(join(tmpdir(), 'az-')); const l = [...[1, 2, 3, 4].map(() => ann('Poca', 30000, 30000)), ...[1, 2, 3, 4, 5].map(() => ann('Cinque', 30000, null)), ...[1, 2, 3, 4, 5].map((x) => ann('Piena', 30000 + x, 30000 + x))];
  writeFileSync(join(d, 'elenco.json'), JSON.stringify(codifica(l, { aggiornato: '2026-12-24' }))); const s = join(d, 'sito');
  assert.deepEqual(scriviAziende(s, { sito: 'https://pagainchiaro.it', elenco: join(d, 'elenco.json'), viste: {} }).sort(), ['/aziende/', '/aziende/cinque/', '/aziende/piena/']);
  const p = (n) => readFileSync(join(s, `aziende/${n}/index.html`), 'utf8'); assert.match(p('poca'), /<meta name="robots" content="noindex">/); assert.match(p('poca'), /dati insufficienti/); assert.match(readFileSync(join(s, 'aziende/index.html'), 'utf8'), /href="\/aziende\/poca\/"/);
  assert.doesNotMatch(p('cinque'), /noindex/); assert.doesNotMatch(p('piena'), /noindex/); assert.doesNotMatch(readFileSync(join(s, 'aziende/index.html'), 'utf8'), /noindex/);
});
test('sotto il minimo la pagina resta 60 giorni con "nessun annuncio al momento" e noindex, poi sparisce', () => {
  const v = { aziende: { zeta: { nome: 'Zeta', vista: '2026-12-24' }, sigma: { nome: 'Sigma', vista: '2026-12-24' } } };
  const dopo = aggiornaViste(v, { aziende: { zeta: { nome: 'Zeta' } } }, '2027-02-22'); assert.deepEqual([dopo.aziende.zeta.vista, dopo.aziende.sigma.vista], ['2027-02-22', '2026-12-24']);
  assert.deepEqual(Object.keys(aggiornaViste(v, { aziende: {} }, '2027-02-23').aziende), []); assert.deepEqual(Object.keys(aggiornaViste(v, {}, '2027-02-22').aziende), ['sigma', 'zeta'], 'sezione spenta: non si azzera niente');
  assert.deepEqual(inAttesa(v, 'aziende', new Set(['zeta']), '2027-02-22').map((x) => x.slug), ['sigma']); assert.equal(inAttesa(v, 'aziende', new Set(), '2027-02-23').length, 0);
  const d = mkdtempSync(join(tmpdir(), 'az-')); writeFileSync(join(d, 'elenco.json'), JSON.stringify(codifica([ann('Sigma', 30000, 30000), ...[1, 2, 3].map(() => ann('Alfa', 1, 1))], { aggiornato: '2027-01-10' }))); const s = join(d, 'sito');
  const pagine = scriviAziende(s, { sito: 'https://pagainchiaro.it', elenco: join(d, 'elenco.json'), viste: v, oggi: '2027-01-10' }); assert.doesNotMatch(pagine.join(), /zeta|sigma/);
  const z = readFileSync(join(s, 'aziende/zeta/index.html'), 'utf8'); assert.match(z, /Nessun annuncio al momento\./); assert.match(z, /noindex/); assert.match(z, /Pagina non ufficiale/);
  assert.match(readFileSync(join(s, 'aziende/sigma/index.html'), 'utf8'), /c’è solo un annuncio[\s\S]*troppo pochi/); assert.doesNotMatch(readFileSync(join(s, 'aziende/index.html'), 'utf8'), /href="\/aziende\/(?:zeta|sigma)\/"/);
});
test('chi ha chiesto di uscire o vieta l’uso dei suoi annunci non tiene nemmeno la pagina vuota', () => {
  assert.equal(puoRestare('Zeta', { esclusioni: [{ tipo: 'azienda', azienda: 'Zeta', motivo: 'x', data: '2026-12-24' }] }), false); assert.equal(puoRestare('Azienda Mai Vista', { esclusioni: [] }), true);
  assert.match(readFileSync('.github/workflows/aggiorna.yml', 'utf8'), /continue-on-error: true\n\s+run: node scripts\/pagine-viste\.mjs/);
});
