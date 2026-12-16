import { htmlInTesto } from '../src/extract.js';
const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
for (const acc of ['text/html,application/xhtml+xml,*/*;q=0.8', 'text/html,application/json,*/*']) {
  for (const u of ['https://fscareers.gruppofs.it/jobs.php?page=1', 'https://fscareers.gruppofs.it/jobs.php']) {
    try { const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: acc }, signal: AbortSignal.timeout(30000) }); const t = await r.text(); console.log('FS', acc.slice(0, 20), u, r.status, t.length, (t.match(/view-job\.php\?id=\d+/g) || []).length); } catch (e) { console.log('FS', u, 'ERR', e.message); }
  }
}
const f = await (await fetch('https://careers.unicredit.eu/en_GB/jobsuche/SearchJobs/feed/?jobRecordsPerPage=5', { headers: { 'User-Agent': UA } })).text();
console.log('UCFEED', f.slice(0, 1500).replace(/\s+/g, ' '));
const link = (f.match(/<link>([^<]+JobDetail[^<]+)<\/link>/) || [])[1];
if (link) { const h = await (await fetch(link, { headers: { 'User-Agent': UA } })).text(); const t = htmlInTesto(h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')).replace(/\s+/g, ' '); const i = t.search(/Location|Standort|Sede|Città|City/); console.log('UCPAGE', link, /JobPosting/.test(h), t.slice(Math.max(0, i - 200), i + 400)); }
const o = await (await fetch('https://careers-ovsgroup.ovs.it/job/view-job.php?id=9085-sales-assistant-stefanel-ventimiglia-ventimiglia&language=it', { headers: { 'User-Agent': UA } })).text();
const ld = o.match(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/i);
console.log('OVSLD', ld ? ld[1].replace(/\s+/g, ' ').slice(0, 1200) : 'no ld', /itemtype="https?:\/\/schema\.org\/JobPosting"/.test(o));
const m = await (await fetch('https://careers.mcdonalds.it/jobs?page=2', { headers: { 'User-Agent': UA } })).text();
console.log('MCD', (m.match(/\/job\/P\d+-\d+/g) || []).slice(0, 3).join(' '), (m.match(/[?&](page|p|offset|start)=\d+/g) || []).slice(0, 5).join(' '), (m.match(/(\d+)\s*(?:posizioni|offerte|jobs|results|risultati)/i) || [])[0]);
