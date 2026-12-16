const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const get = async (u) => { try { const r = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) }); return [r.status, await r.text()]; } catch (e) { return [0, e.message]; } };
for (const u of ['https://jobs.enel.com/careers/sitemap_index.xml', 'https://jobs.ikea.com/it/sitemap.xml']) {
  const [s, x] = await get(u);
  const locs = [...x.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  console.log('=====', u, s, locs.length, locs.slice(0, 3).join(' '), '|', locs.filter((l) => !/categoria|location|localit/.test(l)).slice(0, 6).join(' '));
}
