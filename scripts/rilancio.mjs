// Un solo giro completo al giorno (Christian, 23/12, 14:38): i rilanci usano i dati già letti e aprono solo le fonti nuove.
// Il giro completo salva tutto quello che ha letto in data-cache/letture.json.gz (cache privata, mai nel repository).
// Se quel file è di oggi, scripts/ingest.mjs va da solo in modo rilancio: nessuna fonte già letta si riapre.
// Il 23/12 il file non esisteva ancora: ricomponi() parte dagli annunci online e aggiunge i testi letti in giornata.
import { gzipSync, gunzipSync } from 'node:zlib';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

export const oggiRoma = (d = new Date()) => d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
export function salvaLetture(file, { grezzi, perFonte, chiusi = [] }, giorno = oggiRoma()) { writeFileSync(file, gzipSync(JSON.stringify({ giorno, perFonte, chiusi, grezzi }))); }
export function lettureDiOggi(file, giorno = oggiRoma()) {
  if (!existsSync(file)) return null;
  try { const d = JSON.parse(gunzipSync(readFileSync(file)).toString('utf8')); return d.giorno === giorno ? d : null; } catch { return null; }
}
// fonti da aprire in un rilancio: quelle collegate che il giro di oggi non ha provato (né lette, né bloccate, né rallentate)
export const fontiNuove = (elenco, perFonte) => { const gia = new Set(perFonte.map((f) => f.nome)); return elenco.filter((a) => !gia.has(a.nome)); };

// pubblicati: annunci online (entrano già normalizzati, con _gia); sospesi: data/da-guardare.json; cache: pagine lette oggi;
// testi: annunci riletti a mano oggi (repository privato), per id. fontiDaTesto: fonti di cui la cache ha tutti i testi di oggi (Synergie).
export function ricomponi({ pubblicati, sospesi, cache, testi = new Map(), giorno, fontiDaTesto = {}, idDi }) {
  const grezzi = []; const ripresi = new Set();
  const letta = (url) => { const c = cache.get(url); return c?.grezzo && c.visto === giorno ? { ...c.grezzo, controllaLink: true } : null; };
  for (const [nome, host] of Object.entries(fontiDaTesto)) for (const url of cache.keys()) {
    if (!url.includes(`//${host}/`)) continue; const g = letta(url); if (g) { grezzi.push({ ...g, _az: nome, _letto: true }); ripresi.add(idDi(g)); }
  }
  for (const s of sospesi) { if (ripresi.has(s.id)) continue; const g = letta(s.url) || testi.get(s.id); if (g) { grezzi.push({ ...g, _az: s.fonte, _letto: true }); ripresi.add(s.id); } }
  for (const a of pubblicati) if (!ripresi.has(a.id)) grezzi.push({ _gia: a, _az: a.tramite || a.azienda, titolo: a.titolo, luogo: a.luogo, url: a.url, fonte: a.fonte });
  return { grezzi, sospesiSenzaTesto: sospesi.filter((s) => !ripresi.has(s.id)) };
}
