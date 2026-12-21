// Annunci scaduti (verifica di Christian del 20/12: "Recruiting Day Manpower per Biofarma Group - 20 NOVEMBRE"
// era ancora pubblicato un mese dopo). Una data già passata nel titolo, o nel testo accanto a parole di scadenza
// o di evento (scadenza, entro il, recruiting day, colloqui…), vuol dire annuncio scaduto: non si pubblica.

const MESI = { gen: 1, gennaio: 1, jan: 1, january: 1, feb: 2, febbraio: 2, february: 2, mar: 3, marzo: 3, march: 3, apr: 4, aprile: 4, april: 4, mag: 5, maggio: 5, may: 5, giu: 6, giugno: 6, jun: 6, june: 6, lug: 7, luglio: 7, jul: 7, july: 7, ago: 8, agosto: 8, aug: 8, august: 8, set: 9, sett: 9, settembre: 9, sep: 9, sept: 9, september: 9, ott: 10, ottobre: 10, oct: 10, october: 10, nov: 11, novembre: 11, november: 11, dic: 12, dicembre: 12, dec: 12, december: 12 };
const NOMI_MESI = Object.keys(MESI).sort((a, b) => b.length - a.length).join('|');
// il mese deve finire lì: "entro 3 settimane" non è il 3 settembre (Sintesia, 21/12)
const DATA = new RegExp(`\\b(\\d{1,2})(?:°|º)?\\s*(?:[/.-]\\s*(\\d{1,2})|[\\s-]+(${NOMI_MESI})(?![a-zà-ù])\\.?)(?:\\s*[/.\\s-]\\s*(\\d{4}|\\d{2})\\b)?`, 'gi');
const EVENTO = /(?:scadenz\w*|scade\w*|entro(?: e non oltre)?(?: il| le ore [\d.:]+ del)?|candidature? (?:entro|fino)|termine(?: ultimo)?(?: per)?|fino al|valid[oa] fino|validit[aà]|deadline|apply by|closing date|recruiting day|open day|job day|career day|colloqui\w*|selezioni|evento|si terr[aà]|appuntamento|presentati|ti aspettiamo|il giorno|giornata)[^.\n]{0,40}$/i;

const iso = (d) => d.toISOString().slice(0, 10);

export function dateNelTesto(testo) {
  const out = [];
  for (const m of String(testo || '').matchAll(DATA)) {
    const g = +m[1];
    const mese = m[2] ? +m[2] : MESI[m[3].toLowerCase()];
    if (!mese || mese > 12 || g < 1 || g > 31) continue;
    let anno = m[4] ? +m[4] : null;
    if (anno && anno < 100) anno += 2000;
    // "68/99" (legge), "81/2008": non sono date
    if (m[2] && !m[4] && (g > 31 || +m[2] > 12)) continue;
    out.push({ g, mese, anno, i: m.index, testo: m[0] });
  }
  return out;
}

// data senza anno: l'anno di riferimento (pubblicazione); se così cadrebbe più di 45 giorni prima, è l'anno dopo
function completa({ g, mese, anno }, rif) {
  if (anno) return new Date(Date.UTC(anno, mese - 1, g));
  const r = new Date(`${rif}T00:00:00Z`);
  let d = new Date(Date.UTC(r.getUTCFullYear(), mese - 1, g));
  if (d < new Date(r.getTime() - 45 * 86400000)) d = new Date(Date.UTC(r.getUTCFullYear() + 1, mese - 1, g));
  return d;
}

/** Ritorna null o il motivo ("data nel titolo già passata: 20 NOVEMBRE"). oggi e pubblicato: "AAAA-MM-GG". */
export function scaduto({ titolo = '', testo = '', pubblicato = null, oggi }) {
  const rif = pubblicato || oggi;
  for (const d of dateNelTesto(titolo)) {
    // nel titolo: le date a sola cifra "15/03" valgono solo con il mese scritto o con l'anno (niente "Turno 2/3")
    if (d.testo.match(/^\d{1,2}\s*[/.-]\s*\d{1,2}$/)) continue;
    const quando = completa(d, rif);
    if (iso(quando) < oggi) return `data nel titolo già passata: ${d.testo.trim()}`;
  }
  const t = String(testo || '');
  for (const d of dateNelTesto(t)) {
    if (!EVENTO.test(t.slice(Math.max(0, d.i - 60), d.i))) continue;
    const quando = completa(d, rif);
    if (iso(quando) < oggi) return `data di scadenza o evento già passata: ${d.testo.trim()}`;
  }
  return null;
}
