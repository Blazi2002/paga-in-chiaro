// Lo stesso annuncio sotto due aziende diverse. Regola di Christian del 24/12, 16:12:
// 1. uno o due annunci uguali: si sospendono solo quelli e il giro va avanti (finiscono nel report della sera);
// 2. una fonte che ne porta almeno 3, e almeno metà dei suoi: la pubblicazione si ferma, come nel caso di Amazon del 21/12 (172 annunci dati a 202 aziende);
// 3. aziende dello stesso gruppo (gruppi in sources/aziende-nomi.json): resta l'annuncio dell'azienda scritta nel testo; se non è chiaro, sospeso.
// Si guarda tutto quello che si è letto, prima di togliere i doppioni: dopo resterebbe un'azienda sola, magari quella sbagliata.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { canonico, chiaveNome } from '../src/aziende.js';

export const FILE_STESSO = 'data/qualita/stesso-annuncio.json';
export const opzioniStesso = (f = 'sources/aziende-nomi.json') => { const d = JSON.parse(readFileSync(f, 'utf8')); return { canone: canonico(d), ammesse: d.stessiAnnunci || [], gruppi: Object.values(d.gruppi || {}) }; };
// per il cancello: i blocchi trovati dalla lettura di oggi e, per sicurezza, un secondo sguardo a quello che sta per andare online.
// Torna { blocchi, via }: via sono gli annunci ancora da togliere (di norma nessuno: li ha già tolti il giro)
export function problemi(jobs, opzioni = opzioniStesso(), file = FILE_STESSO) {
  const letto = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null; const oggi = letto && letto.giorno >= jobs.aggiornato ? letto : { blocchi: [] };
  const online = stessoAnnuncio(jobs.annunci.map((a) => ({ ...a, fonte: a.tramite || a.azienda, cifra: `${a.ral?.da}-${a.ral?.a}` })), opzioni);
  return { blocchi: [...(oggi.blocchi || []), ...online.blocchi].map((b) => ({ azienda: b.fonte, titolo: `${b.quanti} annunci su ${b.su} uguali a quelli di ${b.uguale}`, tipo: b.come })), via: new Set(online.sospesi.map(chiaveAnnuncio)) };
}
export const chiaveAnnuncio = (a) => `${a.id ?? a.url}|${a.tramite || a.azienda}`;

const piano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// l'indirizzo senza i parametri che dicono solo da dove si arriva; gli altri possono essere il numero dell'annuncio
export function indirizzo(u) {
  try { const x = new URL(u); for (const k of [...x.searchParams.keys()]) if (/^(?:utm_|gh_src|source|src|ref|lang|locale|ln$)/i.test(k)) x.searchParams.delete(k); x.searchParams.sort(); return `${x.host.replace(/^www\./, '')}${decodeURI(x.pathname).replace(/\/+$/, '')}${x.search}${/^#./.test(x.hash) ? x.hash : ''}`.toLowerCase(); } catch { return ''; }
}
export const MINIMO_TESTO = 300; // sotto, il testo è troppo corto per dire che due annunci sono lo stesso
export const BLOCCO = { annunci: 3, quota: 0.5 }; // una fonte con almeno 3 annunci di altri, e almeno metà dei suoi
const testoUguale = (a) => { const t = piano(a.testo); return t.length >= MINIMO_TESTO ? createHash('sha1').update(`${piano(a.titolo)}|${piano(a.luogo)}|${t}`).digest('hex') : null; };
// il nome è scritto nel titolo o nel testo; "Poste" dentro "Poste Italiane" vale per il nome più lungo
function scritte(annuncio, nomi) {
  let t = ` ${piano(`${annuncio.titolo} ${annuncio.testo || ''}`)} `; const out = [];
  for (const n of [...nomi].sort((a, b) => b.length - a.length)) if (n && t.includes(` ${n} `)) { out.push(n); t = t.replaceAll(` ${n} `, ' '); }
  return out;
}
// annunci: [{ id, azienda, tramite, cliente, fonte: nome della fonte, titolo, luogo, url, testo, cifra }]
// ammesse: coppie guardate a mano; gruppi: [[aziende dello stesso gruppo]]; fontiPrima: fonti che c'erano già ieri
export function stessoAnnuncio(annunci, { canone = (n) => n, ammesse = [], gruppi = [], fontiPrima = null } = {}) {
  const k = (n) => chiaveNome(canone(n)); const chi = (a) => k(a.tramite || a.azienda); const nomeDi = (a) => a.tramite || a.azienda;
  const ok = new Set(ammesse.map((c) => c.map(k).sort().join('|'))); const gruppoDi = new Map(); gruppi.forEach((g, i) => { for (const n of g) gruppoDi.set(k(n), i); });
  const stessoGruppo = (l) => l.every((n) => gruppoDi.has(n) && gruppoDi.get(n) === gruppoDi.get(l[0]));
  const sospesi = new Map(); const gruppo = new Map(); const uguali = new Map(); // uguali: fonte -> { annunci, con: { altra fonte: quanti }, come }
  const segna = (a, b, come) => { if (!uguali.has(a.fonte)) uguali.set(a.fonte, { annunci: new Set(), con: new Map(), come }); const u = uguali.get(a.fonte); u.annunci.add(a); u.con.set(b.fonte, (u.con.get(b.fonte) || new Set()).add(a)); };
  for (const [come, chiave] of [['stesso indirizzo', (a) => indirizzo(a.url)], ['stesso codice', (a) => a.id || null], ['stesso testo', testoUguale]]) {
    const per = new Map(); for (const a of annunci) { const x = chiave(a); if (x) { if (!per.has(x)) per.set(x, []); per.get(x).push(a); } }
    for (const l of per.values()) {
      const nomi = [...new Set(l.map(chi))]; if (nomi.length < 2) continue;
      // non sono un problema: le coppie guardate a mano, e l'agenzia che ripete l'annuncio dell'azienda cliente che dichiara
      const cattiva = (a, b) => chi(a) !== chi(b) && !ok.has([chi(a), chi(b)].sort().join('|')) && !(a.cliente && k(a.cliente) === chi(b)) && !(b.cliente && k(b.cliente) === chi(a));
      const dentro = l.filter((a) => l.some((b) => cattiva(a, b))); if (!dentro.length) continue;
      const loro = [...new Set(dentro.map(chi))];
      if (stessoGruppo(loro)) {
        const nel = new Set(dentro.flatMap((a) => scritte(a, loro))); const giusta = nel.size === 1 ? [...nel][0] : null;
        for (const a of dentro) if (chi(a) !== giusta) { const altra = dentro.find((b) => chi(b) !== chi(a)); gruppo.set(a, { a, come: giusta ? `stesso gruppo: nel testo c'è ${nomeDi(dentro.find((b) => chi(b) === giusta))}` : `stesso gruppo, il testo non dice quale: anche ${nomeDi(altra)}` }); }
        continue;
      }
      for (const a of dentro) for (const b of l) if (cattiva(a, b)) { segna(a, b, come); if (!sospesi.has(a)) sospesi.set(a, { a, come: `${come}: anche ${nomeDi(b)}` }); }
    }
  }
  const totali = new Map(); for (const a of annunci) totali.set(a.fonte, (totali.get(a.fonte) || 0) + 1);
  const troppi = (n, su) => n >= BLOCCO.annunci && n >= su * BLOCCO.quota; const piuUguale = (con) => [...con].sort((p, q) => q[1].size - p[1].size)[0][0];
  let blocchi = [...uguali].filter(([f, u]) => troppi(u.annunci.size, totali.get(f))).map(([fonte, u]) => ({ fonte, uguale: piuUguale(u.con), quanti: u.annunci.size, su: totali.get(fonte), come: u.come }));
  // il colpevole è chi è arrivato dopo: la fonte che c'era già si nomina solo se non ce n'è una nuova
  if (fontiPrima && blocchi.some((b) => !fontiPrima.has(b.fonte))) blocchi = blocchi.filter((b) => !fontiPrima.has(b.fonte));
  // fonte nuova: anche solo titolo, luogo e cifra uguali a quelli di un'altra azienda (il testo può essere rifatto). Uno o due possono essere un caso
  if (fontiPrima) {
    const firma = (a) => `${piano(a.titolo)}|${piano(a.luogo)}|${a.cifra || ''}`; const perFonte = new Map(); const altrui = new Map();
    for (const a of annunci) { if (!perFonte.has(a.fonte)) perFonte.set(a.fonte, []); perFonte.get(a.fonte).push(a); const f = firma(a); if (!altrui.has(f)) altrui.set(f, new Map()); altrui.get(f).set(a.fonte, a); }
    for (const [fonte, l] of perFonte) {
      if (fontiPrima.has(fonte) || blocchi.some((b) => b.fonte === fonte)) continue; const firme = new Set(l.map(firma)); const per = {};
      for (const f of firme) for (const [g, b] of altrui.get(f)) { const c = [chi(l[0]), chi(b)]; if (g !== fonte && c[0] !== c[1] && !ok.has([...c].sort().join('|')) && !stessoGruppo(c)) per[g] = (per[g] || 0) + 1; }
      for (const [g, n] of Object.entries(per)) if (troppi(n, firme.size)) blocchi.push({ fonte, uguale: g, quanti: n, su: firme.size, come: 'fonte nuova, stessi titoli, luoghi e cifre' });
    }
  }
  const via = new Map([...gruppo, ...sospesi]);
  return { blocchi: blocchi.sort((a, b) => b.quanti - a.quanti), sospesi: [...via.values()].map(({ a, come }) => ({ id: a.id, azienda: a.azienda, tramite: a.tramite, titolo: a.titolo, url: a.url, come })) };
}
