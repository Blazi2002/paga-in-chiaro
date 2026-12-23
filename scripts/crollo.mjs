// Protezione dai crolli: se gli annunci dimezzano di colpo (una fonte grossa che non risponde) il giro si ferma e restano i
// dati di ieri. Si confrontano solo le fonti ancora accese: spegnerne una per decisione non è un guasto.
// Il 22/12 lo spegnimento di Randstad e Manpower (17.396 → 5.860 annunci letti prima del tetto) aveva fermato il giro, e gli
// annunci delle fonti spente erano rimasti online.
export function crollo({ fontiIeri = [], fontiOggi = [], annunciIeri = [], pubblicatiOggi = 0, spenta = () => false, soglia = 0.5, minimo = 200 }) {
  const nome = (a) => (a.fonte === 'agenzia' ? a.azienda : a.tramite || a.azienda);
  const accese = fontiIeri.filter((f) => !spenta(f.nome));
  const oggi = new Map();
  for (const f of fontiOggi) oggi.set(f.nome, (oggi.get(f.nome) || 0) + (f.letti || 0));
  const lettiIeri = accese.reduce((s, f) => s + (f.letti || 0), 0);
  const lettiOggi = [...new Set(accese.map((f) => f.nome))].reduce((s, n) => s + (oggi.get(n) || 0), 0);
  if (lettiIeri >= minimo && lettiOggi < lettiIeri * soglia) return `letti dalle stesse fonti: da ${lettiIeri} a ${lettiOggi}`;
  const pubblicatiIeri = annunciIeri.filter((a) => !spenta(nome(a)) && !(a.tramite && spenta(a.azienda))).length;
  if (pubblicatiIeri >= minimo && pubblicatiOggi < pubblicatiIeri * soglia) return `pubblicati dalle stesse fonti: da ${pubblicatiIeri} a ${pubblicatiOggi}`;
  return null;
}

// Il sito non ha risposto (connessione non riuscita o interrotta): non è un rifiuto e si può riprovare una volta a fine giro
export const sitoMuto = (errore) => /CONNECT_TIMEOUT|HEADERS_TIMEOUT|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|ENETUNREACH|UND_ERR_SOCKET|aborted due to timeout|risposte negative di fila/i.test(String(errore || ''));
