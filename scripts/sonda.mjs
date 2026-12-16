const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const get = async (u) => { try { const r = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) }); return [r.status, await r.text()]; } catch (e) { return [0, e.message]; } };
for (const b of ['https://jobs.lavazza.com', 'https://careers.mfemediaforeurope.com', 'https://careers.avoltaworld.com', 'https://join.cnh.com']) {
  const [s, x] = await get(b + '/sitemap.xml');
  const locs = [...x.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  console.log('=====', b, locs.length, locs.slice(0, 8).join(' '));
  console.log('IT', locs.filter((l) => /ital|milan|roma|rome|torin|turin|bologna|napoli|fiumicino|malpensa|venezia|modena/i.test(l)).slice(0, 5).join(' '));
}
for (const u of ['https://jobs.enel.com/it_IT/careers', 'https://jobs.enel.com/it_IT/careers/JobDetail/24998']) {
  const [s, h] = await get(u);
  console.log('===== ', u, s, h.length, [...new Set([...h.matchAll(/href="([^"]*(?:careers\/[A-Za-z]+)[^"]*)"/g)].map((m) => m[1]))].slice(0, 25).join(' '));
}
