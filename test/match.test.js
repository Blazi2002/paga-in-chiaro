import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { preparaIndice, leggiProfilo, calcolaMatch, anniDiEsperienza, cittaDelCv, righeDiRuolo } from '../src/match.js';

const cv = (n) => readFileSync(new URL(`./cv/${n}.txt`, import.meta.url), 'utf8');
const job = (id, titolo, area, comp = [], extra = {}) => ({ id, titolo, area, comp, citta: 'Milano', regione: 'Lombardia', ...extra });
const ANNUNCI = [
  job('1', 'Junior Data Analyst', 'Tech e IT', ['sql', 'python', 'powerbi', 'inglese']),
  job('2', 'Addetto/a vendita', 'Negozi e supermercati', ['cassa']),
  job('3', 'Magazziniere carrellista', 'Logistica e magazzino', ['muletto', 'picking', 'patente-b']),
  job('4', 'Impiegata amministrativa contabile', 'Finanza e amministrazione', ['contabilita', 'fatturazione', 'gestionali']),
  job('5', 'Infermiere di reparto', 'Sanità e assistenza', ['infermieristica', 'bls']),
  job('6', 'Senior Data Engineer', 'Tech e IT', ['python', 'sql', 'aws', 'docker', 'kubernetes'], { anniMin: 6, livello: 'senior' }),
];
const migliore = (nome, ruolo = '') => {
  const ann = ANNUNCI.map((a) => ({ ...a }));
  const indice = preparaIndice(ann);
  calcolaMatch(ann, leggiProfilo(cv(nome), { ruolo, cittaNote: ['Milano', 'Torino', 'Napoli', 'Bologna'] }), indice);
  return ann.sort((x, y) => y._match.p - x._match.p);
};

test('ogni CV trova per primo il lavoro giusto, con un punteggio alto', () => {
  for (const [nome, id] of [['dev', '1'], ['magazzino', '3'], ['contabile', '4'], ['infermiere', '5']]) {
    const [primo, secondo] = migliore(nome);
    assert.equal(primo.id, id, nome);
    assert.ok(primo._match.p >= 70, `${nome}: ${primo._match.p}`);
    assert.ok(primo._match.p - secondo._match.p >= 15, `${nome}: distacco ${primo._match.p} vs ${secondo._match.p}`);
  }
});

test('lavori di un altro mestiere restano bassi', () => {
  const ann = migliore('dev');
  assert.ok(ann.find((a) => a.id === '2')._match.p < 40, 'addetto vendita per una data analyst');
  assert.ok(ann.find((a) => a.id === '5')._match.p < 30, 'infermiere per una data analyst');
});

test('il perché elenca competenze presenti e mancanti', () => {
  const m = migliore('dev').find((a) => a.id === '6')._match;
  assert.deepEqual(m.hai.sort(), ['python', 'sql']);
  assert.ok(m.mancano.includes('kubernetes'));
});

test('anni di esperienza, città e ruoli letti dal CV', () => {
  assert.equal(Math.round(anniDiEsperienza(cv('magazzino'), new Date('2026-12-17'))), 9);
  assert.equal(cittaDelCv(cv('dev'), ['Torino', 'Milano']), 'Milano');
  assert.ok(righeDiRuolo(cv('infermiere')).some((r) => /Infermiere di reparto/.test(r)));
  assert.equal(anniDiEsperienza('Laurea 2014 - 2019, nessuna esperienza'), null);
});
