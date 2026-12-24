// Annunci uguali della stessa azienda in una scheda sola (23/12, 12:55): stessa azienda, ruolo, paga, contratto e orario.
// Gli annunci restano tutti (il contatore conta i posti, ognuno ha la sua candidatura): qui si dice solo quali stanno insieme e con che titolo.
// Il lavoro si fa quando si scrivono i dati del sito, così il browser non deve conoscere i nomi dei Comuni.
import { comuneEsatto, AMBIGUI } from '../src/geo.js';
import { PROVINCE } from '../src/province.js';

const piano = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
const REGIONI = new Set([...new Set(Object.values(PROVINCE).map((p) => p[1]))].map(piano).flatMap((r) => [r, r.replace(/-/g, ' ')])); // "Friuli Venezia Giulia" senza trattino
const NOMI_PROVINCE = new Set(Object.values(PROVINCE).map((p) => piano(p[0])));
// parole che dicono qualcosa del lavoro: un pezzo di titolo che le contiene non è mai solo un posto
const DEL_LAVORO = /protett|68\/?-?99|full|part|time|\d ?h\b|\bore\b|junior|senior|sostituz|matern|stage|tirocin|apprend|week ?end|reparto|turn[oi]|notte|stagion|settore|area\b|addett|responsab|manager|specialist|assistant|engineer|developer|consult|analyst/i;
const INDIRIZZO = /^(?:via|viale|corso|c\.so|piazza|p\.za|largo|strada|c\.c\.|centro commerciale|parco commerciale|outlet|aeroporto|stazione)\b/i;
// il nome di un Comune conta come posto solo se sta nella regione dell'annuncio: "Porte e Finestre" (Leroy Merlin) non è Porte, in Piemonte
const PAROLE_COMUNI = new Set([...AMBIGUI, 'porte', 'sala', 'magazzino', 'bar', 'mercato']);
function posto(t, a = {}) {
  const k = piano(t).replace(/[.:]$/, ''); if (!k || PAROLE_COMUNI.has(k)) return false;
  if (REGIONI.has(k) || NOMI_PROVINCE.has(k)) return true;
  const c = comuneEsatto(k, a.provincia); return Boolean(c?.comune && (!a.regione || c.regione === a.regione));
}
const senzaSigla = (t) => t.replace(/\(\s*([A-Z]{2})\s*\)/g, (m, s) => (PROVINCE[s] ? ' ' : m)).replace(/\s+/g, ' ').trim();
// un pezzo del titolo ("Peschiera del Garda", "Opportunità a ELNOS", "Roma. Termini", "Ca Mestre") che dice solo dove
function soloPosto(pezzo, a) {
  const t = senzaSigla(pezzo).replace(/^[\s,.:]+|[\s,.:]+$/g, ''); if (!t) return true;
  if (/^(?:opportunit[aà] (?:a|ad|in|di)\b|nuova apertura\b|prossima apertura\b)/i.test(t) || INDIRIZZO.test(t)) return true;
  if (DEL_LAVORO.test(t)) return false;
  const p = t.replace(/^(?:filiale|sede|store|negozio|zona|provincia|prov\.?|punto vendita|citt[aà]|comune)?\s*(?:di|a|ad|in|presso)?\s+/i, ' ').trim().split(/[\s,.]+/).filter(Boolean); if (!p.length || p.length > 7) return false;
  for (let n = Math.min(5, p.length); n; n--) if (posto(p.slice(0, n).join(' '), a) || posto(p.slice(-n).join(' '), a)) return true;
  return false;
}
// "Addetti/e Vendita Firenze Novoli" → "Addetti/e Vendita": da dove comincia il nome del posto in poi, se dopo non c'è altro sul lavoro
function senzaCoda(testo, a) {
  const p = testo.split(/\s+/);
  for (let i = 1; i < p.length; i++) for (let n = Math.min(5, p.length - i); n; n--) {
    if (!/^[A-ZÀ-Ü]/.test(p[i]) || !posto(p.slice(i, i + n).join(' '), a)) continue;
    if (DEL_LAVORO.test(p.slice(i).join(' ')) || p.length - i > 6) break;
    let fine = i; while (fine > 1 && /^(?:a|ad|di|in|presso|zona|store|negozio|filiale|punto|del|della|comune|comuni|provincia|regione|filiali|-|–)$/i.test(p[fine - 1])) fine--;
    return p.slice(0, fine).join(' ');
  }
  return testo;
}
export function titoloBase(titolo, a = {}) {
  const t = senzaSigla(String(titolo || '').replace(/(\d)\s+(h|ore)\b/gi, '$1$2').replace(/\s+/g, ' ').trim());
  // pezzi tra parentesi che dicono solo il posto
  const senzaPar = t.replace(/\(([^()]*)\)/g, (m, x) => (soloPosto(x, a) ? ' ' : m)).replace(/\s+/g, ' ').trim();
  const pezzi = senzaPar.split(/(\s+[-–|_]\s+|\s*\|\s*|,\s+)/); const out = [senzaCoda(pezzi[0].trim(), a)];
  for (let i = 1; i < pezzi.length; i += 2) {
    if (soloPosto(pezzi[i + 1] || '', a)) continue;
    const x = senzaCoda(` ${(pezzi[i + 1] || '').trim()}`.replace(/^ /, '§ '), a).replace(/^§ ?/, ''); // il segno davanti permette di togliere anche un pezzo che comincia col posto ("Area Lombardia Est")
    if (x && !/^(?:area|zona|regione|provincia|citt[aà])$/i.test(x)) out.push(pezzi[i], x);
  }
  // mai una parentesi rimasta aperta: "Store Manager Trainee OVS SpA (Friuli" (24/12)
  return out.join('').replace(/\s*\([^()]*$/, '').replace(/[\s,\-–|_:]+$/, '').trim() || t;
}
export const chiaveGruppo = (a) => [a.azienda, a.tramite || '', a.cliente || '', piano(titoloBase(a.titolo, a)).replace(/[^a-z0-9+#]+/g, ' ').trim(), a.ral?.da ?? '', a.ral?.a ?? '', a.ral?.periodo || '', a.contratto || '', a.partTime ? 'pt' : '', a.ral?.tempoPieno ? 'tp' : '', a.stage ? 's' : '', a.modalita || '', a.protette ? 'p' : '', a.extra ? 'v' : a.compreso ? 'vc' : '', a.area || ''].join('|');
// [{ titolo, annunci: [indici] }], solo i gruppi con almeno due annunci
export function gruppi(annunci) {
  const m = new Map(); annunci.forEach((a, i) => { if (a.pubblico) return; const k = chiaveGruppo(a); if (!m.has(k)) m.set(k, []); m.get(k).push(i); });
  return [...m.values()].filter((l) => l.length > 1).map((l) => { const t = l.map((i) => titoloBase(annunci[i].titolo, annunci[i])); const conta = new Map(); for (const x of t) conta.set(x, (conta.get(x) || 0) + 1); return { titolo: [...conta].sort((x, y) => y[1] - x[1])[0][0], annunci: l }; });
}
// posti (ogni annuncio ha la sua candidatura) e schede (quello che si vede), per i report
export const quanteSchede = (annunci) => { const g = gruppi(annunci); return annunci.length - g.reduce((t, x) => t + x.annunci.length - 1, 0); };
