import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sitemap, jobPostingDa } from '../scripts/fonti.mjs';
import { normalizza } from '../src/normalizza.js';

test('JSON-LD con commenti // (Umana)', () => {
  const html = '<script type="application/ld+json"> { "@type" : "JobPosting", "title" : "OPERAIO", "occupationalCategory" : "Produzione", //"employmentType" : "OPERAIO",\n "hiringOrganization" : { "sameAs" : "https://www.umana.it" } } </script>';
  assert.equal(jobPostingDa(html).title, 'OPERAIO');
});

test('agenzia da sitemap: nuovi letti, scaduti esclusi, cache riusata', async () => {
  process.env.AGENZIE_PAUSA_MS = '0';
  let pagineLette = 0;
  const pagina = (id, scade, euro) => `<script type="application/ld+json">{"@type":"JobPosting","title":"Addetto ${id}","description":"<p>Turni</p>","datePosted":"2026-12-16","validThrough":"${scade}","jobLocation":{"address":{"addressLocality":"Biella","addressRegion":"Piemonte","addressCountry":"IT"}},"baseSalary":{"currency":"EUR","value":{"unitText":"MONTH","value":${euro}}}}</script>`;
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.endsWith('robots.txt')) return { ok: false, status: 404, text: async () => '' };
    if (u.endsWith('sitemap-jobs.xml')) return { ok: true, status: 200, text: async () => '<urlset><url><loc>https://x.it/offerte-di-lavoro/a-1</loc><lastmod>2026-12-16</lastmod></url><url><loc>https://x.it/offerte-di-lavoro/b-2</loc><lastmod>2026-12-16</lastmod></url><url><loc>https://x.it/chi-siamo</loc></url></urlset>' };
    pagineLette++;
    if (u.endsWith('a-1')) return { ok: true, status: 200, text: async () => pagina(1, '2099-01-01', 1760) };
    return { ok: true, status: 200, text: async () => pagina(2, '2020-01-01', 1500) };
  };
  const cache = new Map();
  const az = { nome: 'Synergie', sitemaps: ['https://x.it/sitemap-jobs.xml'], filtro: '/offerte-di-lavoro/' };
  const lista = await sitemap(az, { cache });
  assert.equal(lista.length, 1);
  assert.equal(pagineLette, 2);
  const r = normalizza(lista[0]);
  assert.deepEqual([r.annuncio.citta, r.annuncio.ral.da, r.annuncio.ral.periodo], ['Biella', 1760, 'mese']);
  await sitemap(az, { cache });
  assert.equal(pagineLette, 2); // seconda notte: niente da rileggere
});

test('pagine agenzia: niente cifre dalle offerte simili, luogo e data dalla pagina', async () => {
  const { luogoDaHtml, pubblicatoDaTesto } = await import('../scripts/fonti.mjs');
  const { periodoPlausibile, normalizza } = await import('../src/normalizza.js');
  assert.equal(luogoDaHtml('<div class="post-1 job-offer-location-europa job-offer-location-italia job-offer-location-padova job-offer-location-veneto">'), 'padova, veneto, Italia');
  assert.equal(luogoDaHtml('<span class="offer-location"><i class="pin"></i> Capolona, Arezzo, Toscana</span>'), 'Capolona, Arezzo, Toscana, Italia');
  assert.equal(pubblicatoDaTesto('Padova Pubblicato il 03/09/25 € 45.000'), '2025-09-03');
  assert.equal(pubblicatoDaTesto('Pubblicato 3 mesi 1 settimana fa', new Date('2026-12-16T12:00:00Z')), '2026-09-10');
  assert.equal(periodoPlausibile({ da: 25000, a: 35000, periodo: 'mese' }).periodo, 'anno');
  assert.equal(periodoPlausibile({ da: 1600, a: 2000, periodo: 'mese' }).periodo, 'mese');
  assert.equal(periodoPlausibile({ da: 9, a: 10, periodo: 'ora' }).periodo, 'ora');
  assert.equal(normalizza({ fonte: 'agenzia', idEsterno: 'r', titolo: 'Cablatore', url: 'u', luogo: 'Imola', retribuzione: { da: 26000, a: 320000, periodo: 'anno' } }).scarto, 'cifra non plausibile');
  assert.equal(normalizza({ fonte: 'agenzia', idEsterno: 'p', titolo: 'Offerta prova Hunters', url: 'u', luogo: 'Milano', testo: 'RAL 30.000 €' }).scarto, 'annuncio di prova');
});

test('sitemap vuoto per una notte: restano gli annunci confermati di recente', async () => {
  const { sitemap } = await import('../scripts/fonti.mjs');
  const oggi = new Date().toISOString().slice(0, 10);
  const cache = new Map([
    ['https://ag.example/annuncio-lavoro/1', { visto: oggi, grezzo: { titolo: 'A' } }],
    ['https://ag.example/annuncio-lavoro/2', { visto: '2020-01-01', grezzo: { titolo: 'B' } }],
    ['https://altro.example/annuncio-lavoro/3', { visto: oggi, grezzo: { titolo: 'C' } }],
  ]);
  const vecchioFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('<urlset></urlset>', { status: 200 });
  try {
    const lista = await sitemap({ nome: 'Ag', sitemaps: ['https://ag.example/sitemap.xml'], filtro: '/annuncio-lavoro/' }, { cache });
    assert.deepEqual(lista.map((g) => g.titolo), ['A']);
  } finally {
    globalThis.fetch = vecchioFetch;
  }
});

test('pagine anti-bot: riconosciute e mai salvate come annunci', async () => {
  const { paginaDiProtezione, sitemap } = await import('../scripts/fonti.mjs');
  assert.ok(paginaDiProtezione('<html><head><script src="/_Incapsula_Resource?SWJIYLWA=1"></script><body></body></html>'));
  assert.ok(paginaDiProtezione('<!DOCTYPE html><html><head><script>(function(){ setTimeout(function(){ window.location.reload(); }, 5000); }())</script>'));
  assert.ok(!paginaDiProtezione('<html><body><h1>Magazziniere</h1>' + 'x'.repeat(3000) + '</body></html>'));
  const cache = new Map();
  const vecchioFetch = globalThis.fetch;
  globalThis.fetch = async (u) => String(u).endsWith('robots.txt') ? new Response('', { status: 404 }) : new Response(String(u).endsWith('.xml')
    ? '<urlset>' + [1, 2, 3, 4, 5].map((n) => `<url><loc>https://ag2.example/annuncio-lavoro/${n}</loc></url>`).join('') + '</urlset>'
    : '<html><head><script src="/_Incapsula_Resource?x=1"></script></head><body></body></html>', { status: 200 });
  process.env.AGENZIE_PAUSA_MS = '0';
  try {
    // la prima pagina di verifica ferma la fonte: niente annunci, niente cache, nessun nuovo tentativo
    await assert.rejects(sitemap({ nome: 'Ag2', sitemaps: ['https://ag2.example/sitemap.xml'], filtro: '/annuncio-lavoro/' }, { cache }), (e) => e.bloccata);
    assert.equal(cache.size, 0);
  } finally {
    globalThis.fetch = vecchioFetch;
    delete process.env.AGENZIE_PAUSA_MS;
  }
});

test('tetto agenzie: 25% del totale, prima chi dichiara il cliente, agenzie alternate', async () => {
  const { applicaTetto } = await import('../scripts/tetto.mjs');
  const dirette = Array.from({ length: 30 }, (_, i) => ({ id: 'd' + i, tramite: null }));
  const ag = [
    ...Array.from({ length: 20 }, (_, i) => ({ id: 'r' + i, tramite: 'Randstad', pubblicato: '2026-12-0' + (i % 9 + 1), ral: { da: 20000, a: 30000 } })),
    ...Array.from({ length: 20 }, (_, i) => ({ id: 'u' + i, tramite: 'Umana', pubblicato: '2026-12-01', ral: { da: 25000, a: 26000 }, contratto: 'Tempo indeterminato' })),
    { id: 'c1', tramite: 'Manpower', cliente: 'Ferrero', ral: { da: 20000, a: 40000 } },
  ];
  const lista = [...dirette, ...ag];
  const e = applicaTetto(lista, 0.25);
  const agenzie = lista.filter((a) => a.tramite);
  assert.equal(agenzie.length, 10); // 30 dirette -> al massimo 10 di agenzia (25% di 40)
  assert.ok(agenzie.some((a) => a.id === 'c1'));
  assert.deepEqual(e.perGruppo, [1, 0, 9, 0]); // poi quelli con fascia stretta e contratto
  assert.equal(applicaTetto([...dirette], 0.25).agenziePubblicate, 0);
});

test('agenzia e cliente dichiarato', async () => {
  const { normalizza } = await import('../src/normalizza.js');
  const r = normalizza({ fonte: 'agenzia', idEsterno: 'x', titolo: 'Operaio', azienda: 'Randstad', url: 'u', luogo: 'Alba', testo: 'Randstad, per conto di Ferrero S.p.A., ricerca operai. RAL 26.000 €' }).annuncio;
  assert.deepEqual([r.tramite, r.cliente], ['Randstad', 'Ferrero']);
  const d = normalizza({ fonte: 'greenhouse', idEsterno: 'y', titolo: 'Operaio', azienda: 'Brembo', url: 'u', luogo: 'Bergamo', testo: 'RAL 26.000 €' }).annuncio;
  assert.equal(d.tramite, null);
  const a = normalizza({ fonte: 'adzuna', idEsterno: 'z', titolo: 'Magazziniere', azienda: 'Gi Group SpA', url: 'u', luogo: 'Milano', testo: 'RAL 24.000 €' }).annuncio;
  assert.equal(a.tramite, 'Gi Group SpA');
});

test('cliente dichiarato: niente parole generiche, nomi puliti', async () => {
  const { clienteDichiarato } = await import('../src/normalizza.js');
  assert.equal(clienteDichiarato('Per conto di Società cliente operante nel settore', 'x', 'Umana'), null);
  assert.equal(clienteDichiarato('Per conto di Prestigioso cliente', 'x', 'Umana'), null);
  assert.equal(clienteDichiarato('Randstad, per conto di ESSELUNGA S.p.A., ricerca addetti', 'x', 'Randstad'), 'Esselunga');
  assert.equal(clienteDichiarato('Per conto di COOP ALLEANZA 3.0 Ricerca addetti', 'x', 'Umana'), 'Coop Alleanza 3.0');
});

test('tetto agenzie per settore: 25% dentro ogni settore', async () => {
  const { applicaTetto } = await import('../scripts/tetto.mjs');
  const mk = (n, area, tramite) => Array.from({ length: n }, (_, i) => ({ id: `${area}${tramite || 'd'}${i}`, area, tramite, ral: { da: 30000, a: 31000 }, contratto: 'x' }));
  const lista = [...mk(30, 'Tech e IT', null), ...mk(50, 'Tech e IT', 'Hays'), ...mk(3, 'Negozi e supermercati', null), ...mk(40, 'Negozi e supermercati', 'Randstad')];
  applicaTetto(lista, 0.25, 'settore');
  const n = (area, ag) => lista.filter((a) => a.area === area && Boolean(a.tramite) === ag).length;
  assert.equal(n('Tech e IT', true), 10);
  assert.equal(n('Negozi e supermercati', true), 1);
  assert.equal(n('Tech e IT', false), 30);
});

test('società di ricerca e selezione su un ATS: annuncio "tramite agenzia"', async () => {
  const { normalizza } = await import('../src/normalizza.js');
  const g = { fonte: 'teamtailor', agenzia: true, titolo: 'Progettista elettrico', azienda: 'Tailor&Fox', luogo: 'Milano', url: 'https://tailorfox.teamtailor.com/jobs/1-progettista', testo: 'Per importante azienda cliente cerchiamo un progettista. RAL 35.000 - 40.000 € lordi annui.' };
  const r = normalizza(g);
  assert.equal(r.annuncio.tramite, 'Tailor&Fox');
  assert.equal(normalizza({ ...g, agenzia: undefined }).annuncio.tramite, null);
});

test('tetto agenzie: 15% nei settori qualificati, 25% negli altri; prima chi dichiara il cliente o il suo settore', async () => {
  const { applicaTetto, gruppoAgenzia } = await import('../scripts/tetto.mjs');
  const { settoreClienteDichiarato } = await import('../src/normalizza.js');
  assert.equal(settoreClienteDichiarato('Per azienda cliente operante nel settore automotive, ricerchiamo un ingegnere.'), 'automotive');
  assert.equal(settoreClienteDichiarato('Ricerchiamo per importante cliente del settore metalmeccanico un operaio.'), 'metalmeccanico');
  assert.equal(settoreClienteDichiarato('Randstad ricerca un magazziniere.'), null);
  const mk = (area, n, extra = {}) => Array.from({ length: n }, (_, i) => ({ area, tramite: extra.tramite ?? null, pubblicato: `2026-12-${String(10 + (i % 9)).padStart(2, '0')}`, ...extra }));
  // 85 dirette + 40 agenzie in Tech (qualificato), 75 dirette + 40 agenzie in Logistica
  const lista = [...mk('Tech e IT', 85), ...mk('Tech e IT', 30, { tramite: 'Randstad' }), ...mk('Tech e IT', 10, { tramite: 'Synergie', settoreCliente: 'automotive' }),
    ...mk('Logistica e magazzino', 75), ...mk('Logistica e magazzino', 40, { tramite: 'Manpower' })];
  const QUAL = new Set(['Tech e IT']);
  const e = applicaTetto(lista, (s) => (QUAL.has(s) ? 0.15 : 0.25), 'settore');
  const conta = (area) => lista.filter((a) => a.area === area && a.tramite).length;
  assert.equal(conta('Tech e IT'), 15); // 85 * 0.15 / 0.85
  assert.equal(conta('Logistica e magazzino'), 25); // 75 * 0.25 / 0.75
  // le 10 con settore del cliente dichiarato entrano tutte, prima delle altre
  assert.equal(lista.filter((a) => a.area === 'Tech e IT' && a.settoreCliente).length, 10);
  assert.equal(gruppoAgenzia({ settoreCliente: 'automotive' }), 1); // dal 21/12: prima chi dichiara l'azienda cliente (0), poi il solo settore (1)
  assert.equal(gruppoAgenzia({ cliente: 'Ferrero', settoreCliente: 'alimentare' }), 0);
  assert.ok(e.conSettoreCliente >= 10);
});

test('settore del cliente: niente parole vuote ("settore", "della …")', async () => {
  const { settoreClienteDichiarato } = await import('../src/normalizza.js');
  assert.equal(settoreClienteDichiarato('Per azienda cliente leader nel settore della distribuzione, ricerchiamo'), 'distribuzione');
  assert.equal(settoreClienteDichiarato('Per azienda cliente operante nel settore, ricerchiamo un addetto.'), null);
});

test('tetto del 21/12: 5% nei qualificati, 15% negli altri, massimo 10% sul totale; prima l\'azienda cliente dichiarata', async () => {
  const { applicaTettoConTotale } = await import('../scripts/tetto.mjs');
  const mk = (area, n, extra = {}) => Array.from({ length: n }, (_, i) => ({ area, tramite: extra.tramite ?? null, pubblicato: `2026-12-${String(10 + (i % 9)).padStart(2, '0')}`, ...extra }));
  const QUAL = new Set(['Tech e IT']);
  // Tech: 190 dirette, 30 agenzie (10 con cliente); Negozi: 170 dirette, 60 agenzie (5 con cliente)
  const lista = [...mk('Tech e IT', 190), ...mk('Tech e IT', 20, { tramite: 'Randstad' }), ...mk('Tech e IT', 10, { tramite: 'Synergie', cliente: 'Azienda X' }),
    ...mk('Negozi e supermercati', 170), ...mk('Negozi e supermercati', 55, { tramite: 'Manpower' }), ...mk('Negozi e supermercati', 5, { tramite: 'Manpower', cliente: 'Azienda Y' })];
  const e = applicaTettoConTotale(lista, (s) => (QUAL.has(s) ? 0.05 : 0.15), 0.10, QUAL);
  const ag = (area) => lista.filter((a) => a.tramite && (!area || a.area === area));
  assert.equal(ag('Tech e IT').length, 10); // 190 * 0.05 / 0.95 = 10
  assert.ok(ag('Tech e IT').every((a) => a.cliente)); // passano prima quelle con il cliente dichiarato
  assert.ok(ag().length <= Math.floor((360 * 0.10) / 0.90)); // massimo 10% sul totale: 40
  assert.equal(ag().length, 40);
  assert.ok(ag().length / lista.length <= 0.10);
  assert.equal(ag('Negozi e supermercati').filter((a) => a.cliente).length, 5); // le dichiarate restano
  assert.equal(e.agenziePubblicate, 40);
});

test('tetto: vale sul settore che va online, anche quando l\'AI lo cambia dopo (22/12: Produzione al 38% invece del 15%)', async () => {
  const { settoreDefinitivo, tettoSulPubblicato } = await import('../scripts/settore-definitivo.mjs');
  const regole = { settoriQualificati: ['Tech e IT'], quotaQualificati: 0.05, quotaAgenzie: 0.15, quotaAgenzieTotale: 0.1 };
  const lista = [];
  for (let i = 0; i < 300; i++) lista.push({ id: `t${i}`, area: 'Tech e IT', titolo: 'Sviluppatore', azienda: 'X', pubblicato: '2026-12-01', ral: {} });
  for (let i = 0; i < 30; i++) lista.push({ id: `p${i}`, area: 'Produzione e operai', titolo: 'Operaio', azienda: 'Y', pubblicato: '2026-12-01', ral: {} });
  for (let i = 0; i < 18; i++) lista.push({ id: `a${i}`, area: 'Produzione e operai', titolo: 'Operaio', azienda: 'Agenzia', tramite: 'Agenzia', settoreCliente: 'meccanica', pubblicato: '2026-12-01', ral: {} });
  const { tolti } = tettoSulPubblicato(lista, regole);
  const prod = lista.filter((a) => a.area === 'Produzione e operai'); const ag = prod.filter((a) => a.tramite).length;
  assert.equal(tolti.length, 13);
  assert.ok(ag / prod.length <= 0.15);
  assert.equal(lista.filter((a) => !a.tramite).length, 330); // le aziende dirette non si toccano mai
  assert.equal(tettoSulPubblicato(lista, regole).tolti.length, 0); // rifarlo non toglie altro
  // il settore usato dal tetto è lo stesso che va online
  const a = { titolo: 'Addetto qualità linea', area: 'Altro', azienda: 'Z' };
  assert.equal(settoreDefinitivo(a, { metodo: 'regole' }).settore, 'Altro');
  assert.equal(settoreDefinitivo(a, { metodo: 'misto', ai: {} }).settore, 'Altro');
});

test('fonti entrate con la regola allargata: online solo i settori qualificati (Christian, 22/12, 19:33)', async () => {
  const { togliNonQualificati, fontiSoloQualificati } = await import('../scripts/settore-definitivo.mjs');
  const nomi = fontiSoloQualificati((f) => (/aziende/.test(f) ? { aziende: [{ nome: 'Nuova', soloQualificati: true }, { nome: 'Vecchia' }] } : { agenzie: [] }));
  assert.deepEqual([...nomi], ['Nuova']);
  const l = [{ azienda: 'Nuova', area: 'Tech e IT' }, { azienda: 'Nuova', area: 'Negozi e supermercati' }, { azienda: 'Vecchia', area: 'Negozi e supermercati' }];
  assert.equal(togliNonQualificati(l, nomi, ['Tech e IT']).length, 1);
  assert.deepEqual(l.map((a) => a.azienda + a.area), ['NuovaTech e IT', 'VecchiaNegozi e supermercati']);
  // un titolo che l'AI non ha ancora letto resta fino ad applica-settori: le regole a parole possono averlo messo nel settore sbagliato
  const m = [{ id: 'x', azienda: 'Nuova', area: 'Tecnici ed edilizia' }];
  assert.equal(togliNonQualificati(m, nomi, ['Tech e IT'], new Set(['x'])).length, 0);
  assert.equal(togliNonQualificati(m, nomi, ['Tech e IT']).length, 1);
});
