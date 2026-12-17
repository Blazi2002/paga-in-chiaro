import { test } from 'node:test';
import assert from 'node:assert/strict';
import { regoleRobots, consentito, richiesta, BLOCCHI, UA } from '../scripts/rete.mjs';

test('robots.txt: gruppo *, Allow più lungo vince, wildcard', () => {
  const r = regoleRobots('User-agent: Googlebot\nDisallow: /\n\nUser-agent: *\nDisallow: /search\nDisallow: /*?q=\nAllow: /search/jobs\n');
  assert.equal(consentito(r, 'https://x.it/careers/123'), true);
  assert.equal(consentito(r, 'https://x.it/search?x=1'), false);
  assert.equal(consentito(r, 'https://x.it/search/jobs/1'), true);
  assert.equal(consentito(r, 'https://x.it/lavora?q=ciao'), false);
});

test('robots.txt: un gruppo dedicato a noi prevale su *', () => {
  const r = regoleRobots('User-agent: *\nDisallow: /\n\nUser-agent: PagaInChiaroBot\nAllow: /\n');
  assert.equal(consentito(r, 'https://x.it/a'), true);
  assert.equal(consentito(regoleRobots('User-agent: *\nDisallow: /\n'), 'https://x.it/a'), false);
});

test('una richiesta al secondo per dominio, UA dichiarato, 429 = bloccata', async () => {
  process.env.RETE_INTERVALLO_MS = '1000';
  const vecchio = globalThis.fetch;
  const tempi = [];
  let ua = '';
  globalThis.fetch = async (u, o) => {
    if (String(u).endsWith('robots.txt')) return new Response('', { status: 404 });
    tempi.push(Date.now());
    ua = o.headers['User-Agent'];
    return new Response(String(u).includes('troppo') ? 'no' : 'ok', { status: String(u).includes('troppo') ? 429 : 200 });
  };
  try {
    await Promise.all([1, 2, 3].map((n) => richiesta(`https://lento.example/p${n}`)));
    assert.ok(tempi[1] - tempi[0] >= 950 && tempi[2] - tempi[1] >= 950, String(tempi.map((t) => t - tempi[0])));
    assert.equal(ua, UA);
    assert.match(UA, /^PagaInChiaroBot\/1\.0 \(\+https:\/\/blazi2002\.github\.io\/paga-in-chiaro\/; contatto: /);
    await assert.rejects(richiesta('https://chiuso.example/troppo'), (e) => e.bloccata);
    assert.ok(BLOCCHI.has('chiuso.example'));
    const prima = tempi.length;
    await assert.rejects(richiesta('https://chiuso.example/altro'), (e) => e.bloccata);
    assert.equal(tempi.length, prima); // non riproviamo un dominio che ci ha bloccato
  } finally {
    globalThis.fetch = vecchio;
  }
});

test('mai chiavi nei messaggi e nei file', async () => {
  const { senzaSegreti } = await import('../scripts/rete.mjs');
  const s = senzaSegreti('https://api.adzuna.com/v1/api/jobs/it/search/1?app_id=abc123&app_key=SEGRETO&where=Roma e https://it.jooble.org/api/CHIAVE');
  assert.ok(!/abc123|SEGRETO|CHIAVE/.test(s), s);
  assert.ok(s.includes('where=Roma'));
});
