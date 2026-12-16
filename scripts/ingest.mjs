// Aggiorna data/jobs.json e data/stats.json leggendo le fonti pubbliche.
// Uso: node scripts/ingest.mjs
// Facoltativo: ADZUNA_APP_ID e ADZUNA_APP_KEY per aggiungere Adzuna.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LETTORI, adzuna, workableBacheca, linkAperto, jooble } from './fonti.mjs';
import { scriviDatiSito } from './dati-sito.mjs';
import { scriviControlli } from './controlli.mjs';
import { normalizza } from '../src/normalizza.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const leggi = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));

const aziende = leggi('sources/aziende.json').aziende;

// Nessuna fonte può bloccare il giro: oltre il tempo massimo la lasciamo perdere.
function conTempo(promessa, minuti, nome) {
  let timer;
  const scadenza = new Promise((_, no) => { timer = setTimeout(() => no(new Error(`fermata dopo ${minuti} minuti`)), minuti * 60000); });
  return Promise.race([promessa, scadenza]).finally(() => clearTimeout(timer));
}
const grezzi = [];
const perFonte = [];

let prossima = 0;
async function lavoratore() {
  while (prossima < aziende.length) {
    const az = aziende[prossima++];
    const lettore = LETTORI[az.ats];
    if (!lettore) {
      console.warn(`! ${az.nome}: ATS "${az.ats}" non supportato`);
      continue;
    }
    try {
      const lista = await conTempo(lettore(az), Number(process.env.MINUTI_PER_AZIENDA || 10), az.nome);
      grezzi.push(...lista.map((g) => ({ ...g, _az: az.nome })));
      perFonte.push({ nome: az.nome, ats: az.ats, letti: lista.length });
      console.log(`✓ ${az.nome} (${az.ats}): ${lista.length} annunci`);
    } catch (e) {
      perFonte.push({ nome: az.nome, ats: az.ats, letti: 0, errore: e.message });
      console.warn(`✗ ${az.nome} (${az.ats}): ${e.message}`);
    }
  }
}
// Bacheca Workable in parallelo con le aziende, con il suo tempo massimo
const bacheca = (async () => {
  try {
    const lista = await conTempo(workableBacheca({ pagineMax: Number(process.env.WORKABLE_PAGINE || 200) }), 20, 'Bacheca Workable');
    grezzi.push(...lista);
    perFonte.push({ nome: 'Bacheca Workable (Italia)', ats: 'workable', letti: lista.length });
    console.log(`✓ Bacheca Workable, Italia: ${lista.length} annunci`);
  } catch (e) {
    perFonte.push({ nome: 'Bacheca Workable (Italia)', ats: 'workable', letti: 0, errore: e.message });
    console.warn(`✗ Bacheca Workable: ${e.message}`);
  }
})();
await Promise.all([...Array.from({ length: 4 }, lavoratore), bacheca]);

// Agenzie per il lavoro: sitemap + pagina annuncio, con una cache tra una notte e l'altra
// (data-cache/agenzie.json, salvata da actions/cache, non nel repository).
const fileCache = join(root, 'data-cache/agenzie.json');
const cache = new Map(existsSync(fileCache) ? Object.entries(JSON.parse(readFileSync(fileCache, 'utf8'))) : []);
const { agenzie } = leggi('sources/agenzie.json');
await Promise.all(agenzie.filter((az) => az.attiva !== false).map(async (az) => {
  try {
    const lista = await conTempo(LETTORI.sitemap(az, { cache }), Number(process.env.AGENZIE_MINUTI || 40) + 10, az.nome);
    grezzi.push(...lista);
    perFonte.push({ nome: az.nome, ats: 'sitemap', letti: lista.length });
    console.log(`✓ ${az.nome} (agenzia): ${lista.length} annunci aperti`);
  } catch (e) {
    perFonte.push({ nome: az.nome, ats: 'sitemap', letti: 0, errore: e.message });
    console.warn(`✗ ${az.nome}: ${e.message}`);
  }
}));
const oggiCache = new Date().toISOString().slice(0, 10);
for (const [url, v] of cache) if (!v.visto || (Date.parse(oggiCache) - Date.parse(v.visto)) / 86400000 > 14) cache.delete(url);
mkdirSync(join(root, 'data-cache'), { recursive: true });
writeFileSync(fileCache, JSON.stringify(Object.fromEntries(cache)));

if (process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY) {
  const piano = leggi('sources/adzuna.json');
  // alterna aziende e città, così anche con poche chiamate copriamo entrambe
  const aziende = piano.aziende.map((company) => ({ company, pagine: 1 }));
  const citta = piano.citta.map((where, i) => ({ where, pagine: i < 6 ? 3 : i < 20 ? 2 : 1 }));
  const ricerche = [];
  for (let i = 0; i < Math.max(aziende.length, citta.length); i++) {
    if (citta[i]) ricerche.push(citta[i]);
    if (aziende[i]) ricerche.push(aziende[i]);
  }
  ricerche.push({ pagine: 3 });
  try {
    const { annunci: lista, chiamate } = await adzuna({ appId: process.env.ADZUNA_APP_ID, appKey: process.env.ADZUNA_APP_KEY, ricerche, maxChiamate: Number(process.env.ADZUNA_MAX_CHIAMATE || piano.maxChiamate || 75) });
    grezzi.push(...lista);
    perFonte.push({ nome: 'Adzuna', ats: 'adzuna', letti: lista.length, chiamate });
    console.log(`✓ Adzuna: ${lista.length} annunci con stipendio dichiarato (${chiamate} chiamate)`);
  } catch (e) {
    perFonte.push({ nome: 'Adzuna', ats: 'adzuna', letti: 0, errore: e.message });
    console.warn(`✗ Adzuna: ${e.message}`);
  }
}

if (process.env.JOOBLE_API_KEY) {
  const piano = leggi('sources/adzuna.json'); // stesse città e aziende di Adzuna
  const ricerche = [
    ...piano.aziende.map((a) => ({ keywords: a, azienda: a, location: 'Italia', pagine: 1 })),
    ...piano.citta.map((location, i) => ({ location, pagine: i < 10 ? 3 : 1 })),
  ];
  try {
    const { annunci: lista, chiamate } = await jooble({ chiave: process.env.JOOBLE_API_KEY, ricerche, maxChiamate: Number(process.env.JOOBLE_MAX_CHIAMATE || 80) });
    grezzi.push(...lista);
    perFonte.push({ nome: 'Jooble', ats: 'jooble', letti: lista.length, chiamate });
    console.log(`✓ Jooble: ${lista.length} annunci (${chiamate} chiamate)`);
  } catch (e) {
    perFonte.push({ nome: 'Jooble', ats: 'jooble', letti: 0, errore: e.message });
    console.warn(`✗ Jooble: ${e.message}`);
  }
}

if (existsSync(join(root, 'data/annunci-manuali.json'))) {
  const manuali = leggi('data/annunci-manuali.json').annunci || [];
  grezzi.push(...manuali.map((m) => ({ fonte: 'diretto', ...m, _az: m.azienda })));
  console.log(`✓ Annunci inviati direttamente: ${manuali.length}`);
}

const scarti = {};
const visti = new Set();
const annunci = [];
let inItalia = 0;
for (const g of grezzi) {
  let r;
  try {
    r = normalizza(g);
  } catch (e) {
    console.warn(`! annuncio saltato (${g.url || g.titolo}): ${e.message}`);
    continue;
  }
  if (r.scarto) {
    scarti[r.scarto] = (scarti[r.scarto] || 0) + 1;
    continue;
  }
  inItalia++;
  const chiave = `${r.annuncio.azienda}|${r.annuncio.titolo}|${r.annuncio.citta}`.toLowerCase().replace(/[^a-z0-9|]+/g, '');
  if (visti.has(chiave)) continue;
  visti.add(chiave);
  annunci.push({ ...r.annuncio, _verifica: g.daVerificare === true });
}

// Gli annunci letti dalle pagine carriere sono aperti per definizione: se l'azienda
// li chiude spariscono dalla lista e quindi anche da qui. Quelli presi da aggregatori
// li controlliamo aprendo il link originale.
const daControllare = annunci.filter((a) => a._verifica);
let chiusi = 0;
for (let i = 0; i < daControllare.length; i += 4) {
  const gruppo = daControllare.slice(i, i + 4);
  const esiti = await Promise.all(gruppo.map((a) => linkAperto(a.url)));
  esiti.forEach((ok, k) => { if (!ok) { gruppo[k]._chiuso = true; chiusi++; } });
}
if (daControllare.length) console.log(`Link controllati: ${daControllare.length}, chiusi: ${chiusi}`);
for (let i = annunci.length - 1; i >= 0; i--) {
  if (annunci[i]._chiuso) annunci.splice(i, 1);
  else delete annunci[i]._verifica;
}

// Storico: quando abbiamo visto ogni annuncio la prima e l'ultima volta.
const oggiStorico = new Date().toISOString().slice(0, 10);
const fileStorico = join(root, 'data/storico.json');
const storico = existsSync(fileStorico) ? JSON.parse(readFileSync(fileStorico, 'utf8')) : {};
const giorniFa = (iso) => (Date.parse(oggiStorico) - Date.parse(iso)) / 86400000;
for (const a of annunci) {
  const prima = storico[a.id]?.p || oggiStorico;
  storico[a.id] = { p: prima, u: oggiStorico };
  a.vistoDal = prima;
  const inizio = [a.pubblicato, prima].filter(Boolean).sort()[0];
  a.vecchio = inizio ? giorniFa(inizio) > 90 : false;
}
for (const [id, v] of Object.entries(storico)) if (giorniFa(v.u) > 60) delete storico[id];

const italiaTotale = inItalia + (scarti['senza RAL'] || 0) + (scarti['solo netto'] || 0) + (scarti['cifra non plausibile'] || 0);

annunci.sort((a, b) => String(b.pubblicato).localeCompare(String(a.pubblicato)));

const oggi = new Date().toISOString().slice(0, 10);
if (!annunci.length) {
  console.warn('Nessun annuncio con RAL trovato: lascio invariati i dati pubblicati.');
  console.log('Scartati:', scarti, '\nFonti:', perFonte);
  process.exit(0);
}
mkdirSync(join(root, 'data'), { recursive: true });
// Protezione: se gli annunci crollano di colpo (una fonte grossa che non risponde),
// teniamo i dati di ieri e facciamo fallire il giro, così GitHub manda un avviso.
const filePrec = join(root, 'data/jobs.json');
const prec = existsSync(filePrec) ? JSON.parse(readFileSync(filePrec, 'utf8')) : null;
if (prec && !prec.esempio && prec.annunci?.length >= 200 && annunci.length < prec.annunci.length * 0.5 && !process.env.FORZA) {
  console.error(`Annunci scesi da ${prec.annunci.length} a ${annunci.length}: tengo i dati precedenti. Fonti:`, perFonte.filter((f) => f.errore || !f.letti));
  process.exit(1);
}
writeFileSync(fileStorico, JSON.stringify(storico) + '\n');
// file compatto: un annuncio per riga, senza campi vuoti (il sito tratta assente come vuoto)
const compatto = (o) => JSON.stringify(o, (k, v) => (v === null || v === false ? undefined : v));
writeFileSync(join(root, 'data/jobs.json'), `{"aggiornato":${JSON.stringify(oggi)},"esempio":false,"annunci":[\n${annunci.map(compatto).join(',\n')}\n]}\n`);
scriviDatiSito({ aggiornato: oggi, esempio: false, annunci });
scriviControlli(annunci, prec?.esempio ? [] : prec?.annunci || []);
writeFileSync(join(root, 'data/stats.json'), JSON.stringify({
  aggiornato: oggi,
  letti: grezzi.length,
  inItalia: italiaTotale,
  conRal: annunci.length,
  quotaConRal: italiaTotale ? Math.round((inItalia / italiaTotale) * 100) : null,
  chiusiAlControllo: chiusi,
  vecchi: annunci.filter((a) => a.vecchio).length,
  scarti,
  fonti: perFonte,
}, null, 1) + '\n');

console.log(`\nLetti ${grezzi.length}, in Italia ${italiaTotale}, pubblicati ${annunci.length} con RAL.`);
console.log('Scartati:', scarti);

process.exit(0); // chiude anche eventuali letture rimaste appese
