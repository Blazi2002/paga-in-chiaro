// Lo stesso annuncio sotto due aziende diverse, o una fonte nuova con gli annunci di un'altra: la pubblicazione si ferma (24/12, 15:54).
// Il 21/12 la ricerca del lunedì aveva dato i 172 annunci di Amazon a 202 aziende. Si guarda tutto quello che si è letto, prima di togliere i
// doppioni: dopo resterebbe un'azienda sola, magari quella sbagliata.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { canonico, chiaveNome } from '../src/aziende.js';

export const FILE_STESSO = 'data/qualita/stesso-annuncio.json';
export const opzioniStesso = (f = 'sources/aziende-nomi.json') => { const d = JSON.parse(readFileSync(f, 'utf8')); return { canone: canonico(d), ammesse: d.stessiAnnunci || [] }; };
// per il cancello: quello che ha trovato la lettura di oggi, più un secondo sguardo a quello che sta per andare online
export function problemi(jobs, opzioni = opzioniStesso(), file = FILE_STESSO) {
  const letto = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null; const oggi = letto && letto.giorno >= jobs.aggiornato ? letto : { coppie: [], nuove: [] };
  const online = stessoAnnuncio(jobs.annunci.map((a) => ({ ...a, fonte: a.tramite || a.azienda, cifra: `${a.ral?.da}-${a.ral?.a}` })), opzioni); const visti = new Map(); const doppi = [];
  for (const a of jobs.annunci) { if (visti.has(a.id)) doppi.push({ aziende: [visti.get(a.id).azienda, a.azienda], come: 'stesso codice', quanti: 1, esempi: [{ titolo: a.titolo, url: [a.url] }] }); visti.set(a.id, a); }
  return [...oggi.coppie, ...online.coppie, ...doppi].map((c) => ({ azienda: c.aziende.join(' e '), titolo: c.esempi[0]?.titolo || '', tipo: `${c.come}${c.quanti > 1 ? `, ${c.quanti} annunci` : ''}` }))
    .concat(oggi.nuove.map((n) => ({ azienda: `${n.fonte}, fonte nuova`, titolo: `${n.quanti} annunci su ${n.su} uguali a quelli di ${n.uguale}`, tipo: 'fonte nuova' })));
}

const piano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// l'indirizzo senza i parametri che dicono solo da dove si arriva; gli altri possono essere il numero dell'annuncio
export function indirizzo(u) {
  try { const x = new URL(u); for (const k of [...x.searchParams.keys()]) if (/^(?:utm_|gh_src|source|src|ref|lang|locale|ln$)/i.test(k)) x.searchParams.delete(k); x.searchParams.sort(); return `${x.host.replace(/^www\./, '')}${decodeURI(x.pathname).replace(/\/+$/, '')}${x.search}${/^#./.test(x.hash) ? x.hash : ''}`.toLowerCase(); } catch { return ''; }
}
export const MINIMO_TESTO = 300; // sotto, il testo è troppo corto per dire che due annunci sono lo stesso
const testoUguale = (a) => { const t = piano(a.testo); return t.length >= MINIMO_TESTO ? createHash('sha1').update(`${piano(a.titolo)}|${piano(a.luogo)}|${t}`).digest('hex') : null; };
// annunci: [{ azienda, tramite, fonte: nome della fonte, titolo, luogo, url, testo, cifra }]
// decisi: { uguali: { nome: [altri] } } di sources/aziende-nomi.json; ammesse: coppie guardate a mano
export function stessoAnnuncio(annunci, { canone = (n) => n, ammesse = [], fontiPrima = null } = {}) {
  const chi = (a) => chiaveNome(canone(a.tramite || a.azienda)); const ok = new Set(ammesse.map((c) => c.map((n) => chiaveNome(canone(n))).sort().join('|'))); const coppie = new Map();
  const segna = (a, b, come) => { const k = [chi(a), chi(b)].sort().join('|'); if (ok.has(k)) return; if (!coppie.has(k)) coppie.set(k, { aziende: [a.tramite || a.azienda, b.tramite || b.azienda], come, quanti: 0, esempi: [] }); const c = coppie.get(k); c.quanti++; if (c.esempi.length < 3) c.esempi.push({ titolo: a.titolo, url: [a.url, b.url] }); };
  for (const [come, chiave] of [['stesso indirizzo', (a) => indirizzo(a.url)], ['stesso testo', testoUguale]]) {
    const per = new Map();
    for (const a of annunci) { const k = chiave(a); if (!k) continue; if (!per.has(k)) per.set(k, new Map()); const m = per.get(k); const n = chi(a); if (!m.has(n)) { for (const b of m.values()) segna(b, a, come); m.set(n, a); } }
  }
  // fonte nuova: titolo, luogo e cifra uguali a quelli di un'altra azienda, per almeno 3 annunci e metà dei suoi. Uno solo può essere un caso
  const nuove = [];
  if (fontiPrima) {
    const firma = (a) => `${piano(a.titolo)}|${piano(a.luogo)}|${a.cifra || ''}`; const perFonte = new Map(); const altrui = new Map();
    for (const a of annunci) { if (!perFonte.has(a.fonte)) perFonte.set(a.fonte, []); perFonte.get(a.fonte).push(a); const f = firma(a); if (!altrui.has(f)) altrui.set(f, new Map()); altrui.get(f).set(a.fonte, a); }
    for (const [fonte, l] of perFonte) { if (fontiPrima.has(fonte)) continue; const per = {}; for (const f of new Set(l.map(firma))) for (const [g, b] of altrui.get(f)) if (g !== fonte && chi(b) !== chi(l[0])) per[g] = (per[g] || 0) + 1; const unici = new Set(l.map(firma)).size; for (const [g, n] of Object.entries(per)) if (n >= 3 && n * 2 >= unici && !ok.has([chi(l[0]), chiaveNome(canone(g))].sort().join('|'))) nuove.push({ fonte, uguale: g, quanti: n, su: unici }); }
  }
  return { coppie: [...coppie.values()].sort((a, b) => b.quanti - a.quanti), nuove };
}
