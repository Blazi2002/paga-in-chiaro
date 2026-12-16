const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const get = async (u) => { try { const r = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) }); return [r.status, r.headers.get('content-type'), await r.text()]; } catch (e) { return [0, '', e.message]; } };
for (const b of ['https://jobs.acea.it', 'https://jobs.ferrero.com', 'https://jobs.lavazza.com', 'https://careers.mfemediaforeurope.com', 'https://careers.avoltaworld.com']) {
  const [s, ct, x] = await get(b + '/sitemap.xml');
  console.log('=====', b, 'sitemap', s, ct, x.length, x.slice(0, 160).replace(/\s+/g, ' '));
  const [s2, , h] = await get(b + '/search/?q=&startrow=0');
  const jobs = [...new Set([...h.matchAll(/href="(\/[^"]*\/job\/[^"]+)"/g)].map((m) => m[1]))];
  console.log('SEARCH', s2, h.length, 'job', jobs.length, jobs.slice(0, 2).join(' '), 'tot', (h.match(/(\d+)\s*-\s*(\d+)\s*(?:di|of)\s*<b>?(\d+)/i) || h.match(/paginationLabel[^>]*>([^<]+)/i) || [])[0]);
  const [s3, , rb] = await get(b + '/robots.txt'); console.log('ROBOTS', s3, rb.replace(/\s+/g, ' ').slice(0, 300));
}
const [s, ct, x] = await get('https://jobs.enel.com/it_IT/careers/sitemap.xml');
console.log('===== enel', s, ct, x.length, x.slice(0, 300).replace(/\s+/g, ' '));
