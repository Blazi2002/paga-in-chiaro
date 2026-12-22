// Controllo di coerenza sulle cifre (decisione di Christian del 20/12): ogni notte, su tutte le fonti.
// Un annuncio NON si pubblica, e va nella lista "da guardare a mano", se:
//  1) vicino alla cifra pubblicata il testo parla di OTE, "on target", variabile, bonus, commissioni,
//     provvigioni o "fino a" (la cifra potrebbe non essere la RAL);
//  2) il campo strutturato dello stipendio e il testo indicano cifre diverse.
// Si sblocca solo con una decisione scritta in data/cifre-controllate.json (vedi esitoControllato).

const FINESTRA = 70; // caratteri prima e dopo la cifra

// tutti i modi in cui una cifra può essere scritta: 40000 → 40.000, 40,000, 40 000, 40000, 40k, 40K, 40.000,00
function forme(v) {
  if (v == null || !Number.isFinite(+v)) return [];
  const n = +v;
  if (!Number.isInteger(n)) {
    const [i, d] = n.toFixed(2).split('.');
    return [`${i},${d}`, `${i}.${d}`];
  }
  const s = String(n);
  const migliaia = (sep) => s.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  const f = new Set([s, migliaia('.'), migliaia(','), migliaia(' '), migliaia("'")]);
  if (n >= 1000 && n % 1000 === 0) { f.add(`${n / 1000}k`); f.add(`${n / 1000} k`); f.add(`${n / 1000}K`); }
  if (n >= 1000 && n % 100 === 0 && n % 1000 !== 0) { f.add(`${(n / 1000).toFixed(1)}k`); f.add(`${(n / 1000).toFixed(1).replace('.', ',')}k`); }
  return [...f];
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// dove compare la cifra pubblicata nel testo: [{start, end}]
export function posizioniCifra(testo, ral) {
  const t = String(testo || '');
  const out = [];
  for (const v of [ral?.da, ral?.a]) {
    for (const f of forme(v)) {
      const re = new RegExp(`(?<![\\d.,])${escape(f)}(?![\\d]|[.,]\\d)`, 'gi');
      for (const m of t.matchAll(re)) out.push({ start: m.index, end: m.index + m[0].length });
    }
  }
  return out;
}

const ANNUO = { anno: 1, mese: 13, ora: 13 * 168, giorno: 13 * 21, settimana: 52 };
const annuale = (v, periodo) => (v == null ? null : +v * (ANNUO[periodo] || 1));
// Non sono "cifre diverse" (controllo del 21/12, 1.209 falsi allarmi su 2.484):
//  - gli stessi numeri con un periodo letto diverso ("RAL 21K-23K Orario di lavoro" preso per orario);
//  - la cifra del testo dentro la fascia del campo (campo 1.811–2.096 € per livelli, testo 1.811 € del 2° livello).
function diverse(campo, scritto) {
  const quasi = (x, y) => x != null && y != null && Math.abs(x - y) / Math.max(x, y) <= 0.03;
  const [cd, ca] = [campo.da ?? campo.a, campo.a ?? campo.da];
  const [sd, sa] = [scritto.da ?? scritto.a, scritto.a ?? scritto.da];
  if (quasi(cd, sd) && quasi(ca, sa)) return false;
  if (campo.periodo === scritto.periodo && sd >= cd * 0.97 && sa <= ca * 1.03) return false;
  return diverseAnnue(campo, scritto);
}
function diverseAnnue(campo, scritto) {
  const c = [annuale(campo.da ?? campo.a, campo.periodo), annuale(campo.a ?? campo.da, campo.periodo)];
  const s = [annuale(scritto.da ?? scritto.a, scritto.periodo), annuale(scritto.a ?? scritto.da, scritto.periodo)];
  if (c.some((x) => !x) || s.some((x) => !x)) return false;
  return c.some((x, i) => Math.abs(x - s[i]) / Math.max(x, s[i]) > 0.03);
}

const descrivi = (r) => `${r.da ?? ''}${r.a != null && r.a !== r.da ? `–${r.a}` : ''} ${r.periodo || ''}`.trim();

// Regola scelta da Christian il 20/12 (opzione A, "sospendi solo se ambiguo"):
//  - OTE, on target, commissioni, provvigioni vicino alla cifra → sempre sospeso;
//  - "fino a"/"up to" seguito da una cifra → sospeso (non le date: "valido fino a: 31 dicembre"; non la fascia "da 30.000 fino a 35.000");
//  - variabile/bonus → sospeso solo se la cifra non è dichiarata come RAL/fisso/base, o se il bonus è dentro la cifra;
//    altrimenti si pubblica con l'etichetta "+ bonus/variabile" (extra: true).
const SEMPRE = /\bOTE\b|on[- ]target|commission[ei]?\b|commissions?\b|provvigion[ei]/i;
// "the posted salary range is the On Target Earnings (OTE) range": la fascia comprende le commissioni anche se la cifra
// sta più in basso nella pagina (Netskope, cancello del 22/12)
const FASCIA_OTE = /\b(?:range|salary|compensation|retribuzione|fascia)\b[^.\n]{0,40}\b(?:is|are|represents?|reflects?|rappresenta|corrisponde a)\b[^.\n]{0,40}(?:on[- ]target earnings?|\bOTE\b)/i;
const MESI = 'gen|feb|mar|apr|mag|giu|lug|ago|set|ott|nov|dic|jan|may|jun|jul|aug|sep|oct|dec|gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre|january|february|march|april|may|june|july|august|september|october|november|december';
const FINO_A = new RegExp(`\\b(?:fino a|up to)\\s*:?\\s*(?:€|eur\\b|euro)?\\s*\\d[\\d.,]*(?:\\s*k\\b)?(?!\\s*(?:${MESI}|anni|mesi|giorni|settimane|ore\\b|%|persone|dipendenti|km|years|months|days|hours)|[/.-](?:\\d|[a-z]{3}\\b)|\\d)`, 'gi');
const EXTRA = /variabil[ei]|\bvariable\b|\bbonus\b/i;
const DENTRO = /\b(?:totale|complessiv\w*|pacchetto|package|total (?:compensation|cash|pay)|TCC|TTC|comprensiv[oa] (?:di|del|dei)|inclus[oiae] (?:il |i |di )?(?:bonus|variabile)|inclusive of|including (?:bonus|variable))\b/i;
const BASE_PRIMA = /\b(?:ral|r\.a\.l|retribuzione|stipendio|salario|salary|fisso|base|paga|pay|lordi|gross|minimo)\b/gi;
const BASE_DOPO = /^\s*(?:€|eur\b|euro)?\s*(?:\)|,)?\s*(?:lord[ia]|gross|annu[ia]|\/\s*(?:anno|year|mese)|all'anno|per anno|per year|al mese|mensil|di ral|ral\b|base)/i;

const PACCHETTO = /(?:total(?:e)?|complessiv\w+|package|pacchetto)\b[^.]{0,200}\b(?:variabil[ei]|variable|bonus|mbo|incentiv\w+)\b/i;

// "fino a" che non sia il legame della fascia pubblicata ("da 30.000 fino a 35.000")
function finoA(testo, p, ral) {
  const da = Math.max(0, p.start - FINESTRA);
  // il pezzo va un po' oltre la finestra, così la data dopo "fino a: 31" si vede tutta
  const pezzo = testo.slice(da, p.end + FINESTRA + 30);
  for (const m of pezzo.matchAll(FINO_A)) {
    if (m.index > p.end - da + FINESTRA) break;
    const assoluto = da + m.index;
    if (assoluto >= p.start && assoluto < p.end) continue; // dentro la fascia trovata dal testo
    const primaDelFino = testo.slice(Math.max(0, assoluto - 25), assoluto);
    const legaFascia = ral?.da != null && ral?.a != null && ral.da !== ral.a && /\d[\d.,]*\s*(?:k\b)?\s*(?:€|eur\b|euro)?\s*$/i.test(primaDelFino) && posizioniCifra(m[0], { a: ral.a }).length > 0;
    if (!legaFascia) return m[0].replace(/\s+/g, ' ').trim();
  }
  return null;
}

// esito per una posizione della cifra: { sospeso: motivo } | { extra: true } | null
function esitoPosto(testo, p, ral) {
  const prima = testo.slice(Math.max(0, p.start - FINESTRA), p.start);
  const dopo = testo.slice(p.end, p.end + FINESTRA);
  const attorno = `${prima} ${testo.slice(p.start, p.end)} ${dopo}`;
  // "The total compensation package, including gross annual salary, … variable components, will be in a range between € 56.000…"
  // (Ferrari): pacchetto totale con dentro la parte variabile, non è la RAL. Si guarda tutta la frase prima della cifra.
  const frase = testo.slice(Math.max(0, p.start - 260), p.start).split(/[.;\n]\s|\n/).at(-1);
  if (PACCHETTO.test(frase) && !/\b(?:ral|r\.a\.l|fiss[oa]|base)\b[^,]{0,40}$/i.test(frase)) return { sospeso: 'pacchetto totale con parte variabile, non RAL' };
  // "euro lordi 22.523,93 …: dal 1° al 12° mese: 80%" (Croce Rossa): è la cifra a regime, l'apprendista parte da meno
  if (/^[^\n]{0,90}\n?[^\n]{0,40}dal 1\s*[°ºo]?[^.%\n]{0,40}\b[5-9]\d\s*%/i.test(testo.slice(p.end, p.end + 160))) return { sospeso: 'cifra a regime: l\'apprendista parte da una percentuale' };
  const sempre = attorno.match(SEMPRE);
  if (sempre) return { sospeso: `"${sempre[0].toLowerCase()}" vicino alla cifra` };
  const fino = finoA(testo, p, ral);
  if (fino) return { sospeso: `"${fino.toLowerCase()}" vicino alla cifra` };
  // "importo variabile in base alle ore": non è un extra, è la paga che cambia con l'orario
  const attornoExtra = attorno.replace(/(?:importo|retribuzione|compenso|orario) variabile|variabil[ei] in base (?:a|al|alle|agli)\b/gi, ' ');
  if (!EXTRA.test(attornoExtra)) return null;
  // "Total compensation 50.000 (incl. bonus)": il totale sta prima della cifra o subito dopo
  // "Pacchetto retributivo: RAL 35.000 €, più bonus": la cifra è dichiarata RAL, il pacchetto è il titolo della sezione
  const eRal = /\b(?:ral|r\.a\.l\.?|base salary|fiss[oa])\s*:?\s*(?:di|da|tra|compresa tra|between|from)?\s*(?:€|eur|euro)?\s*$/i.test(prima);
  if ((!eRal && DENTRO.test(prima.split(/[.;\n]\s/).at(-1))) || DENTRO.test(dopo.split(/[.;\n]\s/)[0].slice(0, 40))) return { sospeso: 'bonus o variabile dentro la cifra' };
  // bonus/variabile subito prima della cifra ("bonus 5.000", "variabile di 3.000") e dopo l'ultima parola da RAL: la cifra è il bonus
  const ultima = (re) => Math.max(-1, ...[...prima.matchAll(new RegExp(re.source, 'gi'))].map((m) => m.index));
  const ultimaExtra = ultima(EXTRA) > -1 && EXTRA.test(attornoExtra) ? ultima(EXTRA) : -1;
  const ultimaBase = ultima(BASE_PRIMA);
  if (ultimaExtra > ultimaBase && prima.length - ultimaExtra < 35) return { sospeso: 'la cifra sembra il bonus o il variabile' };
  if (ultimaBase >= 0 || BASE_DOPO.test(dopo)) return { extra: true };
  return { sospeso: 'variabile o bonus vicino a una cifra non dichiarata come fissa' };
}

/**
 * testo: titolo + testo dell'annuncio (le posizioni di "scritto" si riferiscono a questo testo);
 * ral: la cifra che pubblicheremmo; campo: la cifra del campo strutturato (se c'è);
 * scritto: la cifra migliore trovata nel testo ({da,a,periodo,start,end}), se c'è.
 * Ritorna null (tutto coerente), { extra: true, estratto } (si pubblica con "+ bonus/variabile")
 * oppure { sospeso: motivo, estratto }.
 */
export function controllaCoerenza({ testo, ral, campo = null, scritto = null }) {
  const t = String(testo || '');
  if (campo && scritto && diverse(campo, scritto)) {
    return { sospeso: `campo stipendio (${descrivi(campo)}) e testo (${descrivi(scritto)}) diversi`, estratto: estratto(t, scritto.start, scritto.end) };
  }
  const ote = t.match(FASCIA_OTE);
  if (ote) return { sospeso: 'la fascia pubblicata è OTE (fisso più commissioni)', estratto: estratto(t, ote.index, ote.index + ote[0].length) };
  const posti = scritto && !campo ? [{ start: scritto.start, end: scritto.end }] : posizioniCifra(t, ral);
  let extra = null;
  for (const p of posti) {
    const e = esitoPosto(t, p, ral);
    if (e?.sospeso) return { sospeso: e.sospeso, estratto: estratto(t, p.start, p.end) };
    if (e?.extra && !extra) extra = { extra: true, estratto: estratto(t, p.start, p.end) };
  }
  return extra;
}

function estratto(t, a, b) {
  if (a == null) return null;
  return t.slice(Math.max(0, a - FINESTRA), Math.min(t.length, b + FINESTRA)).replace(/\s+/g, ' ').trim();
}

// Periodo impossibile corretto da noi (30.000 "al mese" → l'anno; Banco BPM e S2E, 21/12): vale solo se la pagina dice
// altrove, accanto alla stessa cifra, che è annua (RAL, lordi annui, all'anno). Se l'unica etichetta è "al mese",
// la cifra è ambigua: { sospeso, estratto }. posti: dove la cifra compare nel testo.
const MENSILE_DOPO = /^[\s)]*(?:€|eur\b|euro\b)?\s*(?:lord[ie]|gross)?\s*(?:€|eur\b|euro\b)?\s*(?:al mese|\/\s*mese|mensil[ei]\b|per month|\/\s*month|monthly|a month)/i;
const ANNUA_PRIMA = /\bral\b|r\.a\.l|annu[aoei]\b|\banno\b|\byear|\bannum/i;
const ANNUA_DOPO = /^[\s)]*(?:€|eur\b|euro\b)?\s*(?:lord[ie]|gross|di)?\s*(?:€|eur\b|euro\b)?\s*(?:\(?ral\b|annu[aoei]\b|all['’]anno|l['’]anno|\/\s*anno|per anno|per year|\/\s*year|yearly|a year|per annum|p\.a\.)/i;
export function periodoAmbiguo(testo, ral, scritto = null) {
  if (ral?.periodo !== 'anno') return null;
  const t = String(testo || '');
  const posti = [...posizioniCifra(t, ral), ...(scritto?.start != null ? [{ start: scritto.start, end: scritto.end }] : [])];
  const mensile = (p) => MENSILE_DOPO.test(t.slice(p.end, p.end + 40)) || /al mese|mensil[ei]\b|per month/i.test(t.slice(p.start, p.end));
  if (!ral.periodoCorretto && !posti.some(mensile)) return null;
  const annua = posti.some((p) => !mensile(p)
    && (ANNUA_PRIMA.test(t.slice(Math.max(0, p.start - 110), p.start)) || ANNUA_PRIMA.test(t.slice(p.start, p.end)) || ANNUA_DOPO.test(t.slice(p.end, p.end + 40))));
  if (annua) return null;
  const p = posti[0];
  return { sospeso: `cifra "${ral.periodoCorretto === 'ora' ? 'all\'ora' : 'al mese'}" impossibile, forse annua`, estratto: p ? estratto(t, p.start, p.end) : null };
}

// firma della cifra: se la cifra cambia, la decisione presa a mano non vale più
export const firmaCifra = (ral) => `${ral?.da ?? ''}-${ral?.a ?? ''}-${ral?.periodo ?? ''}`;

// data/cifre-controllate.json: { "<id annuncio>": { "esito": "pubblica" | "scarta", "firma": "...", "nota": "...", "data": "..." } }
export function esitoControllato(controllate, annuncio) {
  const c = controllate?.[annuncio.id];
  if (!c || c.firma !== firmaCifra(annuncio.ral)) return null;
  return c.esito === 'pubblica' || c.esito === 'scarta' ? c.esito : null;
}
