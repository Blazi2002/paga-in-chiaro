// "Quanto paga": quali annunci contano per ogni mestiere (23/12/2026, 00:16). Qui la precisione viene prima della quantità:
// un annuncio conta solo se il titolo è proprio quel mestiere. `si` deve esserci, `no` non deve esserci; si guarda solo il titolo.
// Ogni mestiere è stato controllato a mano leggendo i titoli contati (test/dati/mestieri-controllati.json).
const m = (id, nome, area, si, no = null) => ({ id, nome, area, si, no });
const T = 'Tech e IT'; const I = 'Ingegneria'; const F = 'Finanza'; const U = 'Uffici'; const V = 'Vendite e negozi'; const S = 'Sanità e servizi'; const P = 'Produzione e tecnici'; const R = 'Ristorazione e turismo'; const L = 'Logistica';
export const MESTIERI = [
  m('sviluppatore', 'Sviluppatore software', T, /software (?:engineer|developer)|sviluppat(?:ore|rice)|programmat(?:ore|rice)|\b(?:java|python|php|\.net|web|backend|back[- ]end|frontend|front[- ]end|full[- ]?stack|mobile|android|ios|app|application|pega|salesforce|c\+\+|c#) (?:\w+ )?(?:engineer|developer)|(?:backend|frontend|full[- ]?stack) (?:developer|engineer)|\bdeveloper\b/i, /^(?!.*software).*application engineer|plc|cnc|business develop|r&d|product developer|test|qa\b|quality|automazione industriale|automation|manager|head of|director|field application|support|real estate|sales|curriculum|flight|embedded|firmware|machine learning|\bml\b|\bai\b|data|\bboard\b/i),
  m('sistemista', 'Sistemista', T, /sistemist|system administrator|systems administrator|amministratore di sistem|it administrator/i, /responsabile|manager|commerciale/i),
  m('reti', 'Tecnico e ingegnere di rete', T, /network (?:\w+ )?(?:engineer|specialist|administrator|analyst)|ingegnere di rete|specialista (?:di )?ret[ie]/i, /software|security|logist|sales|commercial/i),
  m('devops', 'DevOps e cloud', T, /devops|site reliability|\bsre\b|cloud (?:\w+ )?(?:engineer|architect|specialist)|platform engineer/i, /security|devsecops|sales|data platform|sistemist/i),
  m('cybersecurity', 'Sicurezza informatica', T, /cyber|security (?:engineer|analyst|architect|specialist|consultant|operations)|soc (?:analyst|l\d)|incident respon|devsecops|penetration|information security|ethical hack/i, /physical|sales|guard|vigilan|manager/i),
  m('data-engineer', 'Data engineer', T, /data engineer|big data engineer|data platform engineer/i, /manager|center/i),
  m('data-analyst', 'Analista dati', T, /data analyst|analista dati|business intelligence|\bbi (?:analyst|developer|specialist)/i, /manager|engineer|allocation|pricing/i),
  m('data-scientist', 'Data scientist e AI engineer', T, /data scientist|machine learning|\bml engineer|\b(?:gen)?ai engineer|artificial intelligence engineer/i, /manager|data engineer|gateway|sales|automation|visiting|full ?stack/i),
  m('help-desk', 'Help desk e supporto IT', T, /help ?desk|service desk|it support|supporto informatico|desktop support|tecnico informatico|assistenza informatica/i, /manager|responsabile/i),
  m('product-manager', 'Product manager', T, /product (?:manager|owner)/i, /marketing|assistant|associate product manager|itsm|process/i),
  m('analista-funzionale', 'Analista funzionale e business analyst', T, /business analyst|analista funzionale|functional analyst/i, /manager/i),
  m('sap', 'Consulente SAP', T, /\bsap\b/i, /impiegat|addett|magazz|buyer|contabil/i),

  m('ing-meccanico', 'Ingegnere e progettista meccanico', I, /mechanical (?:\w+ ){0,2}(?:engineer|designer)|progettista meccanic|ingegnere meccanic|disegnatore meccanic/i, /manager|software|maint|process/i),
  m('ing-elettrico', 'Ingegnere e progettista elettrico', I, /electrical (?:\w+ ){0,2}(?:engineer|designer)|progettista elettric|ingegnere elettric|disegnatore elettric/i, /manager|maint|&|board|chip|\bai\b/i),
  m('ing-elettronico', 'Ingegnere elettronico, hardware e firmware', I, /electronics? (?:\w+ ){0,2}engineer|progettista elettronic|ingegnere elettronic|hardware (?:\w+ )?(?:engineer|designer)|fpga|firmware|embedded|electrical engineer.*boards/i, /manager|test|supplier|sales|electrical hardware/i),
  m('automazione', 'Automazione e PLC', I, /\bplc\b|automation engineer|automazione industriale|programmatore (?:di )?robot|softwarista|scada/i, /manager|\bai\b|test automation|sales|commercial/i),
  m('processo', 'Ingegnere di processo e di produzione', I, /process(?:es)? engineer|manufacturing engineer|ingegnere di (?:processo|produzione)|industriali[sz]ation|industrializzazione|industrial engineer|production engineer/i, /manager|safety|chief|technician/i),
  m('qualita', 'Tecnico e ingegnere qualità', I, /quality (?:\w+ )?(?:engineer|specialist|technician|inspector|control)|controllo qualit|(?:tecnic[oa]|addett\S*|ingegnere|specialista) (?:al |alla |di )?(?:controllo )?qualit/i, /manager|responsabile|software|data|head/i),
  m('hse', 'Sicurezza sul lavoro (HSE)', I, /\bhse\b|\brspp\b|\baspp\b|health (?:&|and) safety|sicurezza sul lavoro|prevenzione e protezione|\behs\b/i, /assistant store/i),
  m('project-manager', 'Project manager', I, /project (?:\w+ )?manager|capo progetto|responsabile di progetto/i, /procurement|assistant|risk|controls?\b|development|sales/i),

  m('contabile', 'Contabile', F, /\bcontabil[ei]\b|accountant|accounting (?:specialist|analyst)|addett\S* (?:alla )?contabilit|accounts? (?:payable|receivable)|ragionier/i, /manager|responsabile|head|revisor|capo|software|direttor|chief|magazzino|inventory/i),
  m('controller', 'Controller', F, /\bcontroller\b|controllo di gestione|controlling specialist/i, /credit|document|traffic|quality|motion|flight|manager|head|it controlling|\bhr\b/i),
  m('analista-finanziario', 'Analista finanziario', F, /financial analyst|finance analyst|fp&a|analista finanziari|treasury (?:analyst|specialist)|credit analyst/i, /manager|head|director/i),
  m('consulente-banca', 'Consulente clientela in banca', F, /consulente clientela|gestore clientela|private banker|consulente finanziari/i),

  m('hr', 'Risorse umane', U, /\bhr\b|human resources|risorse umane|people (?:partner|operations|& culture)|gestione (?:del )?personale/i, /head|director|manager|recruit|talent|controller/i),
  m('recruiter', 'Recruiter', U, /recruiter|talent acquisition|selezionat(?:ore|rice)|addett\S* (?:alla )?selezione|recruitment (?:specialist|consultant)/i, /manager|head|lead\b/i),
  m('amministrativo', 'Impiegato amministrativo', U, /impiegat\S* (?:\S+ )?amministrativ|addett\S* amministrativ|administrative (?:assistant|specialist|officer)|impiegat\S* (?:di )?ufficio|back ?office/i, /contabil|manager|responsabile|sales|commercial|logistic|acquisti|tecnic/i),
  m('segreteria', 'Segreteria e receptionist', U, /segretari|segreteria|assistente di direzione|executive assistant|personal assistant|office (?:manager|assistant)/i, /hotel|sales|store|front office manager/i),
  m('legale', 'Legale', U, /legal (?:counsel|specialist|advisor|expert)|avvocat|giurist|ufficio legale/i),
  m('marketing', 'Marketing', U, /marketing/i, /data analyst|graphic|head|director|product marketing manager|telemarketing|internship|sales|responsabile|manager/i),
  m('buyer', 'Buyer e acquisti', U, /\bbuyer\b|purchas|procurement (?:specialist|analyst|officer)|addett\S* (?:agli )?acquisti|ufficio acquisti/i, /manager|head|director|responsabile|amministrativ|\bpmo\b/i),

  m('commerciale', 'Commerciale e agente di vendita', V, /sales (?:account|representative|specialist|executive|engineer|consultant)|account (?:manager|executive)|\bcommerciale\b|\bvenditor|rappresentante (?:di commercio|commerciale|vendite)|business develop\w+|agente (?:di )?commerc/i, /assistant|direttore|direttrice|responsabile|head|director|conformit|compliance|\bmanager,? business|senior manager|pre[- ]?sales|after[- ]?sales|beauty|consultant operations|tecnico commerciale back|accounting|back ?office|ufficio|rete commerciale|area commerciale|centro commerciale/i),
  m('sales-manager', 'Responsabile vendite', V, /sales (?:area )?manager|area (?:sales )?manager|responsabile (?:commerciale|vendite|area)|direttore (?:commerciale|vendite)|direttrice (?:commerciale|vendite)|head of sales|sales director|capo ?area/i, /store|trainee|assistant|area\/shift|shift|icqa|graduate|warehouse|operations|rinascente|quadri comando/i),
  m('addetto-vendite', 'Addetto vendite in negozio', V, /addett\S*\s+(?:alla\s+|alle\s+)?vendit|sales assistant|commess[oa]\b|shop assistant|sales associate|scaffalist/i, /di commess|capo commess|manager|responsabile|vice|after sales|referente|beauty/i),
  m('store-manager', 'Store manager', V, /store manager|(?:direttore|direttrice|responsabile)\S* (?:di |del )?(?:negozio|punto vendita|store)/i, /trainee|assistant|vice|deputy|allievo|multi/i),
  m('vice-store', 'Vice store manager e allievo', V, /store manager trainee|assistant store manager|(?:vice|deputy)\W+store|vice\W+(?:direttor\S*|direttric\S*|responsabile) (?:di |del )?(?:negozio|punto vendita)|allievo (?:store|direttor\S* (?:di )?negozio)/i),
  m('customer-service', 'Assistenza clienti', V, /customer (?:service|care|support)|assistenza clienti|call center|servizio clienti|operator\S* telefonic|contact center/i, /manager|head|responsabile|team lead|engineer|technician|tecnic/i),

  m('infermiere', 'Infermiere', S, /infermier|\bnurse\b/i, /coordinat/i),
  m('medico', 'Medico', S, /\bmedic[oa]\b|physician|veterinari/i, /tecnic|informat|dispositiv|device|legal|affairs|science|advisor|segreteria|assistente/i),
  m('oss', 'OSS', S, /\boss\b|operat\S+ socio[- ]?sanitari/i),
  m('educatore', 'Educatore', S, /educat(?:ore|rice)/i),
  m('fisioterapista', 'Fisioterapista', S, /fisioterapist/i),
  m('farmacista', 'Farmacista', S, /farmacist|pharmacist/i, /anal?ys|anay|application/i),

  m('cameriere', 'Cameriere e addetto sala', R, /camerier|chef de rang|commis di sala|addett\S* (?:di |alla )?sala|waiter|demi chef de rang/i, /piani|cucina e/i),
  m('cuoco', 'Cuoco e pizzaiolo', R, /\bcuoc|\bchef\b|commis di cucina|addett\S* (?:di |alla )?cucina|pizzaiol/i, /chef de (?:rang|la|projet|produit)|sala|chief|responsabile|crew|banconist|pastry|pasticc/i),
  m('receptionist-hotel', 'Receptionist in hotel', R, /receptionist|front desk|guest (?:relation|service)|addett\S* (?:al )?ricevimento|night auditor/i, /manager|merci/i),

  m('magazziniere', 'Magazziniere', L, /magazzinier|addett\S* (?:al |di )?magazzino|carrellist|mulettist|warehouse (?:operator|associate|worker)|picker/i, /capo|responsabile|vice|manager|autista|produzione/i),
  m('logistica', 'Logistica e supply chain', L, /logistics? (?:\w+ )?(?:specialist|coordinator|planner|analyst)|supply chain (?:\w+ )?(?:specialist|planner|analyst|coordinator)|(?:demand|supply|material|production) planner|impiegat\S* (?:\S+ )?logistic/i, /manager|head/i),
  m('autista', 'Autista', L, /autist[ai]\b|\bdriver\b|corriere/i, /autism|product/i),

  m('manutentore', 'Manutentore', P, /manutentor|addett\S* (?:alla )?manutenzione|maintenance (?:technician|operator|specialist)|tecnic[oa] (?:di |della )?manutenzione/i, /responsabile|capo|manager/i),
  m('operaio', 'Operatore di produzione', P, /operat\S+ (?:di )?(?:produzione|linea|macchin)|operai[oa]|addett\S* (?:al reparto |alla |al )?(?:produzione|assemblaggio|montaggio)|production operator|assemblat/i, /montator|capo|responsabile|vice|manager/i),
  m('montatore', 'Montatore e trasfertista', P, /montator|trasfertist/i, /capo|responsabile/i),
  m('elettricista', 'Elettricista ed elettromeccanico', P, /elettricist|elettromeccanic|cablator|electrician/i, /capo|responsabile/i),
  m('cnc', 'Operatore CNC', P, /\bcnc\b|tornitor|fresator/i),
  m('field-service', 'Tecnico assistenza sul campo', P, /field (?:service )?(?:engineer|technician)|tecnic[oa] (?:di |dell.)?assistenza|service (?:technician|engineer)|customer service.*technician/i, /manager|application/i),
];

// un annuncio può entrare nella statistica? Solo RAL annua, tempo pieno, cifra completa (esatta o fascia con i due estremi).
// Dal 23/12 (07:59) conta anche chi non scrive "lordo", se l'annuncio non dice "netto" e l'importo è plausibile per quel ruolo:
// in Italia l'annuo si indica lordo. Sull'annuncio resta scritto "lordo o netto non indicato".
export const PLAUSIBILE = { min: 16000, max: 250000, sotto: 0.6, sopra: 3, servono: 5 };
export const senzaLordo = (a) => a.ral?.tipo === 'non indicato';
export function entra(a) {
  return !a.pubblico && !a.compreso && !a.stage && !a.partTime && a.ral?.periodo === 'anno' && (a.ral.tipo === 'lordo' || (senzaLordo(a) && !a.ral.citaNetto)) && a.ral.da != null && a.ral.a != null && !a.ral.minimoCcnl && !a.minimoCcnl
    && !/part[- ]?time|\bPT\b|stage|tirocin|intern(?:ship)?\b/i.test(a.titolo) && a.contratto !== 'Partita IVA';
}
export const azienda = (a) => String(a.cliente || a.azienda || '').trim().toLowerCase();
export const centro = (a) => (a.ral.da + a.ral.a) / 2;
export const diMestiere = (a, x) => x.si.test(a.titolo) && !(x.no && x.no.test(a.titolo));
// Annunci uguali in più città (una scheda sola): contano una volta, così OVS con 100 negozi non decide da sola lo stipendio (23/12, 12:55).
// doppioni: stessa azienda, stessa città, stessa cifra nello stesso mestiere (lo stesso posto pubblicato due volte o in più lingue)
export function senzaDoppioni(l) { const v = new Set(); return l.filter((a) => { const k = a.g != null ? `gruppo ${a.g}` : `${azienda(a)}|${a.citta || a.regione || ''}|${a.ral.da}|${a.ral.a}`; if (v.has(k)) return false; v.add(k); return true; }); }
// tra quelli senza "lordo" si tolgono gli importi fuori scala: in assoluto, e rispetto alla mediana di chi scrive "lordo" nello stesso ruolo
export function plausibili(l, rispettoA = l) {
  const lordi = rispettoA.filter((a) => !senzaLordo(a)); const m = lordi.length >= PLAUSIBILE.servono ? mediana(lordi.map(centro)) : null;
  return l.filter((a) => { if (!senzaLordo(a)) return true; const c = centro(a); return c >= PLAUSIBILE.min && c <= PLAUSIBILE.max && (!m || (c >= m * PLAUSIBILE.sotto && c <= m * PLAUSIBILE.sopra)); });
}
// dove: prima si sceglie il posto e poi si tolgono i doppioni, così un gruppo con un posto a Torino conta anche a Torino
export function contati(annunci, x, dove = () => true) { const l = annunci.filter((a) => entra(a) && diMestiere(a, x)); return plausibili(senzaDoppioni(l.filter(dove)), senzaDoppioni(l)); }

// --- statistica
export const MIN_ANNUNCI = 5; export const MIN_AZIENDE = 3;
export const mediana = (v) => { const s = [...v].sort((x, y) => x - y); const n = s.length; return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : null; };
export function conto(l) {
  const v = l.map(centro); const per = {}; for (const a of l) per[azienda(a)] = (per[azienda(a)] || 0) + 1;
  const [prima, quanti] = Object.entries(per).sort((x, y) => y[1] - x[1])[0] || [null, 0]; const nome = prima && l.find((a) => azienda(a) === prima);
  return { n: l.length, aziende: Object.keys(per).length, basta: l.length >= MIN_ANNUNCI && Object.keys(per).length >= MIN_AZIENDE, valori: v, annunci: l,
    min: l.length ? Math.min(...l.map((a) => a.ral.da)) : null, max: l.length ? Math.max(...l.map((a) => a.ral.a)) : null, mediana: mediana(v), media: v.length ? v.reduce((x, y) => x + y, 0) / v.length : null,
    dominante: quanti * 2 > l.length && l.length ? { nome: String(nome.cliente || nome.azienda).trim(), n: quanti } : null };
}
// Città → regione → Italia: si allarga solo se i dati non bastano, e si dice sempre dove si è arrivati
export function statistica(annunci, x, { citta = '', regione = '' } = {}) {
  const tutti = contati(annunci, x); const passi = [];
  const reg = regione || (citta && annunci.find((a) => a.citta === citta && a.regione)?.regione) || '';
  if (citta) passi.push({ dove: citta, tipo: 'citta', ...conto(contati(annunci, x, (a) => a.citta === citta)) });
  if (reg) passi.push({ dove: reg, tipo: 'regione', ...conto(contati(annunci, x, (a) => a.regione === reg)) });
  passi.push({ dove: 'Italia', tipo: 'italia', ...conto(tutti) });
  const scelto = passi.find((p) => p.basta) || null;
  return { passi, scelto, scartati: scelto ? passi.slice(0, passi.indexOf(scelto)) : passi, tutti };
}
// confronto tra i posti: solo quelli con abbastanza dati (23/12, 07:59). Prima le città, poi le regioni; gli altri non si elencano
export function traLuoghi(annunci, x, quanti = 6) {
  const l = annunci.filter((a) => entra(a) && diMestiere(a, x)); const unici = senzaDoppioni(l); const gruppi = (k) => { const g = {}; for (const a of l) if (a[k]) (g[a[k]] ||= []).push(a); return Object.entries(g).map(([dove, v]) => ({ dove, ...conto(plausibili(senzaDoppioni(v), unici)) })).filter((r) => r.basta).sort((p, q) => q.n - p.n || p.dove.localeCompare(q.dove, 'it')); };
  const citta = gruppi('citta'); const regioni = gruppi('regione'); return [...citta, ...regioni.filter((r) => !citta.some((c) => c.dove === r.dove))].slice(0, quanti);
}
// se per un ruolo i dati non bastano si propone il più vicino che li ha; dove non ce n'è uno davvero simile, si dice
const VICINI = { sviluppatore: 'devops data-engineer', sistemista: 'reti help-desk devops', reti: 'sistemista cybersecurity', devops: 'sistemista sviluppatore', cybersecurity: 'reti sistemista', 'data-engineer': 'data-scientist sviluppatore', 'data-analyst': 'data-scientist analista-funzionale', 'data-scientist': 'data-engineer data-analyst', 'help-desk': 'sistemista', 'product-manager': 'project-manager', 'analista-funzionale': 'data-analyst project-manager sviluppatore', sap: 'analista-funzionale sviluppatore',
  'ing-meccanico': 'ing-elettrico processo', 'ing-elettrico': 'ing-elettronico automazione', 'ing-elettronico': 'ing-elettrico automazione', automazione: 'ing-elettrico ing-elettronico', processo: 'qualita ing-meccanico', qualita: 'processo hse', hse: 'qualita', 'project-manager': 'product-manager', contabile: 'controller amministrativo', controller: 'contabile analista-finanziario', 'analista-finanziario': 'controller contabile', 'consulente-banca': 'analista-finanziario commerciale', hr: 'recruiter', recruiter: 'hr', amministrativo: 'contabile segreteria', segreteria: 'amministrativo contabile', marketing: 'commerciale', buyer: 'logistica', commerciale: 'sales-manager', 'sales-manager': 'commerciale', 'addetto-vendite': 'vice-store', 'store-manager': 'vice-store', 'vice-store': 'store-manager addetto-vendite', 'customer-service': 'help-desk commerciale',
  infermiere: 'oss', oss: 'infermiere', educatore: 'oss', fisioterapista: 'infermiere', cameriere: 'cuoco addetto-vendite', cuoco: 'cameriere', 'receptionist-hotel': 'cameriere addetto-vendite', magazziniere: 'logistica', logistica: 'magazziniere buyer', autista: 'magazziniere', manutentore: 'elettricista montatore', operaio: 'montatore magazziniere', montatore: 'manutentore elettricista', elettricista: 'manutentore montatore', cnc: 'montatore manutentore', 'field-service': 'manutentore elettricista' };
export const vicino = (annunci, x) => (VICINI[x.id] || '').split(' ').filter(Boolean).map((id) => MESTIERI.find((y) => y.id === id)).find((y) => y && statistica(annunci, y).scelto) || null;
// l'esperienza si prende solo da quello che è scritto nel titolo
export const ESPERIENZA = [['Junior', (t) => /\b(?:junior|jr\.?|trainee|graduate|entry level|neolaureat\S*|apprendist\S*)(?![\w])/i.test(t)], ['Senior', (t) => /\b(?:senior|sr\.?|lead|expert|esperto|principal|specialista senior)(?![\w])/i.test(t)]];
export const esperienza = (t) => ESPERIENZA.find(([, f]) => f(t))?.[0] || 'Non scritta nel titolo';
export const perEsperienza = (l) => ['Junior', 'Senior', 'Non scritta nel titolo'].map((nome) => ({ nome, ...conto(l.filter((a) => esperienza(a.titolo) === nome)) })).filter((x) => x.n);
