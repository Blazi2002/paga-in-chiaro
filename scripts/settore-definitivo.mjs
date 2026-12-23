// Il settore con cui un annuncio va online (metodo in sources/regole.json → metodoSettori) e il tetto alle agenzie calcolato su quel settore.
// Usato dal giro (prima del tetto) e da applica-settori (dopo le risposte nuove dell'AI). Il 22/12 il tetto si calcolava sul settore
// provvisorio e gli annunci spostati dopo lo superavano: Produzione 38%, Logistica 21%, Pulizie 20% invece del 15%.
import { readFileSync } from 'node:fs';
import { settoreForzato } from '../src/settori.js';
import { settoreDaReparto } from '../src/reparti.js';
import { rispostaAI, settoreMisto, repartoUtile } from '../src/settori-ai.js';
import { applicaTettoConTotale, applicaTetto } from './tetto.mjs';

export function settoreDefinitivo(a, { metodo = 'regole', ai = {}, descrizione = '' } = {}) {
  if (metodo === 'regole') return { settore: a.area };
  if (a.settoreContenuto) return { settore: a.settoreContenuto, metodo: 'contenuto' };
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

// Fonti entrate con la regola allargata (Christian, 22/12, 19:33): online solo gli annunci dei settori qualificati.
// Nella configurazione hanno "soloQualificati": true.
export function fontiSoloQualificati(leggi = (f) => JSON.parse(readFileSync(f, 'utf8'))) {
  return new Set([...leggi('sources/aziende.json').aziende, ...leggi('sources/agenzie.json').agenzie].filter((x) => x.soloQualificati).map((x) => x.nome));
}
export function togliNonQualificati(annunci, nomi, qualificati, daClassificare = new Set()) {
  const q = new Set(qualificati); const tolti = [];
  for (let i = annunci.length - 1; i >= 0; i--) { const a = annunci[i]; if ((nomi.has(a.azienda) || nomi.has(a.tramite)) && !q.has(a.area) && !daClassificare.has(a.id)) { tolti.push(a); annunci.splice(i, 1); } }
  return tolti;
}
