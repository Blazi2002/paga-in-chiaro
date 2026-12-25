// Cifre dei bilanci (data/bilanci.json): il cancello che decide quali si possono mostrare, e i conti fatti sopra. Nessun giudizio, solo numeri.
export const VOCI = ['ricavi', 'utile', 'personale', 'patrimonio', 'dipendenti', 'medi'];
const EURO = new Set(['ricavi', 'utile', 'personale', 'patrimonio']);
export const COSTO = { min: 20000, max: 200000 };
const mesi = (da, a) => (a.getUTCFullYear() - da.getUTCFullYear()) * 12 + a.getUTCMonth() - da.getUTCMonth() - (a.getUTCDate() < da.getUTCDate() ? 1 : 0);
// il giorno di chiusura del bilancio di un anno: l'esercizio 2025 di OVS finisce il 31 gennaio 2026
export const chiusura = (b, anno) => new Date(`${b.chiusura === '01-31' ? +anno + 1 : anno}-${b.chiusura}T00:00:00Z`);

// --- cancello: una cifra si mostra solo se c'è tutto. Torna il motivo, o null se va bene
export function motivoCifra(b, anno, voce, c, contestate = []) {
  if (!c || typeof c.v !== 'number' || !Number.isFinite(c.v)) return 'senza valore';
  if (!VOCI.includes(voce)) return 'voce sconosciuta';
  if (!b.ente || !['gruppo', 'societa'].includes(b.perimetro)) return 'non si sa se è della società o del gruppo';
  if (!b.voci?.[voce]) return 'senza il nome della voce';
  const d = b.documenti?.[c.doc] || b.documenti?.[anno]; if (!/^https:\/\//.test(d?.pdf || '')) return 'senza link al documento';
  if (!/^\d{4}-\d\d-\d\d$/.test(c.verificata || '')) return 'senza data di verifica';
  if (!Array.isArray(c.letture) || c.letture.length < 2) return 'letta una volta sola';
  if (c.sospesa) return `sospesa: ${c.sospesa}`;
  if (contestate.some((x) => x.anno === anno && (x.voce === voce || x.voce === 'tutte'))) return 'contestata, in verifica';
  const u = b.cifre[anno] || {}; const ricavi = u.ricavi?.v;
  if (voce !== 'utile' && voce !== 'patrimonio' && c.v <= 0) return 'zero o negativa';
  const alEuro = b.breve && voce === 'utile' && ricavi >= 1e6; /* bilanci scritti in euro: un utile di poche migliaia è normale */ if (EURO.has(voce) && Math.abs(c.v) < 100000 && !alEuro) return 'troppo piccola: forse migliaia o milioni';
  if (EURO.has(voce) && Math.abs(c.v) > 1e12) return 'troppo grande: forse migliaia o milioni';
  if (voce === 'ricavi' && u.dipendenti && (c.v / u.dipendenti.v < 5000 || c.v / u.dipendenti.v > 2e7)) return 'ricavi per dipendente impossibili';
  if (voce === 'utile' && ricavi && c.v > ricavi && !c.riletta) return 'utile più grande dei ricavi';
  if (voce === 'personale' && ricavi && c.v > ricavi && !c.riletta) return 'personale più grande dei ricavi';
  return null;
}
// toglie quello che non passa; torna { bilancio, fermate: [[anno, voce, motivo]] }
export function soloVerificate(b, contestate = []) {
  const fermate = []; const cifre = {};
  for (const [anno, l] of Object.entries(b.cifre)) for (const [voce, c] of Object.entries(l)) { const no = motivoCifra(b, anno, voce, c, contestate); if (no) fermate.push([anno, voce, no]); else (cifre[anno] ||= {})[voce] = c; }
  const f = { ...b, cifre }; const salti = saltiDaRileggere(f); // variazioni oltre il 40% mai rilette a mano: fuori l'anno più recente dei due
  for (const [anno, voce] of salti) { fermate.push([anno, voce, 'cambia più del 40% e non è stata riletta']); delete cifre[anno][voce]; }
  return { bilancio: f, fermate };
}
export function saltiDaRileggere(b) {
  const out = []; const anni = Object.keys(b.cifre).sort();
  for (let i = 1; i < anni.length; i++) for (const v of ['ricavi', 'personale', 'patrimonio', 'dipendenti', 'medi']) { const a = b.cifre[anni[i - 1]]?.[v]; const c = b.cifre[anni[i]]?.[v]; if (+anni[i] - +anni[i - 1] === 1 && a && c && Math.abs(variazione(a.v, c.v) ?? 1) > 0.4 && !c.riletta) out.push([anni[i], v]); }
  return out;
}

// --- conti, ognuno con due strade: se non danno lo stesso numero non esce niente
const uguali = (x, y) => (Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(x)) ? x : null);
export function variazione(da, a) { if (!(da > 0) || !(a > 0)) return null; return uguali((a - da) / da, a / da - 1); }
export function rapporto(a, b) { if (!(b > 0)) return null; return uguali(a / b, 1 / (b / a)) ?? (a === 0 ? 0 : null); }

export const anniDi = (b, voce) => Object.keys(b.cifre).filter((y) => b.cifre[y][voce]).sort();
const di = (b, y, v) => b.cifre[y]?.[v]?.v ?? null;
// persone a cui dividere il costo: la media dell'anno scritta nel bilancio, o quella tra inizio e fine anno. Se il bilancio conta solo una parte
// delle persone (OVS prima del 2025) non c'è, e il costo a persona non si calcola
export function mediaPersone(b, y) { const m = di(b, y, 'medi'); if (m) return { v: m, come: 'media' }; const a = di(b, String(+y - 1), 'dipendenti'); const c = di(b, y, 'dipendenti'); return a && c && !b.soloParte?.includes('dipendenti') ? { v: uguali((a + c) / 2, a + (c - a) / 2), come: 'inizio e fine anno' } : null; }
export function costoPersona(b, y) { const p = di(b, y, 'personale'); const m = mediaPersone(b, y); if (!p || !m) return null; const v = rapporto(p, m.v); return v >= COSTO.min && v <= COSTO.max ? v : null; }
export function ricaviPersona(b, y) { const m = mediaPersone(b, y); const r = di(b, y, 'ricavi'); return r && m ? rapporto(r, m.v) : null; }
export const ogniCento = (b, y, voce) => { if (b.holding) return null; const r = di(b, y, 'ricavi'); const u = di(b, y, voce); return r && u != null ? uguali((u * 100) / r, (u / r) * 100) : null; };

export const SERIE = { ricavi: (b, y) => di(b, y, 'ricavi'), utile: (b, y) => di(b, y, 'utile'), dipendenti: (b, y) => di(b, y, 'dipendenti') ?? di(b, y, 'medi'), costo: costoPersona };
export function serie(b, quale) {
  const anni = Object.keys(b.cifre).sort(); let f = SERIE[quale];
  // dipendenti: tutti gli anni con lo stesso conteggio, mai fine anno e media insieme
  if (quale === 'dipendenti') { const v = anniDi(b, 'dipendenti').length ? 'dipendenti' : 'medi'; f = (x, y) => di(x, y, v); }
  return anni.map((y) => ({ anno: y, v: f(b, y) })).filter((x) => x.v != null).slice(-5);
}
// quanto è vecchio l'ultimo bilancio: oltre 18 mesi si scrive, oltre 30 si esce da classifiche e confronti
export function eta(b, oggi = new Date()) { const y = anniDi(b, 'ricavi').at(-1); if (!y) return null; const m = mesi(chiusura(b, y), oggi); return { anno: y, mesi: m, vecchio: m > 18, fuori: m > 30 }; }

const N = (v, d = 0) => new Intl.NumberFormat('it-IT', { maximumFractionDigits: d, minimumFractionDigits: 0, useGrouping: 'always' }).format(v);
export const pc = (x) => { const v = x * 100; const a = Math.abs(v); return `${v > 0 ? '+' : v < 0 ? '−' : ''}${N(a, a < 10 ? 1 : 0)}%`; };
// 19.503.000.000 → { n: '19,5', u: 'miliardi' }
export function grande(v) { const a = Math.abs(v); const s = v < 0 ? '−' : ''; if (a >= 1e9) return { n: s + N(a / 1e9, a >= 1e11 ? 0 : a < 1e10 ? 2 : 1), u: a < 1.005e9 ? 'miliardo' : 'miliardi' }; if (a >= 1e6) return { n: s + N(a / 1e6, a >= 1e8 ? 0 : 1), u: 'milioni' }; return { n: s + N(a), u: '' }; }
export const inParole = (v) => { const g = grande(v); return `${g.n}${g.u ? ` ${g.u} di` : ''} €`; };

// Perché la cifra non è quella dei giornali (25/12): la quota dei soci di minoranza e gli altri proventi, con la pagina del bilancio. Solo dove le
// due cifre si leggono diverse e la somma torna; una nota che non torna più con la cifra pubblicata non esce.
export function note(b, y) {
  const q = b.quota; const c = b.cifre[y]; const o = {}; if (!q || q.anno !== y || !c) return o; const cifra = (v) => (Math.abs(v) >= 1e9 && Math.abs(v) < 1e10 ? `${N(v / 1e6)} milioni di €` : inParole(v)); /* 4.031 milioni, come nei comunicati */ const come = (v) => (v < 0 ? `una perdita di ${cifra(-v)}` : cifra(v)); const torna = (a, v) => Math.abs(a - v) <= Math.max(1.1e3, Math.abs(v) * 0.0006, Math.abs(v) >= 1e8 ? 1.1e5 : 0);
  if (q.utile && c.utile && torna(q.utile.gruppo + q.utile.terzi, c.utile.v) && cifra(q.utile.gruppo) !== cifra(c.utile.v)) o.utile = { testo: `Compresa la parte dei soci di minoranza. Quella del solo gruppo è ${come(q.utile.gruppo)}`, p: q.utile.p };
  if (q.ricavi && c.ricavi && torna(q.ricavi.totale - q.ricavi.altri, c.ricavi.v) && cifra(q.ricavi.totale) !== cifra(c.ricavi.v)) o.ricavi = { testo: `Solo le vendite. Con gli altri proventi (${cifra(q.ricavi.altri)}) sono ${cifra(q.ricavi.totale)}`, p: q.ricavi.p };
  return o;
}

// come si chiama la prima voce: le banche non hanno ricavi, hanno proventi operativi
export const banca = (b) => /^(?:proventi|margine)/i.test(b.voci?.ricavi || '');
export const assicurazione = (b) => /^ricavi assicurativi/i.test(b.voci?.ricavi || '');
// nei conti di trasporti, ricerca e cultura gran parte delle entrate sono contributi pubblici: si usa il valore della produzione e si dice
export const contributi = (b) => /contributi compresi/i.test(b.voci?.ricavi || '');
export const nomeRicavi = (b) => (contributi(b) ? 'Ricavi e contributi' : banca(b) ? 'Proventi operativi' : assicurazione(b) ? 'Ricavi assicurativi' : 'Ricavi');

// anno da cui le cifre contano società diverse e non si confrontano con quelle prima (attività vendute)
export const stacco = (b) => (b.cambi || []).filter((x) => x.stacco).map((x) => x.anno).sort().at(-1) || null;
// nell'ultimo anno sono entrate aziende comprate: la crescita non è tutta sua (24/12)
export const comprate = (b, anno) => (b.cambi || []).some((x) => x.acquisizione && x.anno === anno);
// il resto di 100 euro: con una perdita le spese superano l’incasso
export const resto = (p, u) => 100 - Number(p.toFixed(1)) - Number(u.toFixed(1));
// una prova che non dipende da quale riga sceglie il lettore: somma che torna, stessa cifra altrove, lettura a occhio, etichetta messa dall'azienda.
// Due programmi con la stessa regola sbagliano insieme: da soli non bastano per frasi, classifiche e grafico (24/12, 22:35)
const PROGRAMMI = new Set(['pdftotext', 'MuPDF', 'Tesseract', 'RapidOCR']);
export const provata = (c) => !Array.isArray(c?.letture) || c.letture.some((l) => !PROGRAMMI.has(l));
export function soloProvate(b) { if (!b || Object.values(b.cifre).every((l) => Object.values(l).every(provata))) return b; return { ...b, cifre: Object.fromEntries(Object.entries(b.cifre).map(([y, l]) => [y, Object.fromEntries(Object.entries(l).filter(([, c]) => provata(c)))])) }; }
// --- la frase grande: solo cifre verificate, pezzi che mancano se mancano i dati
export function frase(tutto) {
  const b = soloProvate(tutto);
  const out = []; const u = serie(b, 'utile'); const st = stacco(b); const r = serie(b, 'ricavi').filter((x) => !st || +x.anno >= +st); const d = serie(b, 'dipendenti'); const ultimo = r.at(-1)?.anno || u.at(-1)?.anno;
  if (u.length && u.at(-1).anno === ultimo) {
    const segno = u.at(-1).v >= 0; let k = 0; for (let i = u.length - 1; i >= 0 && u[i].v >= 0 === segno && (i === u.length - 1 || +u[i + 1].anno - +u[i].anno === 1); i--) k++;
    out.push(k === 2 && u.length === 2 ? `In ${segno ? 'utile' : 'perdita'} nel ${u[0].anno} e nel ${ultimo}.` : k > 1 ? `In ${segno ? 'utile' : 'perdita'} da ${k} anni.` : k < u.length ? `${segno ? 'In utile' : 'In perdita'} nel ${ultimo}, dopo ${segno ? 'una perdita' : 'un utile'} nel ${u.at(-2).anno}.` : `${segno ? 'In utile' : 'In perdita'} nel ${ultimo}.`);
  }
  if (r.length > 1) { const x = variazione(r[0].v, r.at(-1).v); const uno = +r.at(-1).anno - +r[0].anno === 1; if (x != null) out.push(Math.abs(x) < 0.005 ? `${nomeRicavi(b)} quasi uguali al ${r[0].anno}.` : `${nomeRicavi(b)} ${pc(x)} ${uno ? 'sul' : 'dal'} ${r[0].anno}.`); }
  if (d.length > 1 && d.at(-1).anno === ultimo && +d.at(-1).anno - +d.at(-2).anno === 1) { const x = Math.round(d.at(-1).v - d.at(-2).v); if (x) out.push(`${N(Math.abs(x))} ${Math.abs(x) === 1 ? 'persona' : 'persone'}${b.soloParte?.includes('dipendenti') ? ' a tempo indeterminato' : ''} in ${x > 0 ? 'più' : 'meno'} nell’ultimo anno.`); }
  return out;
}
// mediana di settore: solo con almeno 8 aziende confrontabili, stesso anno e stesso perimetro
export const MIN_SETTORE = 8;
export const mediana = (l) => { const s = [...l].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
