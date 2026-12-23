import { test } from 'node:test';
import assert from 'node:assert/strict';
import { regoleRobots, consentito, richiesta, BLOCCHI, UA, RALLENTATI, intervalloDi, attesaRetryAfter } from '../scripts/rete.mjs';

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

test('una richiesta al secondo per dominio, UA dichiarato, 403 = bloccata subito', async () => {
  process.env.RETE_INTERVALLO_MS = '1000';
  const vecchio = globalThis.fetch;
  const tempi = [];
  let ua = '';
  globalThis.fetch = async (u, o) => {
    if (String(u).endsWith('robots.txt')) return new Response('', { status: 404 });
    tempi.push(Date.now());
    ua = o.headers['User-Agent'];
    return new Response(String(u).includes('troppo') ? 'no' : 'ok', { status: String(u).includes('troppo') ? 403 : 200 });
  };
  try {
    await Promise.all([1, 2, 3].map((n) => richiesta(`https://lento.example/p${n}`)));
    assert.ok(tempi[1] - tempi[0] >= 950 && tempi[2] - tempi[1] >= 950, String(tempi.map((t) => t - tempi[0])));
    assert.equal(ua, UA);
    assert.match(UA, /^PagaInChiaroBot\/1\.0 \(\+https:\/\/pagainchiaro\.it\/; contatto: /);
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

test('429: si rispetta Retry-After, si dimezza il ritmo, la fonte non si riprova nel giro; al secondo 429 il dominio si ferma (non è "bloccata")', async () => {
  const vecchio = globalThis.fetch;
  const tempi = [];
  globalThis.fetch = async (u) => {
    if (String(u).endsWith('robots.txt')) return new Response('', { status: 404 });
    tempi.push([String(u), Date.now()]);
    return String(u).includes('troppe')
      ? new Response('slow down', { status: 429, headers: { 'Retry-After': '2' } })
      : new Response('ok', { status: 200 });
  };
  try {
    await assert.rejects(richiesta('https://piano.example/troppe1'), (e) => e.rallentata && !e.bloccata && e.attesaMs === 2000);
    assert.ok(!BLOCCHI.has('piano.example'));
    assert.equal(RALLENTATI.get('piano.example'), 1);
    assert.equal(intervalloDi('piano.example'), 2000); // ritmo dimezzato
    const t429 = tempi.at(-1)[1];
    await richiesta('https://piano.example/altra-fonte'); // un'altra fonte sullo stesso dominio aspetta Retry-After
    assert.ok(tempi.at(-1)[1] - t429 >= 1950, String(tempi.at(-1)[1] - t429));
    await assert.rejects(richiesta('https://piano.example/troppe2'), (e) => e.rallentata);
    const n = tempi.length;
    await assert.rejects(richiesta('https://piano.example/qualunque'), (e) => e.rallentata);
    assert.equal(tempi.length, n); // dopo due 429 il dominio si ferma fino al giro dopo, senza chiedere
  } finally {
    globalThis.fetch = vecchio;
  }
  assert.equal(attesaRetryAfter('120'), 120000);
  assert.equal(attesaRetryAfter(undefined), 60000);
  assert.equal(attesaRetryAfter(new Date(Date.UTC(2026, 11, 18, 12, 0, 30)).toUTCString(), Date.UTC(2026, 11, 18, 12, 0, 0)), 30000);
});

test('errore di rete: il riepilogo dice la causa, non solo "fetch failed" (20/12, Ferrero/Tetra Pak/Moncler)', async () => {
  const { dettaglioErrore } = await import('../scripts/rete.mjs');
  const e = new TypeError('fetch failed', { cause: Object.assign(new Error('Connect Timeout Error (www.ferrero.com:443)'), { code: 'UND_ERR_CONNECT_TIMEOUT' }) });
  assert.equal(dettaglioErrore(e), 'fetch failed — UND_ERR_CONNECT_TIMEOUT: Connect Timeout Error (www.ferrero.com:443)');
  assert.equal(dettaglioErrore(new Error('HTTP 500')), 'HTTP 500');
});

test('Crawl-delay del robots.txt: vale quello del nostro gruppo o di *, in millisecondi (BIP chiede 5 secondi)', async () => {
  const { pausaRobots } = await import('../scripts/rete.mjs');
  assert.equal(pausaRobots('User-agent: *\nCrawl-delay: 5\nDisallow: /admin'), 5000);
  assert.equal(pausaRobots('User-agent: bingbot\nCrawl-delay: 30\n\nUser-agent: *\nDisallow: /x'), 0); // la pausa di un altro bot non è la nostra
  assert.equal(pausaRobots('User-agent: *\nCrawl-delay: 2\n\nUser-agent: PagaInChiaroBot\nCrawl-delay: 10'), 10000);
  assert.equal(pausaRobots('User-agent: *\nDisallow:'), 0);
  assert.equal(pausaRobots('User-agent: *\nCrawl-delay: abc'), 0);
});

test('Crawl-delay: la pausa vale davvero tra due richieste allo stesso dominio, e non accorcia mai il ritmo di base', async () => {
  const { impostaIntervallo, intervalloDi } = await import('../scripts/rete.mjs');
  impostaIntervallo('bip.example', 5000);
  assert.equal(intervalloDi('bip.example'), 5000);
  impostaIntervallo('altro.example', 1);
  assert.ok(intervalloDi('altro.example') >= intervalloDi('mai-visto.example'));
});

test('robots.txt che risponde 429: per questo giro non si legge niente da quel sito', async () => {
  const { createServer } = await import('node:http');
  const { robotsConsente } = await import('../scripts/rete.mjs');
  const srv = createServer((q, r) => { r.writeHead(429); r.end(); }).listen(0);
  await new Promise((ok) => srv.once('listening', ok));
  try { assert.equal(await robotsConsente(`http://127.0.0.1:${srv.address().port}/lavoro/1`), false); } finally { srv.close(); }
});

test('pagina vuota con codice 202 o verifica AWS: blocco subito, nessuna altra richiesta (nCore, 23/12)', async () => {
  process.env.RETE_INTERVALLO_MS = '0'; const vecchio = globalThis.fetch; let n = 0;
  globalThis.fetch = async (u) => {
    if (String(u).endsWith('robots.txt')) return new Response('', { status: 404 });
    n++; if (String(u).includes('waf')) return new Response('verifica', { status: 405, headers: { 'x-amzn-waf-action': 'captcha' } });
    return new Response(String(u).includes('piena') ? '{"ok":1}' : '', { status: 202 });
  };
  try {
    assert.equal((await richiesta('https://piena.example/piena')).status, 202);
    await assert.rejects(() => richiesta('https://vuota.example/1'), /anti-bot/); await assert.rejects(() => richiesta('https://vuota.example/2'), /anti-bot/);
    await assert.rejects(() => richiesta('https://waf.example/waf'), /anti-bot/); assert.equal(n, 3);
    assert.ok(BLOCCHI.has('vuota.example'));
  } finally { globalThis.fetch = vecchio; for (const h of ['vuota.example', 'waf.example']) BLOCCHI.delete(h); }
});

test('una piattaforma spenta in sources/regole.json non si apre mai', async () => {
  const vecchio = globalThis.fetch; let n = 0; globalThis.fetch = async () => { n++; return new Response('ok'); };
  try { await assert.rejects(() => richiesta('https://app.ncoreplat.com/sitemap.xml'), /nCore/); assert.equal(n, 0); } finally { globalThis.fetch = vecchio; }
});
