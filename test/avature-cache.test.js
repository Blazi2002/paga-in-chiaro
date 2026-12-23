// Deloitte (23/12): 426 pagine a notte. Quelle già lette da meno di 5 giorni si prendono dalla cache.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avature } from '../scripts/fonti.mjs';

test('Avature: le pagine lette da poco non si riaprono, le altre sì', async () => {
  const vero = globalThis.fetch; const aperte = []; const giorno = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
  const voce = (n) => `<article class="article article--result"><a class="link" href="https://prova.avature.example/careers/JobDetail/P/${n}">Posto ${n}</a></article>`;
  globalThis.fetch = async (u) => { const x = String(u.url || u); if (/robots\.txt/.test(x)) return new Response('User-agent: *\nAllow: /'); if (/SearchJobs/.test(x)) return new Response(/jobOffset=0/.test(x) ? voce(1) + voce(2) : ''); aperte.push(x); return new Response('<div>Location\nMilano\nLa retribuzione prevista è di EUR 30.000 lordi annui.</div>'); };
  try {
    const g = (n) => ({ fonte: 'avature', titolo: `Vecchio ${n}`, url: `https://prova.avature.example/careers/JobDetail/P/${n}` });
    const cache = new Map([[g(1).url, { grezzo: g(1), letto: giorno(1), visto: giorno(1) }], [g(2).url, { grezzo: g(2), letto: giorno(6), visto: giorno(1) }]]);
    const l = await avature({ nome: 'X', url: 'https://prova.avature.example/careers', elencoPagine: 'SearchJobs' }, { cache });
    assert.equal(l.length, 2); assert.equal(l[0].titolo, 'Vecchio 1'); assert.equal(l[1].titolo, 'Posto 2');
    assert.equal(aperte.length, 1); assert.match(aperte[0], /\/2$/);
    assert.equal(cache.get(g(1).url).visto, giorno(0)); assert.equal(cache.get(g(2).url).letto, giorno(0));
  } finally { globalThis.fetch = vero; }
});
