// Società a partecipazione pubblica e gestori di servizi pubblici dall'Indice delle pubbliche amministrazioni (indicepa.gov.it, dati aperti): nome,
// codice fiscale, sede e sito ufficiale. Uso: node scripts/bilanci/enti-ipa.mjs
import { gzipSync } from 'node:zlib';
import { delGruppoEscluso } from '../../src/gruppo-escluso.js';
import { scarica, stampa } from './rete.mjs';
const righe = (t) => { const o = []; let r = []; let c = ''; let q = false; for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"') q = true; else if (x === ',') { r.push(c); c = ''; } else if (x === '\n') { r.push(c.replace(/\r$/, '')); o.push(r); r = []; c = ''; } else c += x; } if (c || r.length) { r.push(c); o.push(r); } return o; };
const u = process.argv[2] || 'https://indicepa.gov.it/ipa-dati/datastore/dump/d09adf99-dc10-4349-8c53-27b1e5aa97b6?bom=True';
const t = String(await scarica(u, { ms: 180000, prove: 1 })); const [testa, ...l] = righe(t.replace(/^\ufeff/, '')); console.log('righe', l.length, testa.join('|')); const k = (n) => testa.findIndex((x) => new RegExp(n, 'i').test(x)); const tip = k('tipologia'); const conta = {}; for (const r of l) conta[r[tip]] = (conta[r[tip]] || 0) + 1; console.log(JSON.stringify(conta));
const senza = testa.map((x, i) => (/responsabile|titolo|mail|fax|telefono/i.test(x) ? -1 : i)).filter((i) => i >= 0); const via = (r) => senza.map((i) => r[i]); // mai nomi di persone, mail o telefoni
const com = {}; for (const r of l) { const m = /^comune (?:di |d'|d’)(.+)$/i.exec(r[k('denominazione')] || ''); if (m) com[r[k('codice_comune')]] = m[1].trim(); }
if (process.env.COMUNI) { stampa(com, gzipSync); process.exit(0); }
import('node:fs').then((f) => f.writeFileSync('/tmp/ipa.json', JSON.stringify({ testa: via(testa), l: l.filter((r) => !/pubbliche amministrazioni/i.test(r[tip] || '') && !delGruppoEscluso(...r)).map(via) })));
if (!process.env.MUTO) stampa({ testa: via(testa), l: l.filter((r) => !/pubbliche amministrazioni/i.test(r[tip] || '') && !delGruppoEscluso(...r)).map(via) }, gzipSync);
