const UA = 'PagaInChiaro/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const prove = [
  ['leonardocompany', 'wd3', 'LeonardoCareerSite'],
  ['eng', 'wd3', 'ExternalCareers'],
  ['iliad', 'wd3', 'Iliad'],
  ['teamsystem', 'wd103', 'TeamSystem'],
];
for (const [t, wd, site] of prove) {
  const url = `https://${t}.${wd}.myworkdayjobs.com/wday/cxs/${t}/${site}/jobs`;
  const r = await fetch(url, { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ appliedFacets: {}, limit: 5, offset: 0, searchText: '' }) });
  const x = await r.text();
  console.log('WD', t, r.status, r.headers.get('retry-after'), r.headers.get('server'), x.slice(0, 300).replace(/\s+/g, ' '));
  await new Promise((ok) => setTimeout(ok, 3000));
}
