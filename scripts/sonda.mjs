const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const get = async (u, o = {}) => { try { const r = await fetch(u, { headers: { 'User-Agent': UA, ...(o.headers || {}) }, method: o.method || 'GET', body: o.body, signal: AbortSignal.timeout(20000) }); return [r.status, await r.text()]; } catch (e) { return [0, e.message]; } };
for (const u of ['https://cg-jobstream-api.azurewebsites.net/api/job-search?page=1&size=3&country_code=it-it', 'https://cg-jobstream-api.azurewebsites.net/api/job-search?page=1&size=3&country=it-it']) {
  const [s, t] = await get(u); console.log('CAPG', u, s, t.slice(0, 1200).replace(/\s+/g, ' '));
}
const [rs, rh] = await get('https://www.reply.com/it/about/careers/un/job-search');
for (const m of rh.matchAll(/api\.reply\.com[^"'\s]{0,120}/g)) console.log('REPLYAPI', rh.slice(m.index - 200, m.index + 150).replace(/\s+/g, ' '));
for (const u of ['https://api.reply.com/api/jobs?lang=it&country=IT', 'https://www.reply.com/it/about/careers/un/job-search/feed']) { const [s, t] = await get(u); console.log('REPLYTRY', u, s, t.slice(0, 300).replace(/\s+/g, ' ')); }
const [ms, mh] = await get('https://lavoraconnoi.mps.it/careersection/ex/joblist.ftl');
console.log('MPS', ms, mh.length, mh.slice(0, 200).replace(/\s+/g, ' '), (mh.match(/jobdetail\.ftl\?job=[^"&']+/g) || []).slice(0, 5).join(' '), 'portal', (mh.match(/portal=\d+/) || [])[0]);
const [is, ih] = await get('https://irenfutura.gruppoiren.it/irenlavoraconnoi/Default.aspx?tabid=201&jobid=AV12441');
console.log('IRENDET', is, ih.length, /JobPosting/.test(ih), ih.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 2500));
const [il, lh] = await get('https://irenfutura.gruppoiren.it/irenlavoraconnoi/Default.aspx?tabid=188');
console.log('IRENLIST', lh.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 1500));
const [rb, rt] = await get('https://irenfutura.gruppoiren.it/robots.txt'); console.log('IRENROBOTS', rb, rt.slice(0, 300));
const [mb, mt] = await get('https://lavoraconnoi.mps.it/robots.txt'); console.log('MPSROBOTS', mb, mt.slice(0, 300));
