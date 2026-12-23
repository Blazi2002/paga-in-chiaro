// 23/12: 18 siti SuccessFactors non rispondevano al computer del giro. Si riprova una volta a fine letture; un rifiuto invece no.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sitoMuto } from '../scripts/crollo.mjs';
process.env.ROBOTS_RIPROVA_MS = '0'; process.env.RETE_INTERVALLO_MS = '0';

test('una connessione caduta si riprova, un rifiuto o un errore del sito no', () => {
  assert.ok(sitoMuto('fetch failed — UND_ERR_CONNECT_TIMEOUT: Connect Timeout Error (attempted address: jobs.ferrero.com:443)'));
  assert.ok(sitoMuto('sitemap non letto dopo 3 tentativi: fetch failed — UND_ERR_CONNECT_TIMEOUT'));
  for (const e of ['HTTP 404 su https://x', 'bloccata: x (HTTP 403)', 'robots.txt vieta https://x', 'fermata dopo 10 minuti', 'ENOTFOUND', undefined]) assert.equal(sitoMuto(e), false);
});

test('se robots.txt non risponde non si legge niente', async () => {
  const { richiesta, robotsConsente } = await import('../scripts/rete.mjs'); const vero = globalThis.fetch; const chieste = [];
  globalThis.fetch = async (u) => { chieste.push(String(u)); throw Object.assign(new TypeError('fetch failed'), { cause: { code: 'UND_ERR_CONNECT_TIMEOUT', message: 'Connect Timeout Error' } }); };
  try {
    assert.equal(await robotsConsente('https://muto.example/jobs'), false);
    await assert.rejects(richiesta('https://muto.example/jobs', { tentativi: 0 }), /robots\.txt non raggiungibile.*CONNECT_TIMEOUT/);
    assert.ok(chieste.every((u) => /robots\.txt$/.test(u))); assert.equal(chieste.length, 2);
  } finally { globalThis.fetch = vero; }
});
