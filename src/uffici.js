// "HR, legale e uffici" diviso in tre voci (23/12, 12:55): "HR e paghe", "Legale e compliance", "Segreteria e uffici".
export const HR = 'HR e paghe'; export const LEGALE = 'Legale e compliance'; export const UFFICI = 'Segreteria e uffici'; export const VECCHIO = 'HR, legale e uffici';
// "Compliance" da sola è diritto e regole; se è contabile o fiscale va in Finanza, se parla di qualità, prodotto o informatica resta dove sta il lavoro
const CONTI = /\b(?:tax|fiscal\w*|tribut\w*|iva|vat|account\w*|contabil\w*|financial (?:reporting|control\w*)|sox|262|bilanci\w*|dichiarativ\w*|audit\w*)\b/i;
const ALTRO_COMPLIANCE = /\b(?:operational|operations|manufacturing|quality|qualit[aà]|gmp|gxp|gcp|gdp|product|prodotto|trade|customs|dogan\w*|export|environment\w*|ambient\w*|hse|ehs|safety|sicurezza|ict|it|cyber\w*|security|technical|tecnic\w*|engineer\w*|regulatory affairs|clinical|medical device\w*|food|alimentar\w*|building|emission\w*|energy|validation|equipment|payroll|paghe)\b/i;
const DIRITTO = /\b(?:legal|legale|legali|avvocat\w*|giurist\w*|giuridic\w*|law|lawyer|attorney|counsel|paralegal|praticant\w*|contract (?:manager|administrator|specialist)|contrattualistica|affari societari|segreteria societaria|corporate (?:secretary|secretariat|affairs)|company secretary|societari\w*|privacy|data protection|dpo|gdpr|anti ?riciclaggio|aml|kyc|anti[- ]?money laundering|antitrust|contenzioso|litigation|normativa interna|conformit[aà](?![\wà-ù])|digital regulation|modello 231|notai\w*|notaril\w*|intellectual property|trademark|marchi e brevetti|patent)(?![\wà-ù])/i;
const PERSONE = /\b(?:hr|hrbp|human resources?|risorse umane|personale(?! shopper)|personnel|recruit\w*|recruiter|talent\w*|head ?hunt\w*|selezion\w*|payroll|paghe|buste paga|cedolin\w*|compensation|comp ?& ?ben|benefits?|total rewards?|reward\w*|people|employer brand\w*|employee (?:relations|experience|engagement)|labou?r relations|industrial relations|relazioni (?:industriali|sindacali)|consulente del lavoro|consulenti del lavoro|costo del lavoro|workforce|learning|l&d|training|trainer|formazione|formativ\w*|formator\w*|formatric\w*|human capital|incentive\w*|organi[sz]ation(?:al)? (?:design|development)|onboarding|welfare aziendale)\b/i;
export const complianceLegale = (t) => /\bcompliance\b/i.test(t) && !CONTI.test(t) && !ALTRO_COMPLIANCE.test(t);
export const complianceContabile = (t) => /\bcompliance\b/i.test(t) && CONTI.test(t) && !DIRITTO.test(t.replace(/compliance/gi, ''));
// una delle tre voci, dal titolo e, se il titolo non basta, dall'inizio del testo
// "ADDETTI/E AMMINISTRATIVI/E | PREVISTA FORMAZIONE GRATUITA" (Synergie, 23/12): la formazione è offerta, non è il mestiere
const senzaCorso = (t) => String(t || '').replace(/(?:prevista|con|previa|offriamo)\s+(?:una\s+)?formazione(?:\s+(?:gratuita|retribuita|iniziale|inclusa|pagata))?(?:\s+e\s+\w+)?|formazione\s+(?:gratuita|retribuita|iniziale|inclusa|pagata)/gi, ' ');
export function voceUffici(titolo, testo = '') {
  const t = senzaCorso(titolo); if (/recepti|assistente amministrativ|personal assistant/i.test(t)) return UFFICI; // "Receptionist Tax&Legal" sta alla reception
  const d = t.search(DIRITTO); const p = t.search(PERSONE);
  // "HR Legal Counsel", "Labour Law Specialist": vince il mestiere, cioè il diritto quando c'è una parola da giurista
  if (d >= 0) return LEGALE; if (complianceLegale(t)) return LEGALE; if (p >= 0) return HR;
  if (/reception|segret|front ?office|back ?office|office|facilit|impiegat|amministrativ|data entry|centralin|assistant|assistente|protocoll|archiv|hospitality|accoglienza/i.test(t)) return UFFICI;
  const x = String(testo || '').slice(0, 500); const q = [[LEGALE, new RegExp(DIRITTO.source, 'gi')], [HR, new RegExp(PERSONE.source.replace('benefits?|', '').replace('|people', '').replace('|formazione', ''), 'gi')]].map(([n, r]) => [n, new Set((x.match(r) || []).map((y) => y.toLowerCase())).size]).sort((a, b) => b[1] - a[1]);
  return q[0][1] >= 2 && q[0][1] > q[1][1] ? q[0][0] : UFFICI;
}
// Titoli che dicono il mestiere senza dubbi: valgono più del reparto e del modello. Null se non lo dicono.
const ALTRO_MESTIERE = /recepti|assistente amministrativ|developer|engineer|software|sviluppat|architect|\bsales\b|account (?:manager|executive)|marketing|buyer|designer|data scien|audit|controll|payroll|project manager|product manager/i;
const GIURISTA = /\b(?:legal (?:counsel|specialist|advisor|officer|manager|affairs|assistant|intern|trainee)|avvocat\w*|giurist\w*|praticant\w* (?:avvocat|legal|forens)\w*|paralegal|general counsel|contract (?:manager|administrator|specialist)|affari (?:legali|societari)|segreteria societaria|company secretary|privacy (?:officer|specialist|manager|counsel)|data protection|dpo|anti ?riciclaggio|aml (?:specialist|officer|analyst|manager)|anti[- ]?money laundering)\b/i;
const HR_NETTO = /\bhr (?:specialist|generalist|manager|business partner|administration|administrator|assistant|coordinator|director|partner|intern|analytics|recruiter|payroll)\b|\bpayroll (?:specialist|manager|partner|administrator|generalist|officer|(?:&|and|e) hr)\b|\bamministrazione del personale\b|\baddett\S* (?:alle )?paghe\b|\bpaghe e contributi\b|\btalent acquisition\b|\bhr recruit/i;
const NON_HR = /developer|engineer|software|sviluppat|architect|\bsales\b|account (?:manager|executive)|product (?:manager|owner)|\bsap\b|consultant|consulente applicativ|application|legal|counsel|\blaw\b|contabil|sistem(?:a|i)\b/i;
export function forzaUffici(titolo) {
  const t = String(titolo || ''); if (complianceContabile(t)) return 'Finanza e amministrazione';
  // "HR Specialist - Amministrazione del Personale", "Payroll & HR Analytics Specialist" (Barchetti e Human Company, 23/12) finivano in Finanza e in Tech
  if (HR_NETTO.test(t) && !NON_HR.test(t)) return HR;
  if (ALTRO_MESTIERE.test(t)) return null;
  return GIURISTA.test(t) || (complianceLegale(t) && !/\b(?:consult(?:ant|ing)|consulen\w*|digital|advisory)\b/i.test(t)) ? LEGALE : null; // "Digital Compliance Senior Consultant - Risk Consulting" (EY) è consulenza: decide il testo
}
// Con il tetto al 20% entrano solo annunci d'agenzia che dicono il mestiere nel titolo: "Addetto curvatura tubi" finiva in HR perché
// l'agenzia si presenta come "specializzata in risorse umane"; academy e recruiting day non sono un posto da HR
export const ruoloChiaro = (titolo, voce) => { const t = senzaCorso(titolo); return !/academy|recruiting day|open day|addett\w* (?:alla|al|ai|alle|all['’]) /i.test(t.replace(/addett\S* (?:alla|al|ai|alle|all['’]) ?(?:paghe|selezione|personale|risorse umane|formazione|compliance|segreteria societaria)/gi, ' ')) && (voce === LEGALE ? DIRITTO.test(t) || complianceLegale(t) : PERSONE.test(t)); };
