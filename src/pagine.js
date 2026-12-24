// Pagine per Google: i conti. Lavoro (posto × settore) e Stipendi (settore, città). Solo dai dati già pubblicati.
import { chiaveNome, tipico, slugNome } from './aziende.js';
import { inSchede } from './gruppi.js';
import { MIN_AZIENDE, MESTIERI, statistica, entra, diMestiere } from './mestieri.js';

export const MIN_SCHEDE = 8; // sotto, la pagina non esiste: niente pagine vuote
export const QUASI_UGUALE = 0.8; // una regione fatta quasi tutta da una città sarebbe una pagina doppia
const chi = (a) => chiaveNome(a.cliente || a.azienda);
export const quanteAziende = (l) => new Set(l.map(chi)).size;
const posti = (a) => (a.sedi?.length ? a.sedi : [{ comune: a.citta, regione: a.regione }]);
export const aCitta = (a, citta) => posti(a).some((s) => s.comune === citta);
export const inRegione = (a, regione) => a.regione === regione || posti(a).some((s) => s.regione === regione);
export const slugPosto = (s) => slugNome(String(s).replace(/R&D/, 'ricerca').replace(/['’-]/g, ' '));

// luogo × settore con almeno 8 schede (un annuncio in più città vale una) di almeno 3 aziende
export function pagineLavoro(annunci) {
  const lavori = annunci.filter((a) => !a.stage && !a.pubblico && a.area && a.area !== 'Altro'); const out = [];
  const citta = new Set(lavori.flatMap((a) => posti(a).map((s) => s.comune)).filter(Boolean)); const regioni = new Set(lavori.flatMap((a) => [a.regione, ...posti(a).map((s) => s.regione)]).filter(Boolean)); const aree = [...new Set(lavori.map((a) => a.area))];
  const aggiungi = (tipo, luogo, l, regione) => { for (const area of aree) { const x = l.filter((a) => a.area === area); const s = inSchede(x, x); if (s.length >= MIN_SCHEDE && quanteAziende(x) >= MIN_AZIENDE) out.push({ tipo, luogo, regione, area, annunci: x, schede: s }); } };
  for (const c of citta) { const l = lavori.filter((a) => aCitta(a, c)); if (l.length >= MIN_SCHEDE) aggiungi('citta', c, l, l.find((a) => a.citta === c)?.regione || posti(l[0]).find((s) => s.comune === c)?.regione || null); }
  const inCitta = [...out]; for (const r of regioni) aggiungi('regione', r, lavori.filter((a) => inRegione(a, r)), null);
  const nomiCitta = new Set(inCitta.map((p) => slugPosto(p.luogo)));
  return out.filter((p) => p.tipo === 'citta' || !inCitta.some((q) => q.area === p.area && q.regione === p.luogo && q.annunci.length >= p.annunci.length * QUASI_UGUALE)).map((p) => ({ ...p, slug: `${slugPosto(p.luogo)}${p.tipo === 'regione' && nomiCitta.has(slugPosto(p.luogo)) ? '-regione' : ''}/${slugPosto(p.area)}` }));
}
const statoDi = (l, tutti) => { const t = tipico(l, tutti); const per = {}; for (const a of t.annunci) per[chi(a)] = (per[chi(a)] || 0) + 1; const [primo, n] = Object.entries(per).sort((a, b) => b[1] - a[1])[0] || [null, 0]; const aziende = Object.keys(per).length; const x = primo && t.annunci.find((a) => chi(a) === primo); return { ...t, aziende, basta: t.basta && t.n >= MIN_SCHEDE && aziende >= MIN_AZIENDE, dominante: n * 2 > t.n ? x.cliente || x.azienda : null }; };
// Stipendi: per settore in Italia, per città e regione con tutti i settori. Regole di "Quanto paga".
export function pagineStipendi(annunci) {
  const lavori = annunci.filter((a) => !a.stage && !a.pubblico); const out = [];
  for (const area of new Set(lavori.map((a) => a.area).filter((x) => x && x !== 'Altro'))) { const l = lavori.filter((a) => a.area === area); const s = statoDi(l, lavori); if (s.basta) out.push({ tipo: 'settore', nome: area, slug: slugPosto(area), stato: s, annunci: l }); }
  for (const c of new Set(lavori.map((a) => a.citta).filter(Boolean))) { const l = lavori.filter((a) => a.citta === c); const s = statoDi(l, lavori); if (s.basta) out.push({ tipo: 'citta', nome: c, slug: slugPosto(c), stato: s, annunci: l }); }
  return out;
}
export const perChiave = (l, chiave, tutti) => { const g = {}; for (const a of l) if (a[chiave] && a[chiave] !== 'Altro') (g[a[chiave]] ||= []).push(a); return Object.entries(g).map(([nome, x]) => ({ nome, ...statoDi(x, tutti) })).filter((x) => x.basta).sort((a, b) => b.mediana - a.mediana); };
// (solo quelli che stanno soprattutto lì: "Risorse umane" non va tra i mestieri Tech per qualche annuncio di software HR)
// i mestieri di un settore con abbastanza dati in Italia: la cifra è quella di "Quanto paga"
export const mestieriDi = (l, tutti, quanti = 12) => MESTIERI.map((x) => ({ x, qui: l.filter((a) => entra(a) && diMestiere(a, x)).length, ovunque: tutti.filter((a) => entra(a) && diMestiere(a, x)).length })).filter((y) => y.qui >= 3 && y.qui * 2 > y.ovunque).sort((a, b) => b.qui - a.qui).slice(0, quanti).map((y) => ({ id: y.x.id, nome: y.x.nome, ...(statistica(tutti, y.x).scelto || {}) })).filter((y) => y.mediana).sort((a, b) => b.mediana - a.mediana);
