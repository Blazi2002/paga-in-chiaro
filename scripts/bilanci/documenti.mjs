// Ogni mese (ogni settimana da marzo a luglio): i documenti da cui vengono le cifre ci sono ancora, e sono gli stessi? Se un link è rotto o il
// documento è cambiato, le sue cifre si sospendono finché non si ricontrollano (Christian, 24/12, 16:12, punto n). Non mette mai online cifre nuove.
// Un sito che non risponde non è un link rotto: si riprova la volta dopo, e alla terza di fila si sospende.
import { FILE_BILANCI } from './tutte.mjs';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { richiesta } from '../rete.mjs';
export function giudizio(d, risposta) { // risposta: { stato, byte } oppure { errore }
  if (risposta.errore) return (d.mute || 0) >= 2 ? 'il documento non risponde da tre controlli' : null;
  if ([404, 410].includes(risposta.stato)) return 'il link al documento non funziona più';
  if (risposta.stato === 200 && d.byte && risposta.byte && risposta.byte !== d.byte) return 'il documento è cambiato';
  return null;
}
export function applica(dati, risposte, oggi) {
  const note = [];
  for (const [az, b] of Object.entries(dati.aziende)) for (const [y, d] of Object.entries(b.documenti)) {
    const r = risposte[`${az} ${y}`]; if (!r) continue; const no = giudizio(d, r); d.controllato = oggi; if (r.errore) d.mute = (d.mute || 0) + 1; else delete d.mute;
    if (no) { note.push(`${az} ${y}: ${no}`); for (const [anno, l] of Object.entries(b.cifre)) for (const c of Object.values(l)) if (c.doc === y || (!b.documenti[c.doc] && anno === y)) c.sospesa = no; }
  }
  return note;
}
if (process.argv[1]?.endsWith('documenti.mjs')) {
  for (const F of FILE_BILANCI.filter((x) => existsSync(x))) {
  const dati = JSON.parse(readFileSync(F, 'utf8')); const risposte = {}; const l = Object.entries(dati.aziende).flatMap(([az, b]) => Object.entries(b.documenti).map(([y, d]) => [`${az} ${y}`, d]));
  const per = new Map(); for (const x of l) { const h = new URL(x[1].pdf).host; per.set(h, [...(per.get(h) || []), x]); }
  await Promise.all([...per.values()].map(async (q) => { for (const [k, d] of q) try { const r = await richiesta(d.pdf, { metodo: 'HEAD', ms: 60000, tentativi: 1 }); let s = r; for (let i = 0; i < 5 && [301, 302, 303, 307, 308].includes(s.status); i++) s = await richiesta(new URL(s.headers.get('location'), s.url || d.pdf).href, { metodo: 'HEAD', ms: 60000, tentativi: 1 }); const n = Number(s.headers.get('content-length')); risposte[k] = { stato: s.status, byte: /pdf/i.test(s.headers.get('content-type') || '') && !s.headers.get('content-encoding') && n > 0 ? n : null }; } catch (e) { risposte[k] = { errore: e.message }; } }));
  const note = applica(dati, risposte, new Date().toISOString().slice(0, 10)); if (!process.argv.includes('--prova')) writeFileSync(F, `${JSON.stringify(dati, null, 1)}\n`);
  const stati = {}; for (const r of Object.values(risposte)) { const k = r.errore ? 'non risponde' : `${r.stato}${r.byte ? '' : ' senza misura'}`; stati[k] = (stati[k] || 0) + 1; }
  console.log(`Documenti controllati: ${l.length}. ${Object.entries(stati).map(([k, n]) => `${k}: ${n}`).join(', ')}`); for (const n of note) console.log(`::warning::Bilanci: ${n}`); for (const [k, r] of Object.entries(risposte)) if (r.errore) console.log(`${k}: ${r.errore}`);
  }
}
