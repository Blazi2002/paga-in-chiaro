const UA = 'PagaInChiaro/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const get = async (u) => { const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(20000) }); return [r.status, await r.text()]; };
// Workable: chiavi di un annuncio e paginazione
const [s1, t1] = await get('https://jobs.workable.com/api/v1/jobs?location=Italy');
const d1 = JSON.parse(t1);
const j = d1.jobs[0];
const ridotto = Object.fromEntries(Object.entries(j).map(([k, v]) => [k, typeof v === 'string' ? v.slice(0, 120) : v]));
console.log('WORKABLE keys', Object.keys(j), '\nesempio', JSON.stringify(ridotto).slice(0, 2500));
console.log('per pagina', d1.jobs.length, 'totale', d1.totalSize);
for (const p of ['pageToken', 'nextPageToken', 'page_token']) {
  const [s, t] = await get(`https://jobs.workable.com/api/v1/jobs?location=Italy&${p}=${encodeURIComponent(d1.nextPageToken)}`);
  try { const d = JSON.parse(t); console.log('param', p, s, d.jobs?.[0]?.id, d.jobs?.[0]?.id === j.id ? 'UGUALE (ignorato)' : 'diverso'); } catch { console.log('param', p, s); }
}
const paesi = {};
for (const x of d1.jobs) { const k = JSON.stringify(x.location || x.locations?.[0] || '').slice(0, 80); paesi[k] = (paesi[k] || 0) + 1; }
console.log('luoghi', Object.entries(paesi).slice(0, 15));
// SmartRecruiters: filtro paese
for (const q of ['country=it', 'locationCountry=it', 'location=Italia', 'countryCode=it', 'q=&location.country=it']) {
  const [s, t] = await get(`https://jobs.smartrecruiters.com/sr-jobs/search?${q}&limit=5`);
  try { const d = JSON.parse(t); console.log('SR', q, s, d.totalFound, d.content?.map((c) => c.location?.country).join(',')); } catch { console.log('SR', q, s, t.slice(0, 100)); }
}
