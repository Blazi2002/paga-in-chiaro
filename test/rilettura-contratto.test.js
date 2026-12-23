// Cancello del 23/12/2026: 4 annunci di Chiesi col contratto "non indicato", perché le pagine erano in memoria da prima che si leggesse la testata
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sitemap, breezy, contrattoDaRileggere } from '../scripts/fonti.mjs';
import { trovaContratto } from '../src/extract.js';
import { misura, setDiRiferimento } from '../scripts/controlla-qualita.mjs';

const risposta = (t, json) => ({ ok: true, status: 200, headers: new Map(), text: async () => t, json: async () => json });
test('le pagine in memoria senza il campo contratto si rileggono una volta sola, dopo gli annunci nuovi', async () => {
  process.env.AGENZIE_PAUSA_MS = '0'; const lette = []; const prima = globalThis.fetch;
  globalThis.fetch = async (url) => { const u = String(url); if (u.endsWith('robots.txt')) return { ok: false, status: 404, text: async () => '' }; if (u.endsWith('sitemap.xml')) return risposta(`<urlset>${[1, 2, 3].map((i) => `<url><loc>https://c.example/job/${i}</loc><lastmod>2026-12-19</lastmod></url>`).join('')}</urlset>`); lette.push(u.at(-1)); return risposta(`<p>Business Area: Quality Contract Type: Permanent Location: Parma</p><script type="application/ld+json">{"@type":"JobPosting","title":"Auditor ${u.at(-1)}","description":"<p>Testo</p>","jobLocation":{"address":{"addressLocality":"Parma","addressCountry":"IT"}}}</script>`); };
  try {
    const vecchia = (i, extra = {}) => ({ lastmod: '2026-12-19', v: 7, visto: '2026-12-22', grezzo: { fonte: 'successfactors', url: `https://c.example/job/${i}`, titolo: `Auditor ${i}`, testo: '', scade: null, ...extra } });
    const cache = new Map([['https://c.example/job/1', vecchia(1)], ['https://c.example/job/2', vecchia(2, { contrattoCampo: null })]]); const az = { nome: 'Chiesi', fonte: 'successfactors', sitemaps: ['https://c.example/sitemap.xml'], filtro: '/job/' };
    const l = await sitemap(az, { cache }); assert.deepEqual(lette, ['3', '1'], 'prima il nuovo, poi quella vecchia; quella con il campo non si rilegge'); assert.equal(l.length, 3); assert.match(l.find((g) => g.url.endsWith('1')).contrattoCampo, /^Permanent/);
    await sitemap(az, { cache }); assert.equal(lette.length, 2, 'la seconda notte niente da rileggere');
  } finally { globalThis.fetch = prima; }
  assert.equal(contrattoDaRileggere({ grezzo: {}, cc: 1 }), false); assert.equal(contrattoDaRileggere({ grezzo: null }), false); assert.equal(contrattoDaRileggere(undefined), false);
});
test('Breezy: per gli annunci con la cifra si legge anche la pagina, e il contratto si trova (FAAC, Il Gabbiano)', async () => {
  const prima = globalThis.fetch; let pagine = 0;
  globalThis.fetch = async (url) => { const u = String(url); if (u.endsWith('robots.txt')) return { ok: false, status: 404, text: async () => '' }; if (u.endsWith('/json')) return risposta('', [{ id: '1', name: 'ASA', url: 'https://g.breezy.hr/p/1', salary: '€1500 / month', location: { city: 'Gussago' } }, { id: '2', name: 'OSS', url: 'https://g.breezy.hr/p/2', location: {} }]); pagine++; return risposta('<script type="application/ld+json">{"@type":"JobPosting","title":"ASA","employmentType":"PART_TIME","description":"<p>Si offre: Contratto iniziale a tempo determinato di 6 mesi, con possibilità di assunzione a tempo indeterminato.</p>"}</script>'); };
  try { const [a, b] = await breezy({ nome: 'G', slug: 'g' }); assert.equal(pagine, 1); assert.match(a.testo, /^Retribuzione: €1500 al mese\n/); assert.equal(trovaContratto(a.testo), 'Determinato'); assert.equal(b.testo, ''); assert.equal(a.tempoParziale, true); } finally { globalThis.fetch = prima; }
});
test('"extra e di surroga" è un contratto a termine (Accor)', () => { assert.equal(trovaContratto('CHEF DE RANG - EXTRA E DI SURROGA (M/F/NB)\nPaga oraria'), 'Determinato'); assert.equal(trovaContratto('Ore extra pagate. Contratto a tempo indeterminato'), 'Indeterminato'); });
test('il cancello dice anche gli errori misurati per la prima volta', () => { const v = setDiRiferimento().contratto[0]; const m = misura([{ id: v.id, titolo: 'x', azienda: 'y', contratto: 'Boh' }]); assert.equal(m.primaVolta.contratto.length, 1); assert.equal(m.peggiorati.contratto, undefined); });
test('cifre che non sono stipendi: codice del contratto, budget per la formazione, "5" all\'ora (Rina, Camunda, Alfasigma: 23/12)', async () => {
  const { analizza } = await import('../src/analyzer.js'); const { normalizza } = await import('../src/normalizza.js'); const c = (t) => { const x = analizza(t).cifra; return x && [x.da, x.a, x.periodo]; };
  assert.deepEqual(c('in accordance with CCNL RINA (CNEL code I480).\nThe gross annual salary foreseen will start from €31000 and will be finally defined'), [31000, null, 'anno']); assert.deepEqual(c('Stipendio 480 € al mese. Per il ruolo la retribuzione annua lorda è di 31.000 €'), [31000, 31000, 'anno']); assert.deepEqual(c('Stage. Stipendio 600 € al mese, poi RAL 24.000 €'), [600, 600, 'mese']);
  const g = (titolo, testo, extra = {}) => normalizza({ fonte: 'x', idEsterno: '1', url: 'https://e.it/1', titolo, azienda: 'Alfa', luogo: 'Milano, Italia', testo, ...extra });
  assert.equal(g('Senior Sales Engineer', 'Retribuzione: 850 € al mese').scarto, 'cifra non plausibile'); assert.ok(g('Educatore', 'Retribuzione: 680 € al mese', { tempoParziale: true }).annuncio.partTime); assert.ok(g('Allievo capo reparto', 'Contratto di apprendistato. Retribuzione: 840 € al mese').annuncio); assert.ok(g('Contabile', 'Retribuzione: 1.500 € al mese').annuncio);
});
