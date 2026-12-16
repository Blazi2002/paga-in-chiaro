// Sonda: dove sta lo stipendio nelle pagine Hunters Group, e cosa legge oggi il lettore.
import { htmlInTesto } from '../src/extract.js';
const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
for (const u of ['https://huntersgroup.com/it/new-job-offer/backend-developer-c-python-node-js/', 'https://huntersgroup.com/it/new-job-offer/ingegnere-idraulico/']) {
  const html = await (await fetch(u, { headers: { 'User-Agent': UA } })).text();
  const corpo = (html.match(/<main[\s\S]*?<\/main>/i) || html.match(/<article[\s\S]*?<\/article>/i) || [html])[0]
    .replace(/<(script|style|nav|header|footer|form|noscript)[\s\S]*?<\/\1>/gi, ' ');
  const t = htmlInTesto(corpo).slice(0, 12000);
  console.log('\n=====', u, 'main?', /<main/i.test(html), 'article?', /<article/i.test(html), 'len', t.length);
  console.log('TESTO:', t.slice(0, 2500).replace(/\s+/g, ' '));
  const re = /\d{2}[.\s]?\d{3}|\d{2}\s?[kK]\b|€/g; let m, n = 0;
  while ((m = re.exec(t)) && n++ < 8) console.log('NUM @' + m.index + ':', t.slice(Math.max(0, m.index - 150), m.index + 80).replace(/\s+/g, ' '));
  const i = html.indexOf('RAL:'); if (i > 0) console.log('HTML RAL:', html.slice(i - 400, i + 200).replace(/\s+/g, ' '));
}
