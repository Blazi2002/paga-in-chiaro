// Rifà solo i titoli in cui l'AI aveva letto cookie o presentazione al posto delle mansioni (Christian, 24/12, 01:47; spesa massima 1 $).
// Non tocca data/settori-ai.json: scrive le risposte nuove accanto alle vecchie in data/verifica/settori-rifatti-<data>.json, da guardare a mano;
// si applicano con: node scripts/settori-rifai.mjs --applica <file> [--tranne "chiave;chiave"].
// Uso sul runner, a giro finito: node scripts/settori-rifai.mjs --conta | --spesa 0.9. Nessuna richiesta ai siti: usa i testi già letti (cache privata).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { classificaGruppo, chiaveCache, costo, lettoMale, versioneDefinizioni, MODELLO } from '../src/settori-ai.js';
import { settoreForzato } from '../src/settori.js';
import { normalizza } from '../src/normalizza.js';

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const FILE = 'data/settori-ai.json'; const cache = JSON.parse(readFileSync(FILE, 'utf8')); const oggi = new Date().toISOString().slice(0, 10);
const salva = () => writeFileSync(FILE, JSON.stringify(cache, null, 0).replace(/},"/g, '},\n"') + '\n');
if (arg('--applica')) {
  const tranne = new Set((arg('--tranne') || '').split(';').map((x) => x.trim()).filter(Boolean)); let n = 0;
  for (const [k, x] of Object.entries(JSON.parse(readFileSync(arg('--applica'), 'utf8')).titoli)) if (!tranne.has(k) && cache[k]) { cache[k] = x.dopo; n++; }
  salva(); console.log(`applicati ${n}, lasciati com'erano ${tranne.size}`); process.exit(0);
}
const pubblicati = new Map(JSON.parse(readFileSync('data/jobs.json', 'utf8')).annunci.map((a) => [a.id, a]));
const grezzi = existsSync('data-cache/letture.json.gz') ? JSON.parse(gunzipSync(readFileSync('data-cache/letture.json.gz')).toString('utf8')).grezzi : [];
const daFare = new Map(); const perche = {}; const aziende = {}; let visti = 0;
for (const g of grezzi) {
  let a; try { a = normalizza(g).annuncio; } catch { continue; }
  if (!a || !pubblicati.has(a.id)) continue; visti++;
  if (a.tramite || settoreForzato(a.titolo)) continue; // le regole decidono da sole; per le agenzie il testo era già quello giusto
  const k = chiaveCache(a, ''); const x = cache[k]; if (!x || daFare.has(k)) continue;
  const m = lettoMale(g.testo); if (!m) continue;
  if (x.rifatto || x.il >= '2026-12-24') continue; // dal 24/12 il modello legge già le mansioni
  daFare.set(k, { titolo: a.titolo, descrizione: m.ora, perche: m.perche }); perche[m.perche] = (perche[m.perche] || 0) + 1; aziende[a.azienda] = (aziende[a.azienda] || 0) + 1;
}
console.log(`annunci pubblicati con il testo in cache: ${visti} su ${pubblicati.size}; titoli letti male: ${daFare.size} ${JSON.stringify(perche)}`);
console.log(JSON.stringify(Object.entries(aziende).sort((a, b) => b[1] - a[1]).slice(0, 40)));
const chiave = process.env.ANTHROPIC_API_KEY; if (!chiave && !process.argv.includes('--conta')) { console.log('manca la chiave: non faccio niente'); process.exit(0); }
const tetto = Math.min(1, Number(arg('--spesa') || 0.9)); const regole = JSON.parse(readFileSync('sources/regole.json', 'utf8')); const modello = regole.modelloSettori || MODELLO;
const definizioni = readFileSync('docs/settori-definizioni.md', 'utf8'); const versione = versioneDefinizioni(definizioni); // il tetto non basta per tutti: prima chi aveva letto cookie, poi le risposte incerte ("Altro", confidenza bassa, media); quelle sicure già dal titolo per ultime
const peso = (k, v) => (v.perche === 'cookie o menu' ? 0 : cache[k].settore === 'Altro' || cache[k].confidenza === 'bassa' ? 1 : cache[k].confidenza === 'media' ? 2 : 3);
const lista = [...daFare].sort(([a, x], [b, y]) => peso(a, x) - peso(b, y)); const gradi = [0, 0, 0, 0]; for (const [k, v] of lista) gradi[peso(k, v)]++; console.log(`ordine: cookie ${gradi[0]}, incerte ${gradi[1]}, medie ${gradi[2]}, sicure ${gradi[3]}`)
if (process.argv.includes('--conta')) process.exit(0);
const titoli = {}; let spesa = 0; let piuCaro = 0;
const uso = { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, chiamate: 0 };
for (let i = 0; i < lista.length; i += 20) {
  if (spesa + piuCaro * 1.2 > tetto) { console.log(`mi fermo prima del tetto di ${tetto} $: restano ${lista.length - i} titoli`); break; }
  const pezzo = lista.slice(i, i + 20); let r; try { r = await classificaGruppo(definizioni, pezzo.map(([, { titolo, descrizione }]) => ({ titolo, descrizione })), { chiave, modello }); } catch (e) { console.log(`mi fermo: ${e.message.slice(0, 200)}`); break; }
  const c = costo(r.uso, modello); spesa += c; piuCaro = Math.max(piuCaro, c); uso.chiamate++; for (const k of Object.keys(uso)) if (k !== 'chiamate') uso[k] += r.uso?.[k] || 0;
  pezzo.forEach(([k, v], j) => { titoli[k] = { titolo: v.titolo, prima: cache[k], dopo: { ...r.risultati[j], modello, versione, il: oggi, rifatto: true } }; });
}
const FILE_USO = 'data/settori-ai-uso.json'; const storico = JSON.parse(readFileSync(FILE_USO, 'utf8'));
if (uso.chiamate) { storico.push({ il: new Date().toISOString(), modello, versione, file: 'settori-rifatti', titoli: Object.keys(titoli).length, ...uso, costoDollari: Number(spesa.toFixed(5)) }); writeFileSync(FILE_USO, JSON.stringify(storico, null, 1) + '\n'); }
const cambiati = Object.values(titoli).filter((x) => x.prima.settore !== x.dopo.settore).length;
writeFileSync(`data/verifica/settori-rifatti-${oggi}.json`, JSON.stringify({ nota: 'Titoli riletti dalle mansioni: risposta di prima e di dopo. Si applicano dopo averli guardati a mano.', spesaDollari: Number(spesa.toFixed(4)), daFare: daFare.size, rifatti: Object.keys(titoli).length, cambiati, titoli }, null, 1) + '\n');
console.log(`rifatti ${Object.keys(titoli).length} titoli, cambiano ${cambiati}, spesa ${spesa.toFixed(4)} $`);
