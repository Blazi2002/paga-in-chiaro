// Regola del 429 (decisione di Christian del 18/12/2026).
// - Un 429 non spegne la fonte: quella notte è saltata (niente riprove nel giro), la notte dopo si legge a ritmo dimezzato.
// - Dopo 3 notti consecutive con 429 la fonte passa a "bloccata" e la decisione si scrive in data/decisioni_manuali.json.
// - Una notte letta bene azzera il conteggio.
// 403 e pagine anti-bot restano a blocco immediato (rete.mjs).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { FILE_DECISIONI } from './registro.mjs';

export const NOTTI_PER_BLOCCARE = 3;
const giornoPrima = (g) => new Date(Date.parse(`${g}T12:00:00Z`) - 864e5).toISOString().slice(0, 10);

export function registraDecisione(d, file = FILE_DECISIONI) {
  const dati = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { decisioni: [] };
  dati.decisioni.push(d);
  writeFileSync(file, JSON.stringify(dati, null, 2) + '\n');
}

// v: voce del registro (può mancare); f: esito della fonte stanotte; oggi: AAAA-MM-GG.
// Ritorna una descrizione se ha cambiato qualcosa di importante, altrimenti null.
export function aggiorna429(v, f, oggi, { decisioniFile } = {}) {
  if (!v) return null;
  if (!f.rallentata) {
    if (+v.notti_429 > 0 && f.letti > 0) { v.notti_429 = 0; v.note = `${oggi}: letta senza 429, conteggio azzerato.${v.note ? ' ' + v.note : ''}`.slice(0, 400); return 'letta senza 429: conteggio azzerato'; }
    return null;
  }
  const host = (String(f.rallentata).match(/rallentata: ([^\s(]+)/) || [])[1] || v.host_429 || '';
  const prima = +v.notti_429 || 0;
  const n = v.ultimo_429 === oggi ? Math.max(prima, 1) : v.ultimo_429 === giornoPrima(oggi) ? prima + 1 : 1;
  Object.assign(v, { notti_429: n, ultimo_429: oggi, ...(host ? { host_429: host } : {}) });
  if (n >= NOTTI_PER_BLOCCARE) {
    v.stato = 'bloccata';
    const motivo = `${NOTTI_PER_BLOCCARE} notti consecutive con HTTP 429${host ? ` da ${host}` : ''} (regola del 18/12)`;
    v.decisione_manuale = `${oggi} | spenta | ${motivo}`;
    v.note = `${oggi}: ${motivo}.${v.note ? ' ' + v.note : ''}`.slice(0, 400);
    registraDecisione({ azienda: v.azienda, data: oggi, azione: 'spenta', stato: 'bloccata', motivo, automatica: true }, decisioniFile);
    return `bloccata: ${motivo}`;
  }
  v.note = `${oggi}: HTTP 429 (notte ${n} di ${NOTTI_PER_BLOCCARE}): saltata stanotte, la prossima a ritmo dimezzato.${v.note ? ' ' + v.note : ''}`.slice(0, 400);
  return `429, notte ${n} di ${NOTTI_PER_BLOCCARE}`;
}
