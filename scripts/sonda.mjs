const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const get = async (u) => { try { const r = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) }); return [r.status, r.url, await r.text()]; } catch (e) { return [0, u, e.message]; } };
for (const p of ['it_IT/jobsuche', 'it_IT/careers', 'it_IT/unicredit', 'it_IT/italy', 'en_GB/careers', 'it_IT/lavoraconnoi', 'it_IT/jobs']) {
  const [s, fin, t] = await get(`https://careers.unicredit.eu/${p}/SearchJobs/feed/?jobRecordsPerPage=3`);
  console.log('UC', p, s, (t.match(/<item>/g) || []).length, (t.match(/<title><!\[CDATA\[([^\]]+)/g) || []).slice(0, 4).join(' | '));
}
const [s, , h] = await get('https://careers.unicredit.eu/');
console.log('UCHOME', s, [...new Set((h.match(/careers\.unicredit\.eu\/[a-z]{2}_[A-Z]{2}\/[a-zA-Z]+/g) || []))].slice(0, 20).join(' '));
const [s2, , e] = await get('https://jobs.enel.com/it_IT/careers');
const i = e.indexOf('JobDetail/24998'); console.log('ENELCARD', e.slice(i - 200, i + 1500).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 900));
