// Estrazioni secondarie da un annuncio: benefit, modalità di lavoro,
// tipo di contratto, area di lavoro, città. Funzioni pure, usate sia dal
// sito sia dallo script che aggiorna gli annunci.

export const BENEFIT = [
  ['Buoni pasto', /buoni pasto|ticket restaurant|meal voucher|buono pasto/i],
  ['Welfare aziendale', /welfare/i],
  ['Assicurazione sanitaria', /assicurazione sanitaria|polizza sanitaria|fondo sanitario integrativo|copertura sanitaria|health insurance|private health/i],
  ['Bonus', /\bmbo\b|premio di risultato|premio (?:di )?produzione|bonus annual|annual bonus|performance bonus|bonus (?:sui|legat)/i],
  ['Stock option', /stock option|\besop\b|\brsu\b|equity package|piano azionario/i],
  ['Auto aziendale', /auto aziendale|company car/i],
  ['Formazione', /budget (?:per la |di )?formazione|formazione continua|learning budget|training budget|corsi di formazione|percorsi di formazione/i],
  ['Orario flessibile', /orario flessibile|flessibilit\w+ (?:oraria|di orario|in entrata)|flexible (?:working )?hours/i],
  ['Settimana corta', /settimana corta|(?:4|quattro) giorni (?:a|alla|lavorativi a) settimana|4[- ]day (?:work)?week|four[- ]day week/i],
  ['Palestra', /palestra|gympass|wellhub|\bgym\b/i],
  ['Supporto psicologico', /supporto psicologico|benessere psicologico|mental health|psicolog[oa] (?:aziendale|gratuit)/i],
  ['Mensa', /mensa aziendale|servizio mensa/i],
  ['Ferie extra', /ferie (?:aggiuntive|extra|illimitate)|giorni di ferie in più|unlimited (?:pto|holiday|vacation)|extra (?:days off|holidays)/i],
  ['Vitto e alloggio', /vitto e alloggio|alloggio (?:fornito|incluso|offerto)/i],
];

export function trovaBenefit(testo) {
  const t = String(testo || '');
  return BENEFIT.filter(([, re]) => re.test(t)).map(([nome]) => nome);
}

// Modalità di lavoro. Verifica del 20/12: un "Night Auditor" in hotel risultava "Da remoto" perché
// bastava la parola "remote" ovunque nel testo. Ora:
//  - "Da remoto" solo se il testo lo dice come modalità del lavoro (full remote, lavoro da remoto, remote position…)
//    o se lo dice il campo dell'ATS;
//  - un ruolo con sede fisica (hotel, negozio, cantiere, ospedale, magazzino, produzione) è da remoto solo se il testo
//    dice esplicitamente full remote / 100% da remoto: il campo dell'ATS e le menzioni generiche non bastano.
const REMOTO_ESPLICITO = /(?:location|sede)\s*:\s*(?:full[\s-]?)?remote\b|\bor remote\b(?! (?:training|session|support|sensing|monitor|assist|diagnos|team|site))|\bremote or hybrid\b|\bremote (?:across|anywhere in|from anywhere in) (?:europe|italy|italia|the eu)|full[\s-]?remote|100\s?% (?:remote|da remoto|in remoto)|completamente (?:da|in) remoto|interamente (?:da|in) remoto|fully remote|remote[- ]only|solo da remoto/;
const REMOTO_MODALITA = /\b(?:remote|remoto) (?:work|working|position|role|job|contract|opportunity|first|friendly|setup)\b|\bremote-first\b|\bwork(?:ing)? (?:from home|remotely)\b|\blavoro (?:da|in) remoto\b|\b(?:posizione|ruolo|contratto|attivit[aà]) (?:da|in) remoto\b|(?:location|sede|luogo di lavoro|modalit[aà](?: di lavoro)?)\s*:\s*(?:full[\s-]?)?(?:remote|remoto|da remoto)\b|\blocation\s*:?\s*europe\s*[-–]\s*remote\b|\(remote\)|\bremote,? (?:italy|italia|eu|europe|emea)\b/;
const IBRIDO_GIORNI = /mostly remote|partly remote|partially remote|meeting in the office|remote (?:and|\/|or) (?:office|on-?site)|in (?:the )?office \d|\d\s*(?:giorn[oi]|days?)[^.\n]{0,25}(?:da|in) remoto|(?:da|in) remoto[^.\n]{0,25}\d\s*(?:giorn[oi]|days?)/;
export const SEDE_FISICA = new Set(['Ristorazione e turismo', 'Negozi e supermercati', 'Sanità e assistenza', 'Logistica e magazzino', 'Produzione e operai', 'Tecnici ed edilizia', 'Pulizie e servizi']);
// frasi aziendali sui vantaggi, uguali in ogni annuncio ("we offer flexible working arrangements, remote work options,
// and tax assistance", "opzioni di lavoro da remoto"): non dicono la modalità di quel posto (Chiesi, 22/12)
// "attività di vendita da remoto" (BRT, 23/12): è il modo di vendere, non il posto da cui si lavora
const REMOTO_VANTAGGIO = /\b(?:vendit\w+|assistenza|supporto|consulenza)(?: \w+)? da remoto\b|\bno full[\s-]?remote\b|flexible working (?:arrangements|approach),? remote work(?:ing)?(?: options)?|(?:\be )?opzioni di lavoro da remoto|remote work(?:ing)? options/g;
// "combining on-site presence with remote work", "remote working is possible with regular presence", "weekly presence required"
// "*Flexible working hours. *Remote Working." nell'elenco dei vantaggi (Pirelli): come lo smart working, non tutto da casa
// "Work-life balance: remote working and flexitime", "a great mix working remotely from home and meeting colleagues in the office" (Carel, 23/12)
const PRESENZA_E_REMOTO = /remote working (?:and|&) flex\w+|working remotely from home and meeting colleagues|flexible working hours[\W_]{1,8}remote working\b|on.?site presence with remote|remote working is possible with (?:regular )?presence|\b(?:weekly|regular) presence (?:is )?required/;
// dalla misura alla cieca del 22/12 (100 annunci): "non è prevista possibilità di smart working", "NO SMART WORKING"
const NIENTE_REMOTO = /\b(?:no|senza|non (?:è|e'|sono) (?:previst\w*|disponibil\w*|possibil\w*|consentit\w*)(?: (?:la |il |lo )?(?:possibilit[aà] (?:di|del|dello) )?)?)\s*(?:il |lo )?(?:smart[\s-]?working|lavoro (?:da|in) remoto|lavoro agile)\b|\bno remote work\b|\b(?:not|don't) offer (?:fully )?remote[- ]only|\bremote work(?:ing)? is not (?:available|possible)/;
// ibrido detto di un prodotto o di un impianto informatico, non del lavoro: "heat pumps, hybrids", "piattaforme on-premise e ibride"
const IBRIDO_PRODOTTO = /\bhybrids\b|\bhybrid (?:project|delivery|agile) (?:\w+ )?(?:models?|methodolog\w+|management|approach\w*|frameworks?)\b|(?<=\b(?:agile|waterfall|scrum|prince2)(?:,| and| or| e| o|\/| \/)* )(?:hybrid|ibrid\w+)\b(?! (?:work|role|position|schedule|setup|mode))|\bhybrid (?:heat|vehicle|car|electric|engine|powertrain|cloud|infrastructure|architecture|platform|network|system|integration)\w*|\b(?:mild|plug-in|full)[\s-]hybrid\b|\bcloud (?:ibrid\w*|hybrid)|\bon[\s-]?premises?,? (?:e|o|and|or|\/) (?:ibrid\w*|hybrid)|\b(?:piattaforme|infrastruttur[ae]|architettur[ae]|soluzioni|veicoli|vetture|motori|reti|sistemi|ambienti(?: cloud)?|pompe di calore) ibrid\w*/g;
// ibrido detto di quel posto: vince su "remote" scritto altrove ("Remote - Italy" nel titolo, "full-remote" d'estate)
const IBRIDO_FORTE = /#li-hybrid|\blocation\s*:?\s*hybrid\b(?! cloud)|\b\d(?:\s*[-–]\s*\d)?\s*days?(?: of)? (?:home[- ]office|work(?:ing)? from home|remote work(?:ing)?) (?:per|a|\/) ?week|\bthis is a hybrid\b|\bhybrid (?:role|position)\b|\bsmart hybrid work\b|\d+\s?%\s*(?:office|in office|remote)\s*\/\s*\d+\s?%|\boccasional(?:ly)? (?:remote|work(?:ing)? from home)|\bwork(?:ing)? from home policy\b|\boption to work from home\b|\battend the office\b[^.\n]{0,40}\d(?:\s*[-–]\s*\d)?\s*days|\b(?:workplace type|work(?:ing)? mode)\s*:?\s*hybrid/;
// il luogo dell'ATS dice "Remote - Italy" ma il testo dice che il posto è ibrido (Zscaler, Axelera AI: misura del 22/12)
export function ibridoDichiarato(testo) {
  const t = String(testo || '').toLowerCase().replace(REMOTO_VANTAGGIO, ' ').replace(IBRIDO_PRODOTTO, ' ');
  return IBRIDO_FORTE.test(t) || (/\bhybrid work(?:ing)?\b|\bmodalit[aà] (?:di lavoro )?ibrid|\blavoro ibrido\b/.test(t) && !REMOTO_ESPLICITO.test(t) && !REMOTO_MODALITA.test(t));
}
export function trovaModalita(testo, extra = {}, opz = {}) {
  const t = String(testo || '').toLowerCase().replace(REMOTO_VANTAGGIO, ' ').replace(IBRIDO_PRODOTTO, ' ');
  // campo della pagina "Tipo di sede di lavoro: In presenza" (Intervieweb): vince sulle frasi generiche sullo smart working
  if (extra.campo) return extra.campo;
  // "non consideriamo proposte di collaborazione 100% remote" (Sintesia): non è un lavoro da remoto
  // "is not a fully remote position" (D-Orbit, 22/12): idem in inglese
  if (/\bnon\b[^.\n]{0,80}(?:100\s*%|full|totalmente)[\s-]*(?:da )?remot[eo]|\bnot (?:a |an )?(?:100\s*%|fully|full|entirely|completely)[\s-]*remote\b/.test(t)) return /remot|ibrid|hybrid|smart[\s-]?working/.test(t) ? 'Ibrido' : 'In sede';
  if (NIENTE_REMOTO.test(t)) return 'In sede';
  // voce con risposta: "Possibility of Remote Working: Yes, flexible smart working policy", "Remote working: Yes" (Bolton, 23/12): qualche giorno
  // da casa, non tutto; vale anche per un ruolo di stabilimento
  const voce = String(testo || '').toLowerCase().match(/(?:possibility of |possibilit[aà] di )?(?:remote work(?:ing)?|smart working|lavoro da remoto)\s*:\s*(yes|s[iì](?![a-z])|no(?![a-z])|standard business hours with remote)/);
  if (voce && !REMOTO_ESPLICITO.test(t)) return voce[1] === 'no' ? 'In sede' : 'Ibrido';
  // "Please note this role is based in-office in Milan" con il campo dell'ATS su "remote" (Dandy, 22/12): vince la frase su quel posto
  if (/\bth(?:is|e) (?:role|position|job) is (?:fully |100% )?(?:based )?(?:in[- ]office|on[- ]?site)\b/.test(t) && !/\bhybrid\b/.test(t)) return 'In sede';
  // "with 40% remote working", "60% di lavoro da remoto", "remote working 2 days a week": una parte, non tutto (CRIF, 23/12)
  if (/(?<![\d.,])(?:[1-9]\d|[5-9])\s*%\s*(?:di |of |in )?(?:lavoro (?:da|in) remoto|da remoto|remoto|remote|smart|lavoro agile)\b|\b(?:remote work(?:ing)?|lavoro da remoto|da remoto)\s*(?:\(|:|per |for |fino a |up to )?\s*[1-4]\s*(?:days?|giorn[oi])\b/.test(t)) return 'Ibrido';
  if (IBRIDO_FORTE.test(t)) return 'Ibrido';
  // la fonte elenca sia "Italy (remote)" sia "Milan (on-site)" (Axelera AI, 22/12): si può fare in tutti e due i modi, non è tutto da casa
  if (extra.remotoESede && !opz.sedeFisica) return 'Ibrido';
  if (/#li-remote\b/.test(t) || REMOTO_ESPLICITO.test(t)) return 'Da remoto';
  // il campo luogo dell'ATS dice "Remote" ("Bologna or Remote"): conta, ma mai per un ruolo con sede fisica
  if (extra.remotoNelLuogo && !opz.sedeFisica) return 'Da remoto';
  // modalità dichiarata in sede ("Sede di lavoro: Di persona", "Modalità: in presenza") vince sulle frasi generiche
  if (/(?:sede di lavoro|modalit[aà](?: di lavoro)?|workplace(?: type)?|tipo di lavoro)\s*:?\s*(?:di persona|in presenza|in sede|on-?site)\b/.test(t)) return 'In sede';
  // ruoli con sede fisica (ristorante, negozio, ospedale…): ibrido solo se è detto come modalità di quel lavoro,
  // non per la frase aziendale "crediamo in un modello di lavoro flessibile e ibrido" (Burger King, controllo del 20/12)
  if (opz.sedeFisica) return /(?:modalit[aà](?: di lavoro)?|workplace(?: type)?|work model|tipo di lavoro)\s*:?\s*(?:ibrid|hybrid)|smart working (?:di |per )?\d|\boppure (?:in )?smart[\s-]?working|\d\s*giorn[oi] (?:di |in )?(?:smart|remoto)/.test(t) ? 'Ibrido' : 'In sede';
  if (extra.ibrido === true || /\bibrid|hybrid|smart[\s-]?working|lavoro agile/.test(t) || IBRIDO_GIORNI.test(t) || PRESENZA_E_REMOTO.test(t)) return 'Ibrido';
  if (extra.remoto === true || REMOTO_MODALITA.test(t)) return 'Da remoto';
  return 'In sede';
}

// Part-time (verifica del 20/12). In ordine:
//  1. il titolo ("PART TIME", "Full Time");
//  2. l'annuncio offre entrambi ("part time o full time", "Full time e Part time") → no;
//  3. ore settimanali dichiarate sotto le 36 ("su 21h", "20 ore settimanali", "Tipologia oraria: 30 ore") → sì;
//  4. il campo strutturato ("Part time / Tempo pieno: Part time") o il contratto ("Offriamo contratto Part-Time") → sì;
//  5. "part-time" nel testo senza nessun full-time. Le frasi che riferiscono la cifra al tempo pieno
//     ("the base salary corresponds to a full-time basis. For part-time hours…") non contano né per l'uno né per l'altro.
const RIF_TEMPO_PIENO = /(?:su base|on a|riferit[ao] a(?:d)? (?:un )?(?:impiego|contratto)?|corresponds to working on a|for a|based on a)\s*(?:full[\s-]?time|tempo pieno)(?: basis)?|for part[\s-]?time (?:hours|or alternative schedules)|(?:pro-?rated|riproporzionat\w*|riparametrat\w*|proporzionat\w*|da riproporzionare)[^.\n]{0,40}(?:part[\s-]?time|tempo parziale|orario)|(?:in the case of|nel caso di|per (?:un )?(?:impiego|rapport\w*)(?: di lavoro)? a) (?:part[\s-]?time|tempo parziale)|full or part time all|(?:da |ri|to be )?(?:pro-?rated|(?:ri)?proporzion\w+|(?:ri)?parametrat\w+)[^.\n]{0,40}part[\s-]?time\w*|(?:in the case of|in case of|in caso di|for|per(?: (?:il|i|un))?(?: rapport\w*| contratt\w*)?) part[\s-]?time(?:work)?(?: arrangements)?,? (?:la retribuzione|the salary|pay will|based on)|\b(?:in the case of|in case of|in caso di) part[\s-]?time\w*|contratt\w* da full[\s-]?time a part[\s-]?time|\bpart[\s-]?time jobs\b|type of employe?ment\s*:\s*full[\s-]?time\s*\/\s*part[\s-]?time|(?:anche|even) part[\s-]?time/gi;
export function tempoParziale(titolo = '', testo = '', orario = null) {
  // "part - time", "PART – TIME": stessa cosa di part-time (24/12)
  const unito = (x) => String(x || '').toLowerCase().replace(/\b(part|full)\s*[–—-]\s*time\b/g, '$1-time');
  const ti = unito(titolo);
  const t = unito(testo).replace(RIF_TEMPO_PIENO, ' ');
  const pt = /part[\s-]?time|\btempo parziale\b/;
  const pieno = /full[\s-]?time|tempo pieno/;
  if (pt.test(ti)) return !pieno.test(ti);
  const oreTitolo = ti.match(/\b(\d{2})(?:\s*[-\/]\s*\d{2})?\s*(?:h\b|ore\b)/);
  if (oreTitolo && +oreTitolo[1] >= 8 && +oreTitolo[1] < 36) return true; // "Sales Assistant 24-30 h" (JYSK)
  if (pieno.test(ti) || /\b(?:3[6-9]|40)\s*(?:h\b|ore\b)/.test(ti)) return false;
  const campo = t.match(/part[\s-]?time\s*\/\s*tempo pieno\s*:\s*(part[\s-]?time|tempo pieno)/);
  const resto = t.replace(/part[\s-]?time\s*\/\s*tempo pieno\s*:\s*(?:part[\s-]?time|tempo pieno)/g, ' ');
  if (/part[\s-]?time,? (?:o|e|\/|or|and|oppure) full[\s-]?time|full[\s-]?time,? (?:o|e|\/|or|and|oppure) part[\s-]?time|(?:part[\s-]?time|full[\s-]?time) (?:o|e) (?:a )?tempo (?:pieno|parziale)|sia (?:in )?(?:full|part)[\s-]?time (?:che|sia) (?:in )?(?:full|part)[\s-]?time|(?:full|part)[\s-]?time,? \d{2}\s*(?:h|ore)(?: settimanali)?,? o(?:ppure)? (?:full|part)[\s-]?time/.test(resto)) return false;
  // non si usa orario.partTime dell'analizzatore: basta la parola "part-time" o "38 ore" ovunque nel testo, e segnava part-time
  // gli annunci a tempo pieno di Amazon, FS, AGSM AIM (misura alla cieca del 22/12)
  if (/part[\s-]?time\s*:?\s*(?:a |di |da )?\d{2}\s*(?:h\b|ore\b)/.test(resto) && !pieno.test(resto)) return true;
  const ore = [...resto.matchAll(/\b(\d{1,2}(?:[.,]\d)?)\s*(?:h|ore)\b(\s*(?:settimanali|a settimana|alla settimana|per settimana|\/\s*week|per week|weekly|\/\s*sett))?/g)]
    .filter((m) => m[2] || /(?:\bsu|\bda|part[\s-]?time|tipologia oraria|monte ore(?: pari a)?|orario(?: di lavoro)?)\s*:?\s*$/.test(resto.slice(Math.max(0, m.index - 22), m.index)))
    // "turni da 8 ore": sono le ore al giorno, non alla settimana (Bauli, 21/12)
    .filter((m) => m[2] || parseFloat(m[1]) > 10)
    .map((m) => parseFloat(m[1].replace(',', '.')));
  if (ore.some((n) => n >= 8 && n < 36)) return true;
  if (ore.some((n) => n >= 36 && n <= 48)) return false;
  if (campo) return /part/.test(campo[1]);
  if (/(?:contratto|offriamo|orario(?: di lavoro)?|tipo(?:logia)? (?:di )?(?:occupazione|contratto|orario|oraria))\s*:?\s*(?:\S+\s){0,3}?part[\s-]?time|part[\s-]?time (?:verticale|orizzontale|misto|\d)|tempo parziale/.test(resto)) return true;
  return pt.test(resto) && !pieno.test(resto);
}

// "€27,000 – €28,500 (AL 100%)": la cifra di un part-time riferita al tempo pieno (Accor, verifica del 20/12)
export const RIFERITA_TEMPO_PIENO = /\b(?:al|a|at)\s*100\s*%|full[\s-]?time equivalent|\bfte\b|riferit[ao] (?:al |a |ad un |a un )?(?:contratto |orario )?(?:di lavoro )?(?:a )?(?:tempo pieno|full[\s-]?time)|\bda (?:ri)?(?:proporzionare|parametrare)\b|(?:retribuzione|stipendio|ral)(?: \w+){0,2} (?:full[\s-]?time|(?:a |per il )?tempo pieno)\b|parametrat[ao] (?:al )?(?:tempo pieno|full[\s-]?time)|su base (?:full[\s-]?time|tempo pieno)|(?:based on|for) (?:a )?full[\s-]?time/i;

// Stage o lavoro? Conta il titolo, o un rimborso basso legato a uno stage. Una frase come "programmi di internship" o
// "anche dopo uno stage" in fondo a un annuncio di lavoro non basta (Pirelli, Chiesi, Capco: regola del 22/12).
const PAROLA_STAGE = /\b(?:stage|stagista|stagiaire|tirocin\w*|internship|intern)\b/i;
// "Early-Stage Sales", "Stage Manager", "Internship Program Manager": lavori veri, non stage
export const titoloStage = (t) => PAROLA_STAGE.test(String(t || '').replace(/\b(?:early|late|mid|growth|seed|pre|post|multi|next)[- ]stage\b|\bstage[- ](?:manager|gate|technician|hand)\b|\b(?:internship|intern|stage|tirocini) (?:program(?:me|s)? )?(?:manager|coordinator|recruiter|tutor|lead)\b/gi, ' '));
export function eStage(titolo, testo, ral = {}, { partTime = false, contesto = '' } = {}) {
  const alto = ral.a ?? ral.da ?? 0;
  // "Candidatura spontanea Stage & Entry Level" con una RAL annua: la cifra è del lavoro, non dello stage (EY)
  if (titoloStage(titolo)) return !(ral.periodo === 'anno' && alto >= 18000 && /entry[\s-]?level|apprendist/i.test(titolo));
  if (partTime) return false;
  const basso = (ral.periodo === 'mese' && alto <= 1000) || (ral.periodo === 'anno' && alto <= 12000);
  if (ral.periodo === 'mese' && alto <= 1500 && /rimborso|indennità (?:di (?:stage|tirocinio|partecipazione))/i.test(contesto) && PAROLA_STAGE.test(`${testo} ${contesto}`)) return true;
  const t = String(testo || '').replace(/esperienz\w*[^.;:\n]{0,30}?\b(?:stage|tirocini\w*|internship)\b/gi, ' ');
  return basso && PAROLA_STAGE.test(t) && !/\b(?:livello|ccnl|1[34] mensilit)/i.test(contesto);
}

// Tipo di contratto (indicatore del cancello dal 22/12). In ordine: stage riconosciuto; campo della fonte; riga dichiarata
// ("Tipologia contrattuale: …"); testo. Vale il contratto offerto all'inizio: "a tempo determinato di 6 mesi, con prospettiva
// di inserimento a tempo indeterminato" è Determinato (Aldi, 62 annunci sbagliati fino al 21/12).
const FUTURO = /(?:prospettiv|finalizzat|possibilit|scop[oi]|obiettiv|opportunit|eventual|successiv|trasform|stabilizzazion|conferma|consolidament|passaggio|volt[oa] |mirat)(?:(?!\bdeterminato)[^.;\n]){0,90}?\bindeterminato/g;
const DET = /(?:tempo|contratto|lavoro) determinato|determinato (?:intermittente|di \d|\(?\d)|\bfixed[- ]term|\bseasonal (?:contract|position|employment)|\btemporary (?:worker|contract|position|employment)|(?:job|contract) type\W{0,4}temporary|\bsomministrazione\b|(?:contratto|incaric\w+|inseriment\w+|assunzion\w+|lavoro|rapporto|figur\w+) stagional|\bstagionale (?:da|dal)\b|sostituzione (?:di |per )?maternit|\b(?:extra|lavoro) (?:e )?(?:di )?surroga\b/;
const IND = /(?:tempo|contratto) indeterminato|\bpermanent (?:contract|position|role|employment|basis|job|full)|on a permanent|full[-_ ]?time,?[-_ /]{0,3}permanent|permanent\W{0,3}full[- ]time|\bcontract(?: type)?\W{1,4}permanent|\bjob type\W{0,6}permanent|\bpermanent opportunity|staff leasing/;
// la partita IVA dell'azienda in fondo alla pagina non è un contratto: serve una parola che la leghi al lavoro offerto
const PIVA = /(?:\b(?:in|con|titolar\w+ di|possesso di|apertura (?:di |della )?|apri\w* (?:la )?|regime|collaborazion\w*(?: in| con| a)?|contratto(?: in| con| a|:)?|oppure|o|anche)\s+(?:partita iva|p\.?\s?iva\b))|\bfreelance|\bprefer b2b\b|\bb2b contract/;
// "a tempo indeterminato o determinato": l'annuncio non sceglie, e scrivere "Indeterminato" promette di più (Sirti, 23/12: 10 annunci su 16).
// L'ordine inverso, "determinato o indeterminato", resta Determinato come prima.
const TUTTI_E_DUE = /\bindeterminato\s*(?:\/|,?\s*(?:o|oppure|e\/o)\s)\s*(?:a )?(?:tempo |contratto (?:a tempo )?)?determinato\b/;
// "tempo indeterminato/determinato full-time, finalizzato alla stabilizzazione" (Accor, 26/12): si stabilizza solo chi parte a termine
const DA_STABILIZZARE = new RegExp(`${TUTTI_E_DUE.source}[^.;\\n]{0,40}(?:finalizzat|con prospettiv|in vista)[^.;\\n]{0,25}\\b(?:stabilizzazion|conferma|assunzione stabile)`);
function contrattoIn(pezzo) {
  let t = pezzo;
  if (DA_STABILIZZARE.test(t)) return 'Determinato';
  // "a tempo determinato per figure junior, indeterminato per figure middle/senior": dipende da chi si candida (Orion, 23/12)
  if (TUTTI_E_DUE.test(t) || /\bdeterminato\b[^.;\n]{0,50}\bper (?:figure|profili|risorse)\b[^.;\n]{0,40}\bindeterminato per\b/.test(t)) return null;
  if (DET.test(t)) t = t.replace(FUTURO, ' ');
  if (/apprendistato/.test(t)) return 'Apprendistato';
  if (PIVA.test(t)) return 'Partita IVA';
  if (/somministrazione (?:a tempo )?indeterminat/.test(t)) return 'Indeterminato';
  const d = t.search(DET); const i = t.search(IND);
  if (d >= 0 && (i < 0 || d < i)) return 'Determinato';
  return i >= 0 ? 'Indeterminato' : null;
}
export function trovaContratto(testo, { stage, campo } = {}) {
  if (stage === true) return 'Stage';
  const t = String(testo || '').toLowerCase()
    // "Inquadramento: T empo indeterminato": parola spezzata nella pagina (ATM, 22/12)
    .replace(/\bt empo (?=indeterminato|determinato)/g, 'tempo ')
    // "breve esperienza in stage", "non consideriamo collaborazioni con freelance": non è il contratto offerto (21/12)
    .replace(/esperienz\w*[^.;:\n]{0,30}?\b(?:stage|tirocini\w*|internship)\b/g, ' ')
    .replace(/\bnon\s+(?:consider|accett|valut|cerch|si (?:consider|accett|valut))\w*[^.;\n]{0,60}?(?:freelance|partit[ae] iva|p\.?\s?iva)\b/g, ' ')
    // "5+ years of structural design at a consultancy, as a freelance engineer or at a contractor" (ZURU, 22/12): è l'esperienza richiesta
    .replace(/\bas an? freelance\b[^.;\n]{0,40}|\b(?:years?|experience)\b[^.;\n]{0,120}\bfreelance\w*/g, ' ')
    // "normativa sui contratti di lavoro (incluso l'apprendistato)" è materia del lavoro di chi sta in HR; "aperta sia a un inserimento come
    // dipendente sia a una collaborazione con Partita IVA": tutti e due, quindi non se ne sceglie uno (Gruppo Barchetti, 23/12)
    .replace(/(?:inclus[oaie]|compres[oaie]|tra cui|gestione (?:del|dell['’]))\s*(?:l['’])?\s*apprendistato/g, ' ')
    // "per inserimento come dipendente: RAL 30.000–40.000 €. Per collaborazione in Partita IVA: …" (Club del Sole): idem
    .replace(/\bper (?:l['’])?inserimento come dipendente\b[\s\S]{0,160}?\bpartita iva\b/g, ' ').replace(/\bcome dipendente\b[^.;\n]{0,60}\b(?:o|oppure|sia)\b[^.;\n]{0,60}\bpartita iva\b/g, ' ')
    // "selezione di personale sia per la somministrazione che per il permanent": è il mestiere di chi lavora in agenzia (Synergie)
    .replace(/\b(?:selezione|ricerca|recruiting|personale)\b[^.;\n]{0,60}\bsomministrazione (?:che|e|o) (?:per )?(?:il |in )?permanent\w*/g, ' ')
    .replace(/\bsia [^.;\n]{0,40}\bdipendente\b[^.;\n]{0,80}\bpartita iva\b/g, ' ')
    // "assicurazione sanitaria, una volta ottenuto un contratto a tempo indeterminato": è un benefit futuro (OVS, sede: 22/12)
    .replace(/una volta (?:ottenut|raggiunt|firmat|conferm)[^.;\n]{0,50}\bindeterminato/g, ' ')
    // il banco di un bar e l'attività dell'agenzia non sono un contratto (Finiper, Synergie: 22/12)
    .replace(/banco (?:di )?somministrazione|somministrazione (?:di|e vendita|al pubblico)\s*(?:di\s+)?(?:alimenti|bevande|cib|farmac|terapi|past)?\w*|somministrazione, (?:ricerca|selezione)/g, (m) => (/somministrazione di (?!alimenti|bevande|cib|farmac|terapi|past)/.test(m) ? m : ' '));
  // "Contratto: apprendistato, 36 mesi" nel testo e "Contratto a tempo indeterminato" nel campo della pagina: vale quello che promette il testo;
  // "apprendistato o indeterminato", "apprendistato o stage": non se ne sceglie uno (BDO, 23/12)
  const appr = t.match(/\bcontratto\s*:\s*(?:contratto (?:di|in) )?apprendistato\b([^\n.;]{0,40})/);
  if (appr) return /\b(?:o|oppure|ovvero)\b[^\n]{0,25}\b(?:indeterminato|determinato|stage|tirocinio)|\/\s*(?:indeterminato|stage)/.test(appr[1]) ? null : 'Apprendistato';
  if (campo) { const v = String(campo).toLowerCase().replace(/_/g, ' '); const c = contrattoIn(` contract type: ${v} `) || contrattoIn(`contratto ${v}`); if (c) return c; }
  const riga = t.match(/(?:tipologia (?:di )?(?:contratt\w*|offerta)|tipo (?:di )?contratto|contract type|tipo di impiego|contratto(?: di lavoro)?)\s*:\s*([^\n]{3,160})/);
  if (riga) { const c = contrattoIn(`contratto ${riga[1]}`) || (/\bpermanent\b/.test(riga[1]) && !/\bnon[- ]permanent|determinato/.test(riga[1]) ? 'Indeterminato' : null); if (c) return c; }
  if (stage === undefined && !/apprendistato/.test(t) && /tirocinio|\bstage\b|internship|\bintern\b/.test(t)) return 'Stage';
  // "Clinical Supply Manager - Temporary": lo dice solo il titolo, che è la prima riga (Chiesi, 22/12)
  return contrattoIn(t) || (/^[^\n]{3,120}[-–(]\s*temporary\)?\s*(?:\n|$)/.test(t) ? 'Determinato' : null);
}

const AREE = [
  ['Tecnologia', /develop|sviluppat|software|engineer(?!ing manager di produzione)|programmat|devops|\bdata\b|dati|cloud|cyber|sistemist|\bit\b|frontend|front[- ]end|backend|back[- ]end|full[- ]?stack|\bqa\b|tester|sre\b|machine learning|\bai\b|\bml\b|mobile/i],
  ['Design', /designer|\bux\b|\bui\b|grafic/i],
  ['Vendite', /sales|commerciale|account (?:manager|executive)|vendit|business develop|agente|key account/i],
  ['Marketing e comunicazione', /marketing|comunicazion|content|social media|brand|\bseo\b|copywriter|\bpr\b|ufficio stampa/i],
  ['Persone e HR', /\bhr\b|risorse umane|recruit|talent|people|payroll|paghe/i],
  ['Amministrazione e finanza', /contabil|amministra|financ|controller|controllo di gestione|accounting|tesoreria|fiscal|revisor|auditor/i],
  ['Assistenza clienti', /customer|assistenza clienti|call center|contact center|\bsupport\b|help ?desk/i],
  ['Logistica e operations', /magazzin|logistic|supply chain|operations|autista|driver|carrellist|acquisti|procurement|buyer|spedizion/i],
  ['Produzione e tecnici', /operai|operator[ei] |cnc|manutent|elettricist|meccanic|saldat|tecnico|produzione|montator|idraulic|ingegnere/i],
  ['Ristorazione e turismo', /camerier|cuoc|chef|barista|bartender|hostess|steward|receptionist|commis|sala|hotel|cucina|pizzaiol|chef de rang/i],
  ['Sanità', /infermier|\boss\b|medic|fisioterap|farmacist|odontoiatr|psicolog/i],
  ['Commercio e negozi', /addett[oa] (?:alle )?vendit|commess|store|negozio|cassier|retail|visual merchandis/i],
];

export function trovaArea(titolo, testo = '') {
  for (const [nome, re] of AREE) if (re.test(titolo)) return nome;
  for (const [nome, re] of AREE) if (re.test(String(testo).slice(0, 400))) return nome;
  return 'Altro';
}

import { trovaLuogo } from './geo.js';

export function trovaCitta(...testi) {
  return trovaLuogo(...testi)?.comune ?? null;
}

export function inItalia(...testi) {
  const t = testi.filter(Boolean).join(' ');
  return /\bital(?:y|ia|ie|ien)\b/i.test(t) || /\bIT\b/.test(t) || trovaLuogo(t) !== null;
}

const ENTITA = { lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', amp: '&', euro: '€', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', laquo: '«', raquo: '»', middot: '·', bull: '•', agrave: 'à', egrave: 'è', eacute: 'é', igrave: 'ì', ograve: 'ò', ugrave: 'ù', Agrave: 'À', Egrave: 'È', Eacute: 'É', aacute: 'á', iacute: 'í', oacute: 'ó', uacute: 'ú', Aacute: 'Á', Igrave: 'Ì', Ograve: 'Ò', Ugrave: 'Ù', deg: '°', ordm: 'º', ordf: 'ª', uuml: 'ü', ouml: 'ö', auml: 'ä' };
export function entita(t) {
  // due passaggi: alcune fonti codificano due volte (&amp;#8211;)
  for (let i = 0; i < 2; i++) {
    t = t.replace(/&#(\d{1,6});/g, (_, n) => String.fromCodePoint(Number(n)))
      .replace(/&#x([0-9a-f]{1,6});/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
      .replace(/&([a-z]+);/gi, (m, n) => ENTITA[n] ?? m);
  }
  return t;
}

export function htmlInTesto(html) {
  return entita(String(html || ''))
    .replace(/<\s*(br|\/p|\/li|\/h\d|\/div)\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n- ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&([a-z]+|#\d+);/gi, (m) => entita(m))
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

// Porta una cifra a lordo annuo, per filtrare e ordinare.
export function annuo(valore, periodo, mensilita = 13) {
  if (valore === null || valore === undefined) return null;
  if (periodo === 'anno') return valore;
  if (periodo === 'mese') return valore * mensilita;
  if (periodo === 'ora') return valore * 1720;
  if (periodo === 'giorno') return valore * 220;
  return null;
}

// Annuncio riservato alle categorie protette (L. 68/99): si dice sulla scheda (decisione del 21/12).
// Vale se lo dice il titolo o se il testo lo chiede; non per le frasi generiche ("la ricerca è rivolta anche a…",
// "incoraggiamo le candidature di…", "verrà data priorità a…", né "Offerta di lavoro tutelata dalla L. 68/99" che Aeroporti
// di Roma mette in tutti gli annunci).
const PROTETTE = /categori[ae]\s+protett[ae]|\b(?:l\.?|legge|law|art\.?\s*\d+[^.\n]{0,12})\s*(?:n\.?\s*)?68\s*(?:\/|-|del\s+)\s*(?:19)?99|\bl\s?68\b|protected categor(?:y|ies)|collocamento mirato/i;
const PROTETTE_CHIESTE = /(?:riservat\w+|esclusivamente|destinat\w+|solo|unicamente|reserved|exclusively)[^.;\n]{0,70}(?:categori[ae]\s+protett[ae]|68\s*\/\s*(?:19)?99|protected categor)|(?:richiest\w+|requisit\w+|necessari\w+|indispensabil\w+|obbligatori\w+|required)[^.;\n]{0,60}(?:appartenenza|iscrizione|belonging)[^.;\n]{0,60}(?:categori[ae]\s+protett[ae]|68\s*\/\s*(?:19)?99|collocamento mirato|protected categor)|(?:appartenenza|iscrizione)[^.;\n]{0,40}(?:categori[ae]\s+protett[ae]|68\s*\/\s*(?:19)?99|collocamento mirato)[^.;\n]{0,40}(?:richiest|necessari|indispensabil|obbligatori)|(?:cerc|ricerc|selezion)\w+[^.;\n]{0,80}\bappartenent[ei] alle categori[ae]\s+protett[ae]/i;
const PROTETTE_GENERICHE = /\banche\b|incoraggi|priorit|preferenz|encourag|welcome|particular\w* attenzione|special consideration|titolo preferenziale|a tutt[ei]|\bcompres|inclus|plus\b|eventuale/i;
export function categorieProtette(titolo = '', testo = '') {
  if (PROTETTE.test(String(titolo))) return true;
  for (const frase of String(testo).replace(/\b([Ll]|[Aa]rt|[Nn])\.\s*(?=\d)/g, '$1 ').split(/[.;\n]+(?=\s|[A-ZÀ-Ù-])/)) if (PROTETTE_CHIESTE.test(frase) && !PROTETTE_GENERICHE.test(frase)) return true;
  return false;
}

// La cifra è il minimo del contratto collettivo, non l'offerta ("The guaranteed minimum base annual gross salary established
// by the CCNL for the applicable level is € 41.575,24", Bracco; stessa frase per Ferrero e Brembo): in scheda si dice.
const MINIMO_CCNL = /\bminim\w*\b[^.;\n]{0,90}\b(?:(?:previst|stabilit|fissat|garantit|definit)\w*\s+(?:dal|da|dai|nel)\s+(?:presente\s+|relativo\s+|vigente\s+)?(?:ccnl|contratto collettivo)|(?:established|set|provided|defined|required|guaranteed)\s+(?:by|under)\s+(?:the\s+)?(?:applicable\s+|relevant\s+)?(?:national\s+)?(?:ccnl|collective)|(?:da|del|di)\s+(?:ccnl|contratto collettivo))|\bminim[oi]\s+(?:contrattual[ei]|tabellar[ei])|\btrattamento\s+(?:economico\s+)?minimo\s+(?:contrattuale|del ccnl)/i;
export function minimoDelContratto(testo, start, end) {
  if (start == null) return false;
  const prima = String(testo).slice(Math.max(0, start - 240), start).split(/[.;]\s+(?=[A-ZÀ-Ù])|\n/).at(-1);
  const dopo = String(testo).slice(end, end + 60).split(/[.;\n]/)[0];
  return MINIMO_CCNL.test(prima) || /^\s*(?:€|euro|eur)?\s*(?:ral\s*)?(?:lord\w+\s*)?(?:annu\w+\s*)?[(,–-]?\s*(?:come\s+)?minimo\s+(?:contrattuale|tabellare|(?:(?:previsto|stabilito)\s+)?(?:da|dal|del|di)\s+(?:ccnl|contratto collettivo))/i.test(dopo);
}
