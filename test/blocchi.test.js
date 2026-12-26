// "94 richieste dopo lo stop non devono più succedere" (Christian, 23/12/2026, 21:23): al primo segno di blocco non parte più niente
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
process.env.RETE_INTERVALLO_MS = '1'; process.env.ROBOTS_RIPROVA_MS = '1';
const { richiesta, leggiTesto, BLOCCHI, PIATTAFORME_FERME, RALLENTATI, dominioBase, caricaFermi, ricordaFermo, sembraProtezione } = await import('../scripts/rete.mjs');
const { LETTORI } = await import('../scripts/fonti.mjs');

const SEGNI = {
  '403': () => new Response('no', { status: 403 }),
  '202 vuoto (nCore)': () => new Response('', { status: 202 }),
  'AWS WAF': () => new Response('<html>ok</html>', { status: 200, headers: { 'x-amzn-waf-action': 'challenge' } }),
  'Cloudflare 503': () => new Response('<title>Just a moment...</title>', { status: 503, headers: { 'content-type': 'text/html' } }),
  'Cloudflare intestazione': () => new Response('x', { status: 200, headers: { 'cf-mitigated': 'challenge' } }),
  'CAPTCHA con codice 200 (Allibo, 24/12)': () => new Response(`<h1>HR Recruiter</h1><p>abbiamo la necessità di verificare che Tu non sia un robot: <b>Digita i caratteri</b></p>${'<p>Informativa privacy</p>'.repeat(900)}`, { status: 200, headers: { 'content-type': 'text/html' } }),
  'DataDome 200': () => new Response('<script src="https://geo.captcha-delivery.com/captcha/"></script>', { status: 200, headers: { 'content-type': 'text/html' } }),
};
const conRete = async (rispondi, fn) => { const vecchio = globalThis.fetch; let n = 0; globalThis.fetch = async (u) => { if (String(u).endsWith('/robots.txt')) return new Response('', { status: 404 }); n++; return rispondi(String(u), n); }; try { await fn(() => n); } finally { globalThis.fetch = vecchio; } };

test('blocco alla settima pagina: nessuna richiesta dopo, né in fila né di seguito, per ogni segno di blocco', async () => {
  let k = 0;
  for (const [nome, segno] of Object.entries(SEGNI)) for (const insieme of [true, false]) {
    const host = `b${k++}.sito${k}.example`;
    await conRete((u, n) => (n === 7 ? segno() : new Response('<h1>annuncio</h1>', { headers: { 'content-type': 'text/html' } })), async (quante) => {
      const pagine = Array.from({ length: 100 }, (_, i) => `https://${host}/job/${i}`); const leggi = (u) => leggiTesto(u, { tentativi: 2 }).catch((e) => e);
      if (insieme) await Promise.all(pagine.map(leggi)); else for (const u of pagine) await leggi(u);
      assert.equal(quante(), 7, `${nome}, ${insieme ? 'tutte insieme' : 'una alla volta'}: ${quante()} richieste`); assert.ok(BLOCCHI.has(host));
    });
  }
});
test('ogni lettore, bloccato alla prima richiesta, non ne fa altre sullo stesso indirizzo', async () => {
  const az = JSON.parse(readFileSync('sources/aziende.json', 'utf8')).aziende; const ag = JSON.parse(readFileSync('sources/agenzie.json', 'utf8')); let provati = 0;
  for (const [ats, leggi] of Object.entries(LETTORI)) {
    const una = az.find((a) => a.ats === ats) || Object.values(ag).flat().find?.((a) => a?.sitemaps && ats === 'sitemap'); if (!una) continue;
    const per = new Map(); BLOCCHI.clear(); PIATTAFORME_FERME.clear();
    await conRete((u) => { const h = new URL(u).host; per.set(h, (per.get(h) || 0) + 1); return new Response('', { status: 202 }); }, async () => { try { await leggi(una, { cache: new Map() }); } catch { /* è quello che deve succedere */ } });
    // le letture con POST (API) non passano dal 202 vuoto: lì vale il 403
    if ([...per.values()].some((n) => n > 1)) { per.clear(); BLOCCHI.clear(); await conRete((u) => { const h = new URL(u).host; per.set(h, (per.get(h) || 0) + 1); return new Response('', { status: 403 }); }, async () => { try { await leggi(una, { cache: new Map() }); } catch { /* idem */ } }); }
    for (const [h, n] of per) assert.equal(n, 1, `${ats}: ${n} richieste a ${h} dopo il blocco`); provati++;
  }
  assert.ok(provati >= 12, `lettori provati: ${provati}`); BLOCCHI.clear(); PIATTAFORME_FERME.clear();
});
test('un blocco su un indirizzo ferma tutto il dominio base per quel giro, e solo quella fonte risulta "bloccata" (Christian, 23/12, 22:54)', async () => {
  for (const stato of [202, 403]) await conRete(() => new Response('', { status: stato }), async (quante) => {
    const errori = []; for (const a of ['uno', 'due', 'tre', 'quattro']) errori.push(await richiesta(`https://${a}.p${stato}.example/x`).catch((e) => e));
    assert.equal(quante(), 1); assert.ok(errori[0].bloccata); assert.ok(errori.slice(1).every((e) => e.ferma && !e.bloccata));
  });
  assert.equal(dominioBase('jobs.azienda.co.uk'), 'azienda.co.uk'); assert.equal(dominioBase('careers.ey.com'), 'ey.com'); PIATTAFORME_FERME.clear();
});
test('cinque risposte negative di fila: ci si ferma, ma la fonte non diventa "bloccata"; un annuncio sparito (404) non conta', async () => {
  await conRete(() => new Response('', { status: 500 }), async (quante) => { let ultimo; for (let i = 0; i < 30; i++) ultimo = await richiesta(`https://muto.example/${i}`, { tentativi: 0 }).catch((e) => e); assert.equal(quante(), 5); assert.ok(ultimo.ferma && !ultimo.bloccata); assert.ok(!BLOCCHI.has('muto.example')); });
  await conRete(() => new Response('', { status: 404 }), async (quante) => { for (let i = 0; i < 12; i++) await richiesta(`https://spariti.example/${i}`, { tentativi: 0 }); assert.equal(quante(), 12); });
});
test('robots.txt con verifica anti-bot: non si legge niente', async () => {
  const vecchio = globalThis.fetch; let n = 0; globalThis.fetch = async (u) => { if (String(u).endsWith('robots.txt')) return new Response('', { status: 202 }); n++; return new Response('x'); };
  try { await assert.rejects(richiesta('https://robotchiuso.example/a')); assert.equal(n, 0); } finally { globalThis.fetch = vecchio; }
});
test('i blocchi di oggi valgono anche per i programmi lanciati dopo, quelli di ieri no', () => {
  const f = join(mkdtempSync(join(tmpdir(), 'fermi-')), 'fermi.json'); ricordaFermo('gia.example', 'HTTP 403', f); BLOCCHI.delete('gia.example');
  assert.equal(caricaFermi(f), 1); assert.equal(BLOCCHI.get('gia.example'), 'HTTP 403'); BLOCCHI.delete('gia.example');
  writeFileSync(f, JSON.stringify({ data: '2026-01-01', host: { 'vecchio.example': 'x' } })); assert.equal(caricaFermi(f), 0); assert.ok(!BLOCCHI.has('vecchio.example'));
});
test('nessuno script legge siti altrui senza passare da rete.mjs', () => {
  // servizi nostri o API a chiave, mai pagine di terzi
  const AMMESSI = new Set(['scripts/rete.mjs', 'scripts/theirstack.mjs', 'scripts/passa-al-dominio.mjs', 'scripts/controlla-dominio.mjs', 'scripts/controlla-cloudflare.mjs', 'scripts/copia-cloudflare.mjs', 'scripts/minuti.mjs']);
  const gira = (d) => readdirSync(d).flatMap((x) => { const p = join(d, x); return statSync(p).isDirectory() ? gira(p) : [p]; });
  const fuori = gira('scripts').filter((p) => /\.(?:mjs|js|sh)$/.test(p) && !AMMESSI.has(p) && /\bfetch\(|\bcurl\s+-/.test(readFileSync(p, 'utf8').replace(/^\s*\/\/.*$/gm, ''))); assert.deepEqual(fuori, []);
});

test('un CAPTCHA in fondo a un modulo di candidatura non è un blocco; una pagina quasi vuota che lo chiede sì (24/12)', () => {
  const annuncio = `<h1>Contabile</h1>${'<p>Cerchiamo un contabile per la sede di Milano, RAL 30.000 euro.</p>'.repeat(60)}<label>Please verify you are not a robot</label>`;
  assert.equal(sembraProtezione(annuncio), false); assert.equal(sembraProtezione('<h1>Kineton</h1>Programmatore di robot industriali. Verificherai i robot in linea.'), false);
  assert.equal(sembraProtezione('<p>Please verify you are human</p>'), true); assert.equal(sembraProtezione(`<script>x="verificare che tu non sia un robot"</script>${annuncio}`), false);
});
