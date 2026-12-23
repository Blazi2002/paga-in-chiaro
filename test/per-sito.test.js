import { test } from 'node:test';
import assert from 'node:assert/strict';
import { perSito } from '../scripts/per-sito.mjs';
const aspetta = (ms) => new Promise((r) => setTimeout(r, ms));
test('controllo dei link: una fila per sito, tutte insieme, mai due richieste insieme sullo stesso sito', async () => {
  const voci = [...Array.from({ length: 10 }, (_, i) => `https://grande.example/${i}`), ...Array.from({ length: 20 }, (_, i) => `https://s${i}.example/a`)];
  const inCorso = new Map(); let doppie = 0; const visti = []; const t0 = Date.now();
  const x = await perSito(voci, (u) => u, async (u) => { const h = new URL(u).host; inCorso.set(h, (inCorso.get(h) || 0) + 1); if (inCorso.get(h) > 1) doppie++; await aspetta(20); inCorso.set(h, inCorso.get(h) - 1); visti.push(u); });
  assert.equal(doppie, 0); assert.equal(visti.length, 30); assert.deepEqual([x.siti, x.filaPiuLunga, x.fatti], [21, 10, 30]);
  assert.ok(Date.now() - t0 < 420, 'dura quanto la fila più lunga, non quanto la somma');
});
test('controllo dei link: finito il tempo le voci passano lo stesso, segnate fuori tempo; un indirizzo rotto non ferma niente', async () => {
  const fuori = []; const x = await perSito(['https://a.example/1', 'non-un-indirizzo'], (u) => u, async (u, intempo) => { if (!intempo) fuori.push(u); }, { fine: Date.now() - 1 });
  assert.equal(fuori.length, 2); assert.equal(x.fatti, 0); assert.deepEqual(await perSito([], (u) => u, () => {}), { fatti: 0, siti: 0, filaPiuLunga: 0 });
});
