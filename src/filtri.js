// Regole di chi si vede e in che ordine, in un posto solo: conteggi, elenchi e menu usano le stesse (22/12, 19:09).
import { passaConcorsi, senzaConcorsi } from './concorsi.js';

// filtri "di fondo": stage a parte, annunci aperti da più di 3 mesi in fondo (dal 22/12, 19:33: non più nascosti), agenzie, concorsi, categorie protette
export const passaProtette = (a, stato) => (stato.protette === 'solo' ? Boolean(a.protette) : stato.protette === 'escludi' ? !a.protette : true);
export const passaDirette = (a, stato) => !(stato.soloDirette && a.tramite);
export function passaFondo(a, stato) {
  // stage e lavori non si mescolano: si sceglie cosa cercare
  if ((stato.tipo === 'stage') !== Boolean(a.stage)) return false;
  if (stato.escludiVecchi && a.vecchio) return false;
  return passaDirette(a, stato) && passaConcorsi(a, stato) && passaProtette(a, stato);
}

// ordine normale: dal più recente; nello stesso giorno le categorie protette (L. 68/99) dopo gli altri
// gli annunci aperti da più di 3 mesi vengono dopo tutti gli altri, qualunque sia l'ordine scelto
export const vecchiInFondo = (l) => [...l.filter((a) => !a.vecchio), ...l.filter((a) => a.vecchio)];
export const perData = (x, y) => String(y.pubblicato).localeCompare(String(x.pubblicato)) || Number(Boolean(x.protette)) - Number(Boolean(y.protette));
// due schede di aziende diverse per presentare un settore: le categorie protette solo se non c'è altro
export function anteprimaDi(lista, quante = 2) {
  const scelte = [];
  for (const parte of [lista.filter((a) => !a.protette && !a.vecchio), lista.filter((a) => a.protette && !a.vecchio), lista.filter((a) => a.vecchio)]) {
    for (const a of parte) if (scelte.length < quante && !scelte.some((x) => x.azienda === a.azienda)) scelte.push(a);
    for (const a of parte) if (scelte.length < quante && !scelte.includes(a) && scelte.filter((x) => x.azienda === a.azienda).length < 2) scelte.push(a); // mai più di 2 schede della stessa azienda (23/12)
  }
  return scelte;
}

// Quanti annunci ci sono in tutto e come si dividono: lavori (recenti + aperti da più di 3 mesi) e stage. L'obiettivo dei 4.000 conta solo i lavori
export function composizione(annunci) {
  const l = senzaConcorsi(annunci); const stage = l.filter((a) => a.stage).length; const vecchi = l.filter((a) => !a.stage && a.vecchio).length;
  return { totale: l.length, lavori: l.length - stage, recenti: l.length - stage - vecchi, vecchi, stage };
}
