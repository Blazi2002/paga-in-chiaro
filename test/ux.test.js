// Prima schermata, filtri e schede (Christian, 22/12/2026, 21:37)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
  const ordine = ['<h1>', 'id="contatore"', 'id="q"', 'id="f-dove"', 'id="f-min"', '>Cerca</button>', 'id="cv-vuoto"', 'id="f-settore"', 'id="filtri"', 'id="risultati"'].map(pos);
  assert.deepEqual(ordine, [...ordine].sort((a, b) => a - b));
  const filtri = html.slice(pos('id="filtri"'), pos('class="res-head"')); for (const id of ['f-tipo', 'f-modalita', 'f-benefit', 'f-protette', 'f-dirette', 'f-vecchi', 'azzera', 'mostra-annunci']) assert.ok(filtri.includes(`id="${id}"`), id);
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
  assert.ok(['nuova', PRIMA].includes(versioneScelta()));
  const nuovo = mkdtempSync(join(tmpdir(), 'nuovo-')); preparaSito(nuovo, 'nuova');
  assert.equal(readFileSync(join(nuovo, 'index.html'), 'utf8'), html); assert.ok(existsSync(join(nuovo, 'src/ricerca.js')));
  // il checkout di GitHub ha solo l'ultimo commit e i test non devono dipendere dalla rete: la prova completa si fa dove la versione c'è
  assert.match(VERSIONI[PRIMA], /^[0-9a-f]{40}$/); assert.throws(() => mettiPagina(nuovo, 'inventata'), /sconosciuta/);
  if (!haVersione(PRIMA)) { t.diagnostic('versione di prima non presente qui'); return; }
  const prima = mkdtempSync(join(tmpdir(), 'prima-')); preparaSito(prima, PRIMA);
  assert.ok(readFileSync(join(prima, 'index.html'), 'utf8').includes('id="f-regione"')); assert.ok(!existsSync(join(prima, 'src/ricerca.js')));
  assert.equal(readFileSync(join(prima, 'data/elenco.json'), 'utf8'), readFileSync(join(nuovo, 'data/elenco.json'), 'utf8'));
});
