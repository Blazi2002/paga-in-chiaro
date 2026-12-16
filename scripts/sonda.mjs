import { htmlInTesto } from '../src/extract.js';
const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const r = await fetch('https://psa-recrute.talent-soft.com/job/job-program-manager_18964.aspx', { headers: { 'User-Agent': UA, Accept: 'text/html' } });
const h = await r.text();
console.log('STELLST', r.status, r.url, h.length);
const t = htmlInTesto(h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')).replace(/\s+/g, ' ');
console.log('STELLTXT', t.slice(0, 3000));
