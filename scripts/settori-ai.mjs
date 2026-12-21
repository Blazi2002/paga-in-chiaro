// Classifica con l'AI i titoli che né le regole forzate né il reparto ATS sanno assegnare (sistema misto, 20/12).
// Uso: node scripts/settori-ai.mjs [--solo sources/verifica/campione-…json] [--max 3000] [--tutti] [--modello claude-…] [--cache data/…json]
//   --modello  modello da usare (default: sources/regole.json → modelloSettori)
//   --cache    file dei risultati (per confrontare modelli senza toccare quello in produzione)
//   --solo   solo gli annunci di quel campione (per la misura sul set di riferimento)
//   --spesa  tetto di spesa del giro in dollari (si ferma quando lo supera; i titoli mai classificati vanno per primi)
//   --tutti  classifica con l'AI anche quando regola o reparto decidono già (per confrontare i metodi)
// Legge: data/jobs.json, data-cache/descrizioni.json (cache privata del giro), docs/settori-definizioni.md.
// Scrive: data/settori-ai.json = { "<titolo normalizzato>": { settore, confidenza, modello, il } } (solo titoli, pubblici).
// Senza ANTHROPIC_API_KEY non fa niente. La chiave sta solo nei secret di GitHub.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { normalizzaTitolo, pulisciDescrizione, classificaGruppo, costo, MODELLO, versioneDefinizioni, repartoUtile } from '../src/settori-ai.js';
import { settoreForzato } from '../src/settori.js';
import { settoreDaReparto } from '../src/reparti.js';

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const chiave = process.env.ANTHROPIC_API_KEY;
if (!chiave) { console.log('ANTHROPIC_API_KEY mancante: nessuna classificazione con l\'AI.'); process.exit(0); }

const definizioni = readFileSync('docs/settori-definizioni.md', 'utf8');
const VERSIONE = versioneDefinizioni(definizioni);
const regole = JSON.parse(readFileSync('sources/regole.json', 'utf8'));
const modello = arg('--modello') || regole.modelloSettori || MODELLO;
const { annunci } = JSON.parse(readFileSync('data/jobs.json', 'utf8'));
const descr = existsSync('data-cache/descrizioni.json') ? JSON.parse(readFileSync('data-cache/descrizioni.json', 'utf8')) : {};
const FILE = arg('--cache') || 'data/settori-ai.json';
const cache = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {};
const tutti = process.argv.includes('--tutti');
const max = Number(arg('--max') || 3000);
let target = annunci;
if (arg('--solo')) { const ids = new Set(JSON.parse(readFileSync(arg('--solo'), 'utf8')).campione.map((x) => x.id)); target = annunci.filter((a) => ids.has(a.id)); }

const daFare = new Map();
for (const a of target) {
  if (!tutti && (settoreForzato(a.titolo) || settoreDaReparto(repartoUtile(a)))) continue;
  const k = normalizzaTitolo(a.titolo);
  // in cache solo se classificato con lo stesso modello e le stesse definizioni
  if (!k || (cache[k] && cache[k].modello === modello && cache[k].versione === VERSIONE) || daFare.has(k)) continue;
  daFare.set(k, { titolo: a.titolo, descrizione: pulisciDescrizione(descr[a.id]?.d || '') });
}
// prima i titoli mai classificati, poi quelli classificati con un altro modello o con definizioni vecchie
// (finché non vengono rifatti, applica-settori usa la risposta vecchia: meglio delle sole regole)
const lista = [...daFare.entries()].sort(([a], [b]) => Number(!!cache[a]) - Number(!!cache[b])).slice(0, max);
const tetto = Number(arg('--spesa') || Infinity);
console.log(`modello ${modello}, definizioni ${VERSIONE}; titoli da classificare: ${lista.length} (in cache: ${Object.keys(cache).length}; descrizioni disponibili: ${Object.keys(descr).length})`);
let spesa = 0;
let fatti = 0;
const uso = { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, chiamate: 0 };
const GRUPPO = 20;
for (let i = 0; i < lista.length; i += GRUPPO) {
  if (spesa >= tetto) { console.log(`tetto di spesa raggiunto (${tetto} $): ${lista.length - i} titoli restano per le prossime notti`); break; }
  const pezzo = lista.slice(i, i + GRUPPO);
  let ris;
  for (let tentativo = 0; tentativo < 3; tentativo++) {
    try { ris = await classificaGruppo(definizioni, pezzo.map(([, v]) => v), { chiave, modello }); break; } catch (e) {
      const definitivo = e.status && e.status < 429 && e.status !== 408;
      console.log(`errore ${e.message}${!definitivo && tentativo < 2 ? ', riprovo tra 20 s' : ''}`);
      if (definitivo) break;
      await new Promise((r) => setTimeout(r, 20000));
    }
  }
  if (!ris) { console.log('mi fermo: il modello non ha risposto'); break; }
  spesa += costo(ris.uso, modello);
  uso.chiamate++;
  for (const k of ['input_tokens', 'output_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens']) uso[k] += ris.uso?.[k] || 0;
  fatti += pezzo.length;
  pezzo.forEach(([k], j) => { cache[k] = { ...ris.risultati[j], modello, versione: VERSIONE, il: new Date().toISOString().slice(0, 10) }; });
  writeFileSync(FILE, JSON.stringify(cache, null, 0).replace(/},"/g, '},\n"') + '\n');
}
// registro della spesa reale, letta dall'uso di token restituito dall'API
const FILE_USO = 'data/settori-ai-uso.json';
const storico = existsSync(FILE_USO) ? JSON.parse(readFileSync(FILE_USO, 'utf8')) : [];
if (fatti) storico.push({ il: new Date().toISOString(), modello, versione: VERSIONE, file: FILE, titoli: fatti, ...uso, costoDollari: Number(spesa.toFixed(5)) });
writeFileSync(FILE_USO, JSON.stringify(storico, null, 1) + '\n');
const conf = Object.values(cache).reduce((m, x) => ((m[x.confidenza] = (m[x.confidenza] || 0) + 1), m), {});
console.log(`fatto: ${fatti} titoli, costo ${spesa.toFixed(4)} $; cache ${Object.keys(cache).length} titoli, confidenza ${JSON.stringify(conf)}`);
