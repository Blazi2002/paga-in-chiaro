const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const get = async (u) => (await fetch(u, { headers: { 'User-Agent': UA } })).text();
const e = await get('https://jobs.enel.com/it_IT/careers/JobDetail/24998');
const ld = e.match(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/i);
console.log('ENELLD', ld ? ld[1].replace(/\s+/g, ' ').slice(0, 1500) : 'nessuno');
for (const k of ['Sede', 'Località', 'Location', 'Paese', 'Country', 'Città']) { const i = e.indexOf(k + '</'); if (i > 0) console.log('ENELK', k, e.slice(i - 100, i + 400).replace(/\s+/g, ' ')); }
const r = await get('https://join.cnh.com/sitemap.xml'); const locs = [...r.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const mod = locs.find((l) => /Modena|Torino|Jesi|Lecce/.test(l)) || locs[0];
const c = await get(mod);
console.log('CNHURL', mod);
for (const k of ['data-careersite-propertyid="city"', 'data-careersite-propertyid="location"', 'data-careersite-propertyid="country"', 'jobGeoLocation', 'itemprop="jobLocation"', 'streetAddress']) { const i = c.indexOf(k); if (i > 0) console.log('CNHK', k, c.slice(i - 50, i + 250).replace(/\s+/g, ' ')); }
