const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const get = async (u) => { try { const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'text/html,application/json,*/*' }, signal: AbortSignal.timeout(20000) }); return [r.status, r.url, await r.text()]; } catch (e) { return [0, u, e.message]; } };
for (const u of ['https://careers.mcdonalds.it/jobs', 'https://careers.axa.com/api/jobs?country=Italy&page=1&limit=5', 'https://careers.axa.com/jobs?country=Italy&page=1', 'https://careers.ducati.com/sitemap.xml', 'https://careers.ducati.com/jobs.php', 'https://careers-ovsgroup.ovs.it/jobs.php?page=2', 'https://fscareers.gruppofs.it/jobs.php?page=2']) {
  const [s, fin, t] = await get(u);
  console.log('P', u, s, t.length, t.slice(0, 160).replace(/\s+/g, ' '), '|', [...new Set((t.match(/(?:href="|"url":")[^"]*(?:view-job|\/jobs?\/[a-z0-9-]+)[^"]*"/gi) || []))].slice(0, 5).join(' '), '| n', (t.match(/view-job\.php\?id=\d+/g) || []).length);
}
const [s, , t] = await get('https://careers.axa.com/api/jobs?country=Italy&page=1&limit=5');
try { const d = JSON.parse(t); console.log('AXAJSON', d.totalCount ?? d.count, JSON.stringify(d.jobs?.[0] || d).slice(0, 800)); } catch {}
