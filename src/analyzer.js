// Analizza il testo di un annuncio di lavoro italiano.
// Gira tutto in locale: nessuna chiamata di rete, nessun dato salvato.

import { CCNL, CCNL_SENZA_TABELLA } from './ccnl.js';

const AMT = String.raw`\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:,\d{1,2})?(?![\d.,])|\d{1,3}\.\d(?=\s?[kK](?![a-zA-Z]))|\d{1,3}(?:\.\d{3})+(?:,\d{1,3})?(?!\d)|\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?(?!\d)|\d{1,3}\.\d{2}(?![\d.,])|\d+(?:,\d{1,2})?`; // \d.\d{2}: decimali all'inglese (€8.32/ora, verifica del 19/12)
const TOKEN_RE = new RegExp(String.raw`(?<![\d.,])(${AMT})(\s?[kK](?![a-zA-Z]))?`, 'g');

const VAGHE = [
  /commisurat\w* (?:all'|alla |alle |al )?(?:esperienz|competenz|capacit|seniority|profilo)\w*/i,
  /in base (?:all'|alla |al )?(?:esperienz|competenz|profilo|seniority)\w*/i,
  /retribuzione (?:di sicuro interesse|interessante|competitiva|adeguata|da definire|da concordare)/i,
  /(?:pacchetto|trattamento) (?:retributivo|economico) (?:interessante|competitivo|di sicuro interesse|adeguato|commisurato|da definire)/i,
  /stipendio (?:competitivo|interessante|adeguato|da definire)/i,
  /in linea con il mercato/i,
  /(?:allineat\w*|in linea|come da|secondo(?: il)?) (?:al |con il |il )?ccnl/i,
  /ottim\w* prospettive economiche/i,
  /\bral da (?:definire|stabilire|concordare)/i,
  /da definire in sede di colloquio/i,
  /retribuzione (?:commisurata|proporzionata)/i,
];

const ROMANI = { I: 'I', II: 'II', III: 'III', IV: 'IV', V: 'V', VI: 'VI', VII: 'VII', 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI', 7: 'VII' };

export function parseNumero(raw, k) {
  let s = raw.trim().replace(/[ \u00a0\u202f](?=\d{3})/g, '');
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(s)) s = s.replace(/,/g, ''); // formato inglese 53,000
  else if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return k ? n * 1000 : n;
}

function trovaToken(testo) {
  const out = [];
  for (const m of testo.matchAll(TOKEN_RE)) {
    // "CNEL code I480", "S1000D": una lettera maiuscola attaccata al numero è un codice, non una cifra (Rina, 23/12)
    if (/(?:^|[^A-Za-z])[A-Z]$/.test(testo.slice(Math.max(0, m.index - 2), m.index))) continue;
    const k = Boolean(m[2]);
    out.push({ start: m.index, end: m.index + m[0].length, raw: m[0], valore: parseNumero(m[1], k), k });
  }
  // "30/35k", "30-35 K": la k vale per entrambi i numeri
  for (let i = 0; i < out.length - 1; i++) {
    const a = out[i];
    const b = out[i + 1];
    const gap = testo.slice(a.end, b.start);
    if (!a.k && a.valore < 1000 && /^\s*(?:-|–|—|\/|a|ed?|ed? i|ed? gli|ai|agli|to|and)\s*$/i.test(gap)) {
      const comeMigliaia = a.valore * 1000;
      if (b.k || (b.valore >= 1000 && comeMigliaia <= b.valore && comeMigliaia >= b.valore * 0.3)) {
        a.valore = comeMigliaia;
        a.k = true;
      }
    }
  }
  return out;
}

// Paesi esteri: "Starting salary in Spain: € 75 000" in un annuncio aperto anche all'Italia non è la paga italiana
const ESTERO = /\b(?:in|for|per|en|para|nel|nella|negli|in the)\s+(?:spain|spagna|españa|france|francia|germany|germania|deutschland|uk|the uk|united kingdom|regno unito|portugal|portogallo|the netherlands|netherlands|paesi bassi|poland|polonia|ireland|irlanda|belgium|belgio|switzerland|svizzera|austria|sweden|svezia|denmark|danimarca|usa|the us|united states|stati uniti|greece|grecia|romania|czech republic|lithuania|lituania)\b[^.\n]{0,30}$/;

// Annuncio con più paesi ("Milano o Varsavia", SimCorp): "For Italy only: The salary range…" e, a parte, la fascia per la Polonia.
// Vale solo la fascia sotto l'etichetta dell'Italia. Ritorna 'italia', 'estero' o null (nessuna etichetta).
const PAESE_IT = "italy|italia|milano?|rom[ae]|turin|torino";
const PAESE_EX = 'poland|polonia|warsaw|varsavia|germany|germania|france|francia|spain|spagna|portugal|portogallo|uk|united kingdom|regno unito|netherlands|paesi bassi|belgium|belgio|austria|switzerland|svizzera|denmark|danimarca|sweden|svezia|ireland|irlanda|romania|greece|grecia|czech republic|hungary|ungheria|usa|united states|stati uniti|india';
const ETICHETTA_PAESE = new RegExp(`(?:^|[\\n.;(•|])[\\s-]*(?:only for|solo per|for|in|per|sede di)?\\s*(?:l')?(?:(${PAESE_IT})|(${PAESE_EX}))(?:\\s+only)?\\s*(?::|\\)|\\s[-–]\\s)`, 'gi');
export function paeseDellaCifra(testo, start) {
  const prima = testo.slice(Math.max(0, start - 260), start);
  const ultima = [...prima.matchAll(ETICHETTA_PAESE)].at(-1);
  return ultima ? (ultima[1] ? 'italia' : 'estero') : null;
}

function eCifraDiStipendio(t, testo) {
  const primaTutta = testo.slice(Math.max(0, t.start - 75), t.start).toLowerCase();
  if (ESTERO.test(primaTutta)) return false;
  // OTE (on-target earnings) = fisso + variabile a obiettivo: non è la RAL
  if (/\bote\b|on[- ]target[- ]earning|target earning|guadagno a target/.test(primaTutta.slice(-40))) return false;
  // "The Live Well program … scales to €1,000 annually", "Professional Growth: Up to €1,000 per year": un beneficio (Camunda, 22/12)
  if (/(?:\bprogram\w*|professional growth|self-driven|learning budget)[^.\n]{0,45}(?:scales? to|up to)[^\d.\n]{0,8}$/.test(primaTutta)) return false;
  const prima = primaTutta.slice(-45);
  const dopo = testo.slice(t.end, t.end + 25).toLowerCase();
  const valuta = /(€|euro|eur)\s*$/.test(prima) || /^\s*(€|euro\b|eur\b)/.test(dopo);
  const CHIAVE = /\bral\b|retribu|stipend|compens|lord|nett|salari|\bpaga\b|fascia|guadagn|salary|salaire|\bpay\b|earn|gross|\bbase\b|range|package|pacchetto/;
  // la parola chiave può stare un po' più indietro se la cifra è scritta in migliaia ("retribuzione commisurata... (23-26K)")
  const parolaChiave = CHIAVE.test(prima + ' ' + dopo) || (t.k && CHIAVE.test(primaTutta)) || (t.k && /^\s*\+\s*(?:variabile|bonus|mbo|benefit|premio)/.test(dopo)) || /budget\s*(?:di\s*)?(?:ral|retributiv\w*|salarial\w*)[^.\n]{0,10}$/.test(prima);
  // "Ticket Restaurant RAL 28/30K": la parola sullo stipendio dopo "ticket" vince
  const chiaveSubitoPrima = /(?:\bral\b|retribu\w*|stipend\w*|salar\w*|compens\w*)[^.\n]{0,15}$/.test(prima);
  // "budget RAL 40k": il budget è lo stipendio; "budget 40k" da solo resta un budget di progetto
  // stage e tirocini: il "rimborso spese" mensile è il compenso del tirocinante
  const stage = /\bstage\b|tirocin|internship|stagista|\bintern\b/i.test(testo) && /rimborso spese(?! chilometric| km| trasfert| di viaggio| viaggi)[^.\n]{0,25}$/.test(prima) && !/trasfert|chilometr|\bkm\b/.test(dopo);

  // altre valute: non le confrontiamo
  if (/(?:\$|£|usd|gbp|chf|\bpln|zł|\bsek|\bnok|\bdkk|\bczk|\bhuf|\bron)\s*$/.test(prima) || /^\s*(?:\$|£|usd\b|gbp\b|chf\b|pln\b|zł|sek\b|nok\b|dkk\b|czk\b|huf\b|ron\b|dollar|pound)/.test(dopo)) return false;
  if (/(?:[$£]|\b(?:usd|gbp|chf))\s*[\d.,]+\s*[kK]?\s*(?:-|–|—|to)\s*$/.test(prima)) return false;
  // "180 000 - 260 000 PLN": la valuta è scritta solo dopo il secondo estremo
  if (/^\s*(?:-|–|—|to|and|a|e)\s*\d[\d., ]*k?\s*(?:\$|£|usd\b|gbp\b|chf\b|pln\b|zł|sek\b|nok\b|dkk\b|czk\b|huf\b|ron\b)/.test(testo.slice(t.end, t.end + 40).toLowerCase())) return false;
  // importi che non sono stipendio: quote, costi, buoni pasto, fatturato...
  if (!chiaveSubitoPrima && !stage && /(?:quota|iscrizion|costo|prezzo|\brata|investiment|fatturato|budget|capitale|finanziament|buon\w* pasto|ticket|voucher|rimborso|rimbroso|reimbursement|welfare|indennit\S* aggiuntiv\w*|in aggiunta|aggiuntiv\w*|una tantum|valore di|del valore|bonus|premi[oa]? (?:di |annual|produzion|risultat|performance)|incentiv\w*|commission\w*|provvigion\w*)[^.\n]{0,25}$/.test(prima)) return false;
  // "circa 900€ a trimestre": bonus o premio di periodo, non lo stipendio (verifica del 20/12, Target Italia)
  if (/^\s*(?:€|euro\b|eur\b)?\s*(?:netti\s+|lordi\s+)?(?:a|al|per|ogni|\/)\s*(?:trimestre|semestre|quarter|bimestre)|^\s*(?:€|euro\b|eur\b)?\s*(?:trimestral|semestral|quarterly)/.test(dopo)) return false;
  if (/^\s*(?:€|euro\b|eur\b)?\s*(?:ciascun|cadauno|a seduta|per seduta|a sessione|per session|a visita|per visita|a consegna|per consegna|a pezzo)/.test(dopo)) return false;
  if (/^\s*(?:€|euro|eur)?\s*(?:di |in )?(?:buon\w* pasto|ticket|voucher|di welfare|al giorno|per giorno|per ogni giorn|a pasto|per ogni (?:vendita|contratto|appuntamento|cliente|pratica|ordine)|a (?:vendita|contratto|appuntamento) )/.test(dopo)) return false;
  // "€750 annual budget for training", "€1,200/year travel discount": budget e sconti, non stipendio
  if (/^\s*(?:€|euro|eur)?\s*(?:\/\s*(?:year|anno|month|mese)\s*|(?:annual|yearly|monthly|annu\w*|mensil\w*)\s+)?(?:\w+\s+)?(?:budget|discount|sconto|allowance for|stipend for|credit|credito|rimborso (?:per|di) (?:formazione|viaggi))/.test(testo.slice(t.end, t.end + 45).toLowerCase())) return false;
  // date tipo 15/12/2026
  if (/^\/\d{1,2}\/\d/.test(testo.slice(t.end, t.end + 6)) || /\d\/$/.test(prima) && /^\/\d/.test(dopo) || /\d{1,2}\/\d{1,2}\/$/.test(prima)) return false;
  if (/^\s*anno\b/.test(dopo) && !valuta && !parolaChiave) return false;
  if (/^\s*(?:ore\b|h\b|anni\b|mesi\b|giorni\b|dipendent|persone|km\b|%|mq\b|posti|mensilit|livell|°|º|settiman)/.test(dopo)) return false;
  if (/(?:d\.?\s?lgs\.?\s*(?:n\.?\s*)?|\bn\.\s*|\bart\.\s*|livello\s*|\bcap\s*|per\s*|\bx\s*)$/.test(prima) && !valuta) return false;
  if (!t.k && !valuta && Number.isInteger(t.valore) && t.valore >= 1900 && t.valore <= 2100) return false;
  // piccole cifre in euro senza parole sullo stipendio e senza "all'ora": non sono paghe
  if (!t.k && !parolaChiave && t.valore < 100 && !/^\s*(?:€|euro\b|eur\b)?\s*(?:lord\w*|nett\w*|gross)?\s*(?:\/\s*h\b|\/\s*ora|l'ora|all'ora|per ora|orari|per hour|an hour|hourly)/.test(dopo)) return false;
  // "401K" / "401(k)": piano pensione americano, non uno stipendio
  if (/^401(?:\s?k|\(k\))?$/i.test(t.raw.trim()) || (t.valore === 401000 && t.k) || /^\s*\(k\)/i.test(dopo)) return false;
  // una cifra con la "k" ma senza € deve avere vicino una parola sullo stipendio
  if (t.k && !valuta) return parolaChiave && t.valore > 0;
  if (t.k || valuta) return t.valore > 0;
  return parolaChiave && t.valore >= 300;
}

function raggruppa(token, testo) {
  const gruppi = [];
  for (let i = 0; i < token.length; i++) {
    const a = token[i];
    const b = token[i + 1];
    if (b) {
      const gap = testo.slice(a.end, b.start);
      // anche con "lordi"/"gross" tra cifra e legame: "between EUR 100.000 gross and EUR 125.000 gross" (misura cifre 21/12, n. 22)
      if (gap.length <= 24 && /^\s*(?:€|euro|eur)?\s*(?:(?:lord[oia]|gross)\s+)?(?:(?:-|–|—)\s*(?:up to|fino a)|-|–|—|\/|a|ad|e|ed|fino a|fino ad|up to|ed? i|ed? gli|ai|agli|to|and|et|à|y|und|bis)\s*(?:€|euro|eur)?\s*$/i.test(gap)) {
        gruppi.push({ start: a.start, end: b.end, valori: [a.valore, b.valore] });
        i++;
        continue;
      }
      // "Retribuzione annua: 35.000€ 45.000€": il trattino manca, ma sono i due estremi (Technoprobe, 22/12)
      if (/^\s*€\s{1,3}$/.test(gap) && /^\s*€/.test(testo.slice(b.end, b.end + 3)) && b.valore > a.valore && b.valore <= a.valore * 2 && a.valore >= 10000) {
        gruppi.push({ start: a.start, end: b.end, valori: [a.valore, b.valore] });
        i++;
        continue;
      }
      // "da un valore minimo di euro 40.000 ad un valore massimo di euro 45.000" (Avio, 21/12)
      if (gap.length <= 50 && b.valore > a.valore && /^\s*(?:€|euro|eur)?\s*(?:(?:lord[oia]|gross)\s+)?(?:e|ad?|to|and)\s+(?:(?:un|a)\s+)?(?:valore\s+)?(?:massimo|maximum)\s+(?:(?:di|of|pari a)\s+)?(?:€|euro|eur)?\s*$/i.test(gap)) {
        gruppi.push({ start: a.start, end: b.end, valori: [a.valore, b.valore] });
        i++;
        continue;
      }
    }
    gruppi.push({ start: a.start, end: a.end, valori: [a.valore] });
  }
  return gruppi;
}

const SOLO_MINIMO = /(?:(?:superiore|maggiore) (?:a|di)|più di|more than|a partire da(?:i|gli|lle|ll')?|minimum salary(?: for this (?:role|position))?(?: is)?|retribuzione minima per quest\w+ (?:posizione|ruolo) è (?:di|pari a)|no(?:t)? (?:be )?(?:less|lower) than|upwards of|non meno di|non (?:sarà |è |potrà essere |può essere )?inferiore a(?:d)?|starting from an? (?:annual )?gross (?:annual )?salary of|\bab\b|mindestens|à partir de|au moins|a partir de|al menos|desde|start(?:s|ing)?\s+(?:at|from)|starting (?:base|salary|package) of(?: (?:approximately|around|about))?|part(?:e|ono) da (?:una |un )?(?:ral|retribuzione|stipendio)(?: (?:annu\w+|lord\w+))* di|minim\w*(?:\s+(?:garantit\w*|annu\w*|lord\w*|previst\w*|d['i]\s?ingresso|di partenza))*(?:\s+(?:di|è|pari a))?|\b(?:di |d')(?:partenza|ingresso)|\bda|\bfrom|almeno|at least|oltre|non inferiore a)(?:\s*\([^)]{0,30}\))?[\s:–—-]*(?:(?:€|euro|eur|circa|ca\.?)\s*)*$/;

// "The minimum gross base salary for this position: Milan, ITA - 44,900.00 EUR" (Amazon), "La retribuzione annua lorda minima sarà di € 26.000" (IMA):
// tra la parola e la cifra può esserci un luogo o un verbo, mai un'altra cifra (controllo del 22/12 su tutte le fonti)
const MINIMO_FRASE = /(?:minimum (?:(?:gross|annual|base|yearly|monthly|starting) )*(?:salary|pay|compensation)|(?:retribuzione|ral|stipendio|compenso)(?: (?:annu\w+|lord\w+|mensile|base|fiss\w+))* minim[ao])[^\d€]{0,90}(?:€|euro|eur)?\s*$/;
// "The minimum gross annual base salary for this position is listed below. […] Italy - 47,100 EUR gross annually": lo dice una volta per tutto l'annuncio
const MINIMO_SOTTO = /minimum (?:(?:gross|annual|base) )*salary for this (?:position|role) is listed below|retribuzione (?:(?:annua|lorda|base) )*minima per questa posizione è indicata di seguito/i;
const MASSIMO = /(?:fino a|fino ad|up to|massim\w*(?: di)?|max\.?|tetto di|non (?:superiore|oltre) a?i?|maximum(?: of)?|no(?:t)? more than|not exceeding|bis zu|jusqu'à|hasta)\s*(?:€|euro|eur)?\s*$/;

function descriviGruppo(g, testo) {
  const prima = testo.slice(Math.max(0, g.start - 90), g.start).toLowerCase();
  const vicinoPrima = prima.slice(-32);
  const dopo = testo.slice(g.end, g.end + 40).toLowerCase();
  const finestra = vicinoPrima + ' ' + dopo.slice(0, 30);

  let periodo = null; let scrittoAnno = false;
  if (/^\s*(?:€|euro|eur)?\s*(?:lord\w*|nett\w*|gross|net)?\s*(?:\/|al|a|x|per)?\s*(?:mese|mensil|mensilmente|month|monthly)/.test(dopo)) periodo = 'mese';
  else if (/^\s*(?:€|euro|eur)?\s*(?:lord\w*|nett\w*|gross|net)?\s*(?:\/\s*h\b|\/\s*ora|l'ora|all'ora|per ora|orari[ae]?\b|ora\b|per hour|an hour|hourly)/.test(dopo)) periodo = 'ora';
  else if (/^\s*(?:€|euro|eur)?\s*(?:lord\w*|nett\w*|gross|net)?\s*(?:al giorno|a giornata|giornalier|\/\s*giorno|per giorno|per day|a day|daily)/.test(dopo)) periodo = 'giorno';
  else if (/^\s*(?:€|euro|eur)?\s*(?:lord\w*|nett\w*|gross|net)?\s*(?:\/\s*ann[ou]|all'anno|annu(?!nc)|l'anno|per anno|per annum|per year|a year|\/\s*year|yearly)/.test(dopo)) { periodo = 'anno'; scrittoAnno = true; }
  // "retribuzione mensile lorda oraria 8,69 euro": con due periodi e una cifra così piccola è quella oraria
  else if (/mensil|al mese/.test(vicinoPrima) && !(Math.max(...g.valori) < 100 && /\borari[ae]?\b/.test(vicinoPrima))) periodo = 'mese';
  // "paga oraria", "lordi orari", ma non "Orario di lavoro" (Randstad, controllo del 21/12)
  else if (/\borari[ae]?\b|all'ora/.test(vicinoPrima)) periodo = 'ora';
  else if (/\bral\b|annu/.test(vicinoPrima)) periodo = 'anno';
  // "retribuzione annua lorda complessiva prevista è a partire da € 35.00" (Würth, 23/12): scritta male, ma oraria non è
  else if (/\bannua lorda\b[^.;:]{0,55}$/.test(prima) && Math.max(...g.valori) < 200) { periodo = 'anno'; scrittoAnno = true; }

  const max = Math.max(...g.valori);
  const min = Math.min(...g.valori);
  if (!periodo) periodo = max >= 10000 ? 'anno' : max >= 250 ? 'mese' : 'ora';
  // "€25 – €30 / Annuale" (Aspria, 23/12): la pagina dice all’anno e il numero no. Non si indovina ora o mese: resta annua, e se non c’è un’altra cifra l’annuncio si scarta
  if (periodo === 'anno' && max < 5000 && !scrittoAnno) periodo = max < 100 ? 'ora' : 'mese';
  // nessuna paga oraria arriva a 200 €: "RAL 21K - 23K" letta come oraria è annua (o mensile)
  if (periodo === 'ora' && max >= 200) periodo = max >= 10000 ? 'anno' : 'mese';
  if (periodo === 'mese' && min >= 10000) periodo = 'anno';

  let tipo = 'non indicato';
  const lontano = prima.slice(-90) + ' ' + dopo.slice(0, 30);
  // "net gross allowance": netto e lordo insieme, la pagina non dice quale (misura cifre 21/12, n. 12)
  if (/\bnet(?:t[oia])?\s*(?:\/|or|o|e|and)?\s*(?:gross|lord)|(?:gross|lord[oia])\s*(?:\/|or|o|e|and)?\s*\bnet/.test(lontano)) tipo = 'non indicato';
  else if (/nett/.test(finestra) || (/nett/.test(lontano) && !/lord|\bral\b/.test(finestra))) tipo = 'netto';
  else if (/lord|\bral\b|r\.a\.l|gross|brut/.test(lontano)) tipo = 'lordo';

  // "initial gross monthly full-time pay (14 monthly payments) is expected to range between € 1.580": "gross" è nella stessa frase ma lontano
  // dalla cifra; "The gross annual remuneration package… The salary range is therefore as follows:" è nella frase prima (misura del 22/12, McDonald's e OHB).
  // Vale solo se in mezzo non c'è un'altra cifra e nessuno dice "netto".
  if (tipo === 'non indicato' && !/\bnett?[oaie]?\b/i.test(lontano)) {
    const lungo = testo.slice(Math.max(0, g.start - 480), g.start);
    const frase = lungo.slice(-240).split(/[.;!?]\s+(?=[A-ZÀ-Ú])|\n/).at(-1);
    const altraCifra = /[€$£]\s*\d|\d[\d.,]{2,}/;
    const dopoLordo = (x) => x.slice(x.toLowerCase().search(/\bgross\b|\blord[oaie]\b/));
    const diUnaltra = /\d[\d.,]*\s*(?:k\b)?\s*(?:€|euro?\b)?\s*(?:gross|lord[oaie])\b/i; // "500 euro lordi": è di quella cifra
    if (/\bgross\b|\blord[oaie]\b/i.test(frase) && !/\bnett?[oaie]?\b/i.test(frase) && !diUnaltra.test(frase) && !altraCifra.test(dopoLordo(frase))) tipo = 'lordo';
    else if (/\b(?:salary|pay) range is (?:therefore )?as follows\s*:?\s*(?:€|eur|euro)?\s*$/i.test(lungo)) {
      const m = lungo.match(/\bgross annual (?:remuneration|salary|compensation)\b[^]*$/i);
      if (m && !altraCifra.test(m[0]) && !/\bnett?[oaie]?\b/i.test(m[0])) tipo = 'lordo';
    }
  }

  let da = min;
  let a = g.valori.length > 1 ? max : min;
  if (g.valori.length === 1) {
    if (MASSIMO.test(prima)) da = null;
    // "a partire da: 39.000€", "RAL a partire da - 32.000 €", "starting from: 45.000€", "at least EUR 54.000", "RAL di partenza: € 29.685":
    // è un minimo e in scheda si legge "da" (Recordati, Reale Mutua, BCG, Diasorin: decisione del 21/12)
    else if (SOLO_MINIMO.test(prima) || MINIMO_FRASE.test(testo.slice(Math.max(0, g.start - 190), g.start).toLowerCase()) || MINIMO_SOTTO.test(testo)) a = null;
    // "40K+", "30.000 € in su", "35.000 € e oltre"; non "35.000 € + bonus"
    else if (/^\+(?!\s*(?:bonus|variab|benefit|mbo|premi|incentiv|welfare|auto|ticket|buoni|provvig))(?=[\s.,;)]|$)|^\s*(?:€|euro|eur)?\s*(?:lord\w*\s*)?(?:annu\w*\s*)?(?:in su\b|a salire\b|e oltre\b|minim[oi]\b)/.test(dopo)) a = null;
  }

  let mensilita = null;
  const mm = (dopo + ' ' + prima).match(/(?:per|x)\s*(13|14|15)\b|\b(13|14|15)\s*(?:mensilit|monthly (?:installments|payments|salaries)|salaries|payments)/i);
  if (mm) mensilita = Number(mm[1] || mm[2]);
  else if (/quattordicesima/.test(dopo + prima)) mensilita = 14;

  const chiave = /\bral\b|retribu|stipend|compens|salari/.test(prima.slice(-45) + dopo.slice(0, 20));
  const punteggio = (chiave ? 3 : 0) + (tipo === 'lordo' ? 1 : 0) + (g.valori.length > 1 ? 1 : 0);

  return {
    da, a, periodo, tipo, mensilita,
    testo: testo.slice(g.start, g.end + (dopo.match(/^\s*(?:€|euro\b)/)?.[0].length ?? 0)).trim(),
    start: g.start, end: g.end,
    punteggio,
  };
}

function trovaCcnl(testo) {
  const specifici = CCNL_SENZA_TABELLA.slice(0, 3);
  for (const c of specifici) if (c.re.test(testo)) return { id: null, nome: c.nome, conTabella: false };

  if (/(?:ccnl|contratto)[^.\n]{0,40}(?:commercio|terziario|confcommercio)|confcommercio|ccnl\s+(?:del\s+)?commercio/i.test(testo)) {
    return { id: 'commercio', nome: CCNL.commercio.nome, conTabella: true };
  }
  if (/metalmeccanic/i.test(testo)) {
    return { id: 'metalmeccanico', nome: CCNL.metalmeccanico.nome, conTabella: true };
  }
  for (const c of CCNL_SENZA_TABELLA.slice(3)) if (c.re.test(testo)) return { id: null, nome: c.nome, conTabella: false };
  if (/\bccnl\b|contratto collettivo/i.test(testo)) return { id: null, nome: null, conTabella: false };
  return null;
}

function trovaLivello(testo, idCcnl) {
  if (idCcnl === 'metalmeccanico') {
    const m = testo.match(/\b(D1|D2|C1|C2|C3|B1|B2|B3|A1)\b/);
    return m ? m[1] : null;
  }
  if (idCcnl === 'commercio') {
    if (/\bquadr[oi]\b/i.test(testo)) return 'Q';
    const a = testo.match(/\b(VII|VI|IV|V|III|II|I|[1-7])\s*(?:°|º|\^)?\s*(?:[Ll]ivell|LIVELL)/);
    if (a) return ROMANI[a[1]];
    const b = testo.match(/(?:[Ll]ivell|LIVELL)[oiOI]\s*(?:n\.?\s*)?(VII|VI|IV|V|III|II|I|[1-7])\b/);
    if (b) return ROMANI[b[1]];
  }
  return null;
}

function trovaOrario(testo) {
  const partTime = /part[\s-]?time/i.test(testo);
  const m = testo.match(/(\d{1,2})\s*(?:ore|h)\s*(?:settimanali|a settimana|\/\s*sett\w*|settimana|alla settimana)/i);
  const ore = m ? Number(m[1]) : null;
  return { partTime: partTime || (ore !== null && ore < 40), ore };
}

export function analizza(testoGrezzo) {
  // sostituzioni a parità di lunghezza: le posizioni restano valide sul testo originale
  const testo = String(testoGrezzo || '').replace(/ /g, ' ').replace(/[’‘`´]/g, "'").replace(/€\./g, '€ ').replace(/\b(\d{1,2}), (\d{2}) ?(€|euro)/gi, '$1,$2 $3').replace(/\b(\d{1,3}\.\d{3})0(?=\s*(?:€|euro|eur\b|-|–|—))/gi, '$1 ').replace(/\b(\d{1,3})'(\d{3})\b/g, '$1.$2').replace(/\b(\d{1,3}) \.(\d{3})(?=\s*(?:€|eur\b|euro\b|-|–|—))/gi, '$1.$2 ').replace(/\b(\d{1,3}) mila\b/gi, (m, n) => `${n}k`.padEnd(m.length, ' '))
    // indirizzi web ed email: i numeri dentro ("…/rs/503-FAP-074/…") non sono cifre
    .replace(/\bhttps?:\/\/\S+|\bwww\.\S+|\S+@\S+\.\w+/gi, (m) => ' '.repeat(m.length));
  const motivi = [];
  const note = [];

  if (testo.trim().length < 20) {
    return { bollino: null, motivi: ['Incolla il testo completo dell’annuncio.'], note, cifra: null, altreCifre: [], ccnl: null, confronto: null, vaghe: [] };
  }

  const tutti = trovaToken(testo);
  const ok = tutti.map((t) => eCifraDiStipendio(t, testo));
  // "3000-3500 € al mese": se un estremo della fascia è una cifra, lo è anche l'altro
  for (let i = 0; i < tutti.length - 1; i++) {
    const gap = testo.slice(tutti[i].end, tutti[i + 1].start);
    const valutaEstera = (t) => /[$£]\s*$/.test(testo.slice(Math.max(0, t.start - 3), t.start)) || /^\s*(?:usd|gbp|chf|\$)/i.test(testo.slice(t.end, t.end + 6));
    if (ok[i] !== ok[i + 1] && !valutaEstera(tutti[i]) && !valutaEstera(tutti[i + 1]) && /^\s*(?:€|euro)?\s*(?:-|–|—|\/|a|ed?|ed? i|ed? gli|y|und)\s*(?:€|euro)?\s*$/i.test(gap)) {
      const [x, y] = [tutti[i].valore, tutti[i + 1].valore];
      if (Math.max(x, y) / Math.min(x, y) < 3) ok[i] = ok[i + 1] = true;
    }
  }
  const token = tutti.filter((_, i) => ok[i]);
  // "€38,000 – €43,000 OTE": OTE scritto subito dopo la fascia (verifica del 19/12, Lexroom) → non è la RAL
  const oteDopo = (g) => /^\s*(?:€|euro|eur)?\s*[(\-–—]?\s*(?:ote\b|on[- ]target)/i.test(testo.slice(g.end, g.end + 20));
  const gruppi = raggruppa(token, testo).filter((g) => !oteDopo(g)).map((g) => descriviGruppo(g, testo));
  const ordinati = [...gruppi].sort((x, y) => y.punteggio - x.punteggio || x.start - y.start);
  const paesi = new Map(gruppi.map((g) => [g, paeseDellaCifra(testo, g.start)]));
  let cifra = ordinati.find((g) => paesi.get(g) === 'italia') || ordinati.find((g) => paesi.get(g) !== 'estero') || null;
  // una paga che per un anno intero farebbe meno di 12.000 € accanto a una RAL vera scritta altrove: vale la RAL (23/12). Non per gli stage
  const sogliaBassa = { mese: 925, ora: 5.8, giorno: 46 };
  if (cifra && Math.max(cifra.da || 0, cifra.a || 0) < (sogliaBassa[cifra.periodo] || 0) && !/tirocin|\bstage\b|stagista|\bintern(?:ship)?\b/i.test(testo)) cifra = ordinati.find((g) => g.periodo === 'anno' && g.da >= 15000 && g.tipo !== 'netto' && paesi.get(g) !== 'estero') || cifra;

  const vaghe = [];
  for (const re of VAGHE) {
    const m = testo.match(re);
    if (m) vaghe.push(m[0]);
  }

  const ccnlTrovato = trovaCcnl(testo);
  const livello = ccnlTrovato?.id ? trovaLivello(testo, ccnlTrovato.id) : null;
  const orario = trovaOrario(testo);
  const apprendistato = /apprendist/i.test(testo);
  const tirocinio = /tirocin|\bstage\b|stagista/i.test(testo);
  const partitaIva = /partita iva|p\.\s?iva\b/i.test(testo);
  const soloProvvigioni = /(?:solo|esclusivamente|unicamente)\s+(?:a\s+)?provvigion|compenso\s+(?:a|su)\s+provvigion|a provvigione/i.test(testo);

  // --- Bollino ---
  let bollino;
  if (cifra) {
    const larghezza = cifra.da && cifra.a ? cifra.a / cifra.da : 1;
    if (cifra.tipo === 'netto') {
      bollino = 'giallo';
      motivi.push('C’è una cifra, ma è netta: dipende dalle tasse di chi lavora e non si può confrontare con i minimi del contratto.');
    } else if (cifra.da === null) {
      bollino = 'giallo';
      motivi.push('C’è solo un tetto massimo (“fino a…”): non sai da quanto si parte.');
    } else if (larghezza > 1.5) {
      bollino = 'giallo';
      motivi.push(`La fascia è molto larga: il massimo è ${Math.round((larghezza - 1) * 100)}% sopra il minimo.`);
    } else {
      bollino = 'verde';
      motivi.push(cifra.da !== cifra.a && cifra.a ? 'L’annuncio indica una fascia di stipendio.' : cifra.a === null ? 'L’annuncio indica da quanto si parte.' : 'L’annuncio indica lo stipendio.');
    }
    if (ccnlTrovato?.conTabella && livello) motivi.push('Indica anche contratto collettivo e livello.');
    else if (ccnlTrovato && !livello) motivi.push('Cita il contratto collettivo ma non il livello.');
  } else if (ccnlTrovato && livello) {
    bollino = 'giallo';
    motivi.push('Nessuna cifra, ma contratto e livello ci sono: il minimo si può ricavare.');
  } else {
    bollino = 'rosso';
    motivi.push('L’annuncio non dice quanto paga.');
    if (vaghe.length) motivi.push('Usa formule generiche al posto della cifra.');
    if (ccnlTrovato && !livello) motivi.push('Cita il contratto collettivo, ma senza livello non si ricava il minimo.');
  }

  // --- Confronto con il minimo del CCNL ---
  let confronto = null;
  if (ccnlTrovato?.conTabella && livello && !tirocinio) {
    const tab = CCNL[ccnlTrovato.id];
    const fattore = orario.ore && orario.ore < tab.oreSettimanali ? orario.ore / tab.oreSettimanali : 1;
    const mensile = tab.livelli[livello] * fattore;
    const minimi = {
      mese: mensile,
      anno: mensile * tab.mensilita,
      ora: tab.livelli[livello] / tab.divisoreOrario,
      giorno: tab.livelli[livello] / 26,
    };
    confronto = {
      ccnl: tab.nomeBreve,
      livello: livello === 'Q' ? 'Quadro' : livello,
      validoDal: tab.validoDal,
      mensilita: tab.mensilita,
      minimi,
      partTime: fattore < 1 ? orario.ore : null,
      esito: 'stima',
      fonti: tab.fonti,
      noteTabella: tab.note,
    };
    const offerta = cifra ? (cifra.da ?? cifra.a) : null;
    if (cifra && cifra.tipo !== 'netto' && !(orario.partTime && !orario.ore && cifra.periodo !== 'ora')) {
      const minimo = minimi[cifra.periodo];
      confronto.periodo = cifra.periodo;
      confronto.offerta = offerta;
      confronto.minimo = minimo;
      confronto.differenza = offerta - minimo;
      if (cifra.da === null) confronto.esito = cifra.a < minimo * 0.995 ? 'sotto' : 'non-verificabile';
      else confronto.esito = offerta < minimo * 0.995 ? 'sotto' : 'ok';
    } else if (cifra?.tipo === 'netto') {
      confronto.esito = 'netto';
    } else if (cifra && orario.partTime && !orario.ore) {
      confronto.esito = 'part-time';
    }
  }

  // Una cifra sotto il minimo vale più della trasparenza: il bollino diventa rosso.
  const sottoMinimo = confronto?.esito === 'sotto';
  if (sottoMinimo) {
    bollino = 'rosso';
    motivi.unshift('La cifra è più bassa del minimo della tabella del contratto collettivo indicato.');
  }

  // --- Note ---
  if (ccnlTrovato && !ccnlTrovato.conTabella && ccnlTrovato.nome) note.push(`Contratto indicato: ${ccnlTrovato.nome}. Le sue tabelle non sono ancora nel nostro archivio.`);
  if (apprendistato) note.push('È un apprendistato: per legge la paga può partire più bassa del livello finale, quindi il confronto col minimo pieno è solo indicativo.');
  if (tirocinio) note.push('È un tirocinio o uno stage: non è lavoro dipendente, quindi i minimi del contratto non si applicano. Si applica l’indennità minima della tua Regione.');
  if (partitaIva) note.push('Cercano qualcuno con partita IVA: niente contratto collettivo né minimi da lavoro dipendente.');
  if (soloProvvigioni) note.push('Il compenso indicato è a provvigione: la cifra dipende dai risultati.');
  if (orario.partTime && !orario.ore) note.push('È un part-time ma non dice quante ore: il confronto col minimo non è possibile.');
  if (/candidatur\w* spontane|sempre apert|futur\w* (?:esigenz|opportunit|inseriment)|banca dati|nostro database|autocandidatur/i.test(testo)) {
    note.push('Il testo usa formule da raccolta di candidature (“candidatura spontanea”, “future esigenze”, “banca dati”).');
  }
  if (bollino === 'rosso' && !cifra) note.push('La legge (D.Lgs. 96/2026) permette di comunicare la cifra anche prima del primo colloquio: puoi chiederla.');

  const altreCifre = gruppi.filter((g) => g !== cifra);
  return {
    bollino,
    sottoMinimo,
    motivi,
    note,
    cifra,
    altreCifre,
    ccnl: ccnlTrovato ? { ...ccnlTrovato, livello } : null,
    confronto,
    vaghe,
    orario,
  };
}

export function titoloProbabile(testo) {
  const prima = String(testo || '').split('\n').map((r) => r.trim()).find((r) => r.length > 2);
  return prima && prima.length <= 80 ? prima.replace(/[.:;]$/, '') : null;
}

export function emailRichiestaRal(testo) {
  const titolo = titoloProbabile(testo);
  return [
    'Gentile responsabile della selezione,',
    '',
    `ho letto il vostro annuncio${titolo ? ` per la posizione “${titolo}”` : ''} e vorrei candidarmi.`,
    'Nell’annuncio non trovo la retribuzione: potreste indicarmi la retribuzione iniziale o la fascia prevista, insieme al contratto collettivo e al livello applicati?',
    '',
    'Come previsto dal D.Lgs. 96/2026 sulla trasparenza retributiva, questa informazione va data ai candidati nell’annuncio o comunque prima del primo colloquio.',
    '',
    'Grazie e buona giornata,',
  ].join('\n');
}
