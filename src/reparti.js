// Reparto o team dichiarato dall'ATS → settore (decisione del 20/12, sistema misto).
// Solo i reparti che dicono il lavoro senza dubbi. "Engineering", "Product", "Operations", "Retail", "Design",
// "Technology & Engineering" e simili restano ambigui (software o meccanica? negozio o sede?): decidono AI e regole.
// Le definizioni dei settori sono in docs/settori-definizioni.md.

const MAPPA = [
  ['Assistenza clienti', /customer (?:service|support|care|experience|success)|assistenza clienti|servizio clienti|contact cent|call cent/],
  ['Tech e IT', /\b(?:it|ict|information technology|sistemi informativi|informatica|software(?: development| engineering)?|data (?:science|engineering|& analytics|and analytics|platform)|analytics|business intelligence|cyber ?security|information security|it security|infrastructure|devops|cloud|machine learning|artificial intelligence|\bai\b)\b/],
  ['Ingegneria e R&D', /\b(?:r&d|r & d|research(?: and| &) development|ricerca e sviluppo|research|hardware engineering|mechanical engineering|electrical engineering|quality(?: assurance| control)?|qualità|hse|ehs|health,? safety|regulatory affairs|laborator)/],
  ['Finanza e amministrazione', /\b(?:finance|financial|accounting|contabilit|amministrazione e finanza|controlling|tax|fiscal|treasury|tesoreria|audit|assurance|risk management|credit|investment|investimenti|asset management|wealth|banking|insurance|underwriting|claims|sinistri|actuarial)\b/],
  ['Consulenza e progetti', /\b(?:consulting|advisory|management consulting|strategy|strategia|pmo|project management|program management)\b/],
  ['Vendite e business', /\b(?:sales|vendite|commerciale|business development|account management|partnerships?|key account)\b/],
  ['Marketing e design', /\b(?:marketing|communications?|comunicazione|brand|creative|content|public relations|social media|ux|ui design|graphic design|events?)\b/],
  ['HR e paghe', /\b(?:human resources|hr|people(?: & culture| and culture| operations)?|talent(?: acquisition)?|recruiting|recruitment|risorse umane|payroll)\b/],
  ['Legale e compliance', /\b(?:legal|legale|compliance|general counsel|affari legali)\b/],
  ['Segreteria e uffici', /\b(?:facilit(?:y|ies)|servizi generali|office management|segreteria)\b/],
  ['Negozi e supermercati', /\b(?:stores?|negozi|punti vendita|punto vendita|boutiques?|in-?store|retail stores?|store operations)\b/],
  ['Ristorazione e turismo', /\b(?:hospitality|food (?:&|and) beverage|f&b|kitchen|cucina|restaurants?|ristorazione|hotels?|front office|rooms division|guest services?)\b/],
  ['Sanità e assistenza', /\b(?:nursing|infermieristic|healthcare staff|sanitari|clinical staff|pharmacy|farmacia)\b/],
  ['Logistica e magazzino', /\b(?:logistics?|logistica|supply chain|warehouse|magazzino|procurement|purchasing|acquisti|transport(?:ation)?|trasporti|distribution|distribuzione|demand planning|supply planning)\b/],
  ['Produzione e operai', /\b(?:manufacturing|production|produzione|assembly|factory|stabilimento|plant operations)\b/],
  ['Tecnici ed edilizia', /\b(?:maintenance|manutenzione|field service|installation|construction|cantier[ei]|technical service|after[- ]sales service)\b/],
  ['Pulizie e servizi', /\b(?:cleaning|pulizie|security services|vigilanza)\b/],
];

// parole che rendono il reparto ambiguo anche se un'altra parola è chiara ("Engineering & Quality", "Retail Marketing")
// Le parole "forti" (engineering, product, design, technology, retail…) dicono un lavoro ma non quale: il reparto non decide.
// Quelle "deboli" (operations, general, corporate, global…) non dicono niente: il pezzo si ignora.
const AMBIGUO = /\b(?:engineering|product|retail|design|technology|tech|technical|projects?)\b/;
const DEBOLE = /\b(?:operations|general|other|altro|various|varie|corporate|business|global|digital|services?|emea|europe|italy|italia)\b/;

/** Ritorna il settore se il reparto lo dice senza dubbi, altrimenti null. */
export function settoreDaReparto(reparto) {
  if (!reparto) return null;
  const pezzi = String(reparto).toLowerCase().split(/\s*\/\s*|\s*\|\s*|\s*>\s*/).filter(Boolean);
  const trovati = new Set();
  for (const p of pezzi) {
    const s = MAPPA.filter(([, re]) => re.test(p)).map(([n]) => n);
    const ambiguo = AMBIGUO.test(p) && s[0] !== 'Assistenza clienti';
    if (s.length > 1 || ambiguo) return null; // "Retail Marketing", "Sales / Engineering": decidono AI e regole
    if (!s.length && DEBOLE.test(p)) continue;
    if (s.length === 1) trovati.add(s[0]);
  }
  return trovati.size === 1 ? [...trovati][0] : null;
}
