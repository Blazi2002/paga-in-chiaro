// Il settore con cui un annuncio va online (metodo in sources/regole.json → metodoSettori) e il tetto alle agenzie calcolato su quel settore.
// Usato dal giro (prima del tetto) e da applica-settori (dopo le risposte nuove dell'AI). Il 22/12 il tetto si calcolava sul settore
// provvisorio e gli annunci spostati dopo lo superavano: Produzione 38%, Logistica 21%, Pulizie 20% invece del 15%.
import { settoreForzato } from '../src/settori.js';
import { settoreDaReparto } from '../src/reparti.js';
import { rispostaAI, settoreMisto, repartoUtile } from '../src/settori-ai.js';
import { applicaTettoConTotale, applicaTetto } from './tetto.mjs';

export function settoreDefinitivo(a, { metodo = 'regole', ai = {}, descrizione = '' } = {}) {
  if (metodo === 'regole') return { settore: a.area };
  const forzato = settoreForzato(a.titolo); const daReparto = settoreDaReparto(repartoUtile(a));
  if (metodo === 'reparto') return { settore: forzato || daReparto || a.area };
  return settoreMisto({ forzato, daReparto, ai: rispostaAI(ai, a, descrizione), regole: a.area });
}

// toglie dalla lista gli annunci di agenzia oltre il tetto e dice quali
export function tettoSulPubblicato(annunci, regole) {
  const qualificati = new Set(regole.settoriQualificati || []); const prima = [...annunci];
  const quota = regole.quotaQualificati != null ? (s) => (qualificati.has(s) ? regole.quotaQualificati : regole.quotaAgenzie) : regole.quotaAgenzie;
  const esito = regole.quotaAgenzieTotale != null ? applicaTettoConTotale(annunci, quota, regole.quotaAgenzieTotale, qualificati) : applicaTetto(annunci, quota, regole.tettoPer || 'settore');
  const dopo = new Set(annunci); return { esito, tolti: prima.filter((a) => !dopo.has(a)) };
}
