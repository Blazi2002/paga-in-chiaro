// Trova i bilanci annuali sul sito ufficiale di un'azienda, partendo dalla pagina per gli investitori. Al massimo 16 pagine per sito, 1 richiesta al
// secondo, robots.txt sempre. Uso: node scripts/bilanci/trova-documenti.mjs azienda=https://... azienda=https://...
import { gzipSync } from 'node:zlib';
import { scarica, stampa } from './rete.mjs';
import { dominioBase } from '../rete.mjs';
import { delGruppoEscluso } from '../../src/gruppo-escluso.js';
const PAGINA = /investor|investit|finanz|financ|bilanc|relazion|annual|report|risultat|result|document|archiv/i; const DOC = /\.(?:pdf|zip|xbri|xhtml)(?:$|[?/#])|\/file\/|download/i;
const ANNO = /(?:19|20)\d\d/g; const SI = /annual|relazione[-_ %20]*finanziaria|bilanc|relazione[-_ %20]*annuale|integrat|esef|ixbrl|financial[-_ %20]*(?:report|statement)|consolidat|fascicolo|\brfa\b|xbri/i;
const NO = /semestr|half|interim|trimestr|quarter|\bq[1-4]\b|[1-4]q|9m|nove mesi|resocont|remuner|governance|governo|corporate-gov|present|press|comunicat|transcript|notice|avviso|verbal|statut|parere|sindacal|collegio|assemblea|dividend|webcast|prospect|prospetto-inf|emtn|bond|green|policy|codice|ethic|sustainab|sostenib|dnf|non[-_ ]finanz|esg|tax|climat|30[-_.]?0?6|0?6[-_.]?30|giugno|june|marzo|settembre|march-31/i;
const out = {};
setTimeout(() => { console.log('tempo finito'); stampa(out, gzipSync); setTimeout(() => process.exit(0), 3000); }, Number(process.env.AZ_FINE || 6) * 60000).unref();
const permessa = (x) => { const [n, u] = x.split(/=(.*)/s); return !delGruppoEscluso(n.replace(/-/g, ' '), dominioBase(new URL(u).host).split('.')[0].replace(/-/g, ' ')); }; // chi è escluso non si apre nemmeno
await Promise.all(process.argv.slice(2).filter(permessa).map(async (x) => {
  const i = x.indexOf('='); const nome = x.slice(0, i); const inizio = x.slice(i + 1); const casa = dominioBase(new URL(inizio).host); const viste = new Set(); const fila = [[inizio, 9]]; const docs = new Map(); let lette = 0; const note = [];
  while (fila.length && lette < 16) {
    fila.sort((a, b) => b[1] - a[1]); const [u] = fila.shift(); if (viste.has(u)) continue; viste.add(u); let h; try { h = String(await scarica(u, { nuovo: true, ms: 25000, prove: 0 })); lette++; } catch (e) { note.push(`${u.slice(0, 90)}: ${e.message.slice(0, 60)}`); if (e.bloccata || e.rallentata) break; continue; }
    h = h.slice(0, 4e6); const l = []; for (const z of h.split(/<a\s/i).slice(1)) { const g = z.indexOf('>'); if (g < 0 || g > 6000) continue; const tag = z.slice(0, g); const r = /href=(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i.exec(tag); if (!r) continue; const c = z.indexOf('</a', g); l.push([r[1] || r[2] || r[3], `${(/aria-label="([^"]*)"/.exec(tag) || [])[1] || ''} ${z.slice(g + 1, c < 0 || c - g > 3000 ? g + 300 : c).replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim()]); }
    for (const w of h.replace(/\\?\/|\\u002[fF]/g, '/').split(/["'\s<>\\;()]+/)) if (w.length < 600 && /^(?:https?:\/\/|\/).+\.(?:pdf|zip|xbri|xhtml)$/i.test(w)) l.push([w, '']);
    for (const [r, t] of l) { let v; try { v = new URL(r.replace(/&amp;/g, '&'), u); } catch { continue; } if (!/^https?:$/.test(v.protocol)) continue; const s = `${decodeURIComponent(v.pathname.replace(/%(?![0-9a-f]{2})/gi, ''))} ${t}`;
      if (DOC.test(v.pathname)) { const k = v.href; const f = s.split('/').slice(-1)[0] + ' ' + t; if (SI.test(f) && !NO.test(f)) { const y = [...(f.match(ANNO) || [])].map(Number).filter((n) => n >= 2020 && n <= 2026); if (!docs.has(k) || (t && !docs.get(k).t)) docs.set(k, { u: k, t: t.slice(0, 90), y }); } continue; }
      if (dominioBase(v.host) !== casa || !PAGINA.test(s) || /\/en(?:[-/]|$)|\/(?:fr|de|es|zh|cn)\//.test(v.pathname) !== /\/en(?:[-/]|$)/.test(new URL(inizio).pathname)) continue; v.hash = ''; if (viste.has(v.href)) continue; const p = (/bilanc|relazion|annual|financial-?(?:report|statement)|rendicont/i.test(s) ? 5 : 0) + (/202[1-5]/.test(s) ? 2 : 0) + (/investor|investit/i.test(s) ? 2 : 0) - (/present|news|comunicat|press|calendar|governance|sosten|sustain|titolo|share|azion/i.test(s) ? 4 : 0); fila.push([v.href, p]); }
  }
  out[nome] = { docs: [...docs.values()], note, lette }; console.log(nome, 'pagine', lette, 'documenti', docs.size, note.slice(0, 2).join(' | ').slice(0, 170));
}));
stampa(out, gzipSync);
