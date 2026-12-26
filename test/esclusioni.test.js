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

test('chi è escluso non si apre mai: il controllo sta nella rete comune e nessun programma legge siti per conto suo (24/12)', async () => {
  const { nonEscluso } = await import('../scripts/rete.mjs'); const { readdirSync, statSync } = await import('node:fs'); const finto = (...t) => t.some((x) => /aziendafinta/.test(x)); // un nome inventato: quello vero non si scrive, nemmeno in codice
  for (const u of ['https://www.aziendafinta.it/', 'https://jobs.esempio.it/aziendafinta-spa/1', 'https://www.esempio.it/?q=aziendafinta']) assert.throws(() => nonEscluso(u, finto), (e) => e.esclusa === true && !/aziendafinta/.test(e.message));
  nonEscluso('https://www.leonardo.com/it/careers', finto); const rete = readFileSync('scripts/rete.mjs', 'utf8');
  for (const f of ['robotsConsente', 'richiesta']) assert.match(rete, new RegExp(`export async function ${f}\\([^)]*\\) \\{\\n  nonEscluso\\(url\\);`), `${f} controlla per prima cosa`);
  // chi può parlare con la rete senza passare di lì: solo servizi nostri, GitHub e archivi, mai siti di aziende
  const liberi = ['scripts/rete.mjs', 'scripts/theirstack.mjs', 'scripts/passa-al-dominio.mjs', 'scripts/cc-parquet.py', 'scripts/bilanci/indice-cc.py', 'scripts/minuti.mjs', 'scripts/controlla-dominio.mjs', 'scripts/controlla-cloudflare.mjs', 'scripts/copia-cloudflare.mjs', 'scripts/immagini/genera.py', 'scripts/prova-online.mjs', 'scripts/prova-grafici.mjs'];
  const g = readFileSync('scripts/prova-grafici.mjs', 'utf8'); assert.deepEqual([...g.matchAll(/https?:\/\/([\w.]+)/g)].map((m) => m[1]).filter((x) => x !== '127.0.0.1' && x !== 'x'), []); // apre solo il sito preparato sul computer che fa la prova
  const file = (d) => readdirSync(d).flatMap((x) => { const p = `${d}/${x}`; return statSync(p).isDirectory() ? file(p) : /\.(mjs|js|py|sh)$/.test(p) ? [p] : []; });
  for (const f of file('scripts')) if (!liberi.includes(f)) assert.doesNotMatch(readFileSync(f, 'utf8'), /[^.\w]fetch\(|urllib\.request|\brequests\.(?:get|post)|https?\.(?:get|request)\(|\bcurl -|\bwget |playwright|puppeteer/, `${f} legge la rete senza il controllo comune`);
});
