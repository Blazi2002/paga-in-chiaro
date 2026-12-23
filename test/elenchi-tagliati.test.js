// Elenchi letti a metà senza accorgersene (23/12): Teamtailor a 100, InRecruiting a 15, Deloitte a 20, McDonald's 10 su 351, JYSK 40 su 160
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { elenchiTagliati } from '../scripts/controlli.mjs';
process.env.RETE_INTERVALLO_MS = '0'; process.env.ROBOTS_RIPROVA_MS = '0'; process.env.AGENZIE_PAUSA_MS = '0';

test('un numero da prima pagina è sospetto finché non è verificato sul sito', () => {
  const f = [['Cigierre', 'teamtailor', 100], ['Maggioli', 'inrecruiting', 15], ['Deloitte', 'avature', 20], ["McDonald's Italia", 'diretto', 10], ['Nozomi', 'greenhouse', 25], ['Banco BPM', 'inrecruiting', 10], ['Enel', 'avature', 7], ['Vuota', 'diretto', 0]].map(([nome, ats, letti]) => ({ nome, ats, letti }));
  assert.deepEqual(elenchiTagliati(f, [{ nome: 'Banco BPM', letti: 10 }]).map((x) => x.nome), ['Cigierre', 'Maggioli', 'Deloitte', "McDonald's Italia"]);
  assert.equal(elenchiTagliati([{ nome: 'Banco BPM', ats: 'inrecruiting', letti: 20 }], [{ nome: 'Banco BPM', letti: 10 }]).length, 1);
  // il lettore che si ferma per un suo limite lo dice sempre, qualunque sia il numero
  assert.deepEqual(elenchiTagliati([{ nome: 'X', ats: 'greenhouse', letti: 37, tagliato: 'letti i primi 37 annunci su 90' }]), [{ nome: 'X', letti: 37, certo: true, motivo: 'letti i primi 37 annunci su 90' }]);
});

test('un lettore che si ferma al massimo di pagine lo segna', async () => {
  const { LETTORI, TAGLI } = await import('../scripts/fonti.mjs'); const vero = globalThis.fetch; let n = 0;
  globalThis.fetch = async (u) => { if (/robots/.test(u)) return new Response('', { status: 404 }); if (/pagina/.test(u)) { n++; return new Response(`<a href="/job/${n}">x</a>`); } return new Response('<html></html>'); };
  try {
    await LETTORI.sitemap({ nome: 'Corta', fonte: 'diretto', paginaElenco: 'https://corta.example/pagina/{n}', pagineMax: 2, filtro: '/job/' }, { cache: new Map() });
    assert.match(TAGLI.get('Corta'), /lette 2 pagine dell'elenco, il massimo impostato/);
  } finally { globalThis.fetch = vero; }
});

test('McDonald’s e JYSK si leggono a pagine, fino in fondo', () => {
  const a = JSON.parse(readFileSync('sources/agenzie.json', 'utf8')).agenzie; const c = (n) => a.find((x) => x.nome === n);
  assert.match(c("McDonald's Italia").paginaElenco, /\/jobs\/page\/\{n\}/); assert.ok(c("McDonald's Italia").pagineMax >= 60); assert.match(c('JYSK').paginaElenco, /page=\{n\}/);
});
