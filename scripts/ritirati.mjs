// Annunci che sappiamo sbagliati (Christian, 24/12): "Un annuncio che sappiamo sbagliato non resta mai online fino al giro dopo".
// sources/ritirati.json = { ritirati: [{ id, azienda, titolo, campo, valore, motivo, data }] }. Escono con la prima pubblicazione.
// Rientrano da soli quando il giro legge un valore diverso da quello sbagliato; finché il valore è lo stesso, restano fuori.
import { existsSync, readFileSync } from 'node:fs';

export const CAMPI = {
  cifra: (a) => `${a.ral?.da ?? ''}-${a.ral?.a ?? ''}/${a.ral?.periodo ?? ''}`,
  luogo: (a) => `${a.citta ?? ''}/${a.provincia ?? ''}/${a.regione ?? ''}`,
  settore: (a) => String(a.area ?? ''),
  contratto: (a) => String(a.contratto ?? ''),
  tutto: () => 'sempre', // l'annuncio intero non va bene (non è un posto aperto, è scaduto…): resta fuori comunque
};
export const caricaRitirati = (file = 'sources/ritirati.json') => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).ritirati : []);
export const ritirato = (a, ritirati) => ritirati.find((r) => r.id === a.id && CAMPI[r.campo](a) === r.valore) || null;
export const senzaRitirati = (annunci, ritirati) => (ritirati.length ? annunci.filter((a) => !ritirato(a, ritirati)) : annunci);
