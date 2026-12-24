// Classifica con l'AI i titoli che né le regole forzate né il reparto ATS sanno assegnare (sistema misto, 20/12).
// Uso: node scripts/settori-ai.mjs [--solo sources/verifica/campione-…json] [--max 3000] [--tutti] [--modello claude-…] [--cache data/…json]
//   --modello  modello da usare (default: sources/regole.json → modelloSettori)
//   --cache    file dei risultati (per confrontare modelli senza toccare quello in produzione)
//   --solo   solo gli annunci di quel campione (per la misura sul set di riferimento)
//   --spesa  tetto di spesa del giro in dollari (si ferma quando lo supera; i titoli mai classificati vanno per primi)
//   --prove   privato/prove: classifica gli annunci letti per prova delle fonti da accendere (cancello di qualità), non quelli online
//   --tutti  classifica con l'AI anche quando regola o reparto decidono già (per confrontare i metodi)
// Legge: data/jobs.json, data-cache/descrizioni.json (cache privata del giro), docs/settori-definizioni.md.
// Scrive: data/settori-ai.json = { "<titolo normalizzato>": { settore, confidenza, modello, il } } (solo titoli, pubblici).
// Senza ANTHROPIC_API_KEY non fa niente. La chiave sta solo nei secret di GitHub.
import { readFileSync, writeFileSync, existsSync, appendFileSync } from 'node:fs';
import { riepilogoSpesa, restaStanotte, chiaveCache, pulisciDescrizione, dalLavoro, classificaGruppo, avvisiStabilita, costo, MODELLO, versioneDefinizioni, repartoUtile, blocchiDefinizioni, daRifare } from '../src/settori-ai.js';
import { normalizza } from '../src/normalizza.js';
import { settoreForzato } from '../src/settori.js';
import { settoreDaReparto } from '../src/reparti.js';

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const chiave = process.env.ANTHROPIC_API_KEY;
const FILE_USO = 'data/settori-ai-uso.json';
// riepilogo della spesa cumulata nel riepilogo del giro; se supera la soglia, il workflow apre un avviso
function riepiloga(stanotte = null) {
  const storico = existsSync(FILE_USO) ? JSON.parse(readFileSync(FILE_USO, 'utf8')) : [];
  const credito = JSON.parse(readFileSync('sources/regole.json', 'utf8')).creditoAI || {};
  const r = riepilogoSpesa(storico, credito, stanotte);
  console.log(r.testo);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, '\n' + r.testo + '\n');
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `avviso=${r.avviso ? 'si' : 'no'}\nspesa=${r.totale}\nfinito=${r.finito ? 'si' : 'no'}\n`);
}
if (!chiave) { console.log('ANTHROPIC_API_KEY mancante: nessuna classificazione con l\'AI.'); riepiloga(); process.exit(0); }

const definizioni = readFileSync('docs/settori-definizioni.md', 'utf8');
const VERSIONE = versioneDefinizioni(definizioni);
// blocchi di ogni versione delle definizioni: servono a rifare solo i settori toccati da una modifica
const FILE_VERSIONI = 'data/settori-definizioni-versioni.json';
const versioni = existsSync(FILE_VERSIONI) ? JSON.parse(readFileSync(FILE_VERSIONI, 'utf8')) : {};
if (!versioni[VERSIONE]) { versioni[VERSIONE] = blocchiDefinizioni(definizioni); writeFileSync(FILE_VERSIONI, JSON.stringify(versioni) + '\n'); }
const regole = JSON.parse(readFileSync('sources/regole.json', 'utf8'));
const modello = arg('--modello') || regole.modelloSettori || MODELLO;
let { annunci } = JSON.parse(readFileSync('data/jobs.json', 'utf8'));
let descr = existsSync('data-cache/descrizioni.json') ? JSON.parse(readFileSync('data-cache/descrizioni.json', 'utf8')) : {};
if (arg('--prove')) {
  annunci = []; descr = {};
  for (const slug of (arg('--fonti') || '').split(',').filter(Boolean)) {
    for (const x of JSON.parse(readFileSync(`${arg('--prove')}/${slug}.json`, 'utf8')).annunci) {
      const { annuncio } = normalizza(x.grezzo);
      if (annuncio) { annunci.push(annuncio); descr[annuncio.id] = { d: annuncio.tramite ? x.grezzo.testo || '' : dalLavoro(x.grezzo.testo) }; }
    }
  }
}
const FILE = arg('--cache') || 'data/settori-ai.json';
const cache = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {};
const tutti = process.argv.includes('--tutti');
const max = Number(arg('--max') || 3000);
let target = annunci;
if (arg('--solo')) { const ids = new Set(JSON.parse(readFileSync(arg('--solo'), 'utf8')).campione.map((x) => x.id)); target = annunci.filter((a) => ids.has(a.id)); }

// Christian, 24/12, 01:47: "Non rifare tutto". Con --solo-nuovi si chiedono solo i titoli mai classificati: una modifica alle definizioni non rifà più gli altri.
const SOLO_NUOVI = process.argv.includes('--solo-nuovi'); let rimandati = 0;
// risposte già pagate in un giro bloccato dal cancello: si riusano per i titoli nuovi, non si ripagano
const PAGATE = 'data-cache/settori-ai-pagate.json'; const pagate = existsSync(PAGATE) ? JSON.parse(readFileSync(PAGATE, 'utf8')) : {}; let riusati = 0;
const daFare = new Map();
let confermati = 0; // risposte con definizioni vecchie ma settore non toccato: restano valide
for (const a of target) {
  if (!tutti && settoreForzato(a.titolo)) continue; // anche gli annunci col reparto: il titolo può valere di più (22/12)
  const k = chiaveCache(a, descr[a.id]?.d || '');
  if (!k || daFare.has(k)) continue;
  // in cache e valido: stesso modello, e definizioni uguali o cambiate solo in settori diversi dal suo
  if (!daRifare(cache[k], { modello, versione: VERSIONE, versioni })) {
    if (cache[k].versione !== VERSIONE) { cache[k].versione = VERSIONE; confermati++; }
    continue;
  }
  if (SOLO_NUOVI && cache[k]?.settore) { rimandati++; continue; }
  if (!cache[k] && pagate[k]?.modello === modello) { cache[k] = pagate[k]; riusati++; continue; }
  daFare.set(k, { titolo: a.titolo, descrizione: pulisciDescrizione(descr[a.id]?.d || '') });
}
// prima i titoli mai classificati, poi quelli classificati con un altro modello o con definizioni vecchie
// (finché non vengono rifatti, applica-settori usa la risposta vecchia: meglio delle sole regole)
const lista = [...daFare.entries()].sort(([a], [b]) => Number(!!cache[a]) - Number(!!cache[b])).slice(0, max);
// --notte: è il giro. Il tetto di spesa vale per tutta la notte, e si guarda prima di ogni chiamata quanto è costata l'ultima
const NOTTE = process.argv.includes('--notte');
const tetto = NOTTE ? restaStanotte(Number(arg('--spesa')), existsSync(FILE_USO) ? JSON.parse(readFileSync(FILE_USO, 'utf8')) : []) : Number(arg('--spesa') || Infinity);
let ultima = 0;
if (SOLO_NUOVI) console.log(`titoli con definizioni vecchie lasciati com'erano: ${rimandati}; risposte già pagate riusate: ${riusati}`);
if (confermati || riusati) writeFileSync(FILE, JSON.stringify(cache, null, 0).replace(/},"/g, '},\n"') + '\n');
console.log(`modello ${modello}, definizioni ${VERSIONE}; confermati senza rifarli (settore non toccato): ${confermati}; titoli da classificare: ${lista.length} (in cache: ${Object.keys(cache).length}; descrizioni disponibili: ${Object.keys(descr).length})`);
let spesa = 0;
let fatti = 0;
let modelloUsato = modello;
let creditoFinito = false;
const uso = { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, chiamate: 0 };
const GRUPPO = 20;
for (let i = 0; i < lista.length; i += GRUPPO) {
  if (spesa + ultima > tetto || spesa >= tetto) { console.log(`tetto di spesa raggiunto (${tetto} $): ${lista.length - i} titoli restano per le prossime notti`); break; }
  const pezzo = lista.slice(i, i + GRUPPO);
  let ris;
  for (let tentativo = 0; tentativo < 3; tentativo++) {
    try { ris = await classificaGruppo(definizioni, pezzo.map(([, v]) => v), { chiave, modello: modelloUsato }); break; } catch (e) {
      if (e.creditoFinito) { creditoFinito = true; break; }
      const definitivo = e.status && e.status < 429 && e.status !== 408;
      console.log(`errore ${e.message}${!definitivo && tentativo < 2 ? ', riprovo tra 20 s' : ''}`);
      // errore definitivo con un modello diverso da Haiku (modello ritirato, parametro rifiutato): si ripiega su Haiku
      if (definitivo && modelloUsato !== MODELLO) { console.log(`ripiego su ${MODELLO} per il resto del giro`); modelloUsato = MODELLO; tentativo = -1; continue; }
      if (definitivo) break;
      await new Promise((r) => setTimeout(r, 20000));
    }
  }
  if (creditoFinito) { console.log('⚠️ credito AI finito: mi fermo; valgono le risposte in cache e, per i titoli nuovi, le regole; quelli dubbi restano sospesi'); break; }
  if (!ris) { console.log('mi fermo: il modello non ha risposto'); break; }
  ultima = costo(ris.uso, modelloUsato); spesa += ultima;
  uso.chiamate++;
  for (const k of ['input_tokens', 'output_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens']) uso[k] += ris.uso?.[k] || 0;
  fatti += pezzo.length;
  pezzo.forEach(([k], j) => { cache[k] = { ...ris.risultati[j], modello: modelloUsato, versione: VERSIONE, il: new Date().toISOString().slice(0, 10) }; });
  writeFileSync(FILE, JSON.stringify(cache, null, 0).replace(/},"/g, '},\n"') + '\n');
}
// registro della spesa reale, letta dall'uso di token restituito dall'API
const storico = existsSync(FILE_USO) ? JSON.parse(readFileSync(FILE_USO, 'utf8')) : [];
const voce = { il: new Date().toISOString(), modello: modelloUsato === modello ? modello : `${modello} → ${modelloUsato}`, versione: VERSIONE, file: FILE, ...(NOTTE ? { notte: true } : {}), titoli: fatti, ...uso, costoDollari: Number(spesa.toFixed(5)) };
if (fatti || creditoFinito) storico.push(creditoFinito ? { ...voce, creditoFinito: true } : voce);
writeFileSync(FILE_USO, JSON.stringify(storico, null, 1) + '\n');
const conf = Object.values(cache).reduce((m, x) => ((m[x.confidenza] = (m[x.confidenza] || 0) + 1), m), {});
riepiloga(fatti ? voce : null);
for (const x of avvisiStabilita) { console.log(`⚠️ ${x}`); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n⚠️ ${x}\n`); }
console.log(`fatto: ${fatti} titoli, costo ${spesa.toFixed(4)} $; cache ${Object.keys(cache).length} titoli, confidenza ${JSON.stringify(conf)}`);
