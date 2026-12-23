// Leva 1 — Quanti annunci qualificati scartiamo per "RAL assente" anche se una cifra c'è?
// Legge: la cache notturna delle pagine (data-cache/agenzie.json, nessuna richiesta di rete),
// gli ATS delle aziende collegate e la bacheca Workable (con le regole di rete solite).
// Stampa i conteggi per settore e un campione casuale (seme fisso) di annunci qualificati scartati,
// con i frammenti di testo dove compaiono numeri vicino a parole di stipendio, da classificare a mano.
// Uso: node scripts/scartati.mjs [quanti=300] [soloCache]
import { readFileSync, existsSync } from 'node:fs';
import { normalizza } from '../src/normalizza.js';
import { trovaSettore } from '../src/settori.js';
import { LETTORI, workableBacheca } from './fonti.mjs';
import { caricaRegistro, voceRegistro } from './registro.mjs';
import { analizza as analizzaPrima } from './analyzer-prima.mjs';
import { entita } from '../src/extract.js';

const QUANTI = Number(process.argv[2] || 300);
const SOLO_CACHE = process.argv[3] === 'soloCache';
export const QUALIFICATI = ['Tech e IT', 'Ingegneria e R&D', 'Finanza e amministrazione', 'Consulenza e progetti', 'Vendite e business', 'Marketing e design', 'HR e paghe', 'Legale e compliance', 'Segreteria e uffici'];
const FINE = Date.now() + Number(process.env.SCARTATI_MINUTI || 35) * 60000;
function conTempo(p, ms) {
  let t;
  return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('tempo scaduto')), ms); })]).finally(() => clearTimeout(t));
}

const grezzi = [];
if (existsSync('data-cache/agenzie.json')) {
  const cache = JSON.parse(readFileSync('data-cache/agenzie.json', 'utf8'));
  for (const v of Object.values(cache)) if (v?.grezzo) grezzi.push(v.grezzo);
  console.log(`cache: ${grezzi.length} pagine`);
} else console.log('cache non trovata');

if (!SOLO_CACHE) {
  const registro = caricaRegistro();
  const aziende = JSON.parse(readFileSync('sources/aziende.json', 'utf8')).aziende.filter((a) => {
    const v = voceRegistro(registro, a.nome);
    return !v || (v.stato === 'collegata' && v.robots_ok !== false);
  });
  let i = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (i < aziende.length && Date.now() < FINE) {
      const az = aziende[i++];
      try {
        const l = await conTempo(LETTORI[az.ats](az), 8 * 60000);
        grezzi.push(...l);
        console.log(`ATS ${az.nome}: ${l.length}`);
      } catch (e) { console.log(`ATS ${az.nome}: errore ${String(e.message).slice(0, 80)}`); }
    }
  }));
  try {
    const l = await conTempo(workableBacheca({ pagineMax: 200 }), 20 * 60000);
    grezzi.push(...l);
    console.log(`Bacheca Workable: ${l.length}`);
  } catch (e) { console.log(`Bacheca Workable: errore ${e.message}`); }
}

// frammenti: numeri vicino a parole di stipendio
const SOLDI = /(?:€|\beur\b|\beuro|\bral\b|\bsalar\w*|retribu\w*|stipend\w*|compens\w*|\bpackage|\bbudget|\blord[oi]\b|\bgross\b|\bnett[oi]\b|\bpay\b|\bpaga\b|\d+\s?[kK]\b)/gi;
export function frammenti(t, max = 4) {
  const out = [];
  for (const m of String(t).matchAll(SOLDI)) {
    const da = Math.max(0, m.index - 110);
    const a = Math.min(t.length, m.index + 130);
    const f = t.slice(da, a);
    if (!/\d/.test(f)) continue;
    if (out.length && da <= out[out.length - 1].a) { out[out.length - 1].a = a; continue; }
    out.push({ da, a });
    if (out.length >= max + 2) break;
  }
  return out.slice(0, max).map(({ da, a }) => t.slice(da, a).replace(/\s+/g, ' ').trim());
}

let seme = 20261217;
const caso = () => ((seme = (seme * 1103515245 + 12345) % 2147483648) / 2147483648);
const visti = new Set();
const perSettore = {};
const scartati = [];
const recuperati = [];
for (const g of grezzi) {
  const k = g.url || `${g.fonte}:${g.idEsterno}`;
  if (visti.has(k)) continue;
  visti.add(k);
  let r;
  try { r = normalizza(g); } catch { continue; }
  if (r.scarto === 'fuori Italia' || r.scarto === 'dati mancanti') continue;
  const settore = r.annuncio?.area || trovaSettore(g.titolo, g.testo || '');
  if (!QUALIFICATI.includes(settore)) continue;
  const s = (perSettore[settore] ??= { letti: 0, conRal: 0, recuperati: 0, senzaRal: 0, soloNetto: 0, conFrammento: 0, altri: 0 });
  s.letti++;
  if (r.annuncio) s.conRal++;
  // recuperati dal lettore nuovo: prima il testo non dava nessuna cifra
  if (r.annuncio && !g.retribuzione && !analizzaPrima(`${g.titolo}\n${entita(String(g.testo || ''))}`).cifra) { s.recuperati++; recuperati.push({ settore, a: r.annuncio, fonte: g.fonte }); }
  else if (r.scarto === 'senza RAL') {
    s.senzaRal++;
    const fr = frammenti(`${g.titolo}\n${g.testo || ''}`);
    if (fr.length) s.conFrammento++;
    scartati.push({ g, settore, fr });
  } else if (r.scarto === 'solo netto') s.soloNetto++;
  else s.altri++;
}
console.log('\nPER SETTORE ' + JSON.stringify(perSettore));
const campione = scartati.map((x) => [caso(), x]).sort((a, b) => a[0] - b[0]).slice(0, QUANTI).map((x) => x[1]);
campione.forEach(({ g, settore, fr }, n) => {
  console.log(`SCART ${JSON.stringify({ n: n + 1, settore, fonte: g.fonte, azienda: g.azienda, titolo: String(g.titolo).slice(0, 80), url: g.url, lung: (g.testo || '').length, fr })}`);
});
const daVedere = recuperati.map((x) => [caso(), x]).sort((a, b) => a[0] - b[0]).slice(0, 60).map((x) => x[1]);
for (const { settore, a, fonte } of daVedere) console.log(`RECUP ${JSON.stringify({ settore, fonte, titolo: a.titolo.slice(0, 60), cifra: `${a.ral.da}-${a.ral.a} ${a.ral.periodo} ${a.ral.tipo}`, dove: (a.dove || '').slice(0, 170) })}`);
process.exit(0);
