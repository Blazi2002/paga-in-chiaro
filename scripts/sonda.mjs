import { htmlInTesto } from '../src/extract.js';
const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const h = await (await fetch('https://psa-recrute.talent-soft.com/job/job-program-manager_18964.aspx?LCID=2057', { headers: { 'User-Agent': UA } })).text();
const t = htmlInTesto(h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')).replace(/\s+/g, ' ');
const i = t.indexOf('City'); console.log('STELL', t.slice(i - 300, i + 300)); console.log('STELLLD', /ld\+json/.test(h), /JobPosting/.test(h));
const j = t.search(/RAL|retribu|salary|€/i); console.log('STELLRAL', j, t.slice(j - 100, j + 200));
const f = await (await fetch('https://fscareers.gruppofs.it/jobs.php', { headers: { 'User-Agent': UA, Accept: 'application/xml, text/xml, application/rss+xml, */*' } })).text();
console.log('FSACC', f.length, (f.match(/view-job\.php\?id=\d+/g) || []).length);
