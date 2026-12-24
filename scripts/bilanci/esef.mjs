// Quotate e società con obbligazioni quotate: le cifre etichettate dalla società stessa nel bilancio in formato europeo (ESEF), dall'archivio pubblico
// filings.xbrl.org (API gratuita, 1 richiesta ogni 2 secondi). L'etichetta la mette l'azienda: non dipende da quale riga sceglie un nostro lettore.
// Prende solo le cifre di tutto il gruppo, senza suddivisioni. Uso: node scripts/bilanci/esef.mjs [anno]
import { gzipSync } from 'node:zlib';
import { delGruppoEscluso } from '../../src/gruppo-escluso.js';
import { scarica, stampa, inTempo } from './rete.mjs';
const anno = process.argv[2] || '2025'; const S = 'https://filings.xbrl.org'; const conta = { elenco: 0, lette: 0, errori: {} }; const f = new Map();
for (let p = 1; p < 40; p++) {
  const u = `${S}/api/filings?include=entity&filter%5Bcountry%5D=IT&filter%5Bperiod_end%5D=${anno}-12-31&page%5Bsize%5D=100&page%5Bnumber%5D=${p}`;
  let j; try { j = JSON.parse(await scarica(u, { prove: 3 })); } catch (e) { console.log('elenco', p, e.message.slice(0, 120)); break; }
  const enti = new Map((j.included || []).filter((x) => x.type === 'entity').map((x) => [x.id, x.attributes])); if (p === 1) console.log('esempio', JSON.stringify(j.data?.[0]).slice(0, 700), 'totale', j.meta?.count);
  for (const x of j.data || []) { const e = enti.get(x.relationships?.entity?.data?.id) || {}; const k = e.identifier || x.id; const a = x.attributes; conta.elenco++; if (delGruppoEscluso(e.name || '')) continue; const v = f.get(k); if (!v || (a.json_url && !v.json) || a.date_added > v.agg) f.set(k, { nome: e.name, lei: e.identifier, json: a.json_url, vista: a.viewer_url, errori: a.error_count, agg: a.date_added }); }
  if (!j.links?.next || !(j.data || []).length) break;
}
const VOCI = /^ifrs-full:(Revenue|RevenueFromContractsWithCustomers|ProfitLoss|ProfitLossAttributableToOwnersOfParent|Equity|EquityAttributableToOwnersOfParent|EmployeeBenefitsExpense|WagesAndSalaries|Assets|InsuranceRevenue|InterestRevenueExpense|AverageNumberOfEmployees|NumberOfEmployees)$|(?:Totale?Ricavi|TotalRevenue|Personnel|Personale|Staff|Labour|Employee|OperatingIncome|InterMargin|MargineDiIntermediazione|ProventiOperativi)/i;
const out = {}; console.log('società', f.size);
for (const [k, x] of f) {
  if (!inTempo()) { conta.errori.tempo = (conta.errori.tempo || 0) + 1; continue; } if (!x.json) { conta.errori['senza dati'] = (conta.errori['senza dati'] || 0) + 1; out[k] = x; continue; }
  try {
    const j = JSON.parse(await scarica(S + x.json, { prove: 2 })); const c = {}; let dip = null;
    for (const y of Object.values(j.facts || {})) { const d = y.dimensions || {}; if (Object.keys(d).some((z) => !['concept', 'entity', 'period', 'unit', 'language', 'noteId'].includes(z))) continue; if (/NameOfReportingEntity|DomicileOfEntity|DescriptionOfNatureOfEntity|AddressOfEntity|PrincipalPlace/.test(d.concept)) { (x.chi ||= {})[d.concept.split(':')[1]] = String(y.value).slice(0, 300); continue; } if (!d.unit || !VOCI.test(d.concept)) continue; (c[d.concept] ||= {})[d.period.replace(/T00:00:00/g, '')] = Number(y.value); }
    out[k] = { ...x, cifre: c }; conta.lette++;
  } catch (e) { const m = e.message.replace(/https?:\S+/g, '').slice(0, 40); conta.errori[m] = (conta.errori[m] || 0) + 1; if (e.bloccata || e.rallentata) break; }
}
console.log(JSON.stringify(conta)); stampa(out, gzipSync); setTimeout(() => process.exit(0), 3000);
