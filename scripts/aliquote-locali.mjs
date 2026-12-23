// "Stipendio netto": tabella delle addizionali comunali 2026 dall'elenco ufficiale del Dipartimento delle Finanze.
//   node scripts/aliquote-locali.mjs elenco.csv   (il CSV si scarica da GitHub: vedi FONTE_COMUNI)
// Entra solo quello che si legge senza dubbi: aliquota unica o scaglioni che si susseguono, con al massimo un'esenzione per tutti.
// Il resto resta "null": nel sito l'aliquota la scrive l'utente (regola 14, 23/12/2026).
import { readFileSync, writeFileSync } from 'node:fs';
export const FONTE_COMUNI = 'https://www1.finanze.gov.it/finanze2/dipartimentopolitichefiscali/fiscalitalocale/nuova_addcomirpef/download/download.php?anno=2026';

// Comuni con l'esenzione scritta in modo particolare, letti a mano il 23/12/2026 sull'elenco ufficiale: quanto vale per un lavoratore dipendente senza altri redditi.
// "inferiore a" = un centesimo in meno. Le esenzioni per pensionati, invalidità, famiglie numerose o ISEE non sono considerate.
export const A_MANO = { G478: 12500, G535: 15000, E506: 12500, B950: 12000, C013: 13500, G187: 7999.99, A535: 7999.99, F844: 10999.99, G843: 9999.99, L109: 0, E207: 0, F592: 10999.99, A024: 8174 };
const num = (s) => { const t = String(s).trim().replace(/^,/, '0,').replace(',', '.'); return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN; };
const euro = (s) => { const m = s.match(/\d[\d.]*(?:,\d{1,2})?/g); return m ? m.map((x) => Number(x.replace(/\./g, '').replace(',', '.'))) : []; };
export function leggiRiga(x) {
  if (/INAPPLICABILI/.test(x.NOTE)) return null;
  if (!x.FASCIA && x.ALIQUOTA === '0*') return { e: 0, a: 0, ufficio: true }; // nessuna aliquota inviata dal Comune: il Dipartimento scrive 0
  let e = 0; let unica = null; const sc = [];
  for (let i = 1; i <= 12; i++) {
    const al = x[i === 1 ? 'ALIQUOTA' : `ALIQUOTA_${i}`]; const f = (x[i === 1 ? 'FASCIA' : `FASCIA_${i}`] || '').trim(); if (!f && !al) continue;
    const a = num(al); if (Number.isNaN(a) || a > 1.3) return null;
    if (/^aliquota unica$/i.test(f)) { if (unica !== null) return null; unica = a; continue; }
    if (/^esenzione/i.test(f)) { const m = /^esenzione per redditi imponibili fino a euro ([\d.]+,\d\d)$/i.exec(f); if (a !== 0) return null; if (x.CODICE_CATASTALE in A_MANO) { e = A_MANO[x.CODICE_CATASTALE]; continue; } if (!m || e) return null; e = euro(m[1])[0]; if (e > 60000) return null; continue; }
    if (/^applicabile/i.test(f)) {
      const v = euro(f); const oltre = /oltre/i.test(f) && v.length === 1; const da = /\bda\b|oltre/i.test(f) || v.length === 2; if (!v.length || v.length > 2 || /pension|figli|disab|isee|autonom/i.test(f)) return null;
      sc.push(oltre ? [v[0], Infinity, a] : v.length === 2 ? [v[0], v[1], a] : da ? [v[0], Infinity, a] : [0, v[0], a]); continue;
    }
    return null;
  }
  if (unica !== null) return sc.length ? null : { e, a: unica };
  if (!sc.length) return null;
  sc.sort((p, q) => p[0] - q[0]); let prima = 0; const out = [];
  for (const [da, a, al] of sc) { if (Math.abs(da - prima) > 1 || a <= da) return null; out.push([a === Infinity ? null : Math.round(a), al]); prima = a; }
  if (prima !== Infinity || out.some(([l]) => l !== null && ![15000, 28000, 50000].includes(l))) return null; // solo gli scaglioni dell'IRPEF: altro è un errore di scrittura
  return out.every(([, q]) => q === out[0][1]) ? { e, a: out[0][1] } : { e, a: out };
}
const MINUSCOLE = new Set(['di', 'del', 'della', 'dello', 'dei', 'degli', 'delle', 'da', 'dal', 'in', 'con', 'e', 'a', 'al', 'alla', 'allo', 'ai', 'su', 'sul', 'sulla', 'nel', 'nella', 'per', 'la', 'il', 'lo', 'le', 'ed', 'tra', 'fra', 'sopra', 'sotto', 'presso']);
export function nomeComune(s) {
  const t = s.trim().toLowerCase().replace(/([aeiou])'(?=\s|$|-|\/)/g, (m, v) => ({ a: 'à', e: 'è', i: 'ì', o: 'ò', u: 'ù' }[v]));
  return t.replace(/[^\s\-/']+/g, (p, i) => (i > 0 && MINUSCOLE.has(p) ? p : p[0].toUpperCase() + p.slice(1))).replace(/\b(D|L|Dell|Dall|Nell|All|Sant|Sull)'(\p{L})/gu, (m, a, b, i) => `${i > 0 && a !== 'Sant' && a !== 'L' ? a.toLowerCase() : a}'${b.toUpperCase()}`);
}
export function leggiCsv(testo) { const [t, ...r] = testo.replace(/\r/g, '').split('\n').filter(Boolean); const k = t.split(';'); return r.map((x) => { const v = x.split(';'); return Object.fromEntries(k.map((c, i) => [c, v[i] ?? ''])); }); }
if (process.argv[1]?.endsWith('aliquote-locali.mjs')) {
  const l = leggiCsv(readFileSync(process.argv[2], 'utf8')); let vuoti = 0;
  const comuni = l.map((x) => { const r = leggiRiga(x); if (!r) vuoti++; return [nomeComune(x.COMUNE), x.PR, r ? r.e : null, r ? r.a : null]; }).sort((a, b) => a[0].localeCompare(b[0], 'it') || a[1].localeCompare(b[1]));
  writeFileSync('data/netto/comuni.json', `${JSON.stringify({ anno: 2026, fonte: FONTE_COMUNI, letto: '2026-12-23', nota: '[comune, provincia, esente fino a, aliquota % oppure scaglioni [fino a, %]]; null = non leggibile con certezza', comuni }).replace(/\],\[(?=")/g, '],\n[')}\n`);
  console.log(`${comuni.length} comuni, ${vuoti} da inserire a mano`);
}
