// Campione per misurare alla cieca modalità e orario (richiesta di Christian del 22/12, 08:27): annunci online mai etichettati,
// al massimo tre per azienda, prendendone prima uno per ciascuna. L'ordine è mescolato e nel file non c'è il valore mostrato dal sito.
// Uso: node scripts/verifica/campione-modalita.mjs <modalita-orario-….json> <seme> <uscita.json> [remoto ibrido part-time altri]
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { setDiRiferimento } from '../controlla-qualita.mjs';

const [file, seme, uscita, ...q] = process.argv.slice(2);
const quote = q.length ? q.map(Number) : [20, 32, 28, 20];
const { annunci } = JSON.parse(readFileSync(file, 'utf8'));
let s = Number(seme); const caso = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const mescola = (l) => { const v = [...l]; for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(caso() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } return v; };
// mai: quelli già etichettati per la modalità; per ultimi: quelli già visti per altri indicatori (cifre, settori, luoghi, contratto)
const rif = setDiRiferimento();
const mai = new Set([...rif.modalita, ...(rif.orario || [])].map((v) => v.id));
for (const f of ['sources/verifica/campione-2026-12-19.json', 'sources/verifica/campione-cieco-2026-12-21.json', 'sources/verifica/campione-modalita-2026-12-22.json']) if (f !== uscita) for (const a of JSON.parse(readFileSync(f, 'utf8')).campione) mai.add(a.id);
const visti = new Set(Object.values(rif).flat().map((v) => v.id));
for (const f of readdirSync('sources/verifica').filter((x) => /^campione-.*json$/.test(x))) for (const a of JSON.parse(readFileSync(`sources/verifica/${f}`, 'utf8')).campione || []) visti.add(a.id);
const online = new Map(JSON.parse(readFileSync('data/jobs.json', 'utf8')).annunci.map((a) => [a.id, a]));
// Workable ha risposto 429: non si interroga
const buoni = mescola(annunci.filter((a) => !mai.has(a.id) && online.has(a.id) && !/workable\.com/.test(a.url)))
  .sort((a, b) => Number(visti.has(a.id)) - Number(visti.has(b.id)));
// quinto gruppo, facoltativo: annunci che cambiano orario con la regola nuova (campo cambiaOrario)
const gruppi = [...(quote[4] ? [(a) => a.cambiaOrario] : []), ...[(d) => d.modalita === 'Da remoto' && !d.partTime, (d) => d.modalita === 'Ibrido' && !d.partTime, (d) => d.partTime, (d) => d.modalita === 'In sede' && !d.partTime].map((g) => (a) => g(a.dopo))];
if (quote[4]) quote.unshift(quote.pop());
const tot = new Map(); const presi = [];
gruppi.forEach((g, k) => {
  const qui = new Map(); let n = 0;
  for (let giro = 1; giro <= 3 && n < quote[k]; giro++) for (const a of buoni) {
    if (n >= quote[k]) break;
    if (!g(a) || presi.includes(a) || (qui.get(a.azienda) || 0) >= giro || (tot.get(a.azienda) || 0) >= 3) continue;
    presi.push(a); n++; qui.set(a.azienda, (qui.get(a.azienda) || 0) + 1); tot.set(a.azienda, (tot.get(a.azienda) || 0) + 1);
  }
  console.log(`gruppo ${k + 1}: ${n} su ${quote[k]} (online ${annunci.filter((a) => g(a)).length})`);
});
const campione = mescola(presi).map((a, i) => ({ n: i + 1, id: a.id, fonte: online.get(a.id).fonte, azienda: a.azienda, titolo: a.titolo, url: a.url }));
writeFileSync(uscita, JSON.stringify({ creato: new Date().toISOString().slice(0, 10), nota: 'Modalità e orario: annunci online mai etichettati per modalità e orario, da etichettare alla cieca sulla pagina originale (Christian, 22/12 08:27).', campione }, null, 1) + '\n');
console.log(`già visti per altri indicatori: ${presi.filter((a) => visti.has(a.id)).length}`);
console.log(`${campione.length} annunci di ${new Set(campione.map((a) => a.azienda)).size} aziende`);
