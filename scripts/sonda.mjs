import { htmlInTesto } from '../src/extract.js';
const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const get = async (u) => { try { const r = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) }); return [r.status, await r.text()]; } catch (e) { return [0, e.message]; } };
const [, e] = await get('https://jobs.enel.com/it_IT/careers');
const ids = [...e.matchAll(/JobDetail\/(\d+)[^"]*"[\s\S]{0,1500}?article__header__text__title[^>]*>\s*([^<]+)<[\s\S]{0,400}?<\/[a-z]+>\s*([^<]{0,120})/g)].slice(0, 3);
const ita = [...e.matchAll(/JobDetail\/(\d+)/g)].length;
console.log('ENELN', ita, (e.match(/Italia|Italy/g) || []).length);
const j = e.indexOf('Italia |'); console.log('ENELIT', e.slice(j - 1500, j + 100).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(-600));
const idIt = (e.slice(Math.max(0, j - 3000), j).match(/JobDetail\/(\d+)/g) || []).pop();
if (idIt) { const [, d] = await get('https://jobs.enel.com/it_IT/careers/' + idIt); const t = htmlInTesto(d.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')).replace(/\s+/g, ' '); const k = t.search(/Italia/); console.log('ENELDET', idIt, t.slice(Math.max(0, k - 300), k + 300)); console.log('ENELRAL', (t.match(/.{0,80}(RAL|retribuzion|€).{0,120}/i) || [''])[0]); }
const [s, sm] = await get('https://careers.unicredit.eu/jobsuche/sitemap_index.xml'); console.log('UCSM', s, sm.slice(0, 400).replace(/\s+/g, ' '));
const [s2, rb] = await get('https://careers.unicredit.eu/robots.txt'); console.log('UCROB', (rb.match(/Sitemap:[^\n]+/g) || []).join(' '));
