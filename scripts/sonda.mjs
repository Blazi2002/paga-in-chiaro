const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const r = await fetch('https://cg-jobstream-api.azurewebsites.net/api/job-search?page=1&size=2&country_code=it-it', { headers: { 'User-Agent': UA } });
const d = await r.json();
const j = d.data[0];
console.log('CAPKEYS', Object.keys(j).join(','));
console.log('CAPJOB', JSON.stringify({ ...j, description: (j.description || '').length }).slice(0, 1500));
const t = (d.data.map((x) => x.description).join(' ')).replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ');
console.log('CAPRAL', (t.match(/(RAL|retribuzion|€)[^.]{0,100}/gi) || []).slice(0, 4).join(' | '));
