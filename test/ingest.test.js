import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lever, greenhouse, ashby, recruitee } from '../scripts/fonti.mjs';
import { normalizza } from '../src/normalizza.js';
import { trovaBenefit, trovaModalita, trovaCitta, inItalia, htmlInTesto } from '../src/extract.js';

function finto(risposte) {
  globalThis.fetch = async (url) => {
    const k = Object.keys(risposte).find((x) => String(url).includes(x));
    if (!k) return { ok: false, status: 404, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => risposte[k] };
  };
}

test('Lever: usa salaryRange e workplaceType', async () => {
  finto({
    'api.lever.co/v0/postings/acme': [
      { id: 'a1', text: 'Backend Engineer', hostedUrl: 'https://jobs.lever.co/acme/a1', createdAt: 1797000000000, categories: { location: 'Milano', allLocations: ['Milano'] }, workplaceType: 'hybrid', descriptionPlain: 'Buoni pasto e assicurazione sanitaria.', lists: [], salaryRange: { min: 40000, max: 50000, currency: 'EUR', interval: 'per-year-salary' } },
      { id: 'a2', text: 'Sales Rep', hostedUrl: 'https://jobs.lever.co/acme/a2', categories: { location: 'London' }, descriptionPlain: 'Salary £40k' },
      { id: 'a3', text: 'Designer', hostedUrl: 'https://jobs.lever.co/acme/a3', categories: { location: 'Roma' }, descriptionPlain: 'Retribuzione commisurata all’esperienza.' },
    ],
  });
  const grezzi = await lever({ nome: 'Acme', slug: 'acme' });
  assert.equal(grezzi.length, 3);
  const [a, b, c] = grezzi.map(normalizza);
  assert.equal(a.annuncio.ralAnnua.da, 40000);
  assert.equal(a.annuncio.modalita, 'Ibrido');
  assert.equal(a.annuncio.citta, 'Milano');
  assert.deepEqual(a.annuncio.benefit, ['Buoni pasto', 'Assicurazione sanitaria']);
  assert.equal(b.scarto, 'fuori Italia');
  assert.equal(c.scarto, 'senza RAL');
});

test('Greenhouse: legge la RAL nel testo HTML con entità', async () => {
  finto({
    'boards/acme/jobs': { jobs: [{ id: 7, title: 'Data Analyst', absolute_url: 'https://boards.greenhouse.io/acme/jobs/7', location: { name: 'Bologna, Italy' }, first_published: '2026-12-01T10:00:00Z', content: '&lt;p&gt;RAL 32.000 - 38.000 &amp;euro;, welfare aziendale.&lt;/p&gt;', pay_input_ranges: [] }] },
  });
  const [g] = await greenhouse({ nome: 'Acme', slug: 'acme' });
  const r = normalizza(g);
  assert.equal(r.annuncio.ral.da, 32000);
  assert.equal(r.annuncio.ral.a, 38000);
  assert.ok(r.annuncio.dove.includes('RAL 32.000'));
  assert.equal(r.annuncio.pubblicato, '2026-12-01');
});

test('Ashby: compensazione strutturata, ignora valute diverse da EUR', async () => {
  finto({
    'job-board/acme': { jobs: [
      { id: 'x', title: 'PM', jobUrl: 'https://jobs.ashbyhq.com/acme/x', location: 'Milan, Italy', isRemote: false, workplaceType: 'Hybrid', descriptionPlain: 'Stock options.', publishedAt: '2026-12-10', compensation: { summaryComponents: [{ compensationType: 'Salary', interval: '1 YEAR', currencyCode: 'EUR', minValue: 55000, maxValue: 70000 }] } },
      { id: 'y', title: 'PM US', jobUrl: 'https://jobs.ashbyhq.com/acme/y', location: 'Rome, Italy', descriptionPlain: '', compensation: { summaryComponents: [{ compensationType: 'Salary', interval: '1 YEAR', currencyCode: 'USD', minValue: 1, maxValue: 2 }] } },
    ] },
  });
  const [x, y] = (await ashby({ nome: 'Acme', slug: 'acme' })).map(normalizza);
  assert.equal(x.annuncio.ralAnnua.a, 70000);
  assert.equal(x.annuncio.citta, 'Milano');
  assert.ok(x.annuncio.benefit.includes('Stock option'));
  assert.equal(y.scarto, 'senza RAL');
});

test('Recruitee: stipendio mensile convertito', async () => {
  finto({
    'acme.recruitee.com/api/offers': { offers: [{ id: 1, title: 'Cuoco', careers_url: 'https://acme.recruitee.com/o/cuoco', city: 'Firenze', country: 'Italy', description: '<p>Vitto e alloggio.</p>', salary: { min: 1700, max: 1900, currency: 'EUR', period: 'month' } }] },
  });
  const [r] = (await recruitee({ nome: 'Acme', slug: 'acme' })).map(normalizza);
  assert.equal(r.annuncio.ral.periodo, 'mese');
  assert.equal(r.annuncio.ralAnnua.da, 1700 * 13);
  assert.equal(r.annuncio.area, 'Ristorazione e turismo');
});

test('estrazioni', () => {
  assert.equal(trovaModalita('Posizione full remote'), 'Da remoto');
  assert.equal(trovaModalita('2 giorni di smart working'), 'Ibrido');
  assert.equal(trovaCitta('Turin, Piedmont, Italy'), 'Torino');
  assert.ok(inItalia('Remote - Italy'));
  assert.ok(!inItalia('Berlin, Germany'));
  assert.deepEqual(trovaBenefit('Ticket restaurant, palestra e settimana corta'), ['Buoni pasto', 'Settimana corta', 'Palestra']);
  assert.equal(htmlInTesto('&lt;b&gt;Ciao&lt;/b&gt; &amp;euro;'), 'Ciao €');
});

test('cifra netta e cifre assurde vengono scartate', () => {
  assert.equal(normalizza({ fonte: 't', idEsterno: '1', titolo: 'Barista', url: 'x', luogo: 'Roma', testo: 'Stipendio 1.300 € netti al mese.' }).scarto, 'solo netto');
  assert.equal(normalizza({ fonte: 't', idEsterno: '2', titolo: 'Dev', url: 'x', luogo: 'Roma', retribuzione: { da: 50, a: 60, periodo: 'anno' } }).scarto, 'cifra non plausibile');
});
