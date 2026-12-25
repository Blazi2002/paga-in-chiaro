// Prima schermata, filtri e schede (Christian, 22/12/2026, 21:37)
import { togliSezioni, sezioni } from '../scripts/sezione.mjs'; // una sezione spenta si toglie dalla pagina
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { casaSenza } from '../scripts/pagine-proprie.mjs';
import { preparaSito } from '../scripts/prepara-sito.mjs';
import { PRIMA, VERSIONI, versioneScelta, mettiPagina, haVersione } from '../scripts/torna-indietro.mjs';
import { numero, euro, quanto } from '../src/ui.js';
import { scheda, contaFiltri, conLuogo, inBlocchi, bloccoDi } from '../src/cerca.js';

const html = readFileSync('index.html', 'utf8');
const base = { tipo: 'lavoro', q: '', regione: '', citta: '', area: '', modalita: '', min: 0, benefit: [], concorsi: 'insieme', protette: '', soloDirette: false, escludiVecchi: false };
const annuncio = { id: 'x', titolo: 'Contabile', azienda: 'Alfa', citta: 'Roma', provincia: 'RM', regione: 'Lazio', modalita: 'Ibrido', area: 'Finanza e amministrazione', benefit: ['Buoni pasto', 'Welfare aziendale', 'Formazione', 'Palestra', 'Bonus'], comp: [], ral: { da: 30000, a: 35000, periodo: 'anno', tipo: 'lorda' }, ralAnnua: { da: 30000, a: 35000 }, url: 'https://esempio.it/1', pubblicato: '2026-12-01' };

test('i numeri hanno il punto anche a quattro cifre, dappertutto', () => {
  assert.equal(numero(2590), '2.590'); assert.equal(numero(12345), '12.345'); assert.equal(numero(47), '47'); assert.equal(euro(1500), '1.500 €');
  for (const f of ['src/cerca.js', 'src/concorsi.js', 'src/cv.js']) assert.ok(!readFileSync(f, 'utf8').includes("toLocaleString('it-IT')"), `${f}: usa numero()`);
});
test('la scheda dice chi pubblica solo quando è un\'agenzia', () => {
  const diretta = scheda(annuncio); assert.ok(!/Annuncio dell/.test(diretta)); assert.ok(diretta.includes('Alfa'));
  const agenzia = scheda({ ...annuncio, tramite: 'Agenzia Beta', cliente: null }); assert.ok(agenzia.includes('Annuncio tramite agenzia: Agenzia Beta'));
  assert.equal((diretta.match(/<li>/g) || []).length, 3); assert.ok(diretta.includes('+2')); assert.ok(diretta.includes('Tutti i benefit'));
});
test('prima schermata: titolo, una riga, tre campi, poi il CV in una riga; gli altri filtri stanno dietro il pulsante', () => {
  const pos = (x) => { const i = html.indexOf(x); assert.ok(i > 0, x); return i; };
  const ordine = ['<h1>', 'id="contatore"', 'id="q"', 'id="f-dove"', 'id="f-min"', '>Cerca</button>', 'id="cv-vuoto"', 'id="f-settore"', 'id="apri-filtri"', 'id="filtri"', 'id="risultati"'].map(pos);
  assert.deepEqual(ordine, [...ordine].sort((a, b) => a - b));
  const filtri = html.slice(pos('id="filtri"'), pos('id="risultati"')); for (const id of ['f-tipo', 'f-modalita', 'f-benefit', 'f-protette', 'f-dirette', 'f-vecchi', 'azzera', 'mostra-annunci']) assert.ok(filtri.includes(`id="${id}"`), id);
  assert.ok(/<details id="cv-vuoto"/.test(html)); assert.ok(html.includes('non lo inviamo a nessuno'));
});
test('il numero sul pulsante Filtri conta solo quello che sta lì dentro', () => {
  assert.equal(contaFiltri(base), 0); assert.equal(contaFiltri({ ...base, q: 'java', citta: 'Roma', min: 30, area: 'Tech e IT' }), 0);
  assert.equal(contaFiltri({ ...base, modalita: 'Da remoto' }), 0, 'già scritto in "Dove"'); assert.equal(contaFiltri({ ...base, citta: 'Roma', modalita: 'Da remoto' }), 1);
  assert.equal(contaFiltri({ ...base, protette: 'escludi', soloDirette: true, escludiVecchi: true, benefit: ['Bonus', 'Palestra'], tipo: 'stage' }), 6);
});
test('il luogo scritto nella ricerca vale come filtro senza cambiare quelli scelti', () => {
  const s = { ...base, regione: 'Lombardia' }; const e = conLuogo(s, { citta: 'Roma', modalita: 'Da remoto' });
  assert.equal(e.citta, 'Roma'); assert.equal(e.regione, ''); assert.equal(e.modalita, 'Da remoto'); assert.equal(s.regione, 'Lombardia'); assert.equal(conLuogo(s, null), s);
});
test('prima il ruolo nel titolo, poi i ruoli vicini, poi chi lo cita; in ogni blocco i vecchi in fondo', () => {
  const l = [{ id: 1, l: 4 }, { id: 2, l: 0, vecchio: true }, { id: 3, l: 1 }, { id: 4, l: 2 }, { id: 5, l: 0 }, { id: 6, l: 3 }];
  assert.deepEqual(inBlocchi(l, (a) => bloccoDi(a.l)).map((a) => a.id), [3, 5, 2, 4, 1, 6]);
});
test('la data sulla scheda è corta', () => { assert.equal(quanto('2025-12-24'), '24 dic 2025'); });
test('si torna alla pagina di prima con un comando: cambia la pagina, non i dati', (t) => {
  assert.ok(['nuova', ...Object.keys(VERSIONI)].includes(versioneScelta()));
  const nuovo = mkdtempSync(join(tmpdir(), 'nuovo-')); preparaSito(nuovo, 'nuova');
  assert.equal(readFileSync(join(nuovo, 'index.html'), 'utf8'), casaSenza(togliSezioni(html, sezioni()))); assert.ok(existsSync(join(nuovo, 'src/ricerca.js')));
  // il checkout di GitHub ha solo l'ultimo commit e i test non devono dipendere dalla rete: la prova completa si fa dove la versione c'è
  for (const [nome, sha] of Object.entries(VERSIONI)) assert.match(sha, /^[0-9a-f]{40}$/, nome);
  assert.ok(VERSIONI[PRIMA]); assert.equal(PRIMA, Object.keys(VERSIONI)[0]); assert.throws(() => mettiPagina(nuovo, 'inventata'), /sconosciuta/);
  for (const [nome, segno, ricerca] of [['pagina-prima-del-22-12', 'id="f-regione"', false], ['pagina-prima-del-nuovo-aspetto', 'id="f-dove"', true], ['pagina-prima-della-versione-netta', 'Lavori con lo stipendio scritto</h1>', true]]) {
    if (!haVersione(nome)) { t.diagnostic(`${nome}: versione non presente qui`); continue; }
    const prima = mkdtempSync(join(tmpdir(), 'prima-')); preparaSito(prima, nome); const h = readFileSync(join(prima, 'index.html'), 'utf8');
    assert.ok(h.includes(segno), nome); assert.ok(!h.includes('class="ev tit"'), nome); assert.equal(existsSync(join(prima, 'src/ricerca.js')), ricerca, nome);
    assert.equal(readFileSync(join(prima, 'data/elenco.json'), 'utf8'), readFileSync(join(nuovo, 'data/elenco.json'), 'utf8'));
  }
});
test('il giallo è solo dell\'evidenziatore e l\'evidenziatore solo sugli stipendi', () => {
  const css = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
  const righe = css.split('}').filter((x) => /var\(--ev\)/.test(x)); assert.ok(righe.length >= 1); for (const x of righe) assert.ok(/\.ev::before|\.excerpt mark/.test(x), x);
  assert.ok(!/gradient|backdrop-filter|box-shadow:(?!none)|purple|#7c3aed/.test(css), 'niente sfumature, vetro, ombre');
  assert.equal((html.match(/class="[^"]*\bev\b/g) || []).length, 1, 'nella pagina fissa un evidenziatore solo, quello del titolo'); assert.ok(html.includes('<mark class="ev tit">stipendio scritto</mark>'));
  const s = scheda(annuncio); assert.equal((s.match(/class="ev"/g) || []).length, 1); assert.match(s, /<mark class="ev">30–35K<\/mark>/);
});
test('i colori si leggono: contrasto di almeno 4,5 in chiaro e in scuro', () => {
  const css = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
  const v = (nome, k) => { const c = css.match(new RegExp(`--${nome}:light-dark\\((#[0-9a-f]+),(#[0-9a-f]+)\\)`))[k + 1].slice(1); return (c.length === 3 ? [...c].map((x) => x + x) : c.match(/../g)).map((x) => parseInt(x, 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); };
  const L = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; const contrasto = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const k of [0, 1]) for (const [a, b] of [['ink', 'bg'], ['grey', 'bg'], ['av', 'bg'], ['su-ev', 'ev'], ['grey', 'soft']]) assert.ok(contrasto(v(a, k), v(b, k)) >= 4.5, `${a} su ${b}, ${k ? 'scuro' : 'chiaro'}`);
});
test('una pubblicazione fallita si ripete e, se non riesce, si vede (22/12: due fallite in silenzio)', () => {
  const y = readFileSync('.github/workflows/aggiorna.yml', 'utf8'); const i = y.indexOf('\n  pubblica:'); const j = y.indexOf('\n  rimedio:'); assert.ok(i > 0 && j > i);
  const pubblica = y.slice(i, j); const rimedio = y.slice(j);
  assert.ok(!/^    continue-on-error/m.test(pubblica), 'il job di pubblicazione non deve nascondere i fallimenti');
  for (const [nome, job] of [['pubblica', pubblica], ['rimedio', rimedio]]) { assert.equal((job.match(/uses: actions\/deploy-pages@/g) || []).length, 3, nome); assert.ok(!/continue-on-error/.test(job.slice(job.indexOf('id: terzo'))), `${nome}: l'ultimo tentativo deve poter fallire`); }
  assert.match(pubblica, /if: failure\(\)[\s\S]*gh issue create/);
});
