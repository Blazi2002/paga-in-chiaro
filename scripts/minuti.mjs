// Quanto usiamo di GitHub questo mese, da quando il repo è privato (Christian, 24/12/2026, 14:56): GitHub Pro comprende 18 $ di minuti e il
// budget extra è 0 $, quindi a 18 $ si fermerebbe tutto. A 13 $ si fermano esplorazioni, sonde e prove, a 15 $ avviso; il giro della notte ha la
// precedenza. Per tenerla davvero le prove si fermano anche prima, se quello che resta non basta alle notti che mancano alla fine del mese.
// GitHub conta ogni lavoro arrotondato al minuto intero e secondo la macchina; il primo del mese si riparte da zero.
// È una stima dai tempi dei lavori: la cifra che vale è quella in GitHub → Settings → Billing.
// Uso: node scripts/minuti.mjs --riga    stampa la riga del report
//      node scripts/minuti.mjs --freno   per i lavori non necessari: esce con errore se è ora di fermarsi
//      node scripts/minuti.mjs --salva   giro della notte: scrive data/minuti.json; in uscita avviso=si a 15 $
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';

export const TARIFFE = [[/slim/, 0.002], [/arm/, 0.005], [/./, 0.006]]; // $ al minuto, docs.github.com, dicembre 2026
export const tariffa = (etichette = []) => TARIFFE.find(([re]) => re.test(etichette.join(' ') || 'ubuntu-latest'))[1];
export function costoLavori(lavori) {
  let minuti = 0; let costo = 0;
  for (const j of lavori) { if (j.conclusion === 'skipped' || !j.started_at || !j.completed_at) continue; const s = (Date.parse(j.completed_at) - Date.parse(j.started_at)) / 1000; const m = Math.max(1, Math.ceil(s / 60)); minuti += m; costo += m * tariffa(j.labels); }
  return { minuti, costo: +costo.toFixed(4) };
}
export const nottiCheMancano = (oggi) => { const [a, m, g] = oggi.split('-').map(Number); return new Date(Date.UTC(a, m, 0)).getUTCDate() - g; };
export function conto(giri, regole, oggi = new Date().toISOString().slice(0, 10)) {
  const usati = giri.reduce((t, g) => t + g.costo, 0); const riserva = nottiCheMancano(oggi) * regole.notte + regole.margine;
  return { usati: +usati.toFixed(2), riserva: +riserva.toFixed(2), minuti: giri.reduce((t, g) => t + g.minuti, 0), freno: usati >= regole.fermaProve || usati + riserva > regole.tetto, avviso: usati >= regole.avviso };
}
const e = (x) => x.toFixed(2).replace('.', ',');
export function riga(c, regole, privato) {
  if (!privato) return '**GitHub**: 0 $ (il repo è ancora pubblico, i minuti sono gratis).';
  return `${c.avviso ? '⚠️ ' : ''}**GitHub**: usati ${e(c.usati)} $ dei ${regole.tetto} compresi${c.freno ? '. Esplorazioni, sonde e prove sono ferme fino a fine mese' : ''}.`;
}

const REPO = process.env.GITHUB_REPOSITORY || 'Blazi2002/paga-in-chiaro';
async function api(p) {
  const t = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  // fuori dai lavori di GitHub (report della sera) si passa dal programma gh, che ha già il suo accesso
  if (!t || !process.env.GITHUB_ACTIONS) { const { execFileSync } = await import('node:child_process'); return JSON.parse(execFileSync('gh', ['api', p], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] })); }
  const r = await fetch(`https://api.github.com/${p}`, { headers: { authorization: `Bearer ${t}`, accept: 'application/vnd.github+json' } }); if (!r.ok) throw new Error(`GitHub ${r.status} su ${p.split('?')[0]}`); return r.json();
}
export async function misura(regole, prima = {}, leggi = api) {
  const repo = await leggi(`repos/${REPO}`); if (!repo.private) return { privato: false, giri: {} };
  const mese = new Date().toISOString().slice(0, 7); const dal = [`${mese}-01T00:00:00Z`, regole.privatoDal].filter(Boolean).sort().at(-1);
  const giri = prima.mese === mese ? { ...prima.giri } : {};
  for (let p = 1; p <= 10; p++) {
    const { workflow_runs: r } = await leggi(`repos/${REPO}/actions/runs?per_page=100&page=${p}&created=${encodeURIComponent(`>=${dal}`)}`);
    for (const x of r) { if (giri[x.id]?.fine) continue; const { jobs } = await leggi(`repos/${REPO}/actions/runs/${x.id}/jobs?per_page=50`); const k = costoLavori(jobs); giri[x.id] = { ...k, ...(x.status === 'completed' ? { fine: 1 } : {}) }; }
    if (r.length < 100) break;
  }
  return { privato: true, mese, giri };
}

if (process.argv[1]?.endsWith('minuti.mjs')) {
  const regole = JSON.parse(readFileSync('sources/regole.json', 'utf8')).spesaGitHub; const FILE = 'data/minuti.json';
  const prima = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {}; const come = process.argv[2] || '--riga'; let m; let c;
  try { m = await misura(regole, prima); c = conto(Object.values(m.giri), regole); }
  catch (err) { // senza dati si usa l'ultima misura salvata; una prova non necessaria nel dubbio non parte
    console.log(come === '--riga' ? (prima.riga || '**GitHub**: spesa non letta stasera.') : `Spesa di GitHub non letta: ${err.message}`); process.exit(come === '--freno' && prima.privato ? 1 : 0);
  }
  const r = riga(c, regole, m.privato); console.log(r);
  if (come === '--salva') { writeFileSync(FILE, JSON.stringify({ aggiornato: new Date().toISOString(), privato: m.privato, mese: m.mese, ...c, riga: r, giri: m.giri }) + '\n'); if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `avviso=${c.avviso ? 'si' : 'no'}\nusati=${c.usati}\n`); }
  if (come === '--freno' && c.freno) { console.log(`::error::Usati ${e(c.usati)} $ dei ${regole.tetto} compresi: esplorazioni, sonde e prove si fermano. Quello che resta serve al giro della notte.`); process.exit(1); }
}
