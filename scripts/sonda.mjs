const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const r = await fetch('https://jobs.ikea.com/it/sitemap.xml', { headers: { 'User-Agent': UA } }); const x = await r.text();
const locs = [...x.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const tipi = {}; for (const l of locs) { const k = l.split('/').slice(3, 5).join('/'); tipi[k] = (tipi[k] || 0) + 1; }
console.log('TIPI', JSON.stringify(tipi)); console.log('ESEMPI', locs.filter((l) => !/categoria|luogo/.test(l)).slice(0, 5).join(' '));
