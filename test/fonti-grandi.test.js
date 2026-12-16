import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jobPostingDa, oracle, successfactors } from '../scripts/fonti.mjs';
import { normalizza } from '../src/normalizza.js';

test('JobPosting da pagina annuncio', () => {
  const html = '<script type="application/ld+json">{"@context":"https://schema.org","@type":"JobPosting","title":"Tecnico","description":"<p>RAL 30.000 €</p>","jobLocation":{"address":{"addressLocality":"Colleferro","addressCountry":"IT"}},"baseSalary":{"currency":"EUR","value":{"minValue":30000,"maxValue":34000,"unitText":"YEAR"}}}</script>';
  const jp = jobPostingDa(html);
  assert.equal(jp.title, 'Tecnico');
});

test('Oracle e SuccessFactors', async () => {
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes('recruitingCEJobRequisitions?')) return { ok: true, status: 200, json: async () => ({ items: [{ TotalJobsCount: 1, requisitionList: [{ Id: '9', Title: 'Analista', PrimaryLocation: 'BOLOGNA, EMILIA ROMAGNA, Italy', PrimaryLocationCountry: 'IT', PostedDate: '2026-12-14', ShortDescriptionStr: 'breve' }] }] }) };
    if (u.includes('recruitingCEJobRequisitionDetails')) return { ok: true, status: 200, json: async () => ({ items: [{ ExternalDescriptionStr: '<p>RAL 35.000 - 40.000 €</p>' }] }) };
    if (u.endsWith('/sitemap.xml')) return { ok: true, status: 200, text: async () => '<rss><channel><item><title>Operaio (Alba, IT)</title><link>https://jobs.x.com/job/1</link><description><![CDATA[&lt;p&gt;RAL 28.000 €&lt;/p&gt;]]></description><pubDate>Mon, 14 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>' };
    return { ok: false, status: 404 };
  };
  const [o] = (await oracle({ nome: 'Unipol', host: 'x.oraclecloud.com', site: 'CX_1' })).map(normalizza);
  assert.deepEqual([o.annuncio.citta, o.annuncio.ral.da, o.annuncio.ral.a], ['Bologna', 35000, 40000]);
  const [s] = (await successfactors({ nome: 'Ferrero', url: 'https://jobs.x.com' })).map(normalizza);
  assert.deepEqual([s.annuncio.titolo, s.annuncio.citta, s.annuncio.ral.da], ['Operaio', 'Alba', 28000]);
});
