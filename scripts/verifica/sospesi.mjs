// Sospesi dal controllo di coerenza delle cifre (richiesta di Christian del 21/12): quanti sono, per motivo e per
// fonte, e un campione di N sospesi a caso da controllare a mano sulla pagina originale.
// Il campione è stratificato per motivo (almeno MIN per motivo, se ci sono), dentro il motivo a turno tra le fonti.
// Uso: node scripts/verifica/sospesi.mjs [N] [seme]
// Scrive data/verifica/sospesi-<data>.json (conteggi) e sources/verifica/campione-sospesi-<data>.json (campione).
// Il controllo a mano va in sources/verifica/decisioni-sospesi-<data>.json, letto dal report:
//   { "data": "AAAA-MM-GG", "campione": "<file del campione>",
//     "decisioni": { "<n>": { "pagina": "<paga fissa lorda scritta prima di guardare la cifra sospesa, o 'non pubblicabile'>", "giusto": true|false, "motivo": "..." } },
//     "riepilogo": { "controllati": 50, "giusti": <quanti erano giusti da pubblicare>, "pesato": <quota pesata sui motivi, 0–1>, "conclusione": "<una frase>" } }
import { readFileSync, writeFileSync } from 'node:fs';

export const MOTIVI = {
  ote: 'OTE / on target',
  provvigioni: 'provvigioni o commissioni',
  fino_a: '"fino a" / "up to"',
  campo_testo: 'campo ≠ testo',
  variabile_bonus: 'variabile o bonus',
  altro: 'altro',
};
export function motivoDi(m) {
  const s = String(m || '').toLowerCase();
  if (/\bote\b|on[- ]target/.test(s)) return 'ote';
  if (/provvigion|commission/.test(s)) return 'provvigioni';
  if (/fino a|up to/.test(s)) return 'fino_a';
  if (/^campo stipendio/.test(s)) return 'campo_testo';
  if (/variabil|bonus/.test(s)) return 'variabile_bonus';
  return 'altro';
}

if (process.argv[1]?.endsWith('sospesi.mjs')) {
  const N = Number(process.argv[2] || 50);
  const SEME = Number(process.argv[3] || 20261222);
  let seme = SEME;
  const caso = () => ((seme = (seme * 1103515245 + 12345) % 2147483648) / 2147483648);
  const mescola = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(caso() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const MIN = 4;

  const dg = JSON.parse(readFileSync('data/da-guardare.json', 'utf8'));
  const data = dg.aggiornato;
  const sospesi = dg.annunci.map((a) => ({ ...a, cat: motivoDi(a.motivo) }));
  const perMotivo = {}; const perFonte = {};
  for (const a of sospesi) {
    perMotivo[a.cat] = (perMotivo[a.cat] || 0) + 1;
    const f = (perFonte[a.fonte] ||= { fonte: a.fonte, totale: 0 });
    f.totale++; f[a.cat] = (f[a.cat] || 0) + 1;
  }
  // il campo ≠ testo si divide anche per periodo (campo anno, testo ora ecc.), dove si concentrano i falsi allarmi
  const campoTesto = {};
  for (const a of sospesi.filter((x) => x.cat === 'campo_testo')) {
    const m = a.motivo.match(/campo stipendio \([^)]*?(anno|mese|ora)\) e testo \([^)]*?(anno|mese|ora)\)/);
    const k = m ? `campo ${m[1]}, testo ${m[2]}` : 'altro';
    campoTesto[k] = (campoTesto[k] || 0) + 1;
  }
  const conteggi = { data, totale: sospesi.length, perMotivo, campoTestoPerPeriodo: campoTesto,
    perFonte: Object.values(perFonte).sort((a, b) => b.totale - a.totale) };
  writeFileSync(`data/verifica/sospesi-${data}.json`, JSON.stringify(conteggi, null, 1) + '\n');

  // campione
  const gruppi = {};
  for (const a of sospesi) (gruppi[a.cat] ||= []).push(a);
  const cats = Object.keys(gruppi);
  const quote = Object.fromEntries(cats.map((c) => [c, Math.min(gruppi[c].length, Math.max(MIN, Math.round((N * gruppi[c].length) / sospesi.length)))]));
  let tot = Object.values(quote).reduce((x, y) => x + y, 0);
  while (tot > N) { const c = [...cats].sort((a, b) => quote[b] - quote[a])[0]; quote[c]--; tot--; }
  while (tot < N) { const c = [...cats].filter((x) => quote[x] < gruppi[x].length).sort((a, b) => gruppi[b].length / quote[b] - gruppi[a].length / quote[a])[0]; if (!c) break; quote[c]++; tot++; }
  const scelti = [];
  for (const c of cats.sort()) {
    const perF = {};
    for (const a of mescola([...gruppi[c]])) (perF[a.fonte] ||= []).push(a);
    const chiavi = mescola(Object.keys(perF));
    let presi = 0; let i = 0;
    while (presi < quote[c]) { const g = perF[chiavi[i % chiavi.length]]; if (g.length) { scelti.push(g.shift()); presi++; } i++; }
  }
  mescola(scelti);
  const campione = scelti.map((a, n) => ({ n: n + 1, id: a.id, motivo: a.cat, fonte: a.fonte, azienda: a.azienda, titolo: a.titolo, url: a.url }));
  const pesi = Object.fromEntries(cats.map((c) => [c, gruppi[c].length]));
  writeFileSync(`sources/verifica/campione-sospesi-${data}.json`, JSON.stringify({ creato: new Date().toISOString(), seme: SEME, totaleSospesi: sospesi.length, quote, pesi, campione }, null, 1) + '\n');
  console.log(`sospesi ${sospesi.length}`, JSON.stringify(perMotivo));
  console.log('campo ≠ testo per periodo', JSON.stringify(campoTesto));
  console.log('prime fonti', conteggi.perFonte.slice(0, 8).map((f) => `${f.fonte} ${f.totale}`).join(', '));
  console.log(`campione ${campione.length}`, JSON.stringify(quote));
}
