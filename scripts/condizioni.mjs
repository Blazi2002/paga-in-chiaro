// Scrive nel registro l'esito della lettura delle condizioni d'uso (campo "condizioni") e accende la modalità solo_fatti
// per le fonti con limiti. Non accende e non spegne nessuna fonte.
// Uso: node scripts/condizioni.mjs sources/lotti/condizioni-2026-12-22.json
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { caricaRegistro, salvaRegistro, voceRegistro } from './registro.mjs';

const f = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const reg = caricaRegistro(); const toccate = [];
const segna = (nomi, valore, fatti) => {
  for (const n of nomi || []) {
    const v = voceRegistro(reg, n);
    if (!v || v.stato !== 'collegata') { console.log(`salto ${n}: ${v ? v.stato : 'non trovata'}`); continue; }
    v.condizioni = valore;
    if (fatti) v.solo_fatti = true;
    toccate.push(v.azienda);
  }
};
segna(f.limiti_fatti, 'limiti', true);
segna(f.limiti_da_decidere, 'limiti', true);
segna(f.nessun_limite, 'nessun_limite', false);
segna(f.non_trovate, 'non_trovate', false);
salvaRegistro(reg, { manuale: toccate });
console.log(`${toccate.length} fonti aggiornate`);
for (const n of f.limiti_fatti || []) {
  const v = voceRegistro(caricaRegistro(), n);
  if (v?.stato !== 'collegata' || /^2026-12-22 \| accesa/.test(v.decisione_manuale || '')) continue;
  execFileSync('node', ['scripts/decisione.mjs', v.azienda, 'accesa', 'collegata', "decisione di Christian del 22/12: resta accesa solo con fatti e link, nessuna frase copiata; parere legale dopo il lancio"], { env: { ...process.env, DATA_DECISIONE: f.data } });
}
