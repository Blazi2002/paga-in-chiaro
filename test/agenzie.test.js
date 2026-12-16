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
