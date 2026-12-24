// Sezione "Aziende" (richiesta del 24/12, 01:47): una pagina per ogni azienda con almeno 3 annunci, solo con dati che abbiamo già.
// Qui i conti, senza pagine: chi è la stessa azienda, lo stipendio tipico offerto, ruoli, città, stage, benefit.
import { entra, senzaLordo, mediana, centro, plausibili, senzaDoppioni, diMestiere, MESTIERI, PLAUSIBILE, MIN_ANNUNCI } from './mestieri.js';
import { inSchede } from './gruppi.js';
import { delGruppoEscluso } from './gruppo-escluso.js';

export const MIN_PAGINA = 3;
const FORMA = /\b(?:s\.?\s?p\.?\s?a\.?|s\.?\s?r\.?\s?l\.?\s?s?\.?|s\.?\s?a\.?\s?s\.?|s\.?\s?n\.?\s?c\.?|soc(?:iet[aà]|\.)? (?:cooperativa|coop\.?|benefit|per azioni)|s\.?\s?b\.?|gmbh|ltd|limited|inc|llc|plc|unipersonale|a socio unico)(?=$|[\s,.)-])\.?/gi;
const piano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').toLowerCase().replace(/&/g, ' e ').replace(/[^a-z0-9]+/g, ' ').trim();
// "Ferrero S.p.A.", "FERRERO" e "Ferrero" sono la stessa azienda. Le altre differenze ("Var" e "Var Group") si decidono a mano in sources/aziende-nomi.json.
export const chiaveNome = (nome) => piano(String(nome || '').replace(/(?<=\S)[\s,]+(?=\S)/g, ' ').replace(FORMA, ' ')) || piano(nome);
export const slugNome = (nome) => chiaveNome(nome).replace(/ /g, '-');
// nomi che, tolti "Italia", "Group" e simili, diventano uguali: qualcuno deve dire se sono la stessa azienda
const GENERICHE = /\b(?:italia|italy|italiana|group|gruppo|holding|international|europe|aero)\b/g;
export function nomiVicini(nomi, decisi = {}) {
  const diverse = new Set((decisi.diverse || []).map((c) => c.map(chiaveNome).sort().join('|'))); const per = new Map();
  for (const n of new Set(nomi)) { const k = chiaveNome(n).replace(GENERICHE, ' ').replace(/ /g, ''); if (k.length > 1) per.set(k, [...(per.get(k) || []), n]); }
  const canone = canonico(decisi); const out = [];
  for (const l of per.values()) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const [a, b] = [canone(l[i]), canone(l[j])].map(chiaveNome); if (a !== b && !diverse.has([a, b].sort().join('|'))) out.push([l[i], l[j]]); }
  return out;
}
export function canonico(decisi = {}) {
  const m = new Map(); for (const [giusto, altri] of Object.entries(decisi.uguali || {})) for (const x of [giusto, ...altri]) m.set(chiaveNome(x), giusto);
  return (nome) => m.get(chiaveNome(nome)) || nome;
}

// l'azienda di un annuncio: chi lo pubblica. Un annuncio "tramite" resta all'agenzia, che è segnata come agenzia.
export function perAzienda(annunci, decisi = {}) {
  const canone = canonico(decisi); const per = new Map();
  for (const a of annunci) {
    if (a.pubblico || !a.azienda || delGruppoEscluso(a.azienda, a.cliente, a.tramite)) continue;
    const nome = canone(a.azienda); const k = chiaveNome(nome); if (!k) continue;
    if (!per.has(k)) per.set(k, { chiave: k, nomi: {}, annunci: [], deciso: nome !== a.azienda ? nome : null });
    const x = per.get(k); x.nomi[a.azienda] = (x.nomi[a.azienda] || 0) + 1; if (nome !== a.azienda) x.deciso = nome; x.annunci.push(a);
  }
  return [...per.values()].map((x) => ({ ...x, nome: x.deciso || Object.entries(x.nomi).sort((p, q) => q[1] - p[1] || p[0].localeCompare(q[0], 'it'))[0][0] }));
}

// Stipendio tipico con le regole di "Quanto paga": solo RAL annua completa, tempo pieno, niente stage, niente cifre "variabile compreso" o minime
// del contratto; annunci uguali in più città contano una volta; almeno 5. La regola delle 3 aziende qui non può valere: l'azienda è una.
// Chi non scrive "lordo" si confronta con chi fa lo stesso mestiere in tutta Italia, non con gli altri ruoli dell'azienda.
export function tipico(annunci, tutti = annunci) {
  const buoni = annunci.filter(entra); const v = new Set();
  const unici = buoni.filter((a) => { const k = a.g != null ? `gruppo ${a.g}` : `${chiaveNome(a.cliente || a.azienda)}|${piano(a.titolo)}|${a.citta || a.regione || ''}|${a.ral.da}|${a.ral.a}`; if (v.has(k)) return false; v.add(k); return true; });
  const l = unici.filter((a) => {
    if (!senzaLordo(a)) return true; const x = MESTIERI.find((m) => diMestiere(a, m));
    return x ? plausibili([a], nelMestiere(tutti, x)).length > 0 : centro(a) >= PLAUSIBILE.min && centro(a) <= PLAUSIBILE.max;
  });
  const c = l.map(centro); const basta = l.length >= MIN_ANNUNCI;
  return { n: l.length, basta, annunci: l, valori: c, senzaLordo: l.filter(senzaLordo).length, mediana: basta ? mediana(c) : null, media: basta ? c.reduce((p, q) => p + q, 0) / c.length : null,
    min: basta ? Math.min(...l.map((a) => a.ral.da)) : null, max: basta ? Math.max(...l.map((a) => a.ral.a)) : null };
}
const MEMO = new WeakMap();
function nelMestiere(tutti, x) { if (!MEMO.has(tutti)) MEMO.set(tutti, new Map()); const m = MEMO.get(tutti); if (!m.has(x.id)) m.set(x.id, senzaDoppioni(tutti.filter((a) => entra(a) && diMestiere(a, x)))); return m.get(x.id); }

const conta = (l) => { const c = new Map(); for (const x of l) if (x) c.set(x, (c.get(x) || 0) + 1); return [...c].map(([nome, n]) => ({ nome, n })).sort((a, b) => b.n - a.n || a.nome.localeCompare(b.nome, 'it')); };
const postiDi = (a) => (a.sedi?.length ? a.sedi.map((s) => s.comune) : [a.citta || a.regione]);
export function riassunto(x, tutti) {
  const lavori = x.annunci.filter((a) => !a.stage); const stage = x.annunci.filter((a) => a.stage);
  // agenzia: annunci per aziende clienti; quelli per lavorare nell'agenzia stessa si contano a parte
  const perClienti = x.annunci.filter((a) => a.tramite); const agenzia = perClienti.length > 0;
  const schede = inSchede(lavori, lavori); const per = new Map(); for (const a of schede) { const k = a.area || 'Altro'; if (!per.has(k)) per.set(k, []); per.get(k).push(a); }
  const quanti = (l) => l.reduce((t, a) => t + (a.posti?.length || 1), 0);
  const ordine = (a) => (a.ralAnnua?.da != null || a.ralAnnua?.a != null ? ((a.ralAnnua.da ?? a.ralAnnua.a) + (a.ralAnnua.a ?? a.ralAnnua.da)) / 2 : 0);
  return { nome: x.nome, chiave: x.chiave, slug: x.chiave.replace(/ /g, '-'), nomi: Object.keys(x.nomi), n: x.annunci.length, lavori: lavori.length, minimi: lavori.filter((a) => a.ral.minimoCcnl).length, schede: schede.length, stage: inSchede(stage, stage), nStage: stage.length, agenzia, perSe: agenzia ? x.annunci.length - perClienti.length : 0,
    tipico: tipico(lavori, tutti), ruoli: [...per].map(([area, l]) => ({ area, posti: quanti(l), schede: l.sort((a, b) => ordine(b) - ordine(a) || a.titolo.localeCompare(b.titolo, 'it')) })).sort((a, b) => b.posti - a.posti || a.area.localeCompare(b.area, 'it')),
    citta: conta(x.annunci.flatMap(postiDi)), senzaCitta: x.annunci.filter((a) => !a.citta && !a.regione && !a.sedi?.length).length, benefit: conta(x.annunci.flatMap((a) => [...new Set(a.benefit || [])])) };
}
