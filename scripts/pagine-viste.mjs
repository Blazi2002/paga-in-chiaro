// Una pagina che scende sotto il minimo non sparisce subito: per 60 giorni resta con "nessun annuncio al momento" e noindex (Christian, 24/12).
// data/pagine-viste.json ricorda, per ogni pagina uscita, l'ultimo giorno in cui aveva abbastanza annunci. Lo aggiorna il giro della notte
// (node scripts/pagine-viste.mjs) e solo per le sezioni accese: una pagina mai pubblicata non lascia niente.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { esclusoDa } from '../src/esclusioni.js';
import { delGruppoEscluso } from '../src/gruppo-escluso.js';
import { caricaRegistro, voceRegistro } from './registro.mjs';

export const GIORNI = 60;
export const FILE = 'data/pagine-viste.json';
const giorni = (da, a) => Math.round((Date.parse(a) - Date.parse(da)) / 864e5);
export const caricaViste = (f = FILE) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {});

// correnti = { aziende: { indirizzo: { nome } }, … }: le pagine piene di oggi. Le altre restano com'erano finché non passano i 60 giorni.
export function aggiornaViste(viste, correnti, oggi) {
  const out = {};
  for (const tipo of new Set([...Object.keys(viste), ...Object.keys(correnti)])) {
    if (tipo === 'nota') continue;
    const x = {}; for (const [s, v] of Object.entries(viste[tipo] || {})) if (giorni(v.vista, oggi) <= GIORNI) x[s] = v;
    for (const [s, v] of Object.entries(correnti[tipo] || {})) x[s] = { ...v, vista: oggi };
    out[tipo] = Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b)));
  }
  return { nota: 'Pagine pubblicate e ultimo giorno in cui avevano abbastanza annunci. Sotto il minimo restano 60 giorni, senza Google. Lo scrive il giro.', ...out };
}
// le pagine da tenere aperte senza annunci: uscite, non più piene, da non più di 60 giorni
export const inAttesa = (viste, tipo, piene, oggi) => Object.entries(viste[tipo] || {}).filter(([s, v]) => !piene.has(s) && giorni(v.vista, oggi) <= GIORNI).map(([slug, v]) => ({ slug, ...v }));

// Chi ha chiesto di uscire, chi vieta l'uso dei suoi annunci e il gruppo escluso non tengono nessuna pagina, nemmeno vuota
export function puoRestare(nome, { esclusioni = null, registro = null } = {}) {
  const e = esclusioni || (existsSync('sources/esclusioni.json') ? JSON.parse(readFileSync('sources/esclusioni.json', 'utf8')).esclusioni : []);
  if (delGruppoEscluso(nome) || esclusoDa({ azienda: nome }, e)) return false;
  return !['vietata_tos', 'esclusa'].includes(voceRegistro(registro || caricaRegistro(), nome)?.stato);
}

if (process.argv[1]?.endsWith('pagine-viste.mjs')) {
  const { pagineCorrenti } = await import('./pagine-correnti.mjs');
  const oggi = new Date().toISOString().slice(0, 10); const v = aggiornaViste(caricaViste(), pagineCorrenti(), oggi);
  writeFileSync(FILE, JSON.stringify(v, null, 1) + '\n');
  for (const [t, x] of Object.entries(v)) if (t !== 'nota') { const l = Object.values(x); console.log(`${t}: ${l.filter((y) => y.vista === oggi).length} pagine piene, ${l.filter((y) => y.vista !== oggi).length} in attesa di annunci`); }
}
