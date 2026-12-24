// Settori in cui dividiamo gli annunci. Si decide dal titolo; se il titolo non basta, dall'inizio del testo.
// L'ordine conta: vince la prima regola che corrisponde (le più specifiche prima).
import { forzaUffici } from './uffici.js';

export const SETTORI = [
  // Bolton, 23/12: contabilità dei costi informatici e investimenti sugli impianti
  ['Finanza e amministrazione', /\bIT accounting\b|\bgeneral ledger\b/i],
  ['Ingegneria e R&D', /\bproduction development (?:specialist|engineer|manager)\b/i],
  // Regole precise prima di tutto (verifica indipendente del 19/12: 1 annuncio su 5 era nel settore sbagliato,
  // soprattutto ruoli d'ufficio finiti in Negozi per la parola "Retail" e titoli in francese o spagnolo).
  // controllo dei settori del 20/12 (100 annunci nuovi): altri titoli d'ufficio e tecnici finiti nel posto sbagliato
  ['Tecnici ed edilizia', /customer service (?:technician|engineer)|field service|site operations/i],
  ['Tech e IT', /\bsystem analyst|application (?:maintenance|specialist)|\boss architect|\bmoc\b|\bsql server/i],
  ['HR e paghe', /costo del lavoro/i],
  // controllo a mano delle fonti nuove, giro del 22/12: capoturno di produzione letto come turno in un ristorante (Bauli),
  // "Security Assurance" come revisione contabile (Enel), stesso ruolo di banca in due settori (Banco BPM), sicurezza fisica (Amazon)
  ['Produzione e operai', /capo ?turno (?:di )?produzione|(?:production|produzione) shift (?:leader|manager)/i],
  ['Tech e IT', /ethical hack|cyber ?security analyst/i],
  // controllo alla cieca di Deloitte (23/12): progetti digitali per i programmi del cliente, e sviluppo di applicazioni per laureati STEM
  ['Consulenza e progetti', /^experienced\b.*\bcorporate governance\b/i],
  ['Tech e IT', /\bjunior stem\b/i],
  ['Ingegneria e R&D', /quality audit/i], // revisione della qualità in produzione, non contabile (Chiesi, 22/12)
  ['Finanza e amministrazione', /consulente clientela|\besg steering\b/i],
  ['Pulizie e servizi', /physical\)? security|(?<!cyber )data center security/i],
  // controllo settimanale del 21/12 (100 annunci nuovi): titoli trascinati altrove da una parola sola
  // ("PLC", "Lavorazioni", "Control Room", "Production", "Shift Manager" letto come negozio)
  ['Tecnici ed edilizia', /\bmanutentor[ei]|diagnostica e monitoraggio impianti/i],
  ['Tech e IT', /\bit service\b|\bsoc (?:analyst|specialist|engineer|l[1-3])\b|security operations? cent|forward deployed/i],
  ['Sanità e assistenza', /tecnic[oa] (?:di )?laboratorio (?:di )?analisi/i],
  ['Logistica e magazzino', /\barea\/shift manager|production planning|\bportual[ei]\b|stock manager|\bacheteu(?:r|se)\b/i],
  ['Ristorazione e turismo', /^\s*(?:trainee |junior )?shift (?:manager|leader)\b/i],
  ['Ingegneria e R&D', /\btest driver\b/i],
  // "Mixed Signal IC Layout Designer" disegna circuiti, non grafica (Cirrus Logic, cancello del 22/12)
  ['Ingegneria e R&D', /\b(?:ic|asic|pcb|vlsi|rtl|analog(?:ue)?|mixed[- ]signal)\b[^|]*\b(?:layout|design(?:er)?)\b/i],
  ['Marketing e design', /graphic design/i],
  ['Produzione e operai', /\bcapo impianto\b/i],
  ['Consulenza e progetti', /\breengineering\b/i],
  // "Senior Manager - Assurance": la revisione contabile (assurance) ovunque nel titolo, non solo all'inizio (verifica del 20/12)
  ['Finanza e amministrazione', /financial reporting|global reporting|planning (?:&|and) control|controlling (?:&|and) reporting|(?<!quality |information |software |product |sterility |data |process |supplier )\bassurance\b/i],
  // verifica del 20/12: i titoli che sembravano d'altro settore per una parola sola
  ['Ristorazione e turismo', /night audit|portiere di notte|front office (?:hotel|alberg)/i],
  ['Negozi e supermercati', /consulente (?:d['’]|di |dell['’])?arred|\bbrand expert\b|in-?store promoter|brand ambassador.*(?:store|negozio|punto vendita)/i],
  ['Vendite e business', /consulente immobiliar|agente immobiliar/i],
  ['HR e paghe', /consulente del lavoro/i],
  ['Tech e IT', /consulente applicativ|consulente (?:software|erp|gestional)|amministratore di (?:sistema|rete)|system administrator|sysadmin/i],
  ['Ingegneria e R&D', /phase[- ]?in(?:\/| ?\/ ?)?(?:out)?\b|phase[- ]?out|aircraft|aeromobil|airworthiness|aeronavigabil|\bcamo\b|part[- ]?(?:145|66)\b/i],
  ['Vendite e business', /product specialist|tecnico commerciale|vendor manager/i],
  ['Logistica e magazzino', /logistics area manager/i],
  ['Ristorazione e turismo', /lavaggio stoviglie/i],
  ['Negozi e supermercati', /operatore di filiale/i],
  ['Ingegneria e R&D', /biostatistic/i],
  // RSA e servizi socio-sanitari (Il Gabbiano, 20/12): A.S.A., infermieri, ASACOM, operatori di comunità socio-sanitarie
  ['Sanità e assistenza', /\ba\.s\.a\.|\br\.s\.a\.|\brsa\b|infermier|\basacom\b|assistente ad personam|\bc\.s\.s\./i],
  ['Ristorazione e turismo', /^(?!.*(?:montator|installat|progettist|arred|vendit|showroom)).*(?:\bcucin[ae]\b|aiuto cucina|\bfront desk\b)/i],
  ['Ingegneria e R&D', /\bingenier[oa]s?\b|\bing[ée]nieur|\bchef de (?:la conception|projet|produit)|health,? safety|\bhse\b|prevenzione e protezione|\brspp\b|supplier (?:development|quality) engineer|\bqa training|documentation specialist/i],
  ['Marketing e design', /marketing strategy|\bactivation (?:linear|programmatic|media)|media planning|linear planning|programmatic/i],
  ['Finanza e amministrazione', /^(?!.*(?:developer|\bsap\b|software|\bit analyst)).*(?:consolidat|solvency|investor relations|\besg relations|revenue (?:senior )?(?:specialist|analyst|accountant)|\bbroker\b|antifrode|danni auto|relazione cliente)/i],
  ['Tech e IT', /business (?:process(?:es)? )?analyst|\bbi\b.*analytics|analytics specialist|solutions? architect/i],
  ['Vendite e business', /\bbdr\b|\bsdr\b|\bgtm\b|go-to-market|head of new vertical|growth manager/i],
  // consulenti tecnici (cyber, Dynamics, SAP, AI…) restano in Tech: qui solo consulenza di direzione e processi
  ['Consulenza e progetti', /^(?!.*(?:cyber|security|dynamics|\bsap\b|\bai\b|software|cloud|\bdata\b|salesforce)).*(?:\bconsultant\b.*\b(?:supply chain|procurement|strategy|transformation|operations|management|business|forensic)|strategy (?:&|and) transformation)/i],
  ['Negozi e supermercati', /boutique manager|client advisor/i],
  ['Tecnici ed edilizia', /sistemista elettric|surveyor/i],
  ['Logistica e magazzino', /category buyer|\bbuyer\b/i],
  ['Assistenza clienti', /customer operations/i],
  ['Legale e compliance', /normativa interna/i],
  // operai e stampa prima di tutto: "digitale", "(PR)" e simili non devono trascinarli altrove
  ['Produzione e operai', /\boperai|\boperaio|stampa digitale|stampator|serigraf|tipograf|stampa a caldo|estrusion|\btrance\b|rimaglio|miscelazion|laminator|carropontist|piegatur|saldobrasatur|cucitur|macchine da cucire|smarchio|\bcnc\b|programmator[ei] (?:cnc|cad)|cad\/cam|linee automatiche|\blinee\b|carteggiat/i],
  ['Pulizie e servizi', /pulizi|cleaning|sanificaz|disinfest|\bportier|\bportin[aeio]|custode|parrucch|sorveglianza|guardiania|control room|estetist|pedicure|lavanderi|(?<!segnalazion[ei] di )vigilan(?!za (?:bancaria|prudenziale))|guardia giurata|steward(?:ing)? (?:di )?sicurezza|addett[oa] ai servizi/i],
  ['Sanità e assistenza', /neurofisiopatolog|laboratorio biomedico|tecnic[oa] (?:di )?(?:radiologia|laboratorio biomedico|riabilitazione)|infermier|\bo\.?s\.?s\.?\b|operatore socio|\basa\b|\bmedic[oa]\b|\bmedici\b|fisioterap|farmacist|odontoiatr|psicolog|ostetric|radiolog|educator|logoped|caregiver|badante|assistente (?:alla poltrona|di studio odontoiatrico)|veterinar|\bnurse\b|tecnico sanitario|ausiliari[oa] socio|\bosa\b|terapist|neuropsicomotric/i],
  ['Ristorazione e turismo', /camerier|cuoc[oa]|\bchef\b|barist|bartender|pizzaiol|commis\b|aiuto cuoco|lavapiatti|addett[oa] (?:alla )?(?:sala|cucina|\bmensa\b|ristorazione)|ristorazion|\bhotel|receptionist|housekeep|governante|animator|\bcrew\b|\bmensa\b|fast ?food|\bbar\b|responsabile di sala|pasticcer|gelat|guest experience|restaurant|kitchen|hospitality|\btour\b|agenzia viaggi|travel|food (?:and|&) beverage|steward(?!ing)|hostess|assistente di volo|cabin crew/i],
  // "Product/Application Manager - Refrigeration Food Retail" (Carel, 23/12): è un product manager, non un negozio
  ['Marketing e design', /\bproduct(?:\/\w+)? manager\b/i, { soloTitolo: true }],
  // promoter e merchandiser nei punti vendita (paga oraria, CCNL Terziario): lavoro in negozio, non commerciale B2B né marketing.
  // "Visual merchandiser", "merchandise manager", "merchandising intern" restano nel marketing.
  ['Negozi e supermercati', /\bpromoter\b|^\s*merchandiser\b(?! (?:manager|planner|analyst))/i],
  ['Negozi e supermercati', /addett[oaie](?:\/[aoie])?(?: e addett[ae])? (?:alle |alla |ai )?vendit|addett[ie] vendita|\bgdo\b|banchi serviti|banco (?:gastronomia|macelleria|pescheria|salumi)|\bcass[ae]\b|scaffal|inventari|allestimento|responsabile di reparto|addett[oaie](?:\/[aoie])? (?:ai|al) repart|reparti? freschi|allievo responsabile|capo settore|shop assistant|operazioni ausiliarie alla vendita|nuova apertura|commess|cassier|store manager|\bstore\b|negozio|retail|sales assistant|sales advisor|visual merchandis|banconist|scaffalist|capo ?reparto|vice ?responsabile (?:di )?(?:punto vendita|negozio)|punto vendita|gastronomia|macell|salumier|pescheria|ortofrutta|panettier|addett[oa] (?:al |ai )?(?:banco|reparto|rifornimento)|beauty advisor|client advisor|\bottic[oa]\b|salumeri|consulente (?:di )?bellezza|fashion consultant|personal shopper|supermercat|ipermercat/i],
  ['Assistenza clienti', /customer (?:service|care|support|experience|success)|assistenza clienti|servizio clienti|call ?center|contact ?center|operator[ei] telefonic|inbound|back ?office clienti/i],
  // "HR, legale e uffici" diviso in tre voci (23/12, 12:55)
  ['Legale e compliance', /\blegal\b|\blegale\b|avvocat|giurist|counsel\b|paralegal/i],
  ['HR e paghe', /compensation (?:&|and) benefits|development (?:&|and) compensation|talent development|learning (?:&|and) development|people development|\btraining (?:coordinator|specialist|manager)|personnel admin/i],
  ['Finanza e amministrazione', /segnalazion\w+ di vigilanza|vigilanza (?:bancaria|prudenziale)/i],
  // palestra e piscina: non sono formazione aziendale né ufficio (Rocco Forte, 23/12)
  ['Ristorazione e turismo', /bagnin[oaie]\b/i],
  ['Altro', /fitness (?:trainer|coach|instructor)|personal trainer|istruttor[ei] (?:di )?(?:fitness|nuoto|palestra)/i],
  // logistica di magazzino prima delle vendite: "ICQA Area Manager" non è un commerciale
  ['Logistica e magazzino', /inventory control|\bicqa\b|fulfil?l?ment (?:center|centre)|centro di distribuzione/i],
  ['Vendite e business', /\bsales\b|commercial|account (?:manager|executive|specialist)|business develop|\bagente\b|agenti\b|key account|venditor|area manager|promoter|telemarketing|teleselling|pre-?sales|inside sales|consulente (?:alla |di |delle )?vendit|consulente commerciale|tecnico commerciale|export manager|pharmaceutical representative|informatore scientifico|business partner commerciale/i],
  // sigle in maiuscolo (IT, AI, QA…): valgono solo se il titolo non è tutto maiuscolo, altrimenti "ADDETTO AI REPARTI" diventa informatica
  ['Tech e IT', /\b(?:IT|AI|ICT|QA|SRE|ML|LLM)\b/, { soloMisto: true, soloTitolo: true }],
  ['Tech e IT', /\bdeveloper|software develop|development engineer|web develop|app develop|sviluppat|software|programmat|devops|\bdata (?:scientist|engineer|analyst|architect|governance|platform)|\bdati\b|big data|cloud|cyber|security (?:analyst|engineer|specialist|architect|consultant)|offensive security|penetration|va\/pt|dynamics 365|servicenow|\bodoo\b|windchill|\bplm\b|softwarista|\bplc\b|sistemist|\bict\b|frontend|front[- ]end|backend|back[- ]end|full[- ]?stack|\btester|test automation|machine learning|\bllm|intelligenza artificiale|android|\bios\b|\bjava\b|python|\.net\b|\bsap\b|salesforce|network|\berp\b|database|\bdba\b|help ?desk|service desk|tecnico informatico|informatic|web (?:developer|master)|it support|solution architect|enterprise architect|scrum|product owner|business analyst|crm|power bi|business intelligence|technical support|tableau|digital transformation|automation engineer|rpa\b|blockchain|gaming|game designer/i],
  ['Logistica e magazzino', /magazzin|carrellist|retrattilist|disponente|ufficio traffico|\bpesa\b|supplier fulfillment|mulettist|picking|picker|logistic|supply chain|spedizion|autist|driver|corrier|facchin|acquist|buyer|procurement|approvvigion|\bplanner|pianificazion|trasport|doganal|warehouse|demand planning|fleet|consegne|\brider\b|scaricator|carico e scarico|scarico merci|piazzalist|movimentazion|distribuzion|movimentazione merci|addett[oa] merci|rifornimento|addett[oa] (?:al )?carico/i],
  ['Ingegneria e R&D', /ingegner|engineer|progettist|progettazion|ufficio tecnico|r&d|ricerca e sviluppo|research|mechanical designer|designer (?:meccanic|elettric|industrial)|\bbim\b|\bqc\b|agronom|quality|qualit[aà]|collaudat|\bcad\b|disegnator|validation|validazione|\bhse\b|\bsafety\b|sicurezza sul lavoro|\brspp\b|chimic|laborator|scientist|regulatory|clinical|ricercator|biolog|biotecnolog|farmaceutic|tecnologo|metrolog|industrializzazion|process improvement|\blean\b|\bqhse\b|\baspp\b/i],
  ['Finanza e amministrazione', /corporate development|contabil|amministra(?!tore di (?:sistema|rete))|financ|finanz|controller|controllo di gestione|accounting|accountant|tesoreri|treasury|fiscal|\btax\b|revisor|\baudit|bilanci|\bcredit|\bcrediti|\brisk|rischi|compliance|antiriciclaggio|\baml\b|banca|bancari|gestore|private banker|wealth|consulente finanziari|assicurativ|sinistri|underwrit|attuar|investment|investiment|payable|receivable|fatturazion|\bm&a\b|corporate finance|economist|sportell|asset management|portfolio manager|pricing|reporting|claims|liquidazione sinistri/i],
  ['Consulenza e progetti', /consultant|consulente|advisory|advisor|restructuring|transaction services|strategy|project manag|program manag|\bpmo\b|implementation specialist|project engineer|project coordinator|coordinatore di progetto|politiche attive/i],
  ['Marketing e design', /marketing|comunicazion|\bcontent\b|social media|\bbrand|\bseo\b|\bsem\b|copywrit|public relations|\bpr (?:specialist|manager)|ufficio stampa|designer|\bux\b|\bui\b|grafic|art director|creative|creativ|e-?commerce|digital|product manager|merchandis|giornalist|\beditor|redattor|video|fotograf|\beventi\b|\bevents\b|trade marketing|category manager|stilist|modellist|fashion/i],
  ['Legale e compliance', /legal|legale|avvocat|giurist|counsel|notai|privacy|dpo\b/i],
  ['HR e paghe', /compensation|\bbenefits? specialist|\bhr\b|risorse umane|recruit|talent acquisition|selezione del personale|\bpeople\b|payroll|paghe|formazione|trainer|formator|docent|insegnant|tutor/i],
  ['Segreteria e uffici', /segretari|impiegat|back ?office|office manager|assistente di direzione|executive assistant|data entry|front ?office|reception|centralinist|archivist|protocollo|accoglienza|office assistant|facility manag|ufficio gare|gare d'appalto|tender/i],
  ['Produzione e operai', /operai|operator[ei]|addett[oa]\/?[aoei]* (?:alla |di )?produzione|produzione|assemblat|assemblaggio|montator|montaggio|saldat|\bcnc\b|tornitor|fresator|confezionament|imballaggio|confezion|\blinea\b|stampaggio|verniciat|cablator|cablaggio|metalmeccanic|alimentar|\bplant\b|stabiliment|turnist|conduttor[ei]|attrezzist|carpenteria|manovale|manovalanza|sarta|sarto|cucitric|orafo|tessil|falegnam|lattoniere|lavorazion|macchinist|addett[oa] macchin|production|manufacturing|factory|blue collar|controllo qualit[aà] (?:in )?linea|piegator|taglio laser|\bpress[ae]\b|tappezzier|alesator|fabbro|pastai|\bstiro\b|cucito|carroponte|orlat|tomaia|calzatur|capo ?turno|cartotecnic|tornio|addett[oa]\/?[aoei]* al taglio/i],
  ['Tecnici ed edilizia', /manutent|manutenzion|elettricist|idraulic|impiantist|installator|(?<!poli)tecnic[oaie]|termotecnic|frigorist|meccanic|carpentier|murator|edil|cantier|geometr|serramentist|antennist|elettromeccanic|caldaist|giardinier|verde pubblico|tubist|ponteggiat|gruista|escavator|palista|giuntist|fibra ottica|trazione elettrica|telecontrollo|macchine movimento terra|topograf|architett|direttore lavori|site manager|perito|riparator|carrozzier|elettrauto|officina|pompista|ferraiol|gommist|tecnician|technician|maintenance|service engineer|field service|installazione/i],
];

export const ALTRO = 'Altro';

// Ordine in cui mostriamo i settori: prima i lavori d'ufficio, poi quelli operativi. HR e Legale in vista, subito dopo Tech (23/12, 12:55).
export const ORDINE_SETTORI = ['Tech e IT', 'HR e paghe', 'Legale e compliance', 'Ingegneria e R&D', 'Finanza e amministrazione', 'Consulenza e progetti', 'Vendite e business', 'Marketing e design', 'Segreteria e uffici', 'Assistenza clienti', 'Negozi e supermercati', 'Ristorazione e turismo', 'Sanità e assistenza', 'Logistica e magazzino', 'Produzione e operai', 'Tecnici ed edilizia', 'Pulizie e servizi', ALTRO];

const tuttoMaiuscolo = (t) => !/[a-zà-ù]/.test(t);
// eventi di selezione nel titolo ("Recruiting Day Meccanici") non dicono il ruolo
const pulisciTitolo = (t) => t.replace(/\b(?:recruiting|career|open|job) ?day\b/gi, ' ');
const IN_NEGOZIO = /punto vendita|negozio|\bstore\b|in-?store|reparto|clienti in negozio/i;

export function trovaSettore(titolo = '', testo = '') {
  const netto = forzaUffici(titolo); if (netto) return netto; // compliance contabile → Finanza, giuristi → Legale
  const inizio = String(testo || '').slice(0, 500);
  for (const [n, pezzo] of [pulisciTitolo(String(titolo || '')), inizio].entries()) {
    for (const [nome, re, opz] of SETTORI) {
      if (opz?.soloMisto && tuttoMaiuscolo(pezzo)) continue;
      // le sigle (IT, AI…) contano solo nel titolo: nel testo "IT" è spesso un'altra cosa
      if (opz?.soloTitolo && n > 0) continue;
      if (re.test(pezzo)) {
        // "Venditore" che lavora in negozio: è vendita al pubblico, non commerciale B2B
        if (nome === 'Vendite e business' && /venditor|venditric/i.test(pezzo) && !/agente|b2b|aziende|key account|area/i.test(pezzo) && IN_NEGOZIO.test(`${pezzo} ${inizio}`)) return 'Negozi e supermercati';
        return nome;
      }
    }
  }
  return ALTRO;
}

// Regole "forzate" (casi noti, decise a mano nelle verifiche): sono le righe precise in cima a SETTORI,
// prima delle regole generiche per parola ("operai e stampa prima di tutto…"). Nel sistema misto del 20/12
// valgono come override sopra reparto ATS e AI.
const PRIMA_GENERICA = SETTORI.findIndex(([, re]) => /stampa digitale/.test(re.source));
export const REGOLE_FORZATE = SETTORI.slice(0, PRIMA_GENERICA);
export function settoreForzato(titolo = '') {
  const t = pulisciTitolo(String(titolo || ''));
  const netto = forzaUffici(t); if (netto) return netto;
  // "Addetto/a segreteria e servizi generali" di una catena di negozi finiva in Negozi, "Scaffolding Supervisor" (ponteggi) in Logistica (23/12)
  if (/^addett\S*\s+(?:alla\s+)?segreteria\b|^segretari[ao]\b(?!.*(?:medic|studio|clinic|poliambul|scolastic|comunale))/i.test(t) && !/vendit|commercial|medic|clinic|sanitari/i.test(t)) return 'Segreteria e uffici';
  // report di laboratorio e documentazione, non bilanci (Whitelab, 23/12: "Reporting Specialist" e "Junior Radon Reporting" finivano in Finanza)
  if (/\bradon\b/i.test(t)) return 'Ingegneria e R&D';
  if (/^(?:junior |senior )?reporting specialist$/i.test(t.trim())) return 'Segreteria e uffici';
  // Cause dei 15 errori del cancello, cercate in tutti i titoli pubblicati (23/12, 21:23)
  if (/\bdata analyst\b(?! agent)/i.test(t) && !/\bcosts?\b|controllo di gestione|financ/i.test(t)) return 'Tech e IT'; // finivano nel settore di chi li usa: sinistri, turni, acquisti
  if (/\bproduct owner\b|\bbusiness intelligence\b|\bintelig[eê]ncia de neg[oó]cios?\b/i.test(t)) return 'Tech e IT';
  if (/\bdigitali[sz]zazione\b|\bdigitali[sz]ation\b/i.test(t) && !/document|archiv|cartell/i.test(t)) return 'Tech e IT';
  if (/\bretail merchandiser\b/i.test(t)) return 'Marketing e design'; // della sede, che decide l'assortimento; il merchandiser di negozio resta in Negozi
  if (/^(?!.*\b(?:sales|vendit\w*)\b).*\bcustomer experience (?:manager|specialist|lead(?:er)?|agent|associate|representative|coordinator)\b/i.test(t)) return 'Assistenza clienti';
  if (/\bprocess improvement\b/i.test(t) && !/logisti|warehouse|supply/i.test(t)) return 'Consulenza e progetti';
  if (/\bprogrammazione (?:della )?produzione\b/i.test(t)) return 'Logistica e magazzino';
  if (/\bcondut\S+ (?:di )?(?:impiant|line[ae]\b)/i.test(t)) return 'Produzione e operai';
  if (/\bhealth\s*(?:&|and)\s*safety\b/i.test(t)) return 'Ingegneria e R&D';
  if (/\bimpiegat\S* tecnic\S*(?! ?-? ?commercial)/i.test(t) && !/commercial/i.test(t)) return 'Ingegneria e R&D';
  if (/\bengenheir[oa]\b|\bspecialista impianti (?:meccanic|elettric|tecnologic)/i.test(t)) return 'Ingegneria e R&D';
  if (/\b(?:IS|IT|ICT|information systems?)[- ]audit(?:or)?\b/i.test(t)) return 'Finanza e amministrazione'; // è revisione, anche se dei sistemi (definizioni, caso 9)
  if (/\bEPM\b|\bonestream\b|\btagetik\b|\bhyperion\b/i.test(t)) return 'Tech e IT'; // consulente applicativo (definizioni, caso 4)
  if (/\brisk\s*(?:&|and|e)\s*compliance (?:consultant|analyst|specialist|advisor)\b/i.test(t)) return 'Legale e compliance'; // 231, anticorruzione (BDO)
  if (/\binformation security\b|\bsicurezza (?:informatica|delle informazioni)\b/i.test(t)) return 'Tech e IT'; // anche la governance (CRIF)
  if (/\bsales operations?\b/i.test(t) && !/engineer|developer/i.test(t)) return 'Vendite e business';
  // "IT Supply Chain and Logistics Associate Manager": è l'informatica che serve la logistica (Barilla, 24/12). Le parole subito dopo IT dicono per chi lavora
  if (/^IT (?:supply chain|logistics?|order to cash|manufacturing|operations?|finance|sales|marketing|procurement|HR|quality|plant|business|solutions?)\b.*\b(?:manager|partner|analyst|specialist|lead|expert|coordinator)\b/i.test(t.trim()) && !/recruit|audit|account|\bsales (?:manager|specialist|representative)\b/i.test(t)) return 'Tech e IT';
  // chi gestisce progetti, anche di data governance (Intesa Sanpaolo, 24/12; definizioni: project management → Consulenza e progetti)
  if (/\bproject management\b(?: (?:specialist|officer|analyst|expert|office)\b|\s*(?:$|[-–(|]))/i.test(t) && !/^IT\b|engineer|ingegner|construction|cantier/i.test(t.trim())) return 'Consulenza e progetti';
  if (/\barmamento\b|\bprofil\w+ di supporto tecnico\b/i.test(t)) return 'Tecnici ed edilizia'; // armamento ferroviario (ATM), squadre su strada (Anas)
  if (/\baccise\b|\bindirect tax\b/i.test(t)) return 'Finanza e amministrazione'; // imposte (BDO, 23/12)
  if (/\b(?:infrastructure|network|system)s?\b[^|]*\b(?:system |systems |security |network )*(?:senior |junior )?engineer\b/i.test(t) && /\b(?:infrastructure (?:&|and) system|network (?:&|and) security)/i.test(t)) return 'Tech e IT';
  // assistenza dopo la vendita, reputazione dell'azienda come datore, rischi d'impresa (Telepass e CRIF, 23/12)
  if (/\bafter[- ]?sales?\b/i.test(t) && !/tecnic|technic|engineer|ingegner|meccanic|manager|service (?:technician|engineer)/i.test(t)) return 'Assistenza clienti';
  if (/\bemployer branding\b/i.test(t)) return 'HR e paghe';
  if (/\bERM\b|\bTPRM\b|\benterprise risk\b|\bthird[- ]party risk\b/i.test(t) && !/cyber|\bICT\b|security/i.test(t)) return 'Finanza e amministrazione';
  if (/\bscaffold(?:ing|er)\b|\bpontegg(?:i|iator\w*|istica)\b/i.test(t)) return 'Tecnici ed edilizia';
  for (const [nome, re, opz] of REGOLE_FORZATE) {
    if (opz?.soloMisto && tuttoMaiuscolo(t)) continue;
    if (re.test(t)) return nome;
  }
  return null;
}
