// Regole di chi si vede e in che ordine, in un posto solo: conteggi, elenchi e menu usano le stesse (Christian, 22/12, 19:09).
import { passaConcorsi, senzaConcorsi } from './concorsi.js';

// filtri "di fondo": stage a parte, annunci aperti da più di 3 mesi nascosti in partenza, agenzie, concorsi, categorie protette
export const passaProtette = (a, stato) => (stato.protette === 'solo' ? Boolean(a.protette) : stato.protette === 'escludi' ? !a.protette : true);
export const passaDirette = (a, stato) => !(stato.soloDirette && a.tramite);
export function passaFondo(a, stato) {
  // stage e lavori non si mescolano: si sceglie cosa cercare
  if ((stato.tipo === 'stage') !== Boolean(a.stage)) return false;
  if (stato.nascondiVecchi && a.vecchio) return false;
  return passaDirette(a, stato) && passaConcorsi(a, stato) && passaProtette(a, stato);
}

// ordine normale: dal più recente; nello stesso giorno le categorie protette (L. 68/99) dopo gli altri
export const perData = (x, y) => String(y.pubblicato).localeCompare(String(x.pubblicato)) || Number(Boolean(x.protette)) - Number(Boolean(y.protette));
// due schede di aziende diverse per presentare un settore: le categorie protette solo se non c'è altro
export function anteprimaDi(lista, quante = 2) {
  const scelte = [];
  for (const parte of [lista.filter((a) => !a.protette), lista.filter((a) => a.protette)]) {
    for (const a of parte) if (scelte.length < quante && !scelte.some((x) => x.azienda === a.azienda)) scelte.push(a);
    for (const a of parte) if (scelte.length < quante && !scelte.includes(a)) scelte.push(a);
  }
  return scelte;
}

// Quanti annunci ci sono in tutto e come si dividono: le tre voci sommate danno il totale
export function composizione(annunci) {
  const l = senzaConcorsi(annunci); const stage = l.filter((a) => a.stage).length; const vecchi = l.filter((a) => !a.stage && a.vecchio).length;
  return { totale: l.length, visibili: l.length - stage - vecchi, vecchi, stage };
}
