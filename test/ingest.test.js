import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lever, greenhouse, ashby, recruitee } from '../scripts/fonti.mjs';
import { normalizza } from '../src/normalizza.js';
import { analizza } from '../src/analyzer.js';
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

test('Personio, Breezy e bacheca Workable', async () => {
  const { personio, breezy, workableBacheca } = await import('../scripts/fonti.mjs');
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.endsWith('/robots.txt')) return { ok: false, status: 404 }; // il finto sito non ha robots.txt
    if (u.includes('personio')) return { ok: true, status: 200, text: async () => '<workzag-jobs><position><id>9</id><office>Milano</office><name>Contabile</name><jobDescriptions><jobDescription><name>Offriamo</name><value><![CDATA[<p>RAL 30.000 - 34.000 €, buoni pasto</p>]]></value></jobDescription></jobDescriptions><createdAt>2026-12-01T10:00:00+00:00</createdAt></position></workzag-jobs>' };
    if (u.includes('breezy')) return { ok: true, status: 200, json: async () => [{ id: 'b1', name: 'Cuoco', url: 'https://x.breezy.hr/p/b1', location: { city: 'Torino', country: { name: 'Italy', id: 'IT' } }, salary: '€24,000 – €27,000 / year' }, { id: 'b2', name: 'Dev', url: 'https://x.breezy.hr/p/b2', location: { city: 'Roma', country: { name: 'Italy', id: 'IT' } }, salary: '$50,000 – $60,000 / year' }] };
    if (u.includes('jobs.workable.com')) {
      const pagina = u.includes('pageToken') ? [] : [{ id: 'w1', title: 'Magazziniere', company: { title: 'Logi Srl' }, location: { city: 'Bologna', countryName: 'Italy' }, description: '<p>RAL 26.000 €</p>', url: 'https://jobs.workable.com/view/w1', created: '2026-12-10', workplace: 'on_site' }];
      return { ok: true, status: 200, json: async () => ({ jobs: pagina, nextPageToken: pagina.length ? 'tok' : null }) };
    }
    return { ok: false, status: 404 };
  };
  const [p] = (await personio({ nome: 'Acme', slug: 'acme' })).map(normalizza);
  assert.deepEqual([p.annuncio.ral.da, p.annuncio.ral.a, p.annuncio.citta], [30000, 34000, 'Milano']);
  const [b1, b2] = (await breezy({ nome: 'Acme', slug: 'x' })).map(normalizza);
  assert.deepEqual([b1.annuncio.ral.da, b1.annuncio.ral.a, b1.annuncio.ral.periodo], [24000, 27000, 'anno']);
  assert.equal(b2.scarto, 'senza RAL');
  const [w] = (await workableBacheca()).map(normalizza);
  assert.equal(w.annuncio.azienda, 'Logi Srl');
  assert.equal(w.annuncio.ral.da, 26000);
});

test('Jooble: stipendio dal campo salary', async () => {
  const { jooble } = await import('../scripts/fonti.mjs');
  globalThis.fetch = async (url) => (String(url).endsWith('/robots.txt') ? { ok: false, status: 404 } : { ok: true, status: 200, json: async () => ({ totalCount: 1, jobs: [{ id: 1, title: 'Ingegnere di sistema', company: 'Leonardo S.p.A.', location: 'Roma, Lazio', salary: '€ 35.000 - 42.000 all\'anno', snippet: 'Progettazione...', link: 'https://jooble.org/desc/1', updated: '2026-12-15T10:00:00' }, { id: 2, title: 'Altro', company: 'Altra Srl', location: 'Roma', salary: '', snippet: '', link: 'https://jooble.org/desc/2' }] }) });
  const { annunci } = await jooble({ chiave: 'x', ricerche: [{ keywords: 'Leonardo', azienda: 'Leonardo', pagine: 1 }] });
  assert.equal(annunci.length, 1);
  const r = normalizza(annunci[0]);
  assert.deepEqual([r.annuncio.azienda, r.annuncio.citta, r.annuncio.ral.da, r.annuncio.ral.a], ['Leonardo S.p.A.', 'Roma', 35000, 42000]);
});

test('date di pubblicazione strane non fermano il giro', async () => {
  const { dataIso } = await import('../src/normalizza.js');
  assert.equal(dataIso('2026-12-01T10:00:00Z'), '2026-12-01');
  assert.equal(dataIso('16/12/2026'), '2026-12-16');
  assert.equal(dataIso('16-12-2026'), '2026-12-16');
  assert.equal(dataIso('ieri'), null);
  assert.equal(dataIso('0000-00-00'), null);
  assert.equal(dataIso(''), null);
  const r = normalizza({ titolo: 'Magazziniere', azienda: 'X', luogo: 'Milano', idEsterno: '9', testo: 'RAL 28.000 € lordi annui', url: 'https://x.it/1', fonte: 'agenzia', pubblicato: 'data non valida' });
  assert.ok(r.annuncio);
  assert.equal(r.annuncio.pubblicato, null);
});

test('cifre impossibili degli aggregatori e paghe orarie assurde', () => {
  const adz = (titolo, da, a) => normalizza({ fonte: 'adzuna', idEsterno: titolo, titolo, url: 'u', luogo: 'Roma', retribuzione: { da, a, periodo: 'anno' } });
  assert.equal(adz('Accountant', 360000, 360000).scarto, 'cifra non plausibile');
  assert.equal(adz('Sales Lead - Nutanix Database Service', 179000, 269000).scarto, 'cifra non plausibile');
  assert.ok(adz('Chief Financial Officer', 180000, 220000).annuncio);
  assert.ok(adz('Software Sales Associate Director', 85000, 152500).annuncio);
  assert.equal(normalizza({ fonte: 'agenzia', idEsterno: 'p', titolo: 'Addetto pulizie', url: 'u', luogo: 'Roma', testo: "Retribuzione 72 euro lordi all'ora" }).scarto, 'cifra non plausibile');
  // ruoli di vertice con cifra scritta nell'annuncio restano
  assert.equal(normalizza({ fonte: 'ashby', idEsterno: 'c', titolo: 'Chief Technology Officer (CTO)', url: 'u', luogo: 'Milano', testo: 'Initial salary: Starting from €200,000.00 gross per annum' }).annuncio.ral.da, 200000);
});

test('"Test Engineer" non è un annuncio di prova', () => {
  const r = normalizza({ fonte: 'capgemini', idEsterno: 't', titolo: 'Test Automation Engineer', url: 'u', luogo: 'Milano', testo: 'RAL da € 30.000 a € 40.000' });
  assert.ok(r.annuncio);
});

test('uno zero di troppo sul sito di un\'agenzia non passa', () => {
  const r = normalizza({ fonte: 'agenzia', idEsterno: 'z', titolo: 'Car Park Agent', url: 'u', luogo: 'Gallarate', retribuzione: { da: 270000, a: 290000, periodo: 'anno' } });
  assert.equal(r.scarto, 'cifra non plausibile');
});

test('GDPR: via email, telefoni e nomi dei referenti; restano le cifre', async () => {
  const { pulisciDatiPersonali } = await import('../src/normalizza.js');
  const t = pulisciDatiPersonali('RAL 30.000-35.000 €. Inviare CV a mario.rossi@azienda.it o chiamare il 333 123 4567 (fisso 02 1234 5678). Referente: Giulia Bianchi.');
  assert.ok(!/mario|333|1234|Giulia/.test(t), t);
  assert.ok(t.includes('30.000-35.000'));
});

test('gruppo escluso per conflitto di interessi: escluso ovunque', () => {
  assert.equal(normalizza({ fonte: 'agenzia', idEsterno: 'e', titolo: 'Tecnico', azienda: 'Randstad', url: 'u', luogo: 'Roma', testo: `Per ${Buffer.from('VGVjaG5vIFNreQ==', 'base64')} ricerchiamo tecnico. RAL 30.000 €` }).scarto, 'azienda esclusa');
  assert.equal(normalizza({ fonte: 'inrecruiting', idEsterno: 'e2', titolo: 'Controllore', azienda: String(Buffer.from('RU5BVg==', 'base64')), url: 'u', luogo: 'Roma', testo: 'RAL 40.000 €' }).scarto, 'azienda esclusa');
});

test('controlli notturni: fonti bloccate e crollate', async () => {
  const { controllaFonti } = await import('../scripts/controlli.mjs');
  const r = controllaFonti([{ nome: 'A', letti: 5 }, { nome: 'B', letti: 0, bloccata: 'x.it: HTTP 429' }, { nome: 'C', letti: 30 }], [{ nome: 'A', letti: 40 }, { nome: 'B', letti: 50 }, { nome: 'C', letti: 31 }]);
  assert.deepEqual(r.crollate.map((f) => f.nome), ['A', 'B']);
  assert.deepEqual(r.bloccate, [{ nome: 'B', motivo: 'x.it: HTTP 429' }]);
});

test('lavori da remoto: solo se aperti a chi vive in Italia, stipendio in euro', () => {
  const base = { fonte: 'greenhouse', titolo: 'Backend Engineer', azienda: 'Acme', url: 'https://x.io/1' };
  const r1 = normalizza({ ...base, idEsterno: 'r1', luogo: 'Remote - Italy', testo: 'Salary range: €50,000 – €60,000 gross per year.' }).annuncio;
  assert.deepEqual([r1.luogo, r1.modalita, r1.citta], ['Italia (remoto)', 'Da remoto', null]);
  const r2 = normalizza({ ...base, idEsterno: 'r2', luogo: 'Remote, EMEA', testo: 'You can work remotely from Spain, Portugal, Italy or Greece. Salary €45,000-€55,000 per year.' }).annuncio;
  assert.equal(r2.modalita, 'Da remoto');
  assert.equal(normalizza({ ...base, idEsterno: 'r3', luogo: 'Remote, Europe', testo: 'You must be based in Germany. Salary €50,000-€60,000.' }).scarto, "remoto non aperto all'Italia");
  assert.equal(normalizza({ ...base, idEsterno: 'r4', luogo: 'Remote, EMEA', testo: 'Join our distributed team. Salary €50,000-€60,000.' }).scarto, 'fuori Italia');
  assert.equal(normalizza({ ...base, idEsterno: 'r5', luogo: 'Remote - Europe (CET)', testo: 'Salary $90,000 - $110,000 per year.' }).scarto, 'senza RAL');
  assert.equal(normalizza({ ...base, idEsterno: 'r6', luogo: 'Remote - Europe (CET)', testo: 'Salary $90,000 - $110,000 (EUR 80.000 - 95.000) per year.' }).annuncio.ral.da, 80000);
});

test('annuncio in Italia con "remote" nel luogo e "must be based in Milan" resta valido', () => {
  const r = normalizza({ fonte: 'greenhouse', idEsterno: 'm1', titolo: 'Data Analyst', azienda: 'Acme', url: 'u', luogo: 'Milano, Remote', testo: 'You must be based in Milan. RAL 40.000 - 45.000 €' });
  assert.ok(r.annuncio, JSON.stringify(r));
});

test('filtro di qualità: agenti a provvigione e partite IVA fuori, Nicosia di Cipro fuori', () => {
  const g = { fonte: 'greenhouse', idEsterno: 'a1', titolo: 'Agente di commercio / Procacciatore (P. IVA) – Settore pagamenti', azienda: 'X', url: 'u', luogo: 'Parma', testo: 'Secondo i risultati della rete commerciale attiva, nei primi mesi gli agenti attivi guadagnano mediamente 3.000-4.000 € al mese.' };
  assert.equal(normalizza(g).scarto, 'provvigioni o partita IVA');
  const ok = normalizza({ ...g, idEsterno: 'a2', titolo: 'Sales Manager', testo: 'Contratto a tempo indeterminato, RAL 40.000 € + provvigioni.' });
  assert.ok(ok.annuncio);
  assert.equal(normalizza({ fonte: 'greenhouse', idEsterno: 'n1', titolo: 'Shift Lead', azienda: 'Wolt', url: 'u', luogo: 'Nicosia', testo: 'Salary 1.400 € per month' }).scarto, 'fuori Italia');
});

test('verifica fase B: "Lavoratore autonomo | Solo provvigioni | Potenziale guadagno" escluso (SumUp)', () => {
  const r = normalizza({ fonte: 'greenhouse', idEsterno: 's1', titolo: 'Consulente commerciale sul campo con esperienza', azienda: 'SumUp', url: 'u', luogo: 'Milano', testo: 'Lavoratore autonomo | Solo provvigioni | Territorio di vendita locale | Potenziale guadagno fino a 100.000 € annui' });
  assert.equal(r.scarto, 'provvigioni o partita IVA');
});

test('controlli: quota agenzie per settore e allarme sopra il 30%', async () => {
  const { agenziePerSettore } = await import('../scripts/controlli.mjs');
  const ann = [...Array(10)].map((_, i) => ({ id: 'a' + i, area: 'Tech e IT', tramite: i < 5 ? 'Hays' : null, titolo: 'Dev', azienda: 'X', ral: { da: 30000, a: 32000, periodo: 'anno' }, ralAnnua: { da: 30000, a: 32000 } }));
  const many = [...ann, ...[...Array(15)].map((_, i) => ({ ...ann[0], id: 'b' + i, tramite: 'Hays' }))];
  const r = agenziePerSettore(many, { perSettorePrima: { 'Tech e IT': { aziende: 5, agenzie: 40 } } });
  assert.equal(r.agenziePerSettore[0].settore, 'Tech e IT');
  assert.deepEqual(r.settoriQuasiTuttiAgenzie, ['Tech e IT']);
  assert.equal(r.agenziePerSettore[0].agenzieLette, 40);
});

test('stage: segnati a parte, con il rimborso mensile', () => {
  const s = normalizza({ fonte: 'successfactors', idEsterno: 'st1', titolo: 'HR Business Partner Intern', azienda: 'Humanitas', url: 'u', luogo: 'Rozzano', testo: 'Stage di 6 mesi. Cosa offriamo: rimborso spese di 800 € lordi/mese + mensa.' }).annuncio;
  assert.equal(s.stage, true);
  assert.deepEqual([s.ral.da, s.ral.periodo], [800, 'mese']);
  const l = normalizza({ fonte: 'greenhouse', idEsterno: 'st2', titolo: 'Internal Auditor', azienda: 'X', url: 'u', luogo: 'Milano', testo: 'RAL 40.000 €' }).annuncio;
  assert.equal(l.stage, false);
});

test('misura cifre 21/12, n. 18: campo "lorda" ma il testo dice la stessa cifra netta → solo netto, non si pubblica', () => {
  const r = normalizza({ fonte: 'synergie', idEsterno: 's18', titolo: 'Tirocinante addetto banco', azienda: 'Synergie', url: 'https://example.it/a', luogo: 'Giulianova',
    retribuzione: { da: 800, a: 800, periodo: 'mese' }, testo: 'Tirocinio di 6 mesi. Rimborso spese pari a € 800 netti mensili; orario full time.' });
  assert.equal(r.scarto, 'solo netto');
  const lordo = normalizza({ fonte: 'synergie', idEsterno: 's19', titolo: 'Magazziniere', azienda: 'Synergie', url: 'https://example.it/b', luogo: 'Teverola',
    retribuzione: { da: 1760, a: 1760, periodo: 'mese' }, testo: 'Contratto in somministrazione. Retribuzione: € 1.760 lordi mensili.' });
  assert.equal(lordo.scarto, undefined);
});

test('"lordo" solo se la pagina lo dice (regola del 21/12): campo strutturato senza RAL/lordo/gross → non indicato', () => {
  const base = { titolo: 'Addetto vendite', luogo: 'Milano', testo: 'Cerchiamo addetto vendite. Contratto a tempo determinato, part-time 20 ore.' };
  // campo JobPosting senza nessuna parola da lordo nella pagina (Randstad, Lever, Greenhouse, Ashby…)
  const r1 = normalizza({ ...base, fonte: 'agenzia', idEsterno: 'l1', azienda: 'Randstad', url: 'https://www.randstad.it/offerte-lavoro/x', retribuzione: { da: 9, a: 11, periodo: 'ora' } });
  assert.equal(r1.annuncio.ral.tipo, 'non indicato');
  const r2 = normalizza({ ...base, fonte: 'lever', idEsterno: 'l2', azienda: 'Prima', url: 'https://jobs.eu.lever.co/prima/x', retribuzione: { da: 55000, a: 85000, periodo: 'anno' } });
  assert.equal(r2.annuncio.ral.tipo, 'non indicato');
  // la stessa cifra nel testo con "RAL" o "lordi" vicino → lordo
  const r3 = normalizza({ ...base, testo: 'Si offre inserimento diretto, RAL (25-34.000€). Retribuzione annua: 25000€ - 34000€', fonte: 'agenzia', idEsterno: 'l3', azienda: 'Randstad', url: 'https://www.randstad.it/offerte-lavoro/y', retribuzione: { da: 25000, a: 34000, periodo: 'anno' } });
  assert.equal(r3.annuncio.ral.tipo, 'lordo');
  const r4 = normalizza({ ...base, testo: 'CCNL Commercio, 5° livello. Retribuzione mensile lorda di 1689,00€ con quattordici mensilità.', fonte: 'agenzia', idEsterno: 'l4', azienda: 'Synergie', url: 'https://www.example.it/a', retribuzione: { da: 1690, a: 1690, periodo: 'mese' } });
  assert.equal(r4.annuncio.ral.tipo, 'lordo'); // 1.689 lordi nel testo, 1690 nel campo: entro il 3%
  // Synergie: il campo sul sito è etichettato "Retribuzione Lorda"
  const r5 = normalizza({ ...base, fonte: 'agenzia', idEsterno: 'l5', azienda: 'Synergie', url: 'https://www.synergie-italia.it/candidato/offerte-di-lavoro/addetto-1', retribuzione: { da: 8.33, a: 8.33, periodo: 'ora' } });
  assert.equal(r5.annuncio.ral.tipo, 'lordo');
});

test('"lordo" nel testo: "net gross allowance" non dice quale → non indicato; "brutto" vale lordo', () => {
  assert.equal(analizza('Salary: €950 monthly internship net gross allowance.').cifra.tipo, 'non indicato');
  assert.equal(analizza('Stipendio: 1.800 € brutto al mese').cifra.tipo, 'lordo');
  assert.equal(analizza('Retribuzione: 600 euro al mese per stage extracurriculare').cifra.tipo, 'non indicato');
});
