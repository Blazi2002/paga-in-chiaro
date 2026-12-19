// Campione per la verifica indipendente: N annunci a caso dal pubblicato, stratificati per settore e per fonte.
// Ogni settore riceve una quota proporzionale (almeno 6); dentro il settore si pesca a turno tra le fonti,
// così anche le fonti piccole entrano nel campione. Seme fisso: il campione si può rifare uguale.
// Uso: node scripts/verifica/campione.mjs [N] [seme]
import { readFileSync, writeFileSync } from 'node:fs';
const N = Number(process.argv[2] || 200);
let seme = Number(process.argv[3] || 20261219);
const caso = () => ((seme = (seme * 1103515245 + 12345) % 2147483648) / 2147483648);
const mescola = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(caso() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dati = JSON.parse(readFileSync('data/jobs.json', 'utf8'));
const annunci = dati.annunci;
const fonteDi = (a) => (a.tramite || a.fonte === 'agenzia' ? `agenzia:${a.tramite || a.azienda}` : `${a.fonte}:${a.azienda}`);
const perSettore = {};
for (const a of annunci) (perSettore[a.area] ||= []).push(a);
const settori = Object.keys(perSettore);
const MIN = 6;
let quote = Object.fromEntries(settori.map((s) => [s, Math.max(MIN, Math.round((N * perSettore[s].length) / annunci.length))]));
// riporta il totale a N togliendo dai settori più grandi
let tot = Object.values(quote).reduce((x, y) => x + y, 0);
while (tot > N) { const s = settori.sort((a, b) => quote[b] - quote[a])[0]; quote[s]--; tot--; }
while (tot < N) { const s = settori.sort((a, b) => perSettore[b].length / quote[b] - perSettore[a].length / quote[a])[0]; quote[s]++; tot++; }
const scelti = [];
for (const s of settori) {
  const gruppi = {};
  for (const a of mescola([...perSettore[s]])) (gruppi[fonteDi(a)] ||= []).push(a);
  const chiavi = mescola(Object.keys(gruppi));
  let i = 0;
  while (scelti.filter((a) => a.area === s).length < Math.min(quote[s], perSettore[s].length)) {
    const g = gruppi[chiavi[i % chiavi.length]];
    if (g.length) scelti.push(g.shift());
    i++;
  }
}
const out = scelti.map((a, n) => ({ n: n + 1, id: a.id, fonte: a.fonte, gruppo: fonteDi(a), azienda: a.azienda, tramite: a.tramite || null, titolo: a.titolo, area: a.area,
  luogo: a.luogo, citta: a.citta || null, provincia: a.provincia || null, regione: a.regione || null, modalita: a.modalita, ral: a.ral, ralAnnua: a.ralAnnua, soloFatti: Boolean(a.soloFatti), url: a.url }));
const file = `sources/verifica/campione-${dati.aggiornato || new Date().toISOString().slice(0, 10)}.json`;
writeFileSync(file, JSON.stringify({ creato: new Date().toISOString(), seme: Number(process.argv[3] || 20261219), totalePubblicato: annunci.length, quote, campione: out }, null, 1) + '\n');
console.log(file, out.length, 'annunci;', new Set(out.map((a) => a.gruppo)).size, 'fonti diverse');
console.log(JSON.stringify(quote));
