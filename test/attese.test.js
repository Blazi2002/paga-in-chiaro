// Regola generale sui blocchi (Christian, 24/12, 13:42): 3 pagine di fila senza titolo e testo dell'annuncio fermano la piattaforma per tutto il giro
import { test } from 'node:test';
import assert from 'node:assert/strict';
process.env.RETE_INTERVALLO_MS = '1'; process.env.ROBOTS_RIPROVA_MS = '1';
const { BLOCCHI, PIATTAFORME_FERME, INATTESE, contesto, sembraProtezione } = await import('../scripts/rete.mjs');
const { LETTORI, paginaDiProtezione } = await import('../scripts/fonti.mjs');
const { giudica, statoNuovo } = await import('../scripts/attese.mjs');

const html = (t, stato = 200) => new Response(t, { status: stato, headers: { 'content-type': 'text/html' } });
const FRASE = 'Cerchiamo una persona per il nostro ufficio di Milano, con esperienza e voglia di crescere. Offriamo un contratto stabile e una squadra affiatata. ';
const buona = (i, coda = '') => `<html><body><h1>Impiegato amministrativo ${i}</h1><main><h1>Impiegato amministrativo ${i}</h1><p>${FRASE}${FRASE}Annuncio ${'abcdefghilmnopqrstuvz'[i % 20].repeat(6)}. RAL 30.000 euro lordi annui.</p></main>${coda}</body></html>`;
// una pagina di blocco inventata: nessuna parola nota, nessun codice di errore, con un numero diverso ogni volta e lunga quanto un annuncio
const MAI_VISTA = (n) => `<html><head><title>Portineria</title></head><body><h1>Un attimo di pazienza</h1><main><h1>Un attimo di pazienza</h1><p>${'Il guardiano sta contando le pecore prima di aprire il cancello del prato grande. '.repeat(6)} Biglietto ${n * 7919}.</p></main></body></html>`;
const CORTA = () => `<html><body><div id="porta">Il cancello è chiuso, torna più tardi.</div>${'<i></i>'.repeat(400)}</body></html>`;
const rete = async (rispondi, fn) => { const v = globalThis.fetch; const chieste = []; globalThis.fetch = async (u, o) => { if (String(u).endsWith('/robots.txt')) return new Response('', { status: 404 }); chieste.push(String(u)); return rispondi(String(u), o); }; const s = {}; try { return await contesto.run(s, () => fn(chieste, s)); } finally { globalThis.fetch = v; PIATTAFORME_FERME.clear(); BLOCCHI.clear(); INATTESE.clear(); } };
const mappa = (host, n) => `<urlset>${Array.from({ length: n }, (_, i) => `<url><loc>https://${host}/lavoro/impiegato-amministrativo-${i}</loc></url>`).join('')}</urlset>`;

test('le pagine di prova non sono riconosciute dalle regole sui CAPTCHA: senza la regola generale passerebbero', () => {
  for (const p of [MAI_VISTA(1), CORTA()]) { assert.equal(sembraProtezione(p), false); assert.equal(paginaDiProtezione(p), false); }
});
for (const [nome, blocco] of [['lunga come un annuncio', MAI_VISTA], ['quasi vuota', CORTA]]) test(`pagina di blocco mai vista (${nome}): alla terza di fila la piattaforma si ferma per tutto il giro`, async () => {
  const host = `mai-vista-${nome.length}.example`; let n = 0; const cache = new Map();
  await rete((u) => (u.endsWith('.xml') ? new Response(mappa(host, 60), { headers: { 'content-type': 'text/xml' } }) : html(++n <= 5 ? buona(n) : blocco(n))), async (chieste, s) => {
    const l = await LETTORI.sitemap({ nome: 'Prova', sitemaps: [`https://${host}/annunci.xml`], filtro: '/lavoro/' }, { cache });
    assert.equal(chieste.length, 1 + 5 + 3, `richieste: ${chieste.length}`); assert.match(s.ferma, /3 pagine di fila senza titolo e testo/); assert.ok(PIATTAFORME_FERME.size); assert.ok(!s.bloccata, 'il registro non cambia');
    assert.equal(l.length, 5, 'gli annunci letti prima restano'); assert.ok(l.every((g) => /Impiegato/.test(g.titolo))); assert.equal(cache.size, 5, 'le pagine di blocco non si ricordano come lette');
    const { richiesta } = await import('../scripts/rete.mjs'); await assert.rejects(richiesta(`https://altra.${host}/x`), (e) => e.ferma); // tutta la piattaforma, non solo quell'indirizzo
  });
});
test('annunci già letti le notti prima: se il sito si blocca restano, finché sono ancora nel suo elenco', async () => {
  const host = 'gia-letti.example'; const cache = new Map(Array.from({ length: 6 }, (_, i) => [`https://${host}/lavoro/impiegato-amministrativo-${i}`, { lastmod: 'vecchio', v: 7, grezzo: { titolo: `Impiegato ${i}`, testo: FRASE, scade: null } }]));
  await rete((u) => (u.endsWith('.xml') ? new Response(mappa(host, 6).replace(/<\/loc>/g, '</loc><lastmod>nuovo</lastmod>'), { headers: { 'content-type': 'text/xml' } }) : html(MAI_VISTA(3))), async (chieste) => {
    const l = await LETTORI.sitemap({ nome: 'Prova', sitemaps: [`https://${host}/a.xml`], filtro: '/lavoro/' }, { cache }); assert.ok(chieste.length <= 4); assert.deepEqual(l.map((g) => g.titolo).sort(), [0, 1, 2, 3, 4, 5].map((i) => `Impiegato ${i}`));
  });
});
test('un elenco che perde annunci ancora aperti: chi manca si riapre e resta, chi risponde 410 esce (Marsh, 26/12)', async () => {
  const host = 'instabile.example'; const u = (i) => `https://${host}/lavoro/impiegato-amministrativo-${i}`;
  const memoria = () => new Map(Array.from({ length: 4 }, (_, i) => [u(i), { lastmod: '', visto: '2026-12-22', v: 7, grezzo: { titolo: `Impiegato ${i}`, testo: FRASE, scade: null } }]));
  const leggi = (az, cache) => rete((x) => (x.endsWith('.xml') ? new Response(mappa(host, 2), { headers: { 'content-type': 'text/xml' } })
    : x === u(3) ? new Response('<html><body>Job expired</body></html>', { status: 410 }) : html(buona(2, '<script type="application/ld+json">{"@type":"JobPosting"}</script>'))), async () => LETTORI.sitemap({ nome: 'Prova', sitemaps: [`https://${host}/a.xml`], filtro: '/lavoro/', ...az }, { cache }));
  const cache = memoria(); const l = await leggi({ elencoInstabile: true }, cache);
  assert.equal(l.length, 3); assert.ok(l.some((g) => g.titolo === 'Impiegato 2')); assert.ok(!l.some((g) => g.titolo === 'Impiegato 3')); assert.notEqual(cache.get(u(2)).visto, '2026-12-22'); assert.equal(cache.get(u(3)).visto, '2026-12-22');
  assert.equal((await leggi({}, memoria())).length, 2, 'le altre fonti restano come prima');
});
test('dove il titolo si conosce già dall’elenco (Allibo) bastano tre pagine senza quel titolo', async () => {
  const elenco = { ReturnCode: 0, Content: { WidgetData: { AdsList: Array.from({ length: 40 }, (_, i) => ({ Title: `Tecnico ${'abcdefghilmnopqrstuvz'[i % 20]}`, DetailLink: `https://joblink.allibo.com/ats1/job-offer.aspx?DM=1&ID=${i}`, ListPlaces: [] })) } } };
  await rete((u) => (u.includes('connector') ? new Response(JSON.stringify(elenco)) : html(MAI_VISTA(9))), async (chieste) => { const l = await LETTORI.allibo({ nome: 'Prova', connettori: ['https://joblink.allibo.com/connector.aspx?x=1'] }); assert.equal(chieste.length, 4); assert.equal(l.length, 0); });
});
test('al posto dei dati di un’API arriva una pagina: stessa regola', async () => {
  await rete((u) => (/v3\/accounts/.test(u) ? new Response(JSON.stringify({ results: Array.from({ length: 30 }, (_, i) => ({ shortcode: `S${i}`, title: `Addetto ${i}`, location: { country: 'Italy', city: 'Milano' } })) })) : html(MAI_VISTA(2)))
    , async (chieste, s) => { await LETTORI.workable({ nome: 'Prova', slug: 'prova' }); assert.equal(chieste.length, 4); assert.match(s.ferma, /3 pagine di fila/); });
});
test('non ferma chi lavora bene: annunci spariti, pagine isolate senza testo, lo stesso annuncio in più città', () => {
  const s = statoNuovo(); const u = (i) => `https://x.example/lavoro/magazziniere-${i}`;
  for (let i = 0; i < 20; i++) assert.equal(giudica(s, { url: u(i), titolo: 'Magazziniere', testo: FRASE + FRASE }), 'buona'); // uguale in 20 città, ma il titolo è quello dell'indirizzo
  for (let i = 0; i < 10; i++) assert.equal(giudica(s, { url: u(i), chiuso: true }), 'neutra'); // "l'annuncio non è più disponibile" non conta
  for (let i = 0; i < 10; i++) { giudica(s, { url: u(i) }); giudica(s, { url: u(i) }); assert.equal(s.n, 2); assert.equal(giudica(s, { url: u(i), titolo: 'Magazziniere', testo: FRASE + FRASE }), 'buona'); }
  assert.equal(giudica(s, { url: 'https://x.example/12', titolo: 'Cook', testo: 'x'.repeat(60), dati: true }), 'buona');
  assert.equal(giudica(s, { url: 'https://x.example/servizi/paghe', titolo: 'Servizio paghe', testo: FRASE + FRASE, estranea: true }), 'neutra');
});
test('Oracle, annunci col solo titolo (Brembo, 25/12): non è un blocco, e chi viene dopo sulla stessa piattaforma si legge', async () => {
  const { AVVISI_LETTURA } = await import('../scripts/fonti.mjs'); const { causaUscita } = await import('../scripts/usciti.mjs');
  const elenco = (h) => new Response(JSON.stringify({ items: [{ TotalJobsCount: 6, requisitionList: Array.from({ length: 6 }, (_, i) => ({ Id: `${h}${i}`, Title: `Quality Engineer ${i}`, PrimaryLocation: 'Milano, Italy', PrimaryLocationCountry: 'IT' })) }] }));
  const dett = (u, testo) => { const i = decodeURIComponent(u).match(/Id="\w*?(\d)"/)[1]; return new Response(JSON.stringify({ items: [{ Title: `Quality Engineer ${i}`, ExternalDescriptionStr: testo }] })); };
  await rete((u) => (u.includes('Requisitions?') ? elenco('9') : dett(u, u.includes('vuoti') ? null : `<p>${FRASE} RAL 35.000 - 40.000 €</p>`)), async (chieste, s) => {
    await LETTORI.oracle({ nome: 'Vuoti', host: 'vuoti.oraclecloud.com', site: 'X' }); assert.ok(!s.ferma, 'nessuno stop'); assert.equal(chieste.length, 7);
    const l = await LETTORI.oracle({ nome: 'Pieni', host: 'pieni.oraclecloud.com', site: 'X' }); assert.ok(l.every((g) => /35\.000/.test(g.testo))); assert.ok(!AVVISI_LETTURA.has('Pieni'));
  });
  // se invece la fila è ferma davvero, la fonte lo dice: gli annunci non risultano "senza RAL"
  await rete((u) => (u.includes('Requisitions?') ? elenco('8') : html(MAI_VISTA(4))), async (_, s) => { await LETTORI.oracle({ nome: 'Fermi', host: 'fermi.oraclecloud.com', site: 'X' }); assert.match(s.ferma, /3 pagine di fila/); });
  assert.match(AVVISI_LETTURA.get('Fermi'), /annunci senza dettaglio/);
  assert.equal(causaUscita({ id: 'a', azienda: 'Fermi' }, new Map([['a', 'scartato: senza RAL']]), [{ nome: 'Fermi', letti: 6, errore: 'x' }]), 'fonte in errore stanotte');
});
