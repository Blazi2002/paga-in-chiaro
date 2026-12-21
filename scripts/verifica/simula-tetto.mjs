// Simula il tetto alle agenzie deciso il 21/12 (5% qualificati, 15% altri, 10% sul totale) sul pubblicato di oggi,
// senza applicarlo: quanti annunci si perdono in totale, per settore e al Sud (Sud e isole).
// Uso: node scripts/verifica/simula-tetto.mjs   → scrive data/verifica/simula-tetto-<data>.json
import { readFileSync, writeFileSync } from 'node:fs';
import { applicaTettoConTotale, gruppoAgenzia } from '../tetto.mjs';

const SUD = new Set(['Abruzzo', 'Molise', 'Campania', 'Puglia', 'Basilicata', 'Calabria', 'Sicilia', 'Sardegna']);
const regole = JSON.parse(readFileSync('sources/regole.json', 'utf8'));
const QUAL = new Set(regole.settoriQualificati);
const dati = JSON.parse(readFileSync('data/jobs.json', 'utf8'));
const prima = dati.annunci;
const dopo = [...prima];
const esito = applicaTettoConTotale(dopo, (s) => (QUAL.has(s) ? 0.05 : 0.15), 0.10, QUAL);
const tenuti = new Set(dopo);
const persi = prima.filter((a) => !tenuti.has(a));
const conta = (xs, k) => xs.reduce((m, a) => ((m[k(a)] = (m[k(a)] || 0) + 1), m), {});
const sud = (a) => SUD.has(a.regione);
const perSettore = Object.entries(conta(prima, (a) => a.area || 'Altro')).map(([s, tot]) => {
  const ag = prima.filter((a) => (a.area || 'Altro') === s && a.tramite).length;
  const p = persi.filter((a) => (a.area || 'Altro') === s).length;
  return { settore: s, qualificato: QUAL.has(s), pubblicati: tot, agenzie: ag, persi: p, agenzieDopo: ag - p, quotaAgenzieDopo: +((ag - p) / (tot - p)).toFixed(3) };
}).sort((x, y) => y.persi - x.persi);
const out = {
  data: dati.aggiornato, regola: '5% nei settori qualificati, 15% negli altri, massimo 10% sul totale; prima gli annunci con cliente dichiarato',
  pubblicati: prima.length, agenzie: prima.filter((a) => a.tramite).length, persi: persi.length, dopo: dopo.length,
  agenzieDopo: dopo.filter((a) => a.tramite).length, quotaAgenzieDopo: +(dopo.filter((a) => a.tramite).length / dopo.length).toFixed(3),
  sud: { prima: prima.filter(sud).length, persi: persi.filter(sud).length, dopo: dopo.filter(sud).length,
    quotaPrima: +(prima.filter(sud).length / prima.length).toFixed(3), quotaDopo: +(dopo.filter(sud).length / dopo.length).toFixed(3) },
  qualificati: { quotaPrima: +(prima.filter((a) => QUAL.has(a.area)).length / prima.length).toFixed(3), quotaDopo: +(dopo.filter((a) => QUAL.has(a.area)).length / dopo.length).toFixed(3) },
  persiPerAgenzia: conta(persi, (a) => a.tramite), tenutiConCliente: dopo.filter((a) => a.tramite && gruppoAgenzia(a) === 0).length,
  perSettore, perRegioneSud: conta(persi.filter(sud), (a) => a.regione), massimoTotale: esito.massimoTotale,
};
writeFileSync(`data/verifica/simula-tetto-${dati.aggiornato}.json`, JSON.stringify(out, null, 1) + '\n');
console.log(JSON.stringify({ ...out, perSettore: undefined }, null, 1));
for (const r of perSettore) console.log(`${r.settore}${r.qualificato ? ' (Q)' : ''}: ${r.pubblicati} pubblicati, agenzie ${r.agenzie} → ${r.agenzieDopo}, persi ${r.persi}`);
