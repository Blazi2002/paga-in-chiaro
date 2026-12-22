// Bandi della pubblica amministrazione: lettura della pagina di inPA (studio del 22/12, niente è acceso)
import { htmlInTesto } from './extract.js';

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
  ['mobilita', /\bmobilit[àa]'?(?! (?:sostenibile|urbana|elettrica|manager))|\bart(?:\.|icolo)?\s*30\b[^.]{0,60}\b165|\bcomando\b|\bassegnazione temporanea\b|\bdistacco\b/i],
  ['scuola', /\binterpell[oi]\b|\bgraduatori[ae] (?:provincial|permanent|d['’ ]istituto|di circolo|ad esaurimento|24 mesi)|\bpersonale ATA\b|\b24 mesi\b|\bGPS\b|\bmessa a disposizione\b|\bsupplen[zt]|\bclass[ei] di concorso\b|\bconcorso (?:ordinario |straordinario )?(?:secondaria|infanzia|primaria|PNRR)|\bcommission[ei] (?:di concorso|esaminatric|giudicatric)|\bdocent[ei] (?:di (?:prima|seconda) fascia|a tempo)|\bAFAM\s?\d{2,3}|\bpersonale docente\b|\bcontratti d.insegnamento/i],
  ['militari', /\baccademia\b|\ballievi\b|\bmarescialli\b|\bVFI\b|\bVFP\b|\bvolontari in ferma\b|\bcorpo sanitario militare\b/i],
  ['interno', /\bprogression[ei]\b|\briservat[oa] (?:al|ai)\b[^.]{0,40}\b(?:personale (?:interno|dipendente|di ruolo)|dipendenti)|\bselezione interna\b|\bstabilizzazion[ei]\b/i],
  ['idonei', /\b(?:utilizzo|scorrimento|acquisizione)\b[^.]{0,60}\bgraduatori[ae]\b|\bmanifestazion[ei] di interesse\b[^.]{0,120}\bidone[io]\b|\bidone[io]\b[^.]{0,60}\bgraduatori[ae]\b[^.]{0,40}\baltri enti\b/i],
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
const SANITA_UNIVERSITARIA = /azienda (?:sanitaria|ospedalier[ao]|socio)[^,]{0,30}universitari|salute|governo della sanità|\bazienda zero\b/i;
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
  for (const [k, re] of ENTI) if (re.test(ente)) return k;
  return null;
}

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
  if (contratto === 'locali' && v.length > 1 && v.includes('operatori')) v = v.filter((k) => k !== 'operatori');
  return v.length === 1 ? { contratto, area: v[0] } : null;
}
