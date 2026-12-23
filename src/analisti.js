// "Business analyst" e "analista funzionale": il titolo da solo non dice il lavoro, decide il contenuto (23/12, 10:32).
// Sistemi, software, SAP, SQL → Tech e IT; contabilità, controllo di gestione, rischio, credito → Finanza e amministrazione;
// processi e progetti → Consulenza e progetti. Se il testo non dice nessuna delle tre cose (stage EssilorLuxottica: analisi e report per i canali di vendita) è analisi
// dell'organizzazione: Consulenza e progetti, come nella classificazione delle professioni (2421) e nel nostro set di riferimento.
export const ANALISTA = /\bbusiness (?:process(?:es)? )?analyst|analista (?:di business|funzional)|\bfunctional analyst|analisi funzionale/i;
const TITOLO_TECH = /\bI(?:C)?T\b|\bSAP\b|\bERP\b|\bCRM\b|\bPLM\b|\bAS\/?400\b|(?:[Tt]echnical|[Ss]alesforce|[Dd]ynamics|[Ss]oftware|[Aa]pplicati(?:on|v)|[Ss]istemi|[Ss]ystems?|[Dd]ata)\b/;
const TITOLO_FINANZA = /\b(?:finance|financial (?:control|report|planning)\w*|credit[oi]?|risk|rischi\w*|controlling|controllo di gestione|accounting|contabil\w*|treasury|tesoreria|tax)\b/i;
const SEGNI = {
  'Tech e IT': [/\bsoftware\b/i, /\bsql\b|\bdatabase\b/i, /\bsap\b|s\/4hana|\berp\b/i, /\bapplicativ\w+|\bapplications?\b/i, /\bapi\b|microserviz/i, /svilupp\w+ (?:software|applicativ\w*|di applicazioni)|\bdevelopers?\b/i, /\bbug\b|difettosit|\bincident\b|\btickets?\b/i, /analisi (?:funzionale|tecnica)|specifiche (?:tecnic|funzional)\w*|functional (?:requirements|documentation|specification)/i, /(?:system|solution) (?:implementation|design|integration)|\bmigration\b|architettur\w+ (?:it|software)/i, /laurea in (?:ingegneria )?informatica|computer science/i],
  'Finanza e amministrazione': [/\bbudget(?:ing)?\b(?! per)/i, /\bforecast\w*/i, /marginalit|\bmargin(?:s|i)? analysis|conto economico/i, /\bcontrolling\b|controllo di gestione|planning (?:&|and|e) control/i, /contabil\w+|\baccounting\b|\bifrs\b|\bbilanci[oi]?\b/i, /risk management|gestione del rischio|rischi[oi]? di credito/i, /(?:in |nel |ambito |mondo |settore )(?:del )?credito\b/i, /financial markets|investment banking|mercati finanziari/i, /segment reporting|reporting (?:finanziario|gestionale)|financial report/i],
  'Consulenza e progetti': [/process(?:i|es)\b[^.\n]{0,40}(?:aziendal|as-is|gestione|business|improve|ottimizz)|as-is|to-be/i, /(?:ottimizz|migliorament|semplific|efficient)\w+ (?:dei |di |del |operativ\w+ )?(?:\w+ )?process|process improvement/i, /mappatura|process (?:flow|mapping)/i, /stream progettual|gestione (?:dei |di )?progett|project management/i, /requisiti (?:di business|e normativi)|business requirements/i, /stakeholder/i, /consulting team|consulenza\b/i],
};
// frasi del datore di lavoro, uguali in ogni annuncio: non dicono il lavoro
const senzaAzienda = (t) => String(t || '').replace(/<[^>]+>/g, ' ').replace(/(?:about (?:us|\w+)|chi siamo|cosa ti offriamo|what.s in it for you|perch[eé] scegliere)\b[\s\S]{0,1200}?(?=job description|role description|job scope|key responsibilit|responsabilit|attivit[aà]|requisiti|your role|$)/gi, ' ');
export function settoreAnalista(titolo, testo) {
  const t = String(titolo || ''); if (!ANALISTA.test(t)) return null;
  if (TITOLO_TECH.test(t)) return 'Tech e IT';
  if (TITOLO_FINANZA.test(t.replace(/financial services/gi, ''))) return 'Finanza e amministrazione';
  if (String(testo || '').trim().length < 80) return null; // senza testo decide il titolo
  const c = senzaAzienda(testo); const punti = Object.entries(SEGNI).map(([s, l]) => [s, l.filter((r) => r.test(c)).length]).sort((a, b) => b[1] - a[1]);
  const [primo, secondo] = punti; if (primo[1] < 2) return /funzional|functional/i.test(t) ? 'Tech e IT' : 'Consulenza e progetti'; // l'analista funzionale scrive specifiche di sistemi
  // a pari merito il lavoro è di chi sta in mezzo tra le due parti: progetti e processi
  return primo[1] === secondo[1] ? 'Consulenza e progetti' : primo[0];
}
