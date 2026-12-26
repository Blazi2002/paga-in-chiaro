// Rilettura da zero (regola del 24/12: 10 aziende ogni 50): riscarica il documento e stampa le righe della pagina intorno alle voci, senza dire
// quale cifra abbiamo noi. Uso: node scripts/bilanci/rilettura.mjs azienda,azienda
import { execFileSync } from 'node:child_process';
import { bilanciTutti } from './tutte.mjs';
import { scarica, fileDi } from './rete.mjs';
const D = bilanciTutti().aziende; const RX = /^(?:\d* ?)?(?:net |total )?(?:ricavi|revenues?|personnel|payroll|staff|cost[oi] del (?:lavoro|personale)|risultato|profit|avanzo|personale)\b|avanzo|net profit|average (?:number|workforce)|media dei dipendenti|organico|margine d.{0,3}intermediazione|spese per il personale|personale dipendente|quadri direttivi|restante personale|ricavi delle vendite|valore della produzione|costi per il personale|costi? del personale|utile|perdita d|patrimonio netto|dipendenti|totale|numero medio|31[-/. ]?(?:12|dicembre)|migliaia|euro/i;
for (const s of process.argv[2].split(',')) {
  const b = D[s]; const y = Object.keys(b.documenti).sort().at(-1); const u = b.documenti[y].pdf; const solo = process.argv[3]?.split(','); const pag = [...new Set(Object.values(b.cifre).flatMap((l) => Object.entries(l).filter(([v]) => !solo || solo.includes(v)).map(([, c]) => c.p)))].sort((p, q) => p - q); console.log('###', s, y, pag.join(','));
  try { await scarica(u, { ms: 90000, prove: 1 }); for (const p of pag) { const t = execFileSync('pdftotext', ['-layout', '-f', String(p), '-l', String(p), fileDi(u), '-'], { maxBuffer: 1e8 }).toString().split('\n').map((x) => x.replace(/\s+/g, ' ').trim()); console.log('== p', p); for (const x of t.filter((r) => (solo ? /dipendenti|numero medio|organico|forza|dirigenti|impiegati|operai|^totale|^\d[\d ,.]*$/i : RX).test(r) && r.length < 130 && !/fiscal|imposte|crediti|debiti|attivo|finanziar/i.test(r)).slice(0, 22)) console.log(x); } } catch (e) { console.log('non letto', e.message); }
}
