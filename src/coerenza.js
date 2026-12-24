// Controllo di coerenza sulle cifre (decisione del 20/12): ogni notte, su tutte le fonti.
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
  if (stessaPaga(campo, scritto) || stessaPaga(scritto, campo)) return false;
  if (campo.periodo === scritto.periodo && sd >= cd * 0.97 && sa <= ca * 1.03) return false;
  return diverseAnnue(campo, scritto);
}
function diverseAnnue(campo, scritto) {
  const c = [annuale(campo.da ?? campo.a, campo.periodo), annuale(campo.a ?? campo.da, campo.periodo)];
  const s = [annuale(scritto.da ?? scritto.a, scritto.periodo), annuale(scritto.a ?? scritto.da, scritto.periodo)];
  if (c.some((x) => !x) || s.some((x) => !x)) return false;
  return c.some((x, i) => Math.abs(x - s[i]) / Math.max(x, s[i]) > 0.03);
}

// stessa paga con periodi diversi (caso 3): la fascia di uno, portata all'anno, contiene quella dell'altro (±1%).
// Le mensilità e le ore non sono sempre dette: 13 o 14 mesi, 2.080 ore (40 a settimana) o 13 mesi da 168.
function stessaPaga(x, y) {
  if (!x.periodo || !y.periodo || x.periodo === y.periodo) return false;
  if (x.tipo === 'netto' || y.tipo === 'netto') return false; // 8 € l'ora e "1.300 € netti": non sono la stessa cosa
  const FATT = { anno: [1], mese: [13, 14], ora: [2080, 13 * 168] };
  if (!FATT[x.periodo] || !FATT[y.periodo]) return false;
  const [xd, xa] = [x.da ?? x.a, x.a ?? x.da]; const [yd, ya] = [y.da ?? y.a, y.a ?? y.da];
  const mx = x.periodo === 'mese' && x.mensilita ? [x.mensilita] : FATT[x.periodo];
  const my = y.periodo === 'mese' && y.mensilita ? [y.mensilita] : FATT[y.periodo];
  // se la fascia si allarga con i due conti (ore), il minimo e il massimo valgono insieme
  const da = xd * Math.min(...mx); const a = xa * Math.max(...mx);
  if (a / da > 1.35) return false;
  return my.some((f) => yd * f >= da * 0.99 && ya * f <= a * 1.01);
}

// orario di lavoro con una sola fascia di al massimo 5 ore
export function orarioCorto(testo) {
  const m = String(testo || '').match(/orari[oa]?(?: di lavoro)?\b[^.\n]{0,15}[\s\S]{0,140}/i);
  if (!m || /full[\s-]?time|tempo pieno|\b(?:3[6-9]|40)\s*(?:h\b|ore)/i.test(testo)) return false;
  const fasce = [...m[0].matchAll(/\b([01]?\d|2[0-4])[:.,]?([0-5]\d)?\s*(?:-|–|\/|alle(?: ore)?|a)\s*([01]?\d|2[0-4])[:.,]([0-5]\d)\b/g)];
  if (fasce.length !== 1) return false;
  const ore = (+fasce[0][3] + (+fasce[0][4] || 0) / 60) - (+fasce[0][1] + (+fasce[0][2] || 0) / 60);
  return ore > 0 && ore <= 5;
}

const descrivi = (r) => `${r.da ?? ''}${r.a != null && r.a !== r.da ? `–${r.a}` : ''} ${r.periodo || ''}`.trim();

// Regola scelta il 20/12 (opzione A, "sospendi solo se ambiguo"):
//  - OTE, on target, commissioni, provvigioni vicino alla cifra → sempre sospeso;
//  - "fino a"/"up to" seguito da una cifra → sospeso (non le date: "valido fino a: 31 dicembre"; non la fascia "da 30.000 fino a 35.000");
//  - variabile/bonus → sospeso solo se la cifra non è dichiarata come RAL/fisso/base, o se il bonus è dentro la cifra;
//    altrimenti si pubblica con l'etichetta "+ variabile" (extra: true).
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

// Tre casi sbloccati il 22/12 (07:13): si pubblica solo il fisso, con "+ variabile" quando c'è.
//  1) il fisso è scritto e il variabile è a parte ("RAL 26-30K + provvigioni", "fisso 30-45k + variabile, OTE 48-70k");
//  2) "fino a" riguarda un'altra voce ("RAL 26.000 €. Bonus variabile fino a 7.000 €", "up to 2 remote days");
//  3) campo e testo dicono la stessa paga con periodi diversi (11,5–12 € l'ora e RAL 25.000).
// Resta sospeso tutto ciò che comprende il variabile o si contraddice.
const VAR = String.raw`(?:variabil|variable|bonus|provvig|commission|mbo\b|incentiv|premi(?:o|ante)|\bprime\b|\bboni\b)`;
// parola da paga fissa attaccata alla cifra
const FISSO_SUBITO = /(?:\bral\b|r\.a\.l\.?|\bfiss[oa]\b|\bfixed\b\s*\(?|\bbase\b|\bbase salary(?: range)?|retribuzione (?:annua lorda|lorda annua|annuale lorda)|(?:annual gross|gross annual|gross) salary)\s*(?:\(ral\)|(?:indicativa|iniziale|base|annua|lorda|range|intervallo|minim[ao])\s*)*\s*(?:is|è|:|di|da|tra|fra|compres[ao] tra|between|from|starting from|a partire da|\s)*\s*(?:€|eur\b|euro\b|i\b)?\s*$/i;
// "+ provvigioni", "oltre a componente variabile", "plus tout bonus", "zuzüglich eines Bonus" subito dopo la cifra
const PIU_VARIABILE = new RegExp(String.raw`^\s*(?:(?:€|eur|euro|k|lord[ie]|annu[aei]|gross|all'anno|per year|ral)\b\s*|€\s*|\s)*,?\s*(?:commisurat[oa][^+.;\n]{0,95}?)?(?:\+|\bpi[uù]\b|\bplus\b|\boltre a(?:d|l|lla|lle|i|gli)?\b|\ben plus\b|\bzuz[uü]glich\b|\bzzgl\b\.?|\bin addition to\b|\bcon (?:un )?sistema premiante\b|\be una parte\b)[^.;\n]{0,45}?${VAR}`, 'i');
const ESCLUSO_PRIMA = new RegExp(String.raw`(?:exclusive of|excluding|esclus[oaie])\b[^.;\n]{0,90}${VAR}[^.;\n]{0,70}$`, 'i');
const DENTRO_DOPO = new RegExp(String.raw`^[^.;\n]{0,45}(?:comprensiv\w*|inclus\w*|including|compres[oaie]|di cui|of which)[^.;\n]{0,40}${VAR}`, 'i');
const TOTALE_PRIMA = /(?:\bOTE\b|on[- ]target|\btotal[ei]?\b|complessiv\w*|\bpackage\b|\bpacchetto\b|\bglobale\b|comprensiv\w*|inclus\w*|including)[^.;\n]{0,80}$/i;
export function fissoAParte(testo, p) {
  const prima = testo.slice(Math.max(0, p.start - 170), p.start).split(/[.;\n]\s|\n/).at(-1);
  const dopo = testo.slice(p.end, p.end + 130);
  if (DENTRO_DOPO.test(dopo)) return false;
  if (FISSO_SUBITO.test(prima) || ESCLUSO_PRIMA.test(prima)) return true;
  return PIU_VARIABILE.test(dopo) && !TOTALE_PRIMA.test(prima);
}
const TOTALE_NON_SPIEGATO = /(?:\b(?:retribuzione|compenso|stipendio)\s+(?:annu\w+\s+|lord\w+\s+)*(?:complessiv[ao]|globale)(?:\s+(?:annu\w+|lord\w+|indicativ\w+))*|\bpacchetto (?:retributivo|economico)|\b(?:compensation|remuneration|salary) package)\s*:?\s*(?:(?:is|è|di|da|tra|fra|between|from|of|compres[ao]|in|un|range|pari|a|ranging)\s+)*(?:€|eur\b|euro\b)?\s*$/i;
// "gross TTC annual salary range of 67 000€ and 73 000€" (TheFork, 22/12): TTC/TCC e "total target cash" sono fisso più variabile
const TOTALE_CON_VARIABILE = /\b(?:TTC|TCC)\b|\btotal target (?:cash|compensation|earnings|pay)\b|\btotal cash\b/i;
// "EUR 44,000 - 47,00": la seconda cifra della fascia è scritta male (G-P, 22/12); mostrare solo la prima la farebbe sembrare esatta
const FASCIA_ROTTA = /^\s*(?:€|eur\b|euro\b)?\s*(?:-|–|—|a|to|e|and)\s*(?:€|eur\b|euro\b)?\s*\d{2,3}[.,]\d{1,2}(?![\d.,]|\s*(?:k\b|€|euro?\b|%))/i;
const DURATA_INTERA = /^[^.\n]{0,25}\bper\s+(?:l['’]\s*)?(?:tutta\s+la|inter[ao]|la)\s+(?:durata|periodo)(?:\s+(?:del|della|di|dell['’]))?\s*(?:contratto|incarico|collaborazione|progetto)/i;
const OBIETTIVI_RAGGIUNTI = /(?:assuming|based on|upon|with|at)\s+(?:a\s+|the\s+)?100\s*%\s*(?:of\s+)?(?:the\s+)?(?:target|achievement|objective|goal)|(?:al|con il|ipotizzando il)\s+(?:raggiungimento del\s+)?100\s*%\s*(?:degli|dei|di)\s+(?:obiettiv|target)/i;
// voce diversa dallo stipendio a cui si riferisce "fino a"
const ALTRA_VOCE_PRIMA = /(?:bonus|variabil\w*|variable|premi\w*|\bmbo\b|incentiv\w*|welfare|ticket|buon[io] past\w*|rimbors\w*|commission\w*|provvigion\w*|benefit\w*)[^.;\n]{0,30}$/i;
const ALTRA_VOCE_DOPO = /^\s*(?:remote|working|smart|days?\b|giorn|or[ae]\b|hours?|weeks?|settiman|mes[ie]\b|months?|%)/i;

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
    const legaFascia = ral?.da != null && ral?.a != null && ral.da !== ral.a && /\d[\d.,]*\s*(?:k\b)?\s*(?:€|eur\b|euro)?\s*(?:[-–—]\s*)?$/i.test(primaDelFino) && posizioniCifra(m[0], { a: ral.a }).length > 0;
    // "bonus fino a 7.000 €", "up to 2 remote working days": non è lo stipendio (caso 2)
    const suaCifra = posizioniCifra(m[0], ral).length > 0;
    if (!suaCifra && (ALTRA_VOCE_PRIMA.test(testo.slice(Math.max(0, assoluto - 45), assoluto)) || ALTRA_VOCE_DOPO.test(testo.slice(assoluto + m[0].length, assoluto + m[0].length + 20)))) continue;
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
  // "Compenso lordo: 20.146 euro per intera durata contratto (01.01.27-30.09.28)": è il totale di 21 mesi, non la paga di un anno (Croce Rossa, 24/12)
  if (DURATA_INTERA.test(testo.slice(p.end, p.end + 90)) || /\b(?:compenso|corrispettivo|importo)\s+(?:lordo\s+)?(?:complessivo|totale)(?:\s+lordo)?[^.\n]{0,40}$/i.test(testo.slice(Math.max(0, p.start - 80), p.start))) return { sospeso: 'compenso per tutta la durata del contratto, non annuo' };
  if (PACCHETTO.test(frase) && !/\b(?:ral|r\.a\.l|fiss[oa]|base)\b[^,]{0,40}$/i.test(frase)) return { sospeso: 'pacchetto totale con parte variabile, non RAL' };
  // "euro lordi 22.523,93 …: dal 1° al 12° mese: 80%" (Croce Rossa): è la cifra a regime, l'apprendista parte da meno
  if (/^[^\n]{0,90}\n?[^\n]{0,40}dal 1\s*[°ºo]?[^.%\n]{0,40}\b[5-9]\d\s*%/i.test(testo.slice(p.end, p.end + 160))) return { sospeso: 'cifra a regime: l\'apprendista parte da una percentuale' };
  const aParte = fissoAParte(testo, p);
  const sempre = attorno.match(SEMPRE);
  if (sempre && !aParte) return { sospeso: `"${sempre[0].toLowerCase()}" vicino alla cifra` };
  // "The total target compensation (OTE (On-Target Earnings, ovvero …) for this role is €35,200 – €44,000": OTE è lontano, ma nella stessa frase
  // (Deliveroo, misura del 22/12)
  // "RAL ranges from €38,000 to €45,000, paid in 14 monthly salaries, …, assuming 100% target achievement" (Easyfairs): è l'OTE con un altro nome
  const resto = testo.slice(p.end, p.end + 240).split(/[.;!?]\s+(?=[A-ZÀ-Ú])|\n/)[0];
  if (OBIETTIVI_RAGGIUNTI.test(resto) || OBIETTIVI_RAGGIUNTI.test(frase)) return { sospeso: 'la cifra vale con gli obiettivi raggiunti' };
  // "retribuzione complessiva compresa tra…", "Pacchetto retributivo: 85.000-95.000": non si sa se comprende il variabile, quindi si sospende
  // (22/12, 19:33: Humanitas, Var Group, Enpal, Revolv Space)
  if (TOTALE_NON_SPIEGATO.test(frase) && !/^\s*(?:€|euro?)?\s*(?:di |lordi |mensili )*rimborso/i.test(testo.slice(p.end, p.end + 40))) return { sospeso: 'cifra complessiva o a pacchetto: non dice se comprende il variabile' };
  if (TOTALE_CON_VARIABILE.test(frase) && !/\b(?:ral|fiss[oa]|base)\b[^,]{0,40}$/i.test(frase)) return { sospeso: 'cifra totale con il variabile (TTC), non RAL' };
  if (ral?.da >= 1000 && (ral.a == null || ral.a === ral.da) && FASCIA_ROTTA.test(testo.slice(p.end, p.end + 30))) return { sospeso: 'la seconda cifra della fascia è scritta male' };
  if (/\bOTE\b|on[- ]target earnings?/i.test(frase) && !aParte) return { sospeso: '"ote" nella frase della cifra' };
  // "da 70.000 euro annui lordi ed è comprensiva di una parte fissa e di una parte variabile" (Würth, 23/12): la parola "variabile" è lontana
  if (!aParte && DENTRO_DOPO.test(resto)) return { sospeso: 'bonus o variabile dentro la cifra' };
  const fino = finoA(testo, p, ral);
  if (fino) return { sospeso: `"${fino.toLowerCase()}" vicino alla cifra` };
  // "importo variabile in base alle ore": non è un extra, è la paga che cambia con l'orario
  const attornoExtra = attorno.replace(/(?:importo|retribuzione|compenso|orario) variabile|variabil[ei] in base (?:a|al|alla|alle|agli|all['’])(?=\s|\w)/gi, ' ');
  if (aParte && (sempre || EXTRA.test(attornoExtra) || PIU_VARIABILE.test(testo.slice(p.end, p.end + 130)))) return { extra: true };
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

// Il variabile è dentro la cifra e il testo lo dice ("a partire da € 45.000, comprensiva di eventuale componente variabile": Lutech, Würth;
// "comprensiva delle componenti complementari e/o variabili: 40.000 – 50.000": Webuild; "Total Package … (comprising base salary and … bonuses)").
// Dal 23/12 (12:55) si pubblica con "variabile compreso" ben visibile, fuori da Quanto paga. OTE e commissioni restano sospesi, e così
// "retribuzione complessiva", che non dice se il variabile c'è.
const V2 = String.raw`(?:variabil|variable|bonus|incentiv|\bmbo\b)`; const D2 = String.raw`(?:comprensiv\w*|inclus\w*|including|\bincl\b\.?|comprising|compres[oaie]\b(?! tra))`;
const COMPRESO_DOPO = new RegExp(String.raw`^[^.;\n]{0,45}(?:${D2}|base salary\s*\+)[^.;\n]{0,90}?${V2}`, 'i');
const COMPRESO_PRIMA = new RegExp(String.raw`${D2}[^.;\n]{0,240}${V2}[^.;\n]{0,110}$`, 'i');
const PER_COMPRESO = new Set(['bonus o variabile dentro la cifra', 'pacchetto totale con parte variabile, non RAL', 'la cifra sembra il bonus o il variabile', 'cifra complessiva o a pacchetto: non dice se comprende il variabile']);
export function variabileDentro(testo, p) {
  // il punto delle migliaia ("€ 45.000") non chiude la frase
  const pari = (t) => t.replace(/(\d)\.(?=\d{3})/g, '$1'); const prima = pari(testo.slice(Math.max(0, p.start - 380), p.start)).split(/[.;]\s|\n/).at(-1); const dopo = pari(testo.slice(p.end, p.end + 220));
  return COMPRESO_DOPO.test(dopo) || COMPRESO_PRIMA.test(prima);
}

/**
 * testo: titolo + testo dell'annuncio (le posizioni di "scritto" si riferiscono a questo testo);
 * ral: la cifra che pubblicheremmo; campo: la cifra del campo strutturato (se c'è);
 * scritto: la cifra migliore trovata nel testo ({da,a,periodo,start,end}), se c'è.
 * Ritorna null (tutto coerente), { extra: true, estratto } (si pubblica con "+ variabile")
 * oppure { sospeso: motivo, estratto }.
 */
export function controllaCoerenza({ testo, ral, campo = null, scritto = null }) {
  const t = String(testo || '');
  // un turno solo e corto ("dal lunedì al venerdì: 11:30-15:00", mensa): la paga mensile scritta è quella a tempo pieno, non torna con l'orario
  // (30 annunci di agenzia controllati alla cieca il 22/12)
  if (campo && scritto && campo.periodo !== scritto.periodo && orarioCorto(t)) {
    return { sospeso: 'orario ridotto: la paga mensile sembra a tempo pieno', estratto: estratto(t, scritto.start, scritto.end) };
  }
  // "818/84" è il numero di una legge, non una paga (Jensen Hughes)
  if (campo && scritto && /^\/\d{2,4}\b/.test(t.slice(scritto.end, scritto.end + 5)) && (scritto.a ?? scritto.da) < 1000) scritto = null;
  // il campo è il fisso e il testo riporta anche il totale con il variabile ("OTE 35.200–44.000, of which the base salary range is 17.200–26.000")
  if (campo && scritto && diverse(campo, scritto) && !diverse(campo, { ...ral, ...campo })) {
    const basi = posizioniCifra(t, campo).filter((p) => FISSO_SUBITO.test(t.slice(Math.max(0, p.start - 60), p.start)));
    const totale = TOTALE_PRIMA.test(t.slice(Math.max(0, scritto.start - 170), scritto.start).split(/\n/).at(-1));
    if (basi.length && totale) return { extra: true, estratto: estratto(t, basi[0].start, basi[0].end) };
  }
  if (campo && scritto && diverse(campo, scritto)) {
    return { sospeso: `campo stipendio (${descrivi(campo)}) e testo (${descrivi(scritto)}) diversi`, estratto: estratto(t, scritto.start, scritto.end) };
  }
  const ote = t.match(FASCIA_OTE);
  if (ote) return { sospeso: 'la fascia pubblicata è OTE (fisso più commissioni)', estratto: estratto(t, ote.index, ote.index + ote[0].length) };
  const posti = scritto && !campo ? [{ start: scritto.start, end: scritto.end }] : posizioniCifra(t, ral);
  let extra = null; let compreso = null;
  for (const p of posti) {
    const e = esitoPosto(t, p, ral);
    if (e?.sospeso && ral?.periodo === 'anno' && PER_COMPRESO.has(e.sospeso) && variabileDentro(t, p) && !finoA(t, p, ral)) { compreso ??= { compreso: true, estratto: estratto(t, p.start, p.end) }; continue; }
    if (e?.sospeso) return { sospeso: e.sospeso, estratto: estratto(t, p.start, p.end) };
    if (e?.extra && !extra) extra = { extra: true, estratto: estratto(t, p.start, p.end) };
  }
  if (compreso) return compreso;
  // la cifra è scritta due volte e solo l'altra dice "oltre a componente variabile" (Tailor&Fox: riquadro e testo)
  if (!extra) for (const p of posizioniCifra(t, ral)) if (PIU_VARIABILE.test(t.slice(p.end, p.end + 130))) return { extra: true, estratto: estratto(t, p.start, p.end) };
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
// la paga del testo conta solo se è la stessa cifra: "1.824,08 lordi mensili" non rende ambiguo un campo 23.000–25.000 l'anno
const stessa = (x, y) => [x.da, x.a].some((v) => v != null && [y.da, y.a].includes(v));
export function periodoAmbiguo(testo, ral, scritto = null) {
  if (ral?.periodo !== 'anno') return null;
  const t = String(testo || '');
  const posti = [...posizioniCifra(t, ral), ...(scritto?.start != null && stessa(scritto, ral) ? [{ start: scritto.start, end: scritto.end }] : [])];
  const mensile = (p) => MENSILE_DOPO.test(t.slice(p.end, p.end + 40)) || /al mese|mensil[ei]\b|per month/i.test(t.slice(p.start, p.end));
  if (!ral.periodoCorretto && !posti.some(mensile)) return null;
  const annua = posti.some((p) => !mensile(p)
    && (ANNUA_PRIMA.test(t.slice(Math.max(0, p.start - 110), p.start)) || ANNUA_PRIMA.test(t.slice(p.start, p.end)) || ANNUA_DOPO.test(t.slice(p.end, p.end + 40))));
  if (annua) return null;
  const p = posti[0];
  return { sospeso: `cifra "${ral.periodoCorretto === 'ora' ? 'all\'ora' : 'al mese'}" impossibile, forse annua`, estratto: p ? estratto(t, p.start, p.end) : null };
}

// La cifra letta comprende il variabile, ma la pagina scrive anche il fisso ("retribuzione fissa di 26.650 euro lordi annui",
// "of which base salary is €31,320 – €39,150"): vale il fisso, se è uno solo.
const NUM = String.raw`(\d{2,3}[.,]\d{3})(?:[.,]00)?`;
const FISSO_SCRITTO = [
  new RegExp(String.raw`(?:retribuzione|componente|parte|quota) fissa(?: annua| lorda)* di\s*(?:€\s*)?${NUM}\s*(?:€|euro)?\s*lord[ie] annu[ie]`, 'gi'),
  new RegExp(String.raw`\bbase salary(?: range)? (?:is|of)\s*€?\s*${NUM}\s*[–—-]\s*€?\s*${NUM}`, 'gi'),
];
export function fissoScritto(testo) {
  const trovati = new Map();
  for (const re of FISSO_SCRITTO) for (const m of String(testo || '').matchAll(re)) {
    const [da, a] = [m[1], m[2] ?? m[1]].map((x) => +x.replace(/[.,]/g, ''));
    trovati.set(`${da}-${a}`, { da, a, start: m.index, end: m.index + m[0].length });
  }
  return trovati.size === 1 ? [...trovati.values()][0] : null;
}

// Dove potrebbe esserci dentro un premio, un bonus o un variabile: categoria per il controllo di ogni notte su tutti i testi
// (22/12, 19:09). Non decide niente: serve a trovare formule nuove da leggere a mano.
export function sospettoVariabile(testo, ral) {
  const t = String(testo || '');
  for (const p of posizioniCifra(t, ral)) {
    const prima = t.slice(Math.max(0, p.start - 260), p.start).split(/[.;!?]\s+(?=[A-ZÀ-Ú])|\n/).at(-1); const dopo = t.slice(p.end, p.end + 240).split(/[.;!?]\s+(?=[A-ZÀ-Ú])|\n/)[0]; const frase = `${prima} # ${dopo}`;
    if (/\bOTE\b|on[- ]target/i.test(frase)) return 'OTE';
    if (OBIETTIVI_RAGGIUNTI.test(frase)) return 'obiettivi raggiunti';
    if (/(?:comprensiv\w+|inclus\w+|inclusive of|including|compres[aoei])\s+(?:di |del |della |delle |dei |il |the |any )?(?:\w+ ){0,2}(?:bonus|premi|variabil|variable|incentiv|commission|provvig|mbo)/i.test(frase)) return 'premio o variabile compreso';
    if (/(?:comprensiv\w+|inclus\w+|including|compres[aoei])\s+(?:di |del |della |delle |the )?(?:\w+ ){0,2}(?:indennit|allowance|superminim|straordinar)/i.test(frase)) return 'indennità compresa';
    if (/\b(?:complessiv\w*|globale|total (?:annual |target |cash )?(?:compensation|salary|pay|cash)|compensation package|remuneration package|pacchetto (?:retributivo|economico)|package)\b/i.test(prima) && !/\b(?:ral|r\.a\.l|fiss[oa]|base|annua lorda|gross)\b/i.test(prima)) return 'totale non spiegato';
  }
  return null;
}

// firma della cifra: se la cifra cambia, la decisione presa a mano non vale più
export const firmaCifra = (ral) => `${ral?.da ?? ''}-${ral?.a ?? ''}-${ral?.periodo ?? ''}`;

// data/cifre-controllate.json: { "<id annuncio>": { "esito": "pubblica" | "scarta", "firma": "...", "nota": "...", "data": "..." } }
export function esitoControllato(controllate, annuncio) {
  const c = controllate?.[annuncio.id];
  if (!c || c.firma !== firmaCifra(annuncio.ral)) return null;
  return c.esito === 'pubblica' || c.esito === 'scarta' ? c.esito : null;
}
