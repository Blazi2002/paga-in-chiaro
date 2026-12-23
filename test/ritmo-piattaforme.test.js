// Mai più di una richiesta al secondo per PIATTAFORMA, quante che siano le aziende (Christian, 23/12/2026, 22:54).
// L'orologio è finto: si prova il ritmo vero di un secondo senza aspettare i minuti.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
delete process.env.RETE_INTERVALLO_MS;
const { richiesta, BLOCCHI, PIATTAFORME_FERME, RALLENTATI, impostaRitmo, impostaIntervallo, intervalloFila, riassuntoRitmo } = await import('../scripts/rete.mjs');
const { filaDi, registraHost, PIATTAFORME } = await import('../scripts/piattaforme.mjs');
const { perSito } = await import('../scripts/per-sito.mjs');

let ora = Date.parse('2026-12-24T02:07:00Z'); // ogni prova parte un'ora dopo la precedente: le file ricordano l'ultima richiesta
async function simula(rispondi, fn) {
  ora += 3600000;
  const veroFetch = globalThis.fetch; const partite = []; let insieme = 0; let massimo = 0;
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: ora });
  globalThis.fetch = async (u) => { partite.push({ t: Date.now(), h: new URL(u).host, u: String(u) }); insieme++; massimo = Math.max(massimo, insieme); await new Promise((r) => setTimeout(r, 120)); insieme--; return String(u).endsWith('/robots.txt') && !rispondi.robots ? new Response('', { status: 404 }) : rispondi(String(u), partite.length); };
  try {
    let finito = false; const p = fn().then((x) => { finito = true; return x; }, (e) => { finito = true; throw e; });
    for (let i = 0; i < 400000 && !finito; i++) { await new Promise((r) => setImmediate(r)); mock.timers.tick(20); }
    assert.ok(finito, 'la simulazione non è finita'); return { esito: await p, partite, massimo };
  } finally { mock.timers.reset(); globalThis.fetch = veroFetch; }
}
const distanze = (l) => l.map((x) => x.t).sort((a, b) => a - b).map((t, i, a) => (i ? t - a[i - 1] : Infinity));
const pagina = () => new Response('<h1>annuncio</h1>', { headers: { 'content-type': 'text/html' } });

test('30 aziende sulla stessa piattaforma, 60 file insieme: mai più di una richiesta al secondo in totale, robots.txt compresi', async () => {
  registraHost('lavoro.dominioproprio.example', 'teamtailor'); registraHost('careers.altroproprio.example', 'teamtailor');
  const aziende = [...Array.from({ length: 28 }, (_, i) => `ritmo${i}.teamtailor.com`), 'lavoro.dominioproprio.example', 'careers.altroproprio.example'];
  const link = aziende.flatMap((h) => [1, 2, 3].map((n) => `https://${h}/jobs/${n}`));
  // il controllo dei link e le letture delle aziende, insieme
  const { partite, massimo } = await simula(pagina, () => Promise.all([perSito(link, (u) => u, (u) => richiesta(u)), ...aziende.map((h) => richiesta(`https://${h}/jobs.rss`))]));
  assert.equal(new Set(partite.map((x) => x.h)).size, 30); assert.equal(partite.length, 30 + 90 + 30);
  assert.equal(massimo, 1, 'mai due richieste insieme'); assert.ok(Math.min(...distanze(partite)) >= 1000, `distanza minima ${Math.min(...distanze(partite))} ms`);
  assert.ok(riassuntoRitmo().teamtailor.minimoMs >= 1000);
});
test('lo stesso per tutte le piattaforme condivise, e piattaforme diverse vanno in parallelo', async () => {
  const nomi = Object.entries(PIATTAFORME).filter(([p]) => p !== 'ncore'); // spenta a mano
  const { partite } = await simula(pagina, () => Promise.all(nomi.flatMap(([, basi]) => [1, 2, 3, 4, 5].map((i) => richiesta(`https://par${i}.${basi[i % basi.length]}/a`)))));
  for (const [p] of nomi) { const l = partite.filter((x) => filaDi(x.h) === p); assert.equal(l.length, 10, p); assert.ok(Math.min(...distanze(l)) >= 1000, p); }
  assert.ok(Math.max(...partite.map((x) => x.t)) - ora < 60000, 'le file sono indipendenti: in serie servirebbero più di 5 minuti');
});
test('un 429 su un indirizzo ferma tutta la piattaforma: nessun\'altra richiesta, né in fila né dopo', async () => {
  const { esito, partite } = await simula((u, n) => (n === 9 ? new Response('', { status: 429, headers: { 'retry-after': '1' } }) : pagina()), () => Promise.all(Array.from({ length: 30 }, (_, i) => richiesta(`https://lim${i}.recruitee.com/o/1`, { rispettaRobots: false }).catch((e) => e))));
  assert.equal(partite.length, 9); assert.equal(esito.filter((e) => e.rallentata).length, 1); assert.equal(esito.filter((e) => e.ferma).length, 21); assert.ok(PIATTAFORME_FERME.has('recruitee'));
  assert.equal(BLOCCHI.has('lim8.recruitee.com'), false, 'un 429 non segna la fonte come bloccata'); assert.match(riassuntoRitmo().recruitee.rallentamenti[0], /429/);
});
test('un blocco sul robots.txt o su un dominio proprio ferma la piattaforma che c\'è dietro', async () => {
  registraHost('lavoro.proprio2.example', 'breezy');
  const a = await simula(() => new Response('', { status: 403 }), async () => { const l = []; for (const h of ['lavoro.proprio2.example', 'uno.breezy.hr', 'due.breezy.hr']) l.push(await richiesta(`https://${h}/p/1`, { rispettaRobots: false }).catch((e) => e)); return l; });
  assert.equal(a.partite.length, 1); assert.ok(a.esito[0].bloccata && a.esito[1].ferma && a.esito[2].ferma);
  const r = Object.assign(() => new Response('', { status: 429 }), { robots: true });
  const b = await simula(r, async () => { const l = []; for (const i of [1, 2, 3]) l.push(await richiesta(`https://rob${i}.lever.co/x`).catch((e) => e)); return l; });
  assert.equal(b.partite.length, 1); assert.ok(b.esito.every((e) => e instanceof Error));
});
test('un rinvio dalla piattaforma al dominio dell\'azienda resta nella stessa fila; il Crawl-delay di un\'azienda non rallenta le altre', async () => {
  const { partite } = await simula((u) => (/teamtail/.test(u) ? new Response('', { status: 302, headers: { location: 'https://careers.rinviata.example/jobs/1' } }) : pagina()), () => richiesta('https://rinvio.teamtailor.com/jobs/1'));
  assert.equal(filaDi('careers.rinviata.example'), 'teamtailor'); assert.ok(Math.min(...distanze(partite)) >= 1000);
  impostaIntervallo('lenta.ashbyhq.com', 30000); assert.equal(intervalloFila('altra.ashbyhq.com'), 1000);
  impostaRitmo('apply.workable.com', 3000); assert.equal(intervalloFila('jobs.workable.com'), 3000);
});
test('ogni fonte e ogni annuncio di una piattaforma condivisa sta nella fila giusta, anche con un dominio proprio', () => {
  const { annunci } = JSON.parse(readFileSync('data/jobs.json', 'utf8')); const fuori = annunci.filter((a) => PIATTAFORME[a.fonte] && filaDi(new URL(a.url).host) !== a.fonte).map((a) => `${a.fonte}: ${new URL(a.url).host}`);
  assert.deepEqual([...new Set(fuori)], []);
  for (const h of ['lavoro.leroymerlin.it', 'x.teamtailor.com']) assert.equal(filaDi(h), 'teamtailor'); assert.equal(filaDi('careers.ey.com'), 'successfactors'); assert.equal(filaDi('www.jysk.it'), 'jysk.it');
  RALLENTATI.clear();
});
