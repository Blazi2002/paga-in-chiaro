// Annunci uguali della stessa azienda in una scheda sola (23/12, 12:55). Quali stanno insieme lo decide scripts/gruppi.mjs quando scrive i dati:
// ogni annuncio di un gruppo ha "g" (il gruppo) e "gt" (il titolo senza il posto). Gli annunci restano tutti: il contatore conta i posti.
const senzaBase = (a) => { const i = a.titolo.toLowerCase().indexOf(String(a.gt || '').toLowerCase()); return i < 0 ? '' : a.titolo.slice(0, i) + a.titolo.slice(i + a.gt.length); };
// lista: gli annunci trovati, già in ordine. altri(a): chi dello stesso gruppo si può mostrare lo stesso (altre città), dopo quelli trovati
export function inSchede(lista, tutti = lista, altri = () => true) {
  const per = new Map(); for (const a of tutti) if (a.g != null && altri(a)) { if (!per.has(a.g)) per.set(a.g, []); per.get(a.g).push(a); }
  const visti = new Set(lista); const fatti = new Map(); const out = [];
  for (const a of lista) {
    if (a.g == null) { out.push(a); continue; }
    if (fatti.has(a.g)) { fatti.get(a.g).trovati.push(a); continue; }
    const s = { trovati: [a], posto: out.length }; fatti.set(a.g, s); out.push(a);
  }
  for (const [g, s] of fatti) {
    const resto = (per.get(g) || []).filter((a) => !visti.has(a)); if (s.trovati.length + resto.length < 2) continue;
    // prima quelli trovati (chi cerca Torino vede Torino), poi gli altri; dal secondo in poi in ordine alfabetico, per trovare la propria città
    const alfabeto = (l) => [...l].sort((x, y) => String(x.citta || '\uffff').localeCompare(String(y.citta || '\uffff'), 'it')); const posti = [s.trovati[0], ...alfabeto(s.trovati.slice(1)), ...alfabeto(resto)];
    const a = s.trovati[0]; out[s.posto] = { ...a, titolo: a.gt || a.titolo, posti, trovati: s.trovati.length, vecchio: posti.every((p) => p.vecchio) };
  }
  return out;
}
export const quantiPosti = (schede) => schede.reduce((t, s) => t + (s.trovati || 1), 0);
// "Roma (RM)", e se nella stessa città ce n'è più d'uno anche la zona scritta nel titolo ("Roma (RM) Termini") o un numero
export function nomiPosti(posti) {
  const citta = (a) => (a.citta ? `${a.citta}${a.provincia ? ` (${a.provincia})` : ''}` : a.regione || (a.modalita === 'Da remoto' ? 'Italia (remoto)' : 'sede nell’annuncio'));
  const conta = {}; for (const a of posti) conta[citta(a)] = (conta[citta(a)] || 0) + 1;
  const dati = posti.map((a) => { const c = citta(a); if (conta[c] < 2) return c; let z = senzaBase(a).replace(/\b(?:opportunit[aà] (?:ad?|in)|nuova apertura|filiale di)\b/gi, ' ').replace(/\(\s*[A-Z]{2}\s*\)/g, ' '); for (const p of String(a.citta || '').split('/')) if (p) z = z.replace(new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), ' '); z = z.replace(/[()|_,–-]+|(?:^|\s)\.|\.(?=\s|$)/g, ' ').replace(/\s+/g, ' ').replace(/^[\s.]+/, '').trim(); return z ? `${c} ${z}` : c; });
  const n = {}; return dati.map((x) => { n[x] = (n[x] || 0) + 1; return dati.filter((y) => y === x).length > 1 ? `${x} posto ${n[x]}` : x; });
}
export const quanteCitta = (posti) => new Set(posti.map((a) => a.citta || a.regione || '')).size;
