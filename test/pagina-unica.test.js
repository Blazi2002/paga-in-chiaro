// Più annunci in una pagina sola (23/12: Banca Profilo, Mater Olbia, Technital)
import test from 'node:test';
import assert from 'node:assert/strict';
import { annunciInPagina } from '../scripts/fonti.mjs';
import { normalizza } from '../src/normalizza.js';

const az = { nome: 'Prova', pagina: 'https://www.prova.it/lavora-con-noi/', inizio: '<div (?:id="(?<ancora>[^"]+)" )?class="voce">(?<titolo>[^<]+)</div>', fine: '<footer', luogoPredefinito: 'Olbia, Italia' };
const pagina = '<div id="paghe-&#038;-hr" class="voce">Paghe &amp; HR</div><!-- <p>RAL 99.000 euro</p> --><form>RAL 1.000 euro</form><p>Cerchiamo una persona per le paghe. RAL compresa tra 28.000 € e 32.000 €.</p>'
  + '<div class="voce">Fisico medico</div><p>Contratto a tempo indeterminato.</p><div class="voce">Candidatura spontanea</div><p>Scrivici</p><footer>RAL 70.000 euro</footer>';

test('ogni annuncio prende solo il suo pezzo di pagina, senza commenti, moduli e piè di pagina', () => {
  const l = annunciInPagina(pagina, az);
  assert.deepEqual(l.map((x) => x.titolo), ['Paghe & HR', 'Fisico medico']);
  assert.ok(!/99\.000|1\.000|70\.000/.test(l.map((x) => x.testo).join(' ')));
  const a = normalizza(l[0]); assert.deepEqual([a.annuncio?.ral?.da ?? a.ral?.da, a.annuncio?.ral?.a ?? a.ral?.a], [28000, 32000]);
  assert.match(normalizza(l[1]).scarto, /senza RAL/);
});
test('il link porta al punto della pagina: segnalibro se c\'è, altrimenti il testo; senza punto resta un link generico', () => {
  const [a, b] = annunciInPagina(pagina, az);
  assert.equal(a.url, 'https://www.prova.it/lavora-con-noi/#paghe-%26-hr');
  assert.equal(b.url, 'https://www.prova.it/lavora-con-noi/#:~:text=Fisico%20medico');
  assert.match(normalizza({ ...a, punto: undefined }).scarto, /link generico/);
});
test('luogo e codice dal campo dell\'annuncio; una pagina cambiata è un errore, non "zero annunci"', () => {
  const [x] = annunciInPagina('<h2><span>BIM</span></h2><b class="l">Benevento (Italy)</b><b class="c">B-3</b><p>RAL 30.000 euro</p>', { ...az, inizio: '<h2><span>([^<]*)</span>', luogoHtml: 'class="l">([^<]*)<', codiceHtml: 'class="c">([^<]*)<' });
  assert.deepEqual([x.luogo, x.url.split('#')[1]], ['Benevento (Italy)', ':~:text=B%2D3']);
  assert.throws(() => annunciInPagina('<html>nuovo sito</html>', az), /pagina cambiata/);
});
