// Rheinmetall Italia: ci sono annunci italiani con lo stipendio tra gli indirizzi permessi (/en/job/; /it/job/ è vietato da robots.txt)?
// Legge la mappa del sito dichiarata in robots.txt, legge gli annunci permessi, uno al secondo, e tiene quelli con sede in Italia. Stampa solo righe brevi.
import { leggiTesto, robotsConsente } from '../rete.mjs';
import { htmlInTesto } from '../../src/extract.js';
const loc = (x) => [...x.matchAll(/<loc>\s*(.*?)\s*<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
let url = loc(await leggiTesto('https://www.rheinmetall.com/sitemap.site_1.xml'));
const mappe = url.filter((u) => /\.xml(?:\?|$)/.test(u)); console.log('MAPPE', mappe.length, 'indirizzi', url.length);
for (const m of mappe.slice(0, 20)) if (await robotsConsente(m)) url = url.concat(loc(await leggiTesto(m)));
const job = [...new Set(url.filter((u) => /\/en\/job\//.test(u)))]; console.log('ANNUNCI /en/job/', job.length, '| altre lingue', url.filter((u) => /\/job\//.test(u)).length);
let n = 0; const italia = [];
for (const u of job) {
  let h; try { if (!(await robotsConsente(u))) continue; h = await leggiTesto(u); } catch (e) { if (e.bloccata || e.rallentata) { console.log('FERMATO', e.message.slice(0, 80)); break; } continue; }
  n++; const t = htmlInTesto(h.slice(Math.max(0, h.search(/<h1/i)))).slice(0, 9000);
  const testa = t.slice(0, 700); if (n <= 2) console.log('ESEMPIO', testa.slice(0, 260).replace(/\s+/g, ' '));
  if (!/RWM Italia|Rheinmetall Italia|\bItaly\b|\bRoma\b|\bRome\b|Domusnovas|Ghedi|Musei\b|Italia S\.p\.A/i.test(testa)) continue;
  italia.push(u); console.log('ITALIA', u.split('/job/')[1].slice(0, 80), '|', testa.slice(0, 130).replace(/\s+/g, ' '), '|', (t.match(/[^\n]{0,60}(?:€|\bEUR\b|\bRAL\b)[^\n]{0,60}/i) || ['nessuna cifra'])[0]);
}
console.log('FINE letti', n, 'italiani', italia.length);
process.exit(0);
