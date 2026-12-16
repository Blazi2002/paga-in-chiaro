import { daPaginaAnnuncio } from './fonti.mjs';
import { htmlInTesto } from '../src/extract.js';
const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const lista = await (await fetch('https://fscareers.gruppofs.it/jobs.php', { headers: { 'User-Agent': UA } })).text();
const link = [...lista.matchAll(/href="(\.\.\/job\/view-job\.php\?id=[^"]+)"/g)].map((m) => new URL(m[1].replace(/&amp;/g, '&'), 'https://fscareers.gruppofs.it/jobs.php').href);
for (const u of link.slice(0, 2)) {
  const h = await (await fetch(u, { headers: { 'User-Agent': UA } })).text();
  const t = htmlInTesto(h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')).replace(/\s+/g, ' ');
  const g = daPaginaAnnuncio(h, u, { nome: 'FS', luogoPredefinito: 'Italia' });
  console.log('FSPAGE', u.slice(0, 90), h.length, 'RAL@', t.search(/RAL|retribuzion|€/i), t.slice(Math.max(0, t.search(/RAL|retribuzion|€/i) - 100), t.search(/RAL|retribuzion|€/i) + 200));
  console.log('FSGREZZO', JSON.stringify({ ...g, testo: g?.testo?.slice(0, 200) + ' … ' + g?.testo?.length }).slice(0, 700));
}
