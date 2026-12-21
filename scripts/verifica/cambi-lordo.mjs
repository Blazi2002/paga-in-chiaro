// Quanti annunci cambiano etichetta lordo/netto tra due giorni pubblicati, per fonte (regola del 21/12: "lordo"
// solo se la pagina dice RAL, lordo, gross o equivalente). Confronta gli stessi annunci (stesso id) nei due giorni.
// Uso: node scripts/verifica/cambi-lordo.mjs [giorno-prima] [giorno-dopo]   (default: 2026-12-21 e il pubblicato di oggi)
// Scrive data/verifica/cambi-lordo-<prima>-<dopo>.json
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 30 });
// ultima versione di data/jobs.json con "aggiornato" uguale al giorno chiesto
function jobsDel(giorno) {
  for (const sha of git('log', '--format=%H', '--', 'data/jobs.json').split('\n').filter(Boolean)) {
    const j = JSON.parse(git('show', `${sha}:data/jobs.json`));
    if (j.aggiornato === giorno) return j;
    if (j.aggiornato < giorno) break;
  }
  throw new Error(`nessun data/jobs.json del ${giorno}`);
}
const prima = jobsDel(process.argv[2] || '2026-12-21');
const dopo = process.argv[3] ? jobsDel(process.argv[3]) : JSON.parse(readFileSync('data/jobs.json', 'utf8'));
const fonteDi = (a) => (a.tramite || a.fonte === 'agenzia' ? (a.tramite || a.azienda) : `${a.fonte} (${a.azienda})`);
const vecchi = new Map(prima.annunci.map((a) => [a.id, a]));
const perFonte = {};
let stessi = 0;
for (const a of dopo.annunci) {
  const v = vecchi.get(a.id);
  if (!v) continue;
  stessi++;
  const [t0, t1] = [v.ral?.tipo, a.ral?.tipo];
  if (t0 === t1) continue;
  const k = fonteDi(a);
  const f = (perFonte[k] ||= { fonte: k, daLordoANonIndicato: 0, altri: 0 });
  if (t0 === 'lordo' && t1 === 'non indicato') f.daLordoANonIndicato++; else f.altri++;
}
const righe = Object.values(perFonte).sort((x, y) => y.daLordoANonIndicato + y.altri - x.daLordoANonIndicato - x.altri);
const tot = righe.reduce((t, r) => t + r.daLordoANonIndicato, 0);
const altri = righe.reduce((t, r) => t + r.altri, 0);
const out = { prima: prima.aggiornato, dopo: dopo.aggiornato, annunciInEntrambi: stessi, daLordoANonIndicato: tot, altriCambi: altri,
  lordiDopo: dopo.annunci.filter((a) => a.ral?.tipo === 'lordo').length, nonIndicatiDopo: dopo.annunci.filter((a) => a.ral?.tipo === 'non indicato').length, perFonte: righe };
writeFileSync(`data/verifica/cambi-lordo-${out.prima}-${out.dopo}.json`, JSON.stringify(out, null, 1) + '\n');
console.log(`${stessi} annunci in entrambi i giorni; da "lordo" a "non indicato": ${tot}; altri cambi: ${altri}`);
for (const r of righe) console.log(`  ${r.fonte}: ${r.daLordoANonIndicato}${r.altri ? ` (+${r.altri} altri)` : ''}`);
