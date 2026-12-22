// Controllo dal vero di modalità e orario: rilegge con i lettori del giro le fonti degli annunci etichettati (cache del giro
// compresa) e confronta con le etichette alla cieca. Non tocca data/, non pubblica, nel log solo titoli e valori.
// Uso: node scripts/verifica/modalita-veri.mjs
import { readFileSync, existsSync } from 'node:fs';
import { LETTORI } from '../fonti.mjs';
import { contesto, dettaglioErrore, impostaIntervallo } from '../rete.mjs';
import { caricaRegistro, caricaDecisioni, fonteAmmessa } from '../registro.mjs';
import { normalizza } from '../../src/normalizza.js';
import { setDiRiferimento } from '../controlla-qualita.mjs';

const leggi = (f) => JSON.parse(readFileSync(f, 'utf8'));
const sets = setDiRiferimento();
const ids = new Set([...sets.modalita, ...sets.orario].map((v) => v.id));
const nomi = new Set(leggi('data/jobs.json').annunci.filter((a) => ids.has(a.id)).map((a) => a.tramite || a.azienda));
const registro = caricaRegistro(); const decisioni = caricaDecisioni();
for (const v of registro) if (v.host_lettura && +v.intervallo_ms) impostaIntervallo(v.host_lettura, +v.intervallo_ms);
const cache = new Map(existsSync('data-cache/agenzie.json') ? Object.entries(leggi('data-cache/agenzie.json')) : []);
const lavori = [
  // Workable ha risposto 429 stamattina: non si interroga
  ...leggi('sources/aziende.json').aziende.filter((a) => nomi.has(a.nome) && a.ats !== 'workable').map((a) => ({ nome: a.nome, fn: async () => (await LETTORI[a.ats](a)).map((g) => (a.agenzia ? { ...g, agenzia: true } : g)) })),
  ...leggi('sources/agenzie.json').agenzie.filter((a) => nomi.has(a.nome) && a.attiva !== false).map((a) => ({ nome: a.nome, fn: () => LETTORI.sitemap(a, { cache }) })),
].filter((l) => fonteAmmessa(registro, l.nome, decisioni).ok);
const letti = new Map();
await Promise.all(lavori.map(async (l) => {
  try { for (const g of await contesto.run({}, l.fn)) { try { const { annuncio } = normalizza(g); if (annuncio && ids.has(annuncio.id)) letti.set(annuncio.id, annuncio); } catch { /* annuncio illeggibile */ } } } catch (e) { console.log(`ERRORE ${l.nome}: ${dettaglioErrore(e)}`); }
}));
for (const ind of ['modalita', 'orario']) {
  const v = sets[ind].filter((x) => letti.has(x.id)); let errori = 0;
  for (const x of v) { const a = letti.get(x.id); const g = x.giudica(a); if (!g.ok) { errori++; console.log(`SBAGLIATO ${ind}: ${a.tramite || a.azienda} | ${a.titolo} | ${g.tipo}`); } }
  console.log(`ESITO ${ind}: ${errori} sbagliati su ${v.length} riletti (etichettati ${sets[ind].length})`);
}
process.exit(0);
