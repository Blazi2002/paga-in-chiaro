// Bandi della pubblica amministrazione: lettura della pagina di inPA (studio del 22/12, niente è acceso)
import { htmlInTesto, categorieProtette } from './extract.js';
import { comuneEsatto, trovaLuogo } from './geo.js';
import { PROVINCE } from './geo-dati.js';
import { pagaDaTabella } from './contratti-pubblici.js';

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
  if (contratto === 'sanita' && /elevata qualificazione/i.test(titolo)) v = ['elevata qualificazione'];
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
  const urla = (t.match(/[A-ZÀÈÉÌÒÙ]/g) || []).length > (t.match(/[a-zàèéìòù]/g) || []).length;
  const s = urla ? t.toLowerCase().split(' ').map((w) => (SIGLE.test(w) && !MINUSCOLE.test(w) ? w.toUpperCase() : w)).join(' ') : t;
  return s.charAt(0).toUpperCase() + s.slice(1);
}
const DI_AREA = { funzionari: 'Funzionario', istruttori: 'Istruttore', assistenti: 'Assistente', collaboratori: 'Collaboratore', 'operatori esperti': 'Operatore esperto', operatori: 'Operatore', 'elevate professionalità': 'Elevata professionalità', 'III livello': 'Ricercatore o tecnologo' };
const DA_COMPLETARE = /^(?:tecnic[oi]|amministrativ[oi]|contabil[ei]|informatic[oi]|vigilanza|culturale|sociale)\b(?! (?:di|della|sanitari|ambiental|social|radiolog))/i;
export function ruoloDelBando(titolo, descrizione = '', area = null) {
  for (const t of [accenti(titolo), accenti(String(descrizione).slice(0, 600))]) {
    const u = t.replace(/\s+/g, ' ');
    const med = u.match(/\bdirigent[ei]\s+(medic[oi]|veterinari[oi]|psicolog[oia]+|biolog[oi]|farmacist[ai]|chimic[oi]|fisic[oi]|odontoiatr[ai])\b(?:.{0,120}?\bdisciplina\s*(?:di\s+|:\s*|–\s*|-\s*)?["“]?([^"“”(,;.–-]{4,60}?)(?=\s*(?:["”(,;.–-]|$|\b(?:da|per|presso|a tempo|area|e contestual)\b)))?/i);
    if (med) return frase(`Dirigente ${med[1].toLowerCase().replace(/i$/, 'o').replace(/farmacisto/, 'farmacista').replace(/odontoiatro/, 'odontoiatra')}`) + (med[2] ? ` – ${frase(med[2].trim()).toLowerCase()}` : '');
    for (const re of RUOLO) {
      const m = u.match(re); if (!m) continue;
      if (/\barea (?:dei|degli|delle|di|professionale)?\s*$/i.test(u.slice(0, m.index + m[0].indexOf(m[1])))) continue;
      let r = m[1].replace(/\s+\d+ posti$|(?:\s+(?:di|da|a|per|in|con|e|del|dei|degli))+\s*$/gi, '').replace(/^(?:n\.?\s*\d+\s*|di |del |un[ao]? |"|“|’|')+/i, '').replace(/[\s–:,.-]+$/, '').trim();
      if (r.length >= 5 && r.split(' ').length <= 10 && !/^(?:professional|personale|area|ruol|cui|unit|categoria|posto|elevata|lavoro|servizi)\w*\b/i.test(r)) {
        // "funzion.", "amm.vo": parola tagliata, si prova la regola dopo
        if (/\.$/.test(m[1]) || (r.length < 9 && u[m.index + m[0].length] === '.' && /\w/.test(u[m.index + m[0].length + 1] || ' '))) continue;
        if (DA_COMPLETARE.test(r) && DI_AREA[area]) r = `${DI_AREA[area]} ${r.toLowerCase()}`;
        return frase(r);
      }
    }
  }
  const settore = accenti(`${titolo} ${descrizione}`).replace(/\s+/g, ' ').match(/\bsettore (?:professionale )?["“]?((?:amministrativ|tecnic|scientific|contabil|bibliotec|delle bibliotec|informatic)[^"“”,(.;–]{3,60}?)(?=\s*(?:["”,(.;–]|$|\b(?:con|per|a tempo|presso|di cui|da|dell)\b))/i);
  return DI_AREA[area] ? DI_AREA[area] + (settore ? `, settore ${settore[1].toLowerCase().trim()}` : '') : null;
}

const MESI = { gennaio: '01', febbraio: '02', marzo: '03', aprile: '04', maggio: '05', giugno: '06', luglio: '07', agosto: '08', settembre: '09', ottobre: '10', novembre: '11', dicembre: '12' };
export const giornoBando = (t) => { const m = String(t || '').match(/(\d{1,2}) ([a-z]+) (\d{4})/i); const mm = m && MESI[m[2].toLowerCase()]; return mm ? `${m[3]}-${mm}-${m[1].padStart(2, '0')}` : null; };
const cifraCampo = (t) => { const n = Number(String(t || '').replace(/[^\d,]/g, '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; };
const regioneNorm = (t) => String(t || '').toLowerCase().replace(/[^a-zàèéìòù]+/g, ' ').replace(/ (?:sudtirol|südtirol|valle d aoste)$/, '').trim();

const REGIONI = [...new Set(Object.values(PROVINCE).map((p) => p[1]))];
// Il luogo: il comune scritto nel nome dell'ente (o nel titolo) solo se sta nella regione indicata da inPA; altrimenti solo la regione, se è una.
export function luogoDelBando(ente, titolo, area) {
  const regioni = String(area || '').split(',').map((x) => x.trim()).filter(Boolean);
  const ok = (l) => l?.regione && regioni.some((r) => regioneNorm(l.regione).split(' ')[0] === regioneNorm(r).split(' ')[0]);
  const e = accenti(ente).replace(/\s+[–-]\s.*$/, '');
  const nazionale = regioni.length !== 1 || /nazionale/i.test(regioni[0]);
  const com = e.match(/^comune di (.+)$/i);
  // inPA scrive "Nazionale" anche per il bando di un Comune: il nome dell'ente basta se quel Comune esiste
  if (com && nazionale) { const l = comuneEsatto(com[1]); if (l) return l; } const prov = e.match(/^(?:provincia|città metropolitana)(?: di| dell[a'’]| del)?\s+(.+)$/i);
  if (com) { for (const sigla of [null, ...Object.keys(PROVINCE)]) { const l = comuneEsatto(com[1], sigla); if (ok(l)) return l; if (!l) break; } }
  if (prov) { const l = comuneEsatto(prov[1]); if (ok(l)) return l; }
  if (!/\bregione\b|regionale|nazional|\bCNR\b|CREA|\bunione\b|comunità montana|consorzio/i.test(e)) { const l = trovaLuogo(e.replace(/\b(?:aldo moro|carlo bo|san martino|san matteo|santa maria|sant'andrea)\b/gi, ' ')); if (ok(l) && l.comune) return l; }
  return nazionale ? null : { comune: null, sigla: null, regione: REGIONI.find((r) => regioneNorm(r).split(' ')[0] === regioneNorm(regioni[0]).split(' ')[0]) || null };
}

// Dalla pagina di inPA all'annuncio. null con il motivo se manca uno dei dati che promettiamo: cifra, luogo, ente, scadenza futura.
export function annuncioDaBando(b, oggi) {
  const c = b.campi || {}; const no = (motivo) => ({ annuncio: null, motivo });
  if (c.Stato !== 'Aperto') return no('chiuso');
  const scade = giornoBando(c['Data chiusura candidature']); if (!scade || scade < oggi) return no('scaduto o senza scadenza');
  const tipo = tipoBando(b.titolo, b.descrizione); if (tipo !== 'concorso') return no(tipo);
  const ente = String(c['Ente di riferimento'] || '').trim(); if (!ente) return no('ente');
  const tutto = accenti(`${b.titolo}\n${b.descrizione}`);
  const k = contrattoDellEnte(ente, tutto, c['Area geografica']); const a = k && areaDelBando(k, b.titolo, b.descrizione); const t = a && pagaDaTabella(a.contratto, a.area, oggi);
  const min = cifraCampo(c['Corrispettivo minimo annuo']); const max = cifraCampo(c['Corrispettivo massimo annuo']);
  // sotto i 12.000 € (gettoni, compensi) o sopra i 200.000 il campo non è uno stipendio
  const daBando = min && min >= 12000 && min <= 200000 ? { da: Math.floor(min), a: max && max > min && max <= 200000 ? Math.floor(max) : null } : null;
  if (!daBando && !t) return no('senza cifra');
  const ruolo = ruoloDelBando(b.titolo, b.descrizione, a?.area); if (!ruolo) return no('ruolo');
  const l = luogoDelBando(ente, b.titolo, c['Area geografica']); if (!l) return no('luogo');
  const partTime = /\bpart[ -]?time\b|\btempo parziale\b|\bparziale\b/i.test(b.titolo) && !/\btempo pieno (?:e|o|\/) ?(?:a tempo )?parziale\b|pieno\/parziale/i.test(b.titolo);
  const det = /\btempo (?:pieno e |parziale e |pieno ed |parziale ed )?determinato\b|\bcontratto (?:a termine|di formazione)|\bdeterminato\b|\bart(?:\.|icolo)?\s*110\b/i.test(b.titolo); const ind = /\bindet(?:erminato|\.)/i.test(b.titolo);
  return { motivo: null, annuncio: {
    titolo: ruolo, azienda: frase(ente), citta: l.comune, provincia: l.sigla, regione: l.regione, contratto: ind ? 'Indeterminato' : det ? 'Determinato' : null, partTime,
    ral: { ...(daBando || { da: t.min, a: null }), periodo: 'anno', tipo: 'lordo', tempoPieno: partTime && !daBando },
    pubblico: { cifra: daBando ? 'dal bando' : 'dalla tabella del contratto pubblico', contratto: t?.contratto || null, area: a?.area || null,
      // graduatorie sempre aperte (31/12/2040) o anni sbagliati (2926): non è una scadenza da mostrare
      scade: Number(scade.slice(0, 4)) - Number(oggi.slice(0, 4)) > 1 ? null : scade, posti: Number(c['Numero di posti']) || null },
    protette: categorieProtette(b.titolo, ''), pubblicato: giornoBando(c['Data apertura candidature']), url: b.url, fonte: 'inpa' } };
}
