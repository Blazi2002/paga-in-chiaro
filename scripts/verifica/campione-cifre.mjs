// Campione per la misura delle cifre alla cieca (richiesta di Christian del 21/12): N annunci pubblicati e mai
// usati in campioni precedenti, stratificati per come è stata trovata la cifra (campo strutturato o testo) e per
// periodo (anno, mese, ora). Ogni strato ha almeno MIN annunci, il resto in proporzione; dentro lo strato si pesca
// a turno tra le fonti. Seme fisso: il campione si può rifare uguale. Le etichette si scrivono leggendo la pagina
// originale (salvata nel repository privato da verifica.yml) senza guardare la cifra pubblicata.
// Uso: node scripts/verifica/campione-cifre.mjs [N] [seme] [--una-per-azienda]
// --una-per-azienda (Christian, 22/12, 09:06): aziende tutte diverse, fuori anche gli annunci delle letture "pagine"; esce in campione-cifre-nuovo-<data>.json
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const UNA = process.argv.includes('--una-per-azienda');
const N = Number(process.argv[2] || 100);
const SEME = Number(process.argv[3] || 20261221);
let seme = SEME;
const caso = () => ((seme = (seme * 1103515245 + 12345) % 2147483648) / 2147483648);
const mescola = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(caso() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const MIN = UNA ? 6 : 10;

const dati = JSON.parse(readFileSync('data/jobs.json', 'utf8'));
const giaVisti = new Set(readdirSync('sources/verifica').filter((f) => f.startsWith('campione') && (UNA || !f.includes('-pagine-')))
  .flatMap((f) => (JSON.parse(readFileSync(`sources/verifica/${f}`, 'utf8')).campione || []).map((a) => a.id)));
const annunci = dati.annunci.filter((a) => !giaVisti.has(a.id) && a.url);
const fonteDi = (a) => (a.tramite || a.fonte === 'agenzia' ? `agenzia:${a.tramite || a.azienda}` : `${a.fonte}:${a.azienda}`);
const stratoDi = (a) => `${/campo/.test(a.ral?.dichiarata || '') ? 'campo' : 'testo'}-${a.ral?.periodo || 'anno'}`;

const perStrato = {};
for (const a of annunci) (perStrato[stratoDi(a)] ||= []).push(a);
const strati = Object.keys(perStrato).filter((s) => perStrato[s].length >= 3); // strati quasi vuoti (1 annuncio) restano fuori
const popolazione = strati.reduce((t, s) => t + perStrato[s].length, 0);
const quote = Object.fromEntries(strati.map((s) => [s, Math.min(perStrato[s].length, Math.max(MIN, Math.round((N * perStrato[s].length) / popolazione)))]));
let tot = Object.values(quote).reduce((x, y) => x + y, 0);
while (tot > N) { const s = [...strati].sort((a, b) => quote[b] - quote[a])[0]; quote[s]--; tot--; }
while (tot < N) { const s = [...strati].filter((x) => quote[x] < perStrato[x].length).sort((a, b) => perStrato[b].length / quote[b] - perStrato[a].length / quote[a])[0]; quote[s]++; tot++; }

const usate = new Set(); const nomeAzienda = (a) => String(a.azienda || '').toLowerCase().replace(/[^a-zà-ú0-9]/g, '');
const scelti = [];
for (const s of strati.sort()) {
  const gruppi = {};
  for (const a of mescola([...perStrato[s]])) (gruppi[fonteDi(a)] ||= []).push(a);
  const chiavi = mescola(Object.keys(gruppi));
  let presi = 0; let i = 0;
  while (presi < quote[s] && (!UNA || chiavi.some((k) => gruppi[k].length))) {
    if (UNA) { const g = gruppi[chiavi[i++ % chiavi.length]]; const k = g.findIndex((a) => !usate.has(nomeAzienda(a))); if (k < 0) { g.length = 0; continue; } const [a] = g.splice(k, 1); usate.add(nomeAzienda(a)); scelti.push({ ...a, strato: s }); presi++; continue; }
    const g = gruppi[chiavi[i % chiavi.length]];
    if (g.length) { scelti.push({ ...g.shift(), strato: s }); presi++; }
    i++;
  }
}
mescola(scelti); // ordine casuale: le parti sviluppo (n dispari) e prova (n pari) si mescolano tra gli strati
const out = scelti.map((a, n) => ({ n: n + 1, id: a.id, strato: a.strato, fonte: a.fonte, gruppo: fonteDi(a), azienda: a.azienda, tramite: a.tramite || null, titolo: a.titolo, url: a.url }));
const pesi = Object.fromEntries(strati.map((s) => [s, perStrato[s].length]));
const file = `sources/verifica/campione-cifre-${UNA ? 'nuovo-' : ''}${dati.aggiornato}.json`;
writeFileSync(file, JSON.stringify({ creato: new Date().toISOString(), seme: SEME, totalePubblicato: popolazione,
  nota: 'Il campione non riporta la cifra pubblicata: le etichette si scrivono alla cieca dalla pagina originale.', quote, pesi, campione: out }, null, 1) + '\n');
console.log(file, out.length, 'annunci;', new Set(out.map((a) => a.gruppo)).size, 'fonti diverse');
console.log('quote', JSON.stringify(quote), 'pesi', JSON.stringify(pesi));
