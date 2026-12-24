// Bandi della pubblica amministrazione: lettura della pagina di inPA (studio del 22/12, niente è acceso)
import { htmlInTesto, categorieProtette } from './extract.js';
import { comuneEsatto, trovaLuogo, AMBIGUI, capoluogo } from './geo.js';
import { PROVINCE } from './geo-dati.js';
import { pagaDaTabella, voceDiTabella } from './contratti-pubblici.js';
import { trovaSettore } from './settori.js';

// una pagina di bando di www.inpa.gov.it: titolo, descrizione e campi "Etichetta: valore"
export function paginaInpa(html) {
  const s = String(html);
  const titolo = htmlInTesto((s.match(/<h1 class="h5">([\s\S]*?)<\/h1>/) || [])[1] || '').replace(/\s+/g, ' ').trim();
  const campi = {};
  for (const m of s.matchAll(/<span class="concorso-label[^"]*">([^<]*?):?\s*<\/span>([\s\S]*?)(?=<span class="concorso-label|<a [^>]*invia-candidatura|<!-- \.entry-content)/g)) {
    const nome = htmlInTesto(m[1]).replace(/[:\s]+$/, '').trim();
    campi[nome] = nome === 'Descrizione' ? htmlInTesto(m[2].replace(/<\/?(?:span|b|i|u|strong|em|font)\b[^>]*>/gi, '')).trim() : htmlInTesto(m[2]).replace(/\s+/g, ' ').trim();
  }
  const descrizione = campi.Descrizione || ''; delete campi.Descrizione;
  return { titolo, descrizione, campi };
}

// Che tipo di avviso è. Solo "concorso" è un posto a cui può candidarsi chiunque: la mobilità è per chi è già dipendente pubblico,
// le graduatorie della scuola e gli interpelli sono aggiornamenti, gli incarichi e le borse non sono contratti di lavoro dipendente.
// "CITTA'", "MOBILITA'", "MOBILITÁ" → con l'accento giusto, così le regole hanno una forma sola
export const accenti = (t) => String(t || '').replace(/([aeiou])['’](?=[\s.,;:)\-–"]|$)/gi, (m, v) => ({ a: 'à', e: 'è', i: 'ì', o: 'ò', u: 'ù', A: 'À', E: 'È', I: 'Ì', O: 'Ò', U: 'Ù' })[v]).replace(/Á/g, 'À').replace(/á/g, 'à');
const TIPI = [
  // "Scelta amministrazione vincitori": lo compila solo chi ha già vinto il concorso (RIPAM, 24/12)
  ['vincitori', /\bscelta (?:dell['’]\s*|della |delle )?(?:amministrazion[ei]|sed[ei])\b/i],
  ['annullato', /\bannullat[oa]\b|\brevocat[oa]\b|\brevoca\b/i],
  ['mobilita', /\bpassaggio diretto\b|\bmobilit[àa]'?(?! (?:sostenibile|urbana|elettrica|manager))|\bart(?:\.|icolo)?\s*30\b[^.]{0,60}\b165|\bcomando\b|\bassegnazione temporanea\b|\bdistacco\b/i],
  ['scuola', /\binterpell[oi]\b|\bgraduatori[ae] (?:provincial|permanent|d['’ ]istituto|di circolo|ad esaurimento|24 mesi)|\bpersonale ATA\b|\b24 mesi\b|\bGPS\b|\bmessa a disposizione\b|\bsupplen[zt]|\bclass[ei] di concorso\b|\bconcorso (?:ordinario |straordinario )?(?:secondaria|infanzia|primaria|PNRR)|\bcommission[ei] (?:di concorso|esaminatric|giudicatric)|\bdocent[ei] (?:di (?:prima|seconda) fascia|a tempo)|\bAFAM\s?\d{2,3}|\bpersonale docente\b|\bcontratti d.insegnamento/i],
  ['militari', /\baccademia\b|\ballievi\b|\bmarescialli\b|\bVFI\b|\bVFP\b|\bvolontari in ferma\b|\bcorpo sanitario militare\b/i],
  ['interno', /\briservat[oa] al personale in possesso|\bprogression[ei]\b|\briservat[oa] (?:al|ai)\b[^.]{0,40}\b(?:personale (?:interno|dipendente|di ruolo)|dipendenti)|\bselezione interna\b|\bstabilizzazion[ei]\b/i],
  ['idonei', /\b(?:utilizzo|scorrimento|acquisizione)\b[^.]{0,60}\bgraduatori[ae]\b|\bmanifestazion[ei] di interesse\b[^.]{0,120}\bidone[io]\b|\bidone[io]\b[^.]{0,60}\bgradua\w*\b[^.]{0,60}\baltr[ie] (?:ent|amm)|\belenc(?:o|hi)\b[^.]{0,40}\bidone[io]\b|\bart(?:\.|icolo)?\s*3[- ]?bis\b/i],
  ['incarico', /\bincaric(?:o|hi)\b[^.]{0,80}\b(?:libero[- ]professional|professional[ei]|lavoro autonomo|collaborazione|occasional|consulen|a esterni|ad esperti|revisore|nucleo di valutazione|OIV|DPO|RSPP|medico competente)|\blibero[- ]professional|\blavoro autonomo\b|\bco\.?co\.?co\b|\bcollaborazion[ei] (?:coordinat|occasional|professional|estern)|\bprestazion[ei] (?:d['’ ]opera|occasional|professional)|\bpartita IVA\b|\belenco di (?:esperti|professionisti|avvocati)|\bdocent[ei] a contratto\b|\bnucleo di valutazione\b|\borganismo indipendente\b|\brevisor[ei]\b|\bcomponent[ei]\b[^.]{0,30}\b(?:commission|collegi|nucleo|comitat|consigli)|\bsumaist|\bmedicina generale\b|\bspecialist[aio]+ ambulatorial|\bcontinuit[àa] assistenziale\b|\bpediatri di libera scelta\b/i],
  ['borsa', /\bbors[ae]\b|\bassegn[oi] di ricerca\b|\bincaric(?:o|hi) (?:di ricerca|post[- ]?doc)|\btirocin|\bdottorat/i],
  ['nomina', /\bdirettor[ei] (?:generale|sanitario|amministrativo)\b|\bnomina\b|\bpresident[ei]\b|\brappresentant[ei]\b|\bgarante\b/i],
];
export function tipoBando(titolo, descrizione = '') {
  titolo = accenti(titolo);
  for (const [tipo, re] of TIPI) if (re.test(titolo)) return tipo;
  // il titolo dice già concorso o assunzione: la descrizione può citare riserve, titoli o graduatorie senza cambiare il tipo
  if (/\bconcors[oi]\b|\bselezione pubblica\b|\bassunzion/i.test(titolo)) return 'concorso';
  const inizio = accenti(String(descrizione).slice(0, 500));
  for (const [tipo, re] of TIPI) if (re.test(inizio)) return tipo;
  return /\bconcors[oi]\b|\bselezione\b|\bassunzion|\bcopertura\b|\bpost[oi]\b|\breclutament/i.test(`${titolo} ${inizio}`) ? 'concorso' : 'altro';
}

// Contratto pubblico dell'ente (dal nome dell'ente) e area scritta nel bando. Senza tutti e due non c'è cifra.
const SANITA_UNIVERSITARIA = /azienda (?:sanitaria|ospedalier[ao]|socio)[^,]{0,30}universitari|(?:regionale della|tutela della) salute|governo della sanità|\bazienda zero\b/i;
// "ASP" è l'azienda sanitaria in Sicilia e Calabria, ma altrove è l'azienda di servizi alla persona: contratto diverso (ASP Azalea, 22/12)
const SERVIZI_PERSONA = /serviz\w* (?:pubblic\w* )?alla persona|\bAPSP\b|\bI\.?P\.?A\.?B\b|casa (?:di riposo|per anziani)|residenza per anziani|società della salute/i;
const ENTI = [
  ['universita', /\buniversit|\bpolitecnico\b|\bateneo\b|\bscuola (?:normale|superiore|internazionale)|\bSISSA\b|\bIUSS\b|\bGSSI\b/i],
  ['ricerca', /\bCNR\b|consiglio nazionale delle ricerche|consiglio per la ricerca|\bINFN\b|istituto nazionale di (?:fisica nucleare|astrofisica|geofisica|statistica|ricerca metrologica|oceanografia)|\bINAF\b|\bINGV\b|\bISTAT\b|\bENEA\b|\bCREA\b|\bISPRA\b|istituto superiore di sanit|\bINAPP\b|\bINRIM\b|\bINVALSI\b|\bINDIRE\b|\bOGS\b|agenzia spaziale|area di ricerca|stazione zoologica|museo storico della fisica/i],
  ['sanita', /\bA\.?S\.?L\.?\b|\bASST\b|\bATS\b|\bAUSL\b|\bAULSS\b|\bULSS\b|\bASP\b(?! (?:comune|citt))|\bASUR\b|\bAST\b|\bASREM\b|\bAOU\b|\bA\.?O\.?\b|\bASUFC\b|\bASUGI\b|\bASFO\b|azienda (?:sanitari|unit|ospedal|socio|usl|tutela|zero|provinciale per i servizi sanitari|per la tutela)|\bospedal|\bIRCCS\b|\bpoliclinico\b|istituto (?:nazionale (?:tumori|dei tumori)|oncologico|zooprofilattico|ortopedico)|\bESTAR\b|\bARPA[EVLT]?\b|agenzia regionale (?:per la protezione|per la prevenzione|emergenza)|\bAREUS?\b|\bARES\b/i],
  ['centrali', /\bministero\b|\bagenzia delle (?:entrate|dogane)|\bINPS\b|\bINAIL\b|\bACI\b|automobile club|avvocatura dello stato|\bconsiglio di stato\b|\bCNEL\b|\bENAC\b|\bAGID\b|\bordine (?:dei|degli|delle|interprovinciale|provinciale|regionale)\b|\bcollegio (?:dei|provinciale|professionale)\b|\bente parco nazional|\bparco nazionale\b|autorit[àa] di bacino distrettuale|croce rossa|\bAIFA\b|agenzia italiana/i],
  ['locali', /\bcomun(?:e|i|ità)\b|diritto allo stu|\bprovincia\b|\bregione\b|\bcitt[àa] metropolitana\b|\bunione\b|\broma capitale\b|camera di commercio|\bconsorzio\b|\bASP\b|azienda (?:di |pubblica )?serviz[^ ]* alla persona|\bIPAB\b|\bente (?:parco|di gestione|regionale)|\bparco\b|\bConsiglio regionale\b|libero consorzio|casa di riposo/i],
];
// Dove il contratto nazionale non vale: Trento e Bolzano (contratti provinciali, sanità compresa), Valle d'Aosta e Friuli Venezia Giulia
// (comparto unico regionale per gli enti locali), Regione Siciliana e Regione Sardegna con i loro enti (contratti regionali; i Comuni invece usano quello nazionale)
function contrattoLocaleSpeciale(k, ente, regione) {
  if (/trentin|alto adige|bolzano|trento/i.test(`${regione} ${ente}`)) return ['locali', 'sanita'].includes(k);
  if (k !== 'locali' || /camera di commercio/i.test(ente)) return false;
  if (/aosta|friuli/i.test(regione)) return true;
  return /sicilia|sardegna/i.test(regione) && !/\bcomun[ei]\b|\bunione\b|\bprovincia\b|città metropolitana|libero consorzio|comunità montana/i.test(ente);
}
export function contrattoDellEnte(ente, testo = '', regione = '') {
  ente = accenti(ente);
  const k = trovaContrattoEnte(ente, testo);
  return k && contrattoLocaleSpeciale(k, ente, regione) ? null : k;
}
function trovaContrattoEnte(ente, testo) {
  if (SANITA_UNIVERSITARIA.test(ente)) return 'sanita';
  if (/conservatorio|belle arti|studi musicali|arte drammatica|politecnico delle arti|ufficio scolastic/i.test(ente)) return null;
  const detto = [['locali', /funzioni locali|regioni[ -]+(?:ed |e )?autonomie locali/i], ['centrali', /funzioni centrali/i], ['sanita', /c\.?c\.?n\.?l\.?[^.\n]{0,60}(?:comparto )?sanit[àa]/i]].filter(([, re]) => re.test(testo)).map(([k]) => k);
  if (detto.length === 1) return detto[0];
  if (SERVIZI_PERSONA.test(ente) || (/^asp\b/i.test(ente) && !/sanitari/i.test(ente))) return 'locali';
  for (const [k, re] of ENTI) if (re.test(ente)) return k;
  return null;
}

// La tabella vale solo se il contratto è certo: ente che applica sempre quel contratto, oppure contratto o area del contratto scritti nel bando.
// IPAB, aziende di servizi, consorzi, parchi e ordini possono applicare contratti privati: lì senza una di quelle parole niente cifra.
const ENTE_CERTO = {
  locali: /\bcomune di\b|^comune\b|\bprovincia\b|^regione\b|\bregione (?!.*(?:azienda|agenzia))|città metropolitana|\bunion[ei] (?:di |dei |del|montana|comunale)|\bunione\b|roma capitale|camera di commercio|comunità montana/i,
  centrali: /\bministero\b|agenzia delle (?:entrate|dogane)|\bINPS\b|\bINAIL\b|autorit[àa] di bacino distrettuale|parco nazionale/i,
  sanita: /./, universita: /./, ricerca: /./,
};
const CONTRATTO_SCRITTO = /funzioni (?:locali|centrali)|area (?:degli |dei |delle )?(?:istruttori|operatori esperti|funzionari (?:e|ed) (?:dell['’ ]|della |delle )?(?:elevat|e\.?\s?q))|c\.?c\.?n\.?l\.?[^.\n]{0,40}(?:sanit|enti locali|autonomie)|professionisti della salute/i;
export const contrattoCerto = (contratto, ente, testo) => Boolean(ENTE_CERTO[contratto]?.test(accenti(ente)) && !(contratto === 'sanita' && /fondazione|\bRSA\b|s\.?r\.?l|s\.?p\.?a\b/i.test(ente))) || CONTRATTO_SCRITTO.test(testo);

const AREE = {
  locali: [['funzionari', /\bfunzionar[io]\b|elevata qualificazione|\bcat(?:egoria|\.)?\s*["“”']?D\d?\b|\bspecialist[ai]\b|\bistruttore direttivo\b/i], ['operatori esperti', /\boperator[ei] espert[io]\b|\bcat(?:egoria|\.)?\s*["“”']?B\d?\b|\bcollaborator[ei] (?:amministrativ|tecnic|professional)/i], ['istruttori', /\bistruttor[ei]\b|\bcat(?:egoria|\.)?\s*["“”']?C\d?\b|\bagent[ei] di polizia/i], ['operatori', /\barea (?:degli )?operatori\b|\bcat(?:egoria|\.)?\s*["“”']?A\d?\b/i]],
  centrali: [['elevate professionalità', /elevate professionalit/i], ['funzionari', /\bfunzionar[io]\b|\barea C\b|\bposizione economica C\d/i], ['assistenti', /\bassistent[ei]\b|\barea B\b|\bposizione economica B\d/i], ['operatori', /\barea (?:degli )?operatori\b/i]],
  sanita: [['ricercatore sanitario', /\bricercatore sanitario\b/i], ['operatori', /\boperator[ei] (?:socio[- ]?sanitari|tecnic)|\bO\.?S\.?S\.?\b|\barea (?:degli )?operatori\b/i], ['assistenti', /\bassistent[ei] (?:amministrativ|tecnic|infermier)|\barea (?:degli )?assistenti\b/i], ['supporto', /personale di supporto|\bausiliar[io]\b/i], ['funzionari', /\bprofessionist[ai] della salute\b|\bcollaborator[ei] (?:professional|amministrativ|tecnic)|\binfermier[eia]\b|\bostetric|\bfisioterapist|\btecnic[oi] (?:sanitari|di radiologia|di laboratorio|della prevenzione|di neurofisio)|\blogopedist|\bassistent[ei] sanitari|\bassistent[ei] social|\bfunzionar[io]\b/i]],
  universita: [['elevate professionalità', /elevat[ea] professionalit/i], ['funzionari', /\barea (?:dei )?funzionari\b|\bcategoria\s*["“”']?D\b/i], ['collaboratori', /\barea (?:dei )?collaboratori\b|\bcategoria\s*["“”']?C\b/i], ['operatori', /\barea (?:degli )?operatori\b|\bcategoria\s*["“”']?B\b/i]],
  ricerca: [['I livello', /\bI livello\b|dirigente di ricerca|dirigente tecnologo/i], ['II livello', /\bII livello\b|primo ricercatore|primo tecnologo/i], ['III livello', /\bIII livello\b|\bricercator[ei]\b|\btecnolog[oi]\b/i], ['IV livello', /\bIV livello\b/i], ['V livello', /\bV livello\b|funzionario di amministrazione/i], ['VI livello', /\bVI livello\b|collaborator[ei] tecnic[oi]/i], ['VII livello', /\bVII livello\b|collaborator[ei] di amministrazione/i], ['VIII livello', /\bVIII livello\b|operator[ei] (?:tecnic|di amministrazione)/i]],
};
// l'area si dichiara solo se nel testo ce n'è una sola: due aree diverse → nessuna cifra
export function areaDelBando(contratto, titolo, descrizione = '') {
  const trova = (t) => (AREE[contratto] || []).filter(([, re]) => re.test(t)).map(([k]) => k);
  titolo = accenti(titolo); descrizione = accenti(descrizione);
  const dirig = /\bdirigent[ei]\b/i;
  if (contratto === 'sanita') { if (/\bdirigent[ei] (?:medic|veterinari|farmacist|biolog|psicolog|chimic|fisic|sanitari|odontoiatr|delle professioni|ingegner)|\bdirigenza (?:medica|sanitaria)|\bdisciplina\b/i.test(titolo) && !/ingegner|amministrativ|avvocat|analist/i.test(titolo)) return { contratto: 'dirigentiSanita', area: 'dirigente' }; }
  if (dirig.test(titolo)) return null;
  let v = trova(titolo); if (!v.length) v = trova(String(descrizione).slice(0, 1500));
  if (contratto === 'sanita' && /elevata qualificazione/i.test(titolo)) v = ['elevata qualificazione'];
  if (contratto === 'locali' && v.includes('funzionari') && v.includes('istruttori') && /istruttore direttivo/i.test(titolo) && !/\barea (?:degli )?istruttori\b/i.test(titolo)) v = v.filter((k) => k !== 'istruttori');
  if (contratto === 'locali' && v.length > 1 && v.includes('operatori')) v = v.filter((k) => k !== 'operatori');
  return v.length === 1 ? { contratto, area: v[0] } : null;
}

// Il ruolo messo a bando, preso dal titolo (o dalle prime righe): i titoli dei bandi sono frasi lunghe, la scheda ha bisogno del ruolo.
const FINE = String.raw`(?=\s*(?:["“”»]|,|;|:|\(|\)|\.(?:\s|$)|\n| [–-] | [–-]|\/(?=[A-Z])|\b(?:a tempo|a t\.|tempo (?:pieno|parziale|indet|det)|full[ -]time|part[ -]time|a part|cat\.|categoria\b|ex cat|area\b|dell['’ ]area|nell['’ ]area|appartenent|d[ae] (?:inquadr|assegn|destin|inserir|adibir|impieg|assum)|inquadrat|presso\b|con\b|di cui\b|mediante\b|ai sensi|per\b|indetto|nel (?:comune|settore|ruolo|comparto)|del (?:c\.?c\.?n|comparto|comune)|dei ruoli|e contestual|settore\b|riservat|c\.?c\.?n\.?l|(?:primo|secondo|terzo|[IV]+) liv|nel profilo\b|di elevata qualif|livello|codice|cod\.|[–-]?\s*bando\b|di (?:primo|secondo|terzo) livello)|$))`;
const N = String.raw`(?:n(?:\.|°|º|r\.|um\.|umero)?\s*)?(?:\d+|un|uno|una|due|tre|quattro|cinque|sei)\s*(?:\((?:\w+)\)\s*)?`;
const RUOLO = [
  String.raw`\bprofil[oi](?: professional[ei]| prof(?:\.le|\.)?)?\s*(?:di\s*|del\s*|:\s*|–\s*|-\s*)?\s*["“”«']\s*([^"“”»]{4,90}?)\s*["“”»]`,
  String.raw`\bprofil[oi](?: professional[ei]| prof(?:\.le|\.)?)\s*(?:di\s+|:\s*|–\s*|-\s*)?(?:un[ao]?\s+)?([^"“”\n]{4,90}?)${FINE}`,
  String.raw`\bprofilo (?:di\s+|:\s*)["“]?([^"“”\n]{4,90}?)${FINE}`,
  String.raw`\bpost[oi](?: vacant[ei]| disponibil[ei])?(?:,? a tempo (?:pieno e |parziale e |indeterminato e |determinato e |indeterminato|determinato|pieno|parziale)+[^,]{0,25}?,?)?\s*(?:di|per|quale|nel ruolo di|da)\s+["“]?([^"“”\n]{4,90}?)${FINE}`,
  String.raw`\b(?:qualifica|ruolo|figura(?: professionale)?|mansion[ei]|posizione)\s+(?:di\s+|:\s*)["“]?([^"“”\n]{4,90}?)${FINE}`,
  String.raw`\b(?:assunzione|reclutamento|copertura|selezione|concorso|inserimento)\b[^\n]{0,90}?\b${N}(?:unità (?:di personale )?(?:nel|con|di|–|-)?\s*(?:profilo )?(?:di )?)?["“]?((?:funzionar|istruttor|operator|operai|agent|assistent|infermier|dirigent|tecnic|collaborator|specialist|educator|ingegner|architett|autist|cuoc|avvocat|medic|farmacist|psicolog|bibliotecar|agronom|insegnant|ausiliar|ostetric|fisioterapist|tecnolog|ricercator|geometr|informatic|cantonier|necrofor|vigil|messo|giornalist|ragionier|esecutor|muratore|elettricist|giardinier|marinai)[^"“”\n]{0,80}?)${FINE}`,
  String.raw`\b((?:funzionari[oa]?|istruttor[ei]|operator[ei]|agent[ei] di polizia|assistent[ei]|infermier[eia]|dirigent[ei] (?:medic|veterinari|psicolog|biolog|farmacist|chimic|fisic)[oiae]|tecnologo|ricercatore|collaborator[ei]|specialista|educator[ei]|avvocato|geologo|autista|cuoco)\b[^"“”\n]{0,70}?)${FINE}`,
].map((r) => new RegExp(r, 'i'));
const MINUSCOLE = /^(?:di|a|da|in|con|su|per|tra|e|ed|o|od|del|della|dello|dei|degli|delle|al|alla|allo|ai|agli|alle|nel|nella|nei|negli|nelle|il|la|lo|i|gli|le|un|una)$/i;
const SIGLE = /^(?:eq|e\.q\.|ced|oss|o\.s\.s\.|ict|it|cps|suap|urp|ata|lis|gis|sit|c\.p\.s\.|cter|pnrr|suape|ente|i{1,3}|iv|vi{0,3})$/i;
export function frase(t) {
  // sempre "Funzionario amministrativo", mai "Funzionario Amministrativo" o "FUNZIONARIO": le sigle restano
  const s = t.toLowerCase().replace(/(['’]) /g, '$1').split(' ').map((w) => (SIGLE.test(w) && !MINUSCOLE.test(w) ? w.toUpperCase() : w)).join(' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}
// il ruolo deve cominciare con un mestiere o un profilo: "riferimento", "la durata di 33 mesi" non lo sono
const MESTIERE = /^(?:funzionar|istruttor|operator|operai|agent|assistent|infermier|dirigent|tecnic|collaborator|specialist|educator|ingegner|architett|autist|cuoc|aiuto|avvocat|medic|farmacist|psicolog|bibliotecar|agronom|insegnant|ausiliar|ostetric|fisioterapist|logopedist|dietist|tecnolog|ricercator|geometr|informatic|cantonier|necrofor|vigil|messo|giornalist|ragionier|esecutor|murator|elettricist|giardinier|marinai|animator|conduttor|coordinator|conservator|archivist|restaurator|addett|analist|programmator|energy|project|manutentor|idraulic|falegnam|usciere|portier|custod|centralinist|segretar|comandant|commissari|vice|responsabil|assistente|veterinari|biolog|chimic|fisic|geolog|statistic|economist|interpret|mediator|orientator|formator|docent|artier|parrucchier|barbier|podolog|igienist|ortottist|cps|c\.p\.s|oss\b|terapist|perit|disegnator|guardi|bidell|magazzinier|social|community|digital|data|capo|direttor|elevata professionalit)/i;
const DI_AREA = { funzionari: 'Funzionario', istruttori: 'Istruttore', assistenti: 'Assistente', collaboratori: 'Collaboratore', 'operatori esperti': 'Operatore esperto', operatori: 'Operatore', 'elevate professionalità': 'Elevata professionalità', 'III livello': 'Ricercatore o tecnologo' };
const DA_COMPLETARE = /^(?:tecnic[oi]|amministrativ[oi]|contabil[ei]|informatic[oi]|vigilanza|culturale|sociale)\b(?! (?:di|della|sanitari|ambiental|social|radiolog))/i;
export function ruoloDelBando(titolo, descrizione = '', area = null) {
  for (const t of [accenti(titolo), accenti(String(descrizione).slice(0, 600))]) {
    const u = t.replace(/\s+/g, ' ');
    const med = u.match(/\bdirigent[ei]\s+(medic[oi]|veterinari[oi]|psicolog[oia]+|biolog[oi]|farmacist[ai]|chimic[oi]|fisic[oi]|odontoiatr[ai])\b(?:.{0,120}?\bdisciplina\s*(?:di\s+|:\s*|–\s*|-\s*)?["“]?([^"“”(,;.–-]{4,60}?)(?=\s*(?:["”(,;.–-]|$|\b(?:da|per|presso|a tempo|area|e contestual)\b)))?/i);
    if (med) return frase(`Dirigente ${med[1].toLowerCase().replace(/i$/, 'o').replace(/farmacisto/, 'farmacista').replace(/odontoiatro/, 'odontoiatra')}`) + (med[2] ? ` – ${frase(med[2].trim()).toLowerCase().replace(/ o disciplina (?:equipollente|affine).*$/, '')}` : '');
    for (const re of RUOLO) {
      const m = u.match(re); if (!m) continue;
      if (/\barea (?:dei|degli|delle|di|professionale)?\s*$/i.test(u.slice(0, m.index + m[0].indexOf(m[1])))) continue;
      let r = m[1].replace(/\s+\d+ posti$|(?:\s+(?:di|da|a|per|in|con|e|del|dei|degli))+\s*$/gi, '').replace(/^(?:n\.?\s*\d+\s*|di |del |un[ao]? |"|“|’|')+/i, '').replace(/[\s–:,.-]+$/, '').trim();
      r = r.replace(/_/g, ' ').replace(/ammn?is?trativ/gi, 'amministrativ').replace(/- /g, '-').replace(/^[«»"“”‘’']+/, '').replace(/ (?:a cui|cui|di cui|e l['’]altr\w*|da coprire|area (?:dei|degli|delle)|della citt[àa]|del comune|per il comune)(?: .*)?$/i, '').replace(/^specialista nei rapporti$/i, 'Specialista nei rapporti con i media').replace(/\/-\w+$/, '').replace(/ o disciplina (?:equipollente|affine).*$/i, '').trim();
      if (r.length >= 5 && MESTIERE.test(r) && r.split(' ').length <= 10 && !/^(?:professional|personale|area|ruol|cui|unit|categoria|posto|elevata|lavoro|servizi)\w*\b/i.test(r)) {
        // "funzion.", "amm.vo": parola tagliata, si prova la regola dopo
        if (/\.$/.test(m[1]) || (r.length < 9 && u[m.index + m[0].length] === '.' && /\w/.test(u[m.index + m[0].length + 1] || ' '))) continue;
        if (DA_COMPLETARE.test(r) && DI_AREA[area]) r = `${DI_AREA[area]} ${r.toLowerCase()}`;
        return frase(r);
      }
    }
  }
  const settore = accenti(`${titolo} ${descrizione}`).replace(/\s+/g, ' ').match(/\bsettore (?:professionale )?["“]?((?:amministrativ|tecnic|scientific|contabil|bibliotec|delle bibliotec|informatic)[^"“”,(.;–]{3,60}?)(?=\s*(?:["”,(.;–]|$|\b(?:con|per|a tempo|presso|di cui|da|dell)\b))/i);
  return DI_AREA[area] ? DI_AREA[area] + (settore ? `, settore ${settore[1].toLowerCase().replace(/ (?:di cui|e l['’]altr|selezione).*$/, '').trim()}` : '') : null;
}

const MESI = { gennaio: '01', febbraio: '02', marzo: '03', aprile: '04', maggio: '05', giugno: '06', luglio: '07', agosto: '08', settembre: '09', ottobre: '10', novembre: '11', dicembre: '12' };
export const giornoBando = (t) => { const m = String(t || '').match(/(\d{1,2}) ([a-z]+) (\d{4})/i); const mm = m && MESI[m[2].toLowerCase()]; return mm ? `${m[3]}-${mm}-${m[1].padStart(2, '0')}` : null; };
const cifraCampo = (t) => { const n = Number(String(t || '').replace(/[^\d,]/g, '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; };
const regioneNorm = (t) => String(t || '').toLowerCase().replace(/[^a-zàèéìòù]+/g, ' ').replace(/ (?:sudtirol|südtirol|valle d aoste)$/, '').trim();

const REGIONI = [...new Set(Object.values(PROVINCE).map((p) => p[1]))];
// Il luogo: il comune scritto nel nome dell'ente (o nel titolo) solo se sta nella regione indicata da inPA; altrimenti solo la regione, se è una.
// Le sedi di lavoro scritte nel bando: "sede di Vigevano", "sede di lavoro: Sezione di Bari", "per i Comuni di Bientina e Calcinaia",
// "destinazione funzionale presso la SC Urologia Voghera". Si prendono tutte (22/12, 15:28), mai la città dell'ente.
const FRASE_SEDE = [
  /\bsed[ei]\b(?!\s+(?:di |d['’])?(?:prov[ae]|esam|svolgimento|concors|legal|istituzional|disagiat|competent|colloqui|valutazion|dedicat|d['’ ]esam))/gi,
  /\b(?:presso|per|nei|nel|destin\w*|assegn\w*|assunzion\w*|copertura|posto|posti|territorio|convenzion\w*|ent[ei])\b[^.;|]{0,40}?\bcomun[ei]\s+di\b/gi,
  /\b(?:presso|per) (?:la |il |lo |l['’]|i |le )?(?:residenza|casa di riposo|centro residenziale|rsa|ospedale|presidio|stabilimento|distretto|tenuta|farmacia|scuola|asilo|biblioteca|museo|polo)\b/gi,
  /\bdestinazione funzionale\b/gi, /\bassegnazione (?:alla|presso)\b/gi, /\bC(?:entro|ENTRO) (?:di|DI) (?:ricerca|RICERCA)\b/g, /\b(?:istituto|osservatorio|laboratori\w*)\b(?:[^.;|(]|\b[A-Z]\.){0,90}\((?=[A-ZÀ-Ù])/gi,
];
const NON_SEDE = /(?:\bin|\bcon|\bla data, l['’]orario e la|\bsita? presso la)\s*$/i;
const siglaOk = (x) => Boolean(PROVINCE[x]);
function comuniNella(frase, ok) {
  const v = comuniIn(frase, ok); if (v.length !== 1 || v[0].comune) return v;
  // "Biomateriali-Pozzuoli (NA)": il comune attaccato alla parola prima con un trattino
  const w = comuniIn(frase.replace(/(\p{Ll}{3})-(?=\p{Lu}[\p{L}’' ]+\([A-Z]{2}\))/gu, '$1 – '), ok); return w.some((l) => l.comune) ? w : v;
}
function comuniIn(frase, ok) {
  const trovate = []; const parole = [...frase.matchAll(/[\p{L}’'.-]+|\([A-Z]{2}\)/gu)].map((m) => ({ t: m[0].replace(/[.-]+$/, ''), i: m.index, f: m.index + m[0].length }));
  for (let a = 0; a < parole.length; a++) {
    const prima = parole.slice(Math.max(0, a - 2), a).map((x) => x.t.toLowerCase()).join(' ');
    if (!/^[A-ZÀ-Ù]/.test(parole[a].t) || /\b(?:via|viale|piazza|corso|largo|vicolo|prof|dott|san|lago)(?: di| del| della)?$/.test(prima)) continue;
    let preso = null;
    for (let n = Math.min(6, parole.length - a); n > 0 && !preso; n--) {
      const nome = frase.slice(parole[a].i, parole[a + n - 1].f).replace(/[.-]+$/, '').replace(/\s+/g, ' ');
      if (/[,;()|:]/.test(nome) || (n === 1 && (nome.length < 4 || AMBIGUI.has(nome.toLowerCase())))) continue;
      const sigla = (frase.slice(parole[a + n - 1].f).match(/^[\s,–-]*\(([A-Z]{2})\)/) || [])[1];
      let c = comuneEsatto(nome, siglaOk(sigla) ? sigla : null);
      if (c && siglaOk(sigla) && c.sigla !== sigla) c = null;
      if (c && !ok(c)) c = Object.keys(PROVINCE).map((x) => comuneEsatto(nome, x)).find((x) => ok(x)) || null;
      // "le sedi dell'Arpa Molise": è la regione, non il comune di Molise (24/12)
      if (c?.comune === 'Molise' && !siglaOk(sigla)) c = null;
      if (c) preso = { c, n };
    }
    if (preso) { trovate.push({ ...preso.c, i: parole[a].i, f: parole[a + preso.n - 1].f }); a += preso.n - 1; }
  }
  // "Marciano della Chiana (Arezzo)": tra parentesi dopo un comune c'è la provincia, non un'altra sede
  for (let k = trovate.length - 1; k > 0; k--) if (/^[\s,–-]*\($/.test(frase.slice(trovate[k - 1].f, trovate[k].i)) && capoluogo(trovate[k]) && trovate[k].sigla === trovate[k - 1].sigla) trovate.splice(k, 1);
  // "(NO)" senza un comune davanti: almeno la provincia
  for (const m of frase.matchAll(/\(([A-Z]{2})\)/g)) if (siglaOk(m[1]) && !trovate.some((x) => x.f <= m.index && m.index - x.f <= 3)) { const l = { comune: null, sigla: m[1], regione: PROVINCE[m[1]][1] }; if (ok(l)) trovate.push({ ...l, i: m.index, f: m.index + 4 }); }
  return trovate.sort((x, y) => x.i - y.i);
}
export function sediDelBando(testo, ok, frasi = FRASE_SEDE) {
  const out = new Map(); const t = String(testo).replace(/\s+/g, ' ');
  for (const re of frasi) for (const m of t.matchAll(re)) {
    if (re === FRASE_SEDE[0] && NON_SEDE.test(t.slice(Math.max(0, m.index - 40), m.index)) && !/^\s*(?:di (?:servizio|lavoro)|a\b)/i.test(t.slice(m.index + m[0].length))) continue;
    let f = t.slice(m.index, m.index + m[0].length + (/comuni\s+di$/i.test(m[0]) ? 420 : 170));
    // fine della frase: un punto che non segue un'iniziale ("O.A. Cagliari")
    for (const e of f.matchAll(/[.;|]\s/g)) if (e.index > 3 && !/\b[A-Z]$/.test(f.slice(Math.max(0, e.index - 2), e.index)) ) { f = f.slice(0, e.index); break; }
    f = f.replace(/\b(?:il bando|per informazioni|per ogni|codice|cup\b|nell['’]ambito|finalizzat|per lo svolgimento|per l['’]ammission|per le attivit|di cui\b).*$/i, '');
    // "AFOL Monza Brianza", "ASL Barletta Andria Trani": è il nome della provincia, non il Comune dove si lavora
    f = f.replace(/(?<!comune di )\b(?:monza\s*(?:-|e della|e|della)?\s*brianza|barletta\s*[-,]?\s*andria\s*[-,]?\s*trani|massa\s*[-e]?\s*carrara)\b/gi, ' ');
    for (const l of comuniNella(f, ok)) out.set(`${l.comune || ''}/${l.sigla}`, { comune: l.comune, sigla: l.sigla, regione: l.regione });
  }
  // una provincia sola non serve se c'è già un suo comune
  const v = [...out.values()]; return v.filter((l) => l.comune || !v.some((x) => x.comune && x.sigla === l.sigla));
}
// enti che lavorano su una provincia intera: si può dire la provincia
const PROVINCIALE = /^(?:provincia|città metropolitana|libero consorzio)\b|\bA\.?S\.?L\.?\b|\bASST\b|\bAUSL\b|\bAULSS\b|\bULSS\b|azienda (?:sanitari|socio|unit|usl)|camera di commercio/i;
// { sedi, provincia, regioni, daBando }. sedi: tutte quelle scritte; daBando: la sede di lavoro non è chiara, si dice solo la zona scritta da inPA.
export function luogoDelBando(ente, titolo, area, descrizione = '') {
  const scritte = String(area || '').split(',').map((x) => x.trim()).filter(Boolean);
  const nazionale = !scritte.length || /nazionale/i.test(scritte[0]);
  const stessa = (l) => scritte.some((r) => regioneNorm(l.regione).split(' ')[0] === regioneNorm(r).split(' ')[0]);
  const ok = (l) => Boolean(l?.regione && (nazionale || stessa(l)));
  const regioni = nazionale ? [] : REGIONI.filter((r) => stessa({ regione: r }));
  const con = (sedi) => ({ sedi, provincia: null, regioni: [...new Set(sedi.map((l) => l.regione))], daBando: false });
  const e = accenti(ente).replace(/\s+[–-]\s.*$/, ''); const t = accenti(titolo).replace(/[–-]\s*$/, '');
  const com = e.match(/^comune di (.+)$/i);
  if (com) {
    let suo = null; for (const sigla of [null, ...Object.keys(PROVINCE)]) { const l = comuneEsatto(com[1], sigla); if (!l) break; if (ok(l)) { suo = { comune: l.comune, sigla: l.sigla, regione: l.regione }; break; } }
    // un Comune assume per sé; se il titolo nomina altri Comuni ("da destinare ai Comuni di X e di Y") valgono tutti
    const altri = sediDelBando(t, ok, [FRASE_SEDE[1]]).filter((l) => l.comune);
    if (suo) return con(altri.some((l) => l.comune !== suo.comune) ? [suo, ...altri.filter((l) => l.comune !== suo.comune)] : [suo]);
  }
  const testo = `${t} | ${accenti(String(descrizione).slice(0, 3000))}`;
  // "sede di lavoro" e "sede di servizio" valgono più di ogni altra sede nominata nel testo
  const lavoro = sediDelBando(testo, ok, [/\bsed[ei] di (?:lavoro|servizio)\b/gi]);
  let sedi = lavoro.length ? lavoro : sediDelBando(testo, ok);
  // un'unione o una provincia che nomina un Comune nel titolo assume per quel Comune; un'azienda speciale sta nel Comune scritto con la sigla accanto
  if (!sedi.length) sedi = sediDelBando(t, ok, [/\bcomun[ei]\s+di\b/gi]);
  if (!sedi.length && /\bazienda speciale\b/i.test(e)) sedi = sediDelBando(accenti(String(descrizione).slice(0, 250)), ok, [/\bdi (?=[^.;|()]{3,40}\([A-Z]{2}\))/g]);
  // una casa di riposo sta nel Comune scritto accanto al suo nome: "CASA DI RIPOSO … – VOLPAGO DEL MONTELLO (TV)", "sita in Via S. Zeno, 51 – Cerea (VR)"
  if (!sedi.length && /\b(?:casa di riposo|residenza per anziani|(?:istituto|casa) (?:per )?anziani)\b/i.test(e)) sedi = sediDelBando(accenti(String(descrizione).slice(0, 700)), ok, [/[–-]\s(?=[A-ZÀ-Ù][^.;|(),–]{2,40}\([A-Z]{2}\))/g]);
  if (sedi.length) return con(sedi);
  if (nazionale) return { sedi: [], provincia: null, regioni: [], daBando: true };
  const zona = { sedi: [], provincia: null, regioni, daBando: true };
  if (regioni.length !== 1) return regioni.length ? zona : null;
  const prov = e.match(/^(?:provincia|città metropolitana|libero consorzio comunale)(?: di| dell[a'’]| del)?\s+(.+)$/i);
  // concorso unico per più aziende della regione: nemmeno la provincia è certa
  const piuEnti = /\bunico regionale\b|\bunificat|\baggregat|\bcongiunt|\baziende (?:del|sanitarie|della)|(?:azienda|asl|asst|asp)\b[^.]{0,120}\be? ?per (?:l['’]|la )(?:azienda|asl|asst|asp)\b/i.test(testo);
  // "Camera di Commercio di Catanzaro, Crotone e Vibo Valentia": tre province, non la prima (terzo controllo, 23/12)
  const nominate = Object.values(PROVINCE).filter(([n]) => new RegExp(`(?<![\\p{L}])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'iu').test(e)).length;
  const l = PROVINCIALE.test(e) && !piuEnti && nominate < 2 ? (prov && comuneEsatto(prov[1].replace(/\s+capitale$/i, ''))) || trovaLuogo(prov ? prov[1] : e) : null;
  return ok(l) ? { ...zona, provincia: l.sigla } : zona;
}

// "Universita' degli Studi", "COMUNE DI MILANO", "Citta'", "Comune di X – Servizio risorse umane" → nome leggibile dell'ente
const PICCOLE = /^(?:di|a|da|in|con|su|per|tra|e|ed|o|del|dello|della|dei|degli|delle|al|alla|allo|ai|agli|alle|nel|nella|sul|sulla)$/i;
const SIGLE_ENTE = /^\(?(?:cnr|inaf|infn|ingv|ogs|inapp|crea|ats|asst|asl|ausl|aulss|ulss|asp|apsp|ipab|i\.p\.a\.b\.?|irccs|inps|inail|istat|aci|arpa|arpae|arpal|aou|aoor|ersu|a\.di\.s\.u\.r\.c\.|erdis|estar|a\.s\.c\.|asc|i{1,3}|iv|vi{0,3})\)?$/i;
export function nomeEnte(t) {
  let s = String(t || '').replace(/[‘’`´]/g, "'").replace(/_/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/((?:universit|citt|comunit|autorit|societ|unit|qualit|libert)a)'/gi, (_, w) => w.slice(0, -1) + (w.endsWith('A') ? 'À' : 'à'))
    .replace(/\b(dell|nell|sull|all|d|l)\s*'\s*/gi, "$1'");
  s = s.replace(/^((?:comune|provincia) d[^–]*?) [–-] .*$/i, '$1');
  const lettere = s.replace(/[^\p{L}]/gu, ''); const urla = lettere.replace(/[^\p{Lu}]/gu, '').length > lettere.length * 0.7;
  const cap = (w) => w.replace(/^([("'\[]*)(\p{L})/u, (_, p, c) => p + c.toUpperCase()).replace(/([.-])(\p{L})/gu, (_, p, c) => p + c.toUpperCase()).replace(/^(D|L|Dell|Nell|Sull|All|Sant)'(\p{L})/u, (_, p, c) => `${p}'${c.toUpperCase()}`);
  const parole = s.split(' ');
  s = parole.map((w, i) => {
    if (/^i$/i.test(w) && i && i < parole.length - 1) return 'i';
    if (SIGLE_ENTE.test(w) && (urla || w === w.toUpperCase())) return w.toUpperCase();
    if (PICCOLE.test(w) && i) return w.toLowerCase();
    const x = urla ? cap(w.toLowerCase()) : w;
    return i ? x.replace(/^(Dell|Nell|Sull|All|D|L)'(?=\p{Lu})/u, (m) => m.toLowerCase()) : x;
  }).join(' ');
  return (s.charAt(0).toUpperCase() + s.slice(1)).replace(/(^| )'([^']+)'(?= |$)/g, '$1$2').replace(/'/g, '’');
}

// Part-time: { partTime, quota }. La cifra della tabella è per 36 ore: per un part-time si riduce alle ore scritte,
// altrimenti il "minimo" sarebbe più alto della paga vera. Senza ore scritte la quota è null e dalla tabella non esce nessuna cifra.
export function orarioDelBando(titolo, descrizione = '') {
  // anche "PART – TIME", "part -time" e "PART- TIME": lette male, davano la paga del tempo pieno (Arpa Molise e Belpasso, 24/12)
  const PT = /\bpart\s*[–—-]?\s*time\b|\bparzial[ei]\b/i; const PIENO = /\b(?:tempo )?pieno\b|\bfull[ -]?time\b|\b36 ore\b/i;
  const t = accenti(titolo); const d = accenti(String(descrizione).slice(0, 1500));
  const dove = PT.test(t) ? t : PIENO.test(t) ? '' : PT.test(d) ? d : '';
  if (!dove) return { partTime: false, quota: 1 };
  // posti pieni e parziali nello stesso bando, o "pieno/parziale": non sappiamo quale tocca
  if (PIENO.test(dove)) return { partTime: false, quota: null };
  const quote = [...dove.matchAll(/(\d{1,2})(?:[.,](\d{1,2}))?\s*(?:h\b|ore\b)|(\d{2})(?:[.,](\d{1,2}))?\s*%/gi)].map((m) => (m[1] ? Number(`${m[1]}.${m[2] || 0}`) / 36 : Number(`${m[3]}.${m[4] || 0}`) / 100)).filter((q) => q >= 0.2 && q < 1);
  const unica = [...new Set(quote.map((q) => q.toFixed(2)))];
  return { partTime: true, quota: unica.length && Math.max(...quote) - Math.min(...quote) < 0.02 ? Math.min(...quote) : null };
}

// Tempo determinato o indeterminato: dal titolo, se no dalle prime righe. Tutti e due nello stesso bando → non lo diciamo.
export function contrattoDelBando(titolo, descrizione = '') {
  for (const x of [titolo, String(descrizione).slice(0, 700)]) {
    const t = accenti(x).replace(/(?:trasform\w+|in attesa)[^.]{0,60}indeterminato/gi, ' ').replace(/(?:stabilizzazione|precari\w*)[^.]{0,30}personale a tempo determinato/gi, ' ');
    const ind = /\bindet(?:erm(?:inato|\b)|\b)|\bt\.?\s?i\.(?=\s|$)/i.test(t);
    const det = /\bdeterminato\b|\btempo det\.|\bcontratto a termine\b|\bformazione e lavoro\b|\bart(?:\.|icolo)?\s*(?:110|90)\b/i.test(t);
    if (ind && det) return null;
    if (ind || det) return ind ? 'Indeterminato' : 'Determinato';
  }
  return null;
}

// Settore dei ruoli pubblici: i nomi dei profili ("istruttore", "collaboratore", "operatore esperto") sono dei contratti, non dei mestieri
const SETTORI_PA = [
  ['Sanità e assistenza', /medic[oi]|infermier|ostetric|fisioterap|logoped|sanitari|socio|assistent[ei] social|psicolog|educator|farmacist|radiolog|laboratorio biomedico|riabilitazione|veterinari|dietist|asilo nido|pedagogic|\bCPS\b/i],
  ['Tech e IT', /informatic|programmator|\bCED\b|digital|sistemi|\bICT\b|\bdati\b|software/i],
  ['HR, legale e uffici', /avvocat|legal|risorse umane|personale|segreteria|messi|\bmesso\b|archivist|bibliotec|demografic|protocollo/i],
  ['Marketing e design', /comunicazione|giornalist|social media|ufficio stampa|promozione|turis/i],
  ['Logistica e magazzino', /autist|conducent|conduttor|scuolabus|magazzin/i],
  ['Ristorazione e turismo', /cuoc|cucina|mensa/i],
  ['Finanza e amministrazione', /amministrativ|amministrazione|contabil|ragionier|economic|finanziari|tribut|gestionale/i],
  ['Ingegneria e R&D', /ingegner|architett|ricercator|tecnolog|enti di ricerca|\bCTER\b|scientific|geolog|agronom|chimic|biolog|fisic|energy/i],
  ['Tecnici ed edilizia', /tecnic|geometr|cantonier|manutent|elettricist|idraulic|murator|giardinier|ambiental|stradal/i],
  ['Produzione e operai', /operai|fabbro|falegnam|macchine operatrici/i],
];
export function settoreDelBando(ruolo) {
  if (/polizia|vigilanza|vigile/i.test(ruolo)) return 'Altro';
  for (const [nome, re] of SETTORI_PA) if (re.test(ruolo)) return nome;
  return /^(?:funzionari|istruttor|operator|collaborator|specialist|assistent)/i.test(ruolo) ? 'Altro' : trovaSettore(ruolo);
}

// Ora di chiusura, quando non è fine giornata ("16 Gennaio 2027 12:00")
export const oraBando = (t) => { const m = String(t || '').match(/(\d{1,2}):(\d{2})/); return m && !((m[1] === '23' && m[2] >= '30') || (m[1] === '00' && m[2] === '00')) ? `${m[1].padStart(2, '0')}:${m[2]}` : null; };
// "01 Gennaio 2027 00:00" è la mezzanotte fra il 31 dicembre e il 1° gennaio: l'ultimo giorno utile è il 31 (Varazze, terzo controllo, 23/12)
export function ultimoGiorno(t) {
  const g = giornoBando(t); if (!g || !/\b0?0:00\b/.test(String(t))) return g;
  return new Date(Date.parse(`${g}T12:00:00Z`) - 86400000).toISOString().slice(0, 10);
}
export { concorsoScaduto, adessoRoma } from './scadenza-concorsi.js';

// "il trattamento economico a tempo pieno è di € 21.945,59 annui lordi": vale come cifra dell'ente solo se è lo stipendio base di quell'area,
// altrimenti può essere un massimo o comprendere voci accessorie
function cifraNelTesto(t, quota, a) {
  for (const m of String(t).matchAll(/(?:trattamento economico|stipendio|retribu\w+)[^€]{0,120}?€\s*(\d{2}\.\d{3})(?:,\d{2})?/gi)) { const n = Number(m[1].replace('.', '')); if (voceDiTabella(n, quota, a)) return n; }
  return null;
}

// Il campo "Corrispettivo" è una paga annua da dipendente, o il compenso di un incarico? (22/12, 17:00)
// Con la tabella: la cifra sta vicino allo stipendio base di quell'area (nei bandi veri da 0,92, senza tredicesima, a 1,04).
// Senza tabella: serve un contratto da dipendente scritto nel bando, di almeno un anno (più breve potrebbe essere il totale del periodo).
const COMPENSO = /\blavoro autonomo\b|\bpartita iva\b|\bco\.?\s?co\.?\s?co\b|\bcollaborazion[ei] (?:coordinat|occasional|autonom|professional)|\blibero[- ]professional|\bprestazion[ei] (?:d['’ ]opera|occasional)|\bcompenso (?:complessiv|total|onnicomprensiv|orari|forfet|massim|lord)|\bonnicomprensiv|(?:€|\beuro)\s*[\d.,]+\s*(?:lordi |lorde |netti )?(?:\/\s*h\b|\/\s*or[ae]\b|(?:per ogni|all['’]|l['’])\s*ora\b|orari\b)|\bcorrispettivo (?:complessiv|total|orari)/i;
const MESI_LETTERE = { un: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, undici: 11 };
export function pagaDaDipendente(cifra, testo, base = null) {
  if (COMPENSO.test(testo)) return false;
  if (base) return cifra >= base * 0.9 && cifra <= base * 1.6;
  if (!contrattoDelBando('', testo)) return false;
  const brevi = [...String(testo).matchAll(/\b(\d{1,2}|un|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici)\s*(?:\([^)]{1,12}\)\s*)?mes[ei]\b/gi)].map((m) => Number(m[1]) || MESI_LETTERE[m[1].toLowerCase()]);
  return !(contrattoDelBando('', testo) === 'Determinato' && brevi.length && Math.max(...brevi) < 12);
}

// Sulla scheda si mostra solo quello che il bando scrive (23/12, 19:21): la sigla della provincia compare solo se è scritta accanto al comune.
// Provincia e regione ricavate da noi restano nei campi che servono ai filtri
const perRegex = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function sediScritte(sedi, testo) {
  const t = accenti(testo).replace(/[’`´]/g, "'");
  return sedi.filter((l) => l.comune).map((l) => { const n = perRegex(accenti(l.comune).replace(/’/g, "'")).replace(/\s+/g, '\\s+');
    return new RegExp(`(?<![\\p{L}])${n}\\s*[,–-]?\\s*\\(\\s*${l.sigla}\\s*\\)`, 'iu').test(t) ? `${l.comune} (${l.sigla})` : l.comune; });
}
// "2 posti, di cui n. 1 posto riservato alle categorie protette": il concorso è aperto a tutti, l'etichetta direbbe il contrario (Varazze, 23/12)
export const riservaParziale = (t) => /\bdi cui\b[^;]{0,40}\briservat|\bcon riserva\b/i.test(String(t || '')) && !/\b(?:esclusivamente|interamente)\b/i.test(String(t || ''));
// La durata come la dice il bando: un contratto di formazione e lavoro o un incarico art. 110 sono a termine per legge, ma se "determinato" non è scritto non lo scriviamo
export function tempoScritto(contratto, testo) {
  if (/\bformazione e lavoro\b|\bC\.?F\.?L\b/i.test(testo) && !/trasformazion\w+ d\w+ contratt/i.test(testo)) return 'contratto di formazione e lavoro';
  if (contratto === 'Indeterminato') return /\bindet(?:er|\b)|\bt(?:empo)?\.?\s*ind\b/i.test(testo) ? 'tempo indeterminato' : null;
  if (contratto === 'Determinato') return /\bdet(?:erm|\b)|\bt(?:empo)?\.?\s*det\b/i.test(testo) ? 'tempo determinato' : null;
  return null;
}
// Dalla pagina di inPA all'annuncio. null con il motivo se manca uno dei dati che promettiamo: cifra, luogo, ente, scadenza futura.
export function annuncioDaBando(b, oggi) {
  b = { ...b, titolo: String(b.titolo || '').replace(/_/g, ' ') }; // "FUNZIONARIO_TECNICO_PER_IL_COMUNE_DI_CASALMAIOCCO"
  const c = b.campi || {}; const no = (motivo) => ({ annuncio: null, motivo });
  if (c.Stato !== 'Aperto') return no('chiuso');
  const scade = ultimoGiorno(c['Data chiusura candidature']); const ora = oraBando(c['Data chiusura candidature']);
  if (!scade || scade < oggi) return no('scaduto o senza scadenza');
  const tipo = tipoBando(b.titolo, b.descrizione); if (tipo !== 'concorso') return no(tipo);
  const ente = String(c['Ente di riferimento'] || '').trim(); if (!ente) return no('ente');
  const tutto = accenti(`${b.titolo}\n${b.descrizione}`);
  const orario = orarioDelBando(b.titolo, b.descrizione);
  const k = contrattoDellEnte(ente, tutto, c['Area geografica']); const a = k && areaDelBando(k, b.titolo, b.descrizione);
  const certo = a && contrattoCerto(k, ente, tutto);
  const piena = certo ? pagaDaTabella(a.contratto, a.area, oggi) : null;
  // part-time: dalla tabella solo in proporzione alle ore, mai la cifra del tempo pieno
  const t = piena && orario.quota ? { ...piena, min: Math.floor(piena.min * orario.quota) } : null;
  const min = cifraCampo(c['Corrispettivo minimo annuo']); const max = cifraCampo(c['Corrispettivo massimo annuo']);
  // sotto i 12.000 € (gettoni, compensi) o sopra i 200.000 il campo non è uno stipendio; un part-time può stare sotto
  const scritta = !min && certo && cifraNelTesto(tutto, orario.quota || 1, a);
  let daBando = scritta ? { da: scritta, a: null } : min && min >= (orario.partTime ? 6000 : 12000) && min <= 200000 ? { da: Math.floor(min), a: max && max >= min && max <= 200000 ? Math.floor(max) : null } : null;
  // l'ente scrive meno dello stipendio base, o il compenso di un incarico: con la tabella mostreremmo più della paga vera, quindi l'annuncio non esce.
  // Una paga mensile (1.900 €) coerente con la tabella va bene; una cifra troppo alta si ignora e resta il minimo di tabella
  if (min && !pagaDaDipendente(min, tutto, t?.min)) {
    const mensile = t && [12, 13].some((m) => pagaDaDipendente(min * m, tutto, t.min)); const alta = t && min > t.min && !COMPENSO.test(tutto);
    if (!mensile && !alta) return no('corrispettivo incerto');
    daBando = null;
  }
  // posto part-time con la cifra del tempo pieno scritta nel bando: sarebbe più alta della paga vera
  if (daBando && orario.partTime && (!piena || daBando.da > piena.min * (orario.quota ?? 0) * 1.1)) daBando = null;
  // l'ente scrive spesso lo stipendio base, in "minimo" e in "massimo": è un minimo, e a volte senza la tredicesima
  const base = daBando && voceDiTabella(daBando.da, orario.quota || 1);
  if (daBando && base && (daBando.a === daBando.da || daBando.a === null)) daBando.a = null;
  if (!daBando && !t) return no(piena && !orario.quota ? 'part-time senza ore' : a && !certo ? 'contratto non certo' : 'senza cifra');
  const ruolo = ruoloDelBando(b.titolo, b.descrizione, a?.area)?.replace(/^(Funzionario|Istruttore|Collaboratore|Assistente|Operatore) (tecnic|amministrativ|informatic)i\b/, '$1 $2o').replace(/^Funzionari (?=amministrativo|tecnico|informatico|contabile\b)/, 'Funzionario '); if (!ruolo) return no('ruolo');
  const l = luogoDelBando(ente, b.titolo, c['Area geografica'], b.descrizione); if (!l) return no('luogo');
  // si mostra sempre la data scritta, anche lontana (31/12/2040); solo un anno impossibile (2926) diventa "scadenza da bando" (22/12, 15:54).
  // Nelle graduatorie aperte per anni il numero dei posti è indicativo e non si mostra
  const anni = Number(scade.slice(0, 4)) - Number(oggi.slice(0, 4)); const impossibile = anni > 30;
  return { motivo: null, annuncio: {
    titolo: /\bper i profili(?: professionali)? di\b/i.test(b.titolo) ? `${ruolo} e altri profili` : ruolo, azienda: /^comune di /i.test(ente) && l.sedi[0]?.comune ? `Comune di ${l.sedi[0].comune.replace(/'/g, '’')}` : nomeEnte(ente),
    citta: l.sedi.length === 1 ? l.sedi[0].comune : null, provincia: l.sedi.length === 1 ? l.sedi[0].sigla : l.provincia, regione: l.regioni.length === 1 ? l.regioni[0] : null,
    ...(l.sedi.length > 1 ? { sedi: l.sedi } : {}), ...(l.regioni.length > 1 ? { regioni: l.regioni } : {}), ...(l.daBando ? { sedeDaBando: true } : {}), area: settoreDelBando(ruolo), contratto: contrattoDelBando(b.titolo, b.descrizione), partTime: orario.partTime,
    ral: { ...(daBando || { da: t.min, a: null }), periodo: 'anno', tipo: 'lordo' },
    pubblico: { titoloBando: String(b.titolo).replace(/\s+/g, ' ').trim(), tempo: tempoScritto(contrattoDelBando(b.titolo, b.descrizione), tutto), sedi: sediScritte(l.sedi, `${ente} | ${b.titolo} | ${b.descrizione}`), areaInpa: String(c['Area geografica'] || '').replace(/\s+/g, ' ').trim() || null, chiusura: impossibile ? null : String(c['Data chiusura candidature']).replace(/\s+/g, ' ').trim(),
      cifra: daBando ? 'bando' : 'tabella', ...(daBando && base === 'senza tredicesima' ? { senzaTredicesima: true } : {}), contratto: certo ? piena?.contratto || null : null, area: certo ? a.area : null,
      scade: impossibile ? null : scade, ora: impossibile ? null : ora, posti: anni > 5 ? null : Number(c['Numero di posti']) || null },
    protette: categorieProtette(b.titolo, '') && !riservaParziale(b.titolo), pubblicato: giornoBando(c['Data apertura candidature']), url: b.url, fonte: 'inpa' } };
}
