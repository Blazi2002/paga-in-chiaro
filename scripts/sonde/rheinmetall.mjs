// Rheinmetall Italia: ci sono annunci italiani con lo stipendio tra gli indirizzi permessi (/en/job/; /it/job/ è vietato da robots.txt)?
// Legge la mappa del sito dichiarata in robots.txt, sceglie i titoli che sembrano italiani e legge solo quelli (al massimo 60). Stampa solo righe brevi.
import { leggiTesto, robotsConsente } from '../rete.mjs';
import { htmlInTesto } from '../../src/extract.js';
const loc = (x) => [...x.matchAll(/<loc>\s*(.*?)\s*<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
let url = loc(await leggiTesto('https://www.rheinmetall.com/sitemap.site_1.xml'));
const mappe = url.filter((u) => /\.xml(?:\?|$)/.test(u)); console.log('MAPPE', mappe.length, 'indirizzi', url.length);
for (const m of mappe.slice(0, 20)) if (await robotsConsente(m)) url = url.concat(loc(await leggiTesto(m)));
const job = [...new Set(url.filter((u) => /\/en\/job\//.test(u)))]; console.log('ANNUNCI /en/job/', job.length, '| altre lingue', url.filter((u) => /\/job\//.test(u)).length);
const ita = job.filter((u) => /\b(?:addett|impiegat|tecnic[oa]|ingegner|operai|responsabil|stage|tirocin|disegnator|progettist|manutentor|montator|collaudator|magazzinier|acquist|buyer|m_f_nb|m_f\b|f_m\b|roma|italia|cagliari|ghedi|musei|domusnovas)/i.test(u.replace(/_+/g, ' ')) || /_m_f_|_f_m_|_m_w_f/i.test(u));
console.log('SEMBRANO ITALIANI', ita.length);
for (const u of ita.slice(0, 60)) {
  if (!(await robotsConsente(u))) { console.log('VIETATO', u); continue; }
  let t; try { t = htmlInTesto(await leggiTesto(u)); } catch (e) { console.log('ERRORE', e.message.slice(0, 80)); if (e.bloccata || e.rallentata) break; continue; }
  if (!/\bItal(?:y|ia)\b|\bRoma\b|\bRome\b|Ghedi|Domusnovas/i.test(t)) continue;
  console.log('ITALIA', u.split('/job/')[1].slice(0, 90), '|', (t.match(/[^\n]{0,60}(?:€|\bEUR\b|\bRAL\b|euro\b)[^\n]{0,60}/i) || ['nessuna cifra'])[0]);
}
process.exit(0);
