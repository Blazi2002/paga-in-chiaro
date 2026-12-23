// "Quanto paga": quali annunci contano per ogni mestiere (Christian, 23/12/2026, 00:16). Qui la precisione viene prima della quantità:
// un annuncio conta solo se il titolo è proprio quel mestiere. `si` deve esserci, `no` non deve esserci; si guarda solo il titolo.
// Ogni mestiere è stato controllato a mano leggendo i titoli contati (test/dati/mestieri-controllati.json).
const m = (id, nome, area, si, no = null) => ({ id, nome, area, si, no });
const T = 'Tech e IT'; const I = 'Ingegneria'; const F = 'Finanza'; const U = 'Uffici'; const V = 'Vendite e negozi'; const S = 'Sanità e servizi'; const P = 'Produzione e tecnici'; const R = 'Ristorazione e turismo'; const L = 'Logistica';
export const MESTIERI = [
  m('sviluppatore', 'Sviluppatore software', T, /software (?:engineer|developer)|sviluppat(?:ore|rice)|programmat(?:ore|rice)|\b(?:java|python|php|\.net|web|backend|back[- ]end|frontend|front[- ]end|full[- ]?stack|mobile|android|ios|app|application|pega|salesforce|c\+\+|c#) (?:\w+ )?(?:engineer|developer)|(?:backend|frontend|full[- ]?stack) (?:developer|engineer)|\bdeveloper\b/i, /plc|cnc|business develop|r&d|product developer|test|qa\b|quality|automazione industriale|automation|manager|head of|director|field application|support|real estate|sales|curriculum|flight|embedded|firmware|machine learning|\bml\b|\bai\b|data|\bboard\b/i),
  m('sistemista', 'Sistemista', T, /sistemist|system administrator|systems administrator|amministratore di sistem|it administrator/i, /responsabile|manager|commerciale/i),
  m('reti', 'Tecnico e ingegnere di rete', T, /network (?:\w+ )?(?:engineer|specialist|administrator|analyst)|ingegnere di rete|specialista (?:di )?ret[ie]/i, /security|logist|sales|commercial/i),
  m('devops', 'DevOps e cloud', T, /devops|site reliability|\bsre\b|cloud (?:\w+ )?(?:engineer|architect|specialist)|platform engineer/i, /security|devsecops|sales|data platform|sistemist/i),
  m('cybersecurity', 'Sicurezza informatica', T, /cyber|security (?:engineer|analyst|architect|specialist|consultant|operations)|soc (?:analyst|l\d)|incident respon|devsecops|penetration|information security|ethical hack/i, /physical|sales|guard|vigilan/i),
  m('data-engineer', 'Data engineer', T, /data engineer|big data engineer|data platform engineer/i, /manager|center/i),
  m('data-analyst', 'Analista dati', T, /data analyst|analista dati|business intelligence|\bbi (?:analyst|developer|specialist)/i, /manager|engineer|allocation/i),
  m('data-scientist', 'Data scientist e AI engineer', T, /data scientist|machine learning|\bml engineer|\b(?:gen)?ai engineer|artificial intelligence engineer/i, /manager|data engineer|gateway|sales|automation|full ?stack/i),
  m('help-desk', 'Help desk e supporto IT', T, /help ?desk|service desk|it support|supporto informatico|desktop support|tecnico informatico|assistenza informatica/i, /manager|responsabile/i),
  m('product-manager', 'Product manager', T, /product (?:manager|owner)/i, /marketing|assistant|associate product manager|itsm|process/i),
  m('analista-funzionale', 'Analista funzionale e business analyst', T, /business analyst|analista funzionale|functional analyst/i, /manager/i),
  m('sap', 'Consulente SAP', T, /\bsap\b/i, /impiegat|addett|magazz|buyer|contabil/i),

  m('ing-meccanico', 'Ingegnere e progettista meccanico', I, /mechanical (?:\w+ ){0,2}(?:engineer|designer)|progettista meccanic|ingegnere meccanic|disegnatore meccanic/i, /manager|software|maint/i),
  m('ing-elettrico', 'Ingegnere e progettista elettrico', I, /electrical (?:\w+ ){0,2}(?:engineer|designer)|progettista elettric|ingegnere elettric|disegnatore elettric/i, /manager|maint|&|board|chip|\bai\b/i),
  m('ing-elettronico', 'Ingegnere elettronico, hardware e firmware', I, /electronics? (?:\w+ ){0,2}engineer|progettista elettronic|ingegnere elettronic|hardware (?:\w+ )?(?:engineer|designer)|fpga|firmware|embedded|electrical engineer.*boards/i, /manager|test|supplier|sales|electrical hardware/i),
  m('automazione', 'Automazione e PLC', I, /\bplc\b|automation engineer|automazione industriale|programmatore (?:di )?robot|softwarista|scada/i, /manager|\bai\b|test automation|sales|commercial/i),
  m('processo', 'Ingegnere di processo e di produzione', I, /process(?:es)? engineer|manufacturing engineer|ingegnere di (?:processo|produzione)|industriali[sz]ation|industrializzazione|industrial engineer|production engineer/i, /manager|safety|chief/i),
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
  m('buyer', 'Buyer e acquisti', U, /\bbuyer\b|purchas|procurement (?:specialist|analyst|officer)|addett\S* (?:agli )?acquisti|ufficio acquisti/i, /manager|head|director|responsabile|amministrativ/i),

  m('commerciale', 'Commerciale e agente di vendita', V, /sales (?:account|representative|specialist|executive|engineer|consultant)|account (?:manager|executive)|\bcommerciale\b|\bvenditor|rappresentante (?:di commercio|commerciale|vendite)|business develop\w+|agente (?:di )?commerc/i, /assistant|direttore|direttrice|responsabile|head|director|pre[- ]?sales|after[- ]?sales|beauty|consultant operations|tecnico commerciale back|accounting|back ?office|ufficio|rete commerciale|area commerciale|centro commerciale/i),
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
  m('farmacista', 'Farmacista', S, /farmacist|pharmacist/i),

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

// un annuncio può entrare nella statistica? Solo RAL lorda annua, tempo pieno, cifra completa (esatta o fascia con i due estremi)
export function entra(a) {
  return !a.pubblico && !a.stage && !a.partTime && a.ral?.periodo === 'anno' && a.ral.tipo === 'lordo' && a.ral.da != null && a.ral.a != null && !a.ral.minimoCcnl && !a.minimoCcnl
    && !/part[- ]?time|\bPT\b|stage|tirocin|intern(?:ship)?\b/i.test(a.titolo) && a.contratto !== 'Partita IVA';
}
export const azienda = (a) => String(a.cliente || a.azienda || '').trim().toLowerCase();
export const centro = (a) => (a.ral.da + a.ral.a) / 2;
export const diMestiere = (a, x) => x.si.test(a.titolo) && !(x.no && x.no.test(a.titolo));
// doppioni: stessa azienda, stessa città, stessa cifra nello stesso mestiere (lo stesso posto pubblicato due volte o in più lingue)
export function senzaDoppioni(l) { const v = new Set(); return l.filter((a) => { const k = `${azienda(a)}|${a.citta || a.regione || ''}|${a.ral.da}|${a.ral.a}`; if (v.has(k)) return false; v.add(k); return true; }); }
export const contati = (annunci, x) => senzaDoppioni(annunci.filter((a) => entra(a) && diMestiere(a, x)));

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
  if (citta) passi.push({ dove: citta, tipo: 'citta', ...conto(tutti.filter((a) => a.citta === citta)) });
  if (reg) passi.push({ dove: reg, tipo: 'regione', ...conto(tutti.filter((a) => a.regione === reg)) });
  passi.push({ dove: 'Italia', tipo: 'italia', ...conto(tutti) });
  const scelto = passi.find((p) => p.basta) || null;
  return { passi, scelto, scartati: scelto ? passi.slice(0, passi.indexOf(scelto)) : passi, tutti };
}
// confronto tra le città con più annunci: chi non ha abbastanza dati mostra la regione, se basta, e lo scrive
export function traCitta(annunci, x, quante = 5) {
  const tutti = contati(annunci, x); const c = {}; for (const a of tutti) if (a.citta) c[a.citta] = (c[a.citta] || 0) + 1;
  const righe = Object.entries(c).sort((p, q) => q[1] - p[1] || p[0].localeCompare(q[0], 'it')).map(([citta]) => { const s = statistica(annunci, x, { citta }); const [prima] = s.passi; return { citta, prima, regione: prima.basta ? null : s.passi.find((p) => p.tipo === 'regione') || null }; });
  // prima le città con abbastanza dati, poi una città per ogni regione che li ha; se manca tutto, le due con più annunci e la scritta "dati insufficienti"
  const viste = new Set(); const buone = righe.filter((r) => { if (r.prima.basta) { return true; } if (!r.regione?.basta || viste.has(r.regione.dove)) return false; viste.add(r.regione.dove); return true; }).sort((p, q) => Number(q.prima.basta) - Number(p.prima.basta));
  return (buone.length ? buone : righe.slice(0, 2)).slice(0, quante);
}
// l'esperienza si prende solo da quello che è scritto nel titolo
export const ESPERIENZA = [['Junior', (t) => /\b(?:junior|jr\.?|trainee|graduate|entry level|neolaureat\S*|apprendist\S*)(?![\w])/i.test(t)], ['Senior', (t) => /\b(?:senior|sr\.?|lead|expert|esperto|principal|specialista senior)(?![\w])/i.test(t)]];
export const esperienza = (t) => ESPERIENZA.find(([, f]) => f(t))?.[0] || 'Non scritta nel titolo';
export const perEsperienza = (l) => ['Junior', 'Senior', 'Non scritta nel titolo'].map((nome) => ({ nome, ...conto(l.filter((a) => esperienza(a.titolo) === nome)) })).filter((x) => x.n);
