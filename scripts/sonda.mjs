const UA = 'PagaInChiaro/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
async function post(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
  return [r.status, await r.text()];
}
const base = 'https://leonardocompany.wd3.myworkdayjobs.com/wday/cxs/leonardocompany/LeonardoCareerSite';
const [s, t] = await post(`${base}/jobs`, { appliedFacets: {}, limit: 20, offset: 0, searchText: '' });
console.log('JOBS', s, t.length);
const d = JSON.parse(t);
console.log('keys', Object.keys(d), 'total', d.total);
console.log('posting0', JSON.stringify(d.jobPostings?.[0]));
console.log('facets', JSON.stringify(d.facets).slice(0, 3000));
const path = d.jobPostings?.[0]?.externalPath;
const r2 = await fetch(`${base}${path}`, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
const t2 = await r2.text();
const d2 = JSON.parse(t2);
const info = d2.jobPostingInfo || {};
console.log('DETAIL', r2.status, Object.keys(d2), Object.keys(info));
console.log('info', JSON.stringify({ ...info, jobDescription: (info.jobDescription || '').replace(/<[^>]+>/g, ' ').slice(0, 1500) }).slice(0, 2500));
// root redirect
for (const u of ['https://leonardocompany.wd3.myworkdayjobs.com/', 'https://thales.wd3.myworkdayjobs.com/', 'https://mbda.wd3.myworkdayjobs.com/']) {
  try { const r = await fetch(u, { redirect: 'manual', headers: { 'User-Agent': UA } }); console.log('ROOT', u, r.status, r.headers.get('location')); } catch (e) { console.log('ROOT', u, e.message); }
}
