const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const u = 'https://fscareers.gruppofs.it/jobs.php?page=1';
const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml,*/*;q=0.8' }, signal: AbortSignal.timeout(30000) });
const html = await r.text();
const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
console.log('DBG', html.length, 'hrefs', hrefs.length, hrefs.filter((h) => /view-job/.test(h)).length);
const i = html.indexOf('view-job'); console.log('DBGCTX', JSON.stringify(html.slice(i - 120, i + 80)));
