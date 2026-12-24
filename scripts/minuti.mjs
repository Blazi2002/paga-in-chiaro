// Quanto usiamo di GitHub questo mese, da quando il repo è privato (Christian, 24/12/2026, 14:56): GitHub Pro comprende 18 $ di minuti e il
// budget extra è 0 $, quindi a 18 $ si fermerebbe tutto. Se i soldi non bastano saltano nell'ordine scoperta (12 $), prove (13 $), pubblicazioni non
// urgenti (15 $, con avviso); il giro della notte e le rimozioni mai. Si fermano anche prima, se quello che resta serve alle notti che mancano.
// GitHub conta ogni lavoro arrotondato al minuto intero e secondo la macchina; il primo del mese si riparte da zero.
// È una stima dai tempi dei lavori: la cifra che vale è quella in GitHub → Settings → Billing.
// Uso: node scripts/minuti.mjs --riga    stampa la riga del report
//      node scripts/minuti.mjs --freno [scoperta|pesante]   lavori non necessari: errore se è ora di fermarsi. "pesante": fermo anche nei giorni del lancio
//      node scripts/minuti.mjs --turno-scoperta   turno=si o turno=no: da gennaio una domenica sì e una no
//      node scripts/minuti.mjs --invio FILE…      prima di un invio a GitHub: errore se le pubblicazioni non urgenti sono ferme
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
  const usati = giri.reduce((t, g) => t + g.costo, 0); const riserva = nottiCheMancano(oggi) * regole.notte;
  const ferme = Object.entries(regole.saltano).filter(([, r]) => usati >= r.ferma || usati + riserva + r.margine > regole.tetto).map(([k]) => k);
  return { usati: +usati.toFixed(2), riserva: +riserva.toFixed(2), minuti: giri.reduce((t, g) => t + g.minuti, 0), ferme, avviso: usati >= regole.avviso };
}
export const nelLancio = (regole, oggi) => oggi >= regole.lancio.dal && oggi <= regole.lancio.al;
// da gennaio una domenica sì e una no, contando dal 10/1; nei giorni del lancio mai
export function turnoScoperta(regole, oggi) {
  if (nelLancio(regole, oggi)) return false; if (oggi < '2027-01-01') return true;
  return Math.floor((Date.parse(oggi) - Date.parse(regole.scopertaDal)) / 6048e5) % 2 === 0;
}
// rimozioni, annunci sbagliati e fonti spente passano sempre; i documenti non pubblicano niente
const URGENTI = /^(?:sources\/(?:ritirati|esclusioni)\.json|data\/(?:decisioni_manuali\.json|registro_fonti\.yaml))$/;
export const invioAmmesso = (file, messaggio, ferme) => !ferme.includes('pubblicazioni') || file.some((f) => URGENTI.test(f)) || file.every((f) => /^(?:docs|report)\/|^README\.md$/.test(f)) || /\[(?:skip ci|urgente)\]/.test(messaggio);
const NOMI = { scoperta: 'scoperta', prove: 'prove', pubblicazioni: 'pubblicazioni non urgenti' };
const e = (x) => x.toFixed(2).replace('.', ',');
export function riga(c, regole, privato) {
  if (!privato) return '**GitHub**: 0 $ (il repo è ancora pubblico, i minuti sono gratis).';
  return `${c.avviso ? '⚠️ ' : ''}**GitHub**: usati ${e(c.usati)} $ dei ${regole.tetto} compresi${c.ferme.length ? `. Fermi fino a fine mese: ${c.ferme.map((k) => NOMI[k]).join(', ')}` : ''}.`;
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
  const prima = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {}; const come = process.argv[2] || '--riga'; const quale = process.argv[3]; const oggi = new Date().toISOString().slice(0, 10); let m; let c;
  if (come === '--turno-scoperta') { console.log(`turno=${turnoScoperta(regole, oggi) ? 'si' : 'no'}`); process.exit(0); }
  if (come === '--invio') {
    if (!prima.privato || prima.mese !== oggi.slice(0, 7) || invioAmmesso(process.argv.slice(3), process.env.MESSAGGIO || '', prima.ferme || [])) process.exit(0);
    console.log(`Usati ${e(prima.usati)} $ dei ${regole.tetto}: le pubblicazioni non urgenti aspettano il giro della notte. Aggiungi [skip ci] al messaggio per salvare senza pubblicare, o [urgente] se non può aspettare.`); process.exit(1);
  }
  if (come === '--freno' && ['scoperta', 'pesante'].includes(quale) && nelLancio(regole, oggi)) { console.log('::error::Dal 15 al 31 gennaio niente lavori pesanti: i minuti servono al lancio.'); process.exit(1); }
  try { m = await misura(regole, prima); c = conto(Object.values(m.giri), regole); }
  catch (err) { // senza dati si usa l'ultima misura salvata; una prova non necessaria nel dubbio non parte
    console.log(come === '--riga' ? (prima.riga || '**GitHub**: spesa non letta stasera.') : `Spesa di GitHub non letta: ${err.message}`); process.exit(come === '--freno' && prima.privato ? 1 : 0);
  }
  const r = riga(c, regole, m.privato); console.log(r);
  if (come === '--salva') { writeFileSync(FILE, JSON.stringify({ aggiornato: new Date().toISOString(), privato: m.privato, mese: m.mese, ...c, riga: r, giri: m.giri }) + '\n'); if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `avviso=${c.avviso ? 'si' : 'no'}\nusati=${c.usati}\n`); }
  if (come === '--freno' && m.privato && c.ferme.includes(quale === 'scoperta' ? 'scoperta' : 'prove')) { console.log(`::error::Usati ${e(c.usati)} $ dei ${regole.tetto} compresi: questo lavoro si ferma. Quello che resta serve al giro della notte.`); process.exit(1); }
}
