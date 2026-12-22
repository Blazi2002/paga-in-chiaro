// Rimette nei set di riferimento del cancello di qualità gli annunci di una fonte riaccesa (Christian, 22/12 08:00, punto 3f).
// Rientrano solo gli annunci ancora presenti alla fonte: per quelli spariti l'etichetta non vale più e restano fuori,
// col loro ultimo esito, così gli errori ammessi non cambiano. Le etichette e le soglie non si toccano.
// Uso: node scripts/riammetti-nel-riferimento.mjs --prove privato/prove "ATM Milano" "Pirelli"   (solo fonti già accese nel registro)
import { readFileSync, writeFileSync } from 'node:fs';
import { normalizza } from '../src/normalizza.js';
import { caricaRegistro, caricaDecisioni, voceRegistro, spenta } from './registro.mjs';

export function riammetti(esclusi, fonti, presenti) {
  const f = structuredClone(esclusi); const rientrati = {}; const fuori = {};
  for (const [ind, ids] of Object.entries(f.annunci)) {
    for (const [id, x] of Object.entries(ids)) {
      if (!fonti.includes(x.fonte)) continue;
      if (presenti.has(id)) { delete ids[id]; rientrati[ind] = (rientrati[ind] || 0) + 1; } else fuori[ind] = (fuori[ind] || 0) + 1;
    }
  }
  for (const n of fonti) delete f.fonti[n];
  return { esclusi: f, rientrati, fuori };
}

if (process.argv[1]?.endsWith('riammetti-nel-riferimento.mjs')) {
  const args = process.argv.slice(2); const i = args.indexOf('--prove'); const [, dir] = args.splice(i, 2);
  const reg = caricaRegistro(); const dec = caricaDecisioni();
  const presenti = new Set();
  for (const n of args) {
    const v = voceRegistro(reg, n);
    if (!v || v.stato !== 'collegata' || spenta(v, dec)) { console.error(`${n} non è accesa: i suoi annunci restano fuori dai set`); process.exit(2); }
    const slug = n.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    for (const x of JSON.parse(readFileSync(`${dir}/${slug}.json`, 'utf8')).annunci) { const { annuncio } = normalizza(x.grezzo); if (annuncio) presenti.add(annuncio.id); }
  }
  const F = 'data/qualita/esclusi.json';
  const r = riammetti(JSON.parse(readFileSync(F, 'utf8')), args, presenti);
  writeFileSync(F, JSON.stringify(r.esclusi, null, 1) + '\n');
  console.log('rientrati', r.rientrati, 'fuori perché non più online', r.fuori);
}
