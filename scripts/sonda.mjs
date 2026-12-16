// Sonda: cosa estrae il lettore dalle pagine di Openjobmetis e Hunters, e risposta del sitemap Hunters.
import { daPaginaAnnuncio } from './fonti.mjs';
import { normalizza } from '../src/normalizza.js';
const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
for (const [nome, u] of [['Openjobmetis', 'https://www.openjobmetis.it/it/candidati/offerte-di-lavoro/manutentore-meccanico-134426'], ['Openjobmetis', 'https://www.openjobmetis.it/it/candidati/offerte-di-lavoro/manutentore-elettromeccanico-134424'], ['Hunters Group', 'https://huntersgroup.com/it/new-job-offer/backend-developer-c-python-node-js/'], ['Hunters Group', 'https://huntersgroup.com/it/new-job-offer/ingegnere-idraulico/']]) {
  const r = await fetch(u, { headers: { 'User-Agent': UA } });
  const html = await r.text();
  const g = daPaginaAnnuncio(html, u, { nome });
  console.log('\n=====', u, r.status, html.length, html.slice(0, 300).replace(/\s+/g, ' '));
  if (!g) continue;
  console.log('GREZZO', JSON.stringify({ ...g, testo: g?.testo?.slice(0, 300) + ' … [' + g?.testo?.length + ']' }));
  console.log('NORM', JSON.stringify(normalizza(g)).slice(0, 600));
}
for (const acc of ['application/xml, text/xml, application/rss+xml, */*', '*/*', 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8']) {
  const r = await fetch('https://huntersgroup.com/new-job-offer-sitemap.xml', { headers: { 'User-Agent': UA, Accept: acc } });
  console.log('HUNTERS SITEMAP', acc, r.status, (await r.text()).slice(0, 150).replace(/\s+/g, ' '));
}
