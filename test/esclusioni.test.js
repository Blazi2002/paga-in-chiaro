import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { esclusoDa, applicaEsclusioni, voceValida } from '../src/esclusioni.js';

const annunci = [
  { id: 'a1', azienda: 'Rossi Srl', titolo: 'Magazziniere', url: 'https://rossi.example/lavora/1' },
  { id: 'a2', azienda: 'Randstad', tramite: 'Randstad', cliente: 'Rossi S.r.l.', titolo: 'Operaio', url: 'https://randstad.example/2' },
  { id: 'a3', azienda: 'Bianchi Spa', titolo: 'Contabile', url: 'https://bianchi.example/annuncio/3?utm=x' },
  { id: 'a4', azienda: 'Verdi', titolo: 'Barista', url: 'https://verdi.example/4' },
];

test('esclusioni: azienda ovunque compaia (datore, cliente di agenzia), annuncio per id o indirizzo', () => {
  const escl = [
    { tipo: 'azienda', azienda: 'Rossi Srl', motivo: 'richiesta dell\'azienda', data: '2026-12-21' },
    { tipo: 'azienda', azienda: 'Rossi S.r.l.', motivo: 'stessa azienda, altra grafia', data: '2026-12-21' },
    { tipo: 'annuncio', url: 'https://bianchi.example/annuncio/3/', motivo: 'annuncio chiuso', data: '2026-12-21' },
    { tipo: 'annuncio', id: 'zz', motivo: 'id che non c\'è', data: '2026-12-21' },
  ];
  const { tenuti, tolti } = applicaEsclusioni(annunci, escl);
  assert.deepEqual(tenuti.map((a) => a.id), ['a4']);
  assert.deepEqual(tolti.map((t) => t.id), ['a1', 'a2', 'a3']);
  assert.equal(tolti[2].motivo, 'annuncio chiuso');
  // un'agenzia intera si esclude con il suo nome
  assert.ok(esclusoDa(annunci[1], [{ tipo: 'azienda', azienda: 'randstad', motivo: 'm', data: '2026-12-21' }]));
  // nessuna esclusione: nessun annuncio tolto, e il nome simile non basta
  assert.equal(applicaEsclusioni(annunci, []).tenuti.length, 4);
  assert.equal(esclusoDa(annunci[3], [{ tipo: 'azienda', azienda: 'Verdi Group', motivo: 'm', data: '2026-12-21' }]), null);
});

test('esclusioni: le voci senza motivo, data o bersaglio non si scrivono; il file del progetto è valido', () => {
  assert.equal(voceValida({ tipo: 'azienda', azienda: 'X', motivo: 'richiesta', data: '2026-12-21' }), null);
  assert.match(voceValida({ tipo: 'azienda', azienda: 'X', data: '2026-12-21' }), /motivo/);
  assert.match(voceValida({ tipo: 'annuncio', motivo: 'm', data: '2026-12-21' }), /id/);
  assert.match(voceValida({ tipo: 'azienda', azienda: 'X', motivo: 'm', data: '21/12/2026' }), /data/);
  assert.match(voceValida({ tipo: 'fonte', motivo: 'm', data: '2026-12-21' }), /tipo/);
  const file = JSON.parse(readFileSync('sources/esclusioni.json', 'utf8'));
  for (const e of file.esclusioni) assert.equal(voceValida(e), null, JSON.stringify(e));
});

test('esclusioni: il giro notturno e la ripubblicazione le applicano', () => {
  assert.match(readFileSync('scripts/ingest.mjs', 'utf8'), /applicaEsclusioni\(annunci/);
  assert.match(readFileSync('scripts/ripubblica.mjs', 'utf8'), /esclusoDa\(a, ESCLUSIONI\)/);
});
