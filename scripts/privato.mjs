// Copie integrali di pagine di terzi (pagine degli annunci salvate per le verifiche, condizioni d'uso scaricate):
// stanno SOLO nel repository privato Blazi2002/paga-in-chiaro-privato, mai in quello pubblico (decisione del 21/12).
// I workflow lo scaricano in ./privato con il secret PRIVATO_TOKEN; in locale si clona nella stessa cartella
// (ignorata da git) oppure si indica un'altra cartella con PRIVATO_DIR.
export const PRIVATO = process.env.PRIVATO_DIR || 'privato';
export const CARTELLA_TOS = `${PRIVATO}/tos`;
export const cartellaPagine = (giorno, nome) => `${PRIVATO}/verifica/${giorno}${nome && !['settori', 'seifonti', 'csv'].includes(nome) ? `-${nome}` : ''}`;
// cartella delle pagine di un campione (sources/verifica/campione-[nome-]AAAA-MM-GG.json)
export function cartellaDelCampione(file) {
  const giorno = file.match(/(\d{4}-\d{2}-\d{2})/)[1];
  const nome = (file.match(/campione-([a-z][a-z0-9]*(?:-[a-z][a-z0-9]*)*)-\d{4}/) || [])[1];
  return cartellaPagine(giorno, nome);
}
