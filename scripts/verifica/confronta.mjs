// Confronto indipendente tra il pubblicato e la pagina originale salvata. Non usa il lettore delle cifre né
// quello dei luoghi del progetto: cerca nel testo originale le cifre, i luoghi, l'azienda e il titolo pubblicati,
// con regole semplici e separate. Ogni segnalazione va poi guardata a mano (scripts/verifica/vedi.mjs).
// Uso: node scripts/verifica/confronta.mjs sources/verifica/campione-AAAA-MM-GG.json
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const file = process.argv[2];
const { campione } = JSON.parse(readFileSync(file, 'utf8'));
const giorno = file.match(/(\d{4}-\d{2}-\d{2})/)[1];
// cartella: data/verifica/<data>, oppure <data>-<nome> per i campioni con un nome nuovo (dal 20/12 pomeriggio)
const nomeCampione = (file.match(/campione-([a-z]+)-\d{4}/) || [])[1];
const dir = `data/verifica/${giorno}${nomeCampione && !['settori', 'seifonti', 'csv'].includes(nomeCampione) ? `-${nomeCampione}` : ''}`;
const indice = JSON.parse(readFileSync(`${dir}/indice.json`, 'utf8'));
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u00a0\u202f\u2009]/g, ' ').toLowerCase();
const INGLESE = { milano: 'milan', roma: 'rome', torino: 'turin', firenze: 'florence', napoli: 'naples', genova: 'genoa', venezia: 'venice', padova: 'padua', mantova: 'mantua', 'reggio emilia': 'reggio', siracusa: 'syracuse' };

function formati(n, periodo) {
  const out = new Set();
  const int = Math.trunc(n), dec = Math.round((n - int) * 100);
  const sep = (x, s) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, s);
  for (const s of ['.', ',', ' ', "'", '']) {
    const base = sep(int, s);
    if (dec) { out.add(`${base},${String(dec).padStart(2, '0')}`); out.add(`${base}.${String(dec).padStart(2, '0')}`); if (dec % 10 === 0) out.add(`${base},${dec / 10}`); }
    else { out.add(base); out.add(`${base},00`); out.add(`${base}.00`); }
  }
  if (!dec && int >= 1000 && int % 1000 === 0) { const k = int / 1000; out.add(`${k}k`); out.add(`${k} k`); out.add(`${k}.000`); out.add(`${k} mila`); }
  if (!dec && int >= 1000 && int % 100 === 0 && int % 1000) { const k = (int / 1000).toString(); out.add(`${k}k`); out.add(`${k.replace('.', ',')}k`); out.add(`${k} k`); out.add(`${k.replace('.', ',')} k`); }
  return [...out];
}
function trova(testo, n, periodo) {
  const t = norm(testo);
  for (const f of formati(n, periodo)) {
    const re = new RegExp(`(?<![\\d.,])${f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\d]|[.,]\\d)`, 'i');
    const m = re.exec(t);
    if (m) return { pos: m.index, forma: f, intorno: t.slice(Math.max(0, m.index - 90), m.index + f.length + 90) };
  }
  return null;
}

const righe = [];
for (const a of campione) {
  const r = indice[a.n];
  const seg = [];
  if (!r) { righe.push({ ...a, seg: ['non scaricata'] }); continue; }
  const f = `${dir}/${String(a.n).padStart(3, '0')}.txt`;
  const testo = existsSync(f) ? readFileSync(f, 'utf8').split('-'.repeat(60)).slice(1).join('') : '';
  if (!r.ok || r.bloccata || r.rallentata || r.errore && testo.trim().length < 300) { righe.push({ ...a, seg: [`non verificabile: ${r.errore}`], origine: r.origine }); continue; }
  if (r.chiusa) seg.push(`link: ${r.nonTrovata ? 'annuncio non più presente nella fonte' : r.http >= 400 ? `HTTP ${r.http}` : 'la pagina dice che è chiusa'}`);
  // cifra
  const per = a.ral?.periodo;
  const da = trova(testo, a.ral?.da, per), al = a.ral?.a !== a.ral?.da ? trova(testo, a.ral?.a, per) : da;
  if (!da && !al) seg.push(`cifra: ${a.ral?.da}-${a.ral?.a} (${per}) non trovata nella pagina`);
  else {
    const intorno = (da || al).intorno;
    if (/nett[oie]|\bnet\b/.test(intorno) && !/lord|gross/.test(intorno)) seg.push(`cifra: vicino alla cifra c'è "netto": ${intorno}`);
    if (/\bote\b|on.target/.test(intorno)) seg.push(`cifra: vicino alla cifra c'è "OTE": ${intorno}`);
    if (per === 'anno' && /\b(mensil|al mese|\/mese|per month|monthly|orari|all'ora|\/ora|per hour|hourly)/.test(intorno) && !/(annu|anno|year|ral\b)/.test(intorno)) seg.push(`cifra: pubblicata annua, nella pagina sembra mensile o oraria: ${intorno}`);
    if (per === 'mese' && /\b(annu|all'anno|per year|ral\b)/.test(intorno) && !/(mensil|mese|month)/.test(intorno)) seg.push(`cifra: pubblicata mensile, nella pagina sembra annua: ${intorno}`);
  }
  // luogo
  const t = norm(testo);
  if (a.citta) {
    const c = norm(a.citta);
    const ok = t.includes(c) || (INGLESE[c] && t.includes(INGLESE[c])) || (a.provincia && new RegExp(`\\(${a.provincia.toLowerCase()}\\)|\\b${a.provincia.toLowerCase()}\\b`).test(t) && t.includes(norm(a.regione || '§'))) || (a.regione && t.includes(norm(a.regione)) && c.length < 4);
    if (!ok) seg.push(`luogo: "${a.citta}" non compare nella pagina (luogo letto: ${String(a.luogo).slice(0, 80)})`);
  } else if (a.regione) { if (!t.includes(norm(a.regione))) seg.push(`luogo: regione "${a.regione}" non compare (luogo letto: ${String(a.luogo).slice(0, 80)})`); }
  if (/\b(united states|usa|germany|deutschland|france|spain|espana|portugal|united kingdom|poland|switzerland|schweiz)\b/.test(t.slice(0, 1500)) && !/\b(ital(y|ia)|milan|rom[ea])\b/.test(t.slice(0, 1500))) seg.push('luogo: la pagina parla di un paese estero e non dell\'Italia');
  // azienda
  const nomi = [a.azienda, a.tramite].filter(Boolean).map((x) => norm(x).split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !/^(italia|italy|group|gruppo|spa|srl|careers|lavoro|professional|cooperativa|sociale|societa)$/.test(w)));
  const host = norm(r.finale || a.url);
  if (nomi.length && !nomi.some((ws) => !ws.length || ws.some((w) => t.includes(w) || host.includes(w)))) seg.push(`azienda: "${a.azienda}" non compare nella pagina`);
  // titolo
  const parole = norm(a.titolo).split(/[^a-z0-9]+/).filter((w) => w.length >= 5);
  if (parole.length >= 2 && parole.filter((w) => t.includes(w)).length / parole.length < 0.5) seg.push(`titolo: "${a.titolo}" non torna con la pagina (${r.titoloPagina || ''})`);
  righe.push({ n: a.n, gruppo: a.gruppo, fonte: a.fonte, area: a.area, titolo: a.titolo, origine: r.origine, seg });
}
writeFileSync(`${dir}/confronto.json`, JSON.stringify(righe, null, 1) + '\n');
const conSeg = righe.filter((x) => x.seg.length);
console.log(`confrontati ${righe.length}; con segnalazioni ${conSeg.length}`);
const tipi = {};
for (const x of conSeg) for (const s of x.seg) { const k = s.split(':')[0]; tipi[k] = (tipi[k] || 0) + 1; }
console.log(JSON.stringify(tipi));
