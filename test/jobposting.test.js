import test from 'node:test';
import assert from 'node:assert/strict';
import { daPaginaAnnuncio } from '../scripts/fonti.mjs';
import { normalizza } from '../src/normalizza.js';

const pagina = (jp) => `<html><script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'JobPosting', ...jp })}</script></html>`;
const az = { nome: 'Esempio', fonte: 'jobposting' };

test('JobPosting: baseSalary in EUR diventa la RAL', () => {
  const g = daPaginaAnnuncio(pagina({ title: 'Data Engineer', description: 'Lavoro a Milano su pipeline dati.', jobLocation: { address: { addressLocality: 'Milano', addressCountry: 'IT' } }, baseSalary: { '@type': 'MonetaryAmount', currency: 'EUR', value: { '@type': 'QuantitativeValue', minValue: 40000, maxValue: 50000, unitText: 'YEAR' } } }), 'https://esempio.it/lavora/1', az);
  const n = normalizza(g);
  assert.equal(n.annuncio.ral.da, 40000);
  assert.equal(n.annuncio.daGuardare, undefined);
});

test('JobPosting: baseSalary in dollari non vale', () => {
  const g = daPaginaAnnuncio(pagina({ title: 'Data Engineer', description: 'Lavoro a Milano.', jobLocation: { address: { addressLocality: 'Milano', addressCountry: 'IT' } }, baseSalary: { currency: 'USD', value: { minValue: 90000, maxValue: 100000, unitText: 'YEAR' } } }), 'https://esempio.it/lavora/2', az);
  assert.equal(g.retribuzione, null);
  assert.equal(normalizza(g).scarto, 'senza RAL');
});

test('JobPosting: se campo e testo non coincidono vince il testo e la scheda va guardata a mano', () => {
  const g = daPaginaAnnuncio(pagina({ title: 'Backend Developer', description: 'Sede a Torino. RAL 45.000 - 55.000 € lordi annui.', jobLocation: { address: { addressLocality: 'Torino', addressCountry: 'IT' } }, baseSalary: { currency: 'EUR', value: { minValue: 30000, maxValue: 35000, unitText: 'YEAR' } } }), 'https://esempio.it/lavora/3', az);
  const n = normalizza(g);
  assert.equal(n.annuncio.ral.da, 45000);
  assert.equal(n.annuncio.daGuardare, 'dati strutturati e testo diversi');
});

test('JobPosting: da remoto con Italia tra i paesi ammessi', () => {
  const g = daPaginaAnnuncio(pagina({ title: 'Frontend Developer', description: 'Full remote. RAL 40.000 € lordi annui.', jobLocationType: 'TELECOMMUTE', applicantLocationRequirements: { '@type': 'Country', name: 'Italy' } }), 'https://esempio.it/lavora/4', az);
  assert.equal(g.remoto, true);
  const n = normalizza(g);
  assert.ok(n.annuncio, JSON.stringify(n));
  assert.equal(n.annuncio.modalita, 'Da remoto');
});

test('link che rimanda alla home: annuncio chiuso', async () => {
  const { rimandaAllaHome } = await import('../scripts/fonti.mjs');
  assert.equal(rimandaAllaHome('https://x.it/lavora/123-dev', 'https://x.it/'), true);
  assert.equal(rimandaAllaHome('https://x.it/it/job/123', 'https://x.it/it/'), true);
  assert.equal(rimandaAllaHome('https://x.it/it/job/123', 'https://x.it/careers'), true);
  assert.equal(rimandaAllaHome('https://x.it/it/job/123', 'https://x.it/it/job/123?x=1'), false);
  assert.equal(rimandaAllaHome('https://x.it/job/123', 'https://x.it/job/123-sviluppatore'), false);
});

test('link generico "Lavora con noi": scartato', async () => {
  const { linkGenerico } = await import('../src/normalizza.js');
  assert.equal(linkGenerico('https://x.it/lavora-con-noi'), true);
  assert.equal(linkGenerico('https://x.it/it/careers/'), true);
  assert.equal(linkGenerico('https://x.it/'), true);
  assert.equal(linkGenerico('https://jobs.lever.co/octoenergy/0884a692'), false);
  assert.equal(linkGenerico('https://x.it/lavora-con-noi?id=55'), false);
  assert.equal(linkGenerico('https://careers.agilelab.it/jobs/7212163-customer-success-manager'), false);
});
