// Cifre molto lontane dal ruolo (Christian, 23/12, 10:32): Rina "480 €/mese", Camunda 1.000 €, Alfasigma 5 €/ora erano online e trovate per caso.
// Ogni notte ogni cifra si confronta con quelle dello stesso ruolo (o, se sono poche, dello stesso settore). Se è molto lontana l'annuncio
// resta sospeso finché qualcuno non apre la pagina e lo segna in data/cifre-controllate.json.
import { MESTIERI, diMestiere } from './mestieri.js';

export const LIMITI = {
  servono: 8, // annunci a tempo pieno per fidarsi della mediana
  basso: 0.55, alto: 2.4,
  altoVertice: 4, // direttori, principal, vicepresidenti: più lontani, ma non senza limite
  bassoStage: 0.45, altoStage: 2.6,
  bassoPartTime: 0.25, // le ore non sono sempre scritte
};
const VERTICE = /\b(?:director|direttor\w*|direttric\w*|head of|vice president|vp|svp|principal|chief|c[etfoi]o|partner|country manager|general manager|dirigent\w*|executive director)\b/i;
export const centroAnnuo = (a) => { const r = a.ralAnnua || a.ral || {}; const da = r.da ?? r.a; const x = r.a ?? r.da; return da == null ? null : (da + x) / 2; };
const mediana = (l) => { const s = [...l].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

function gruppi(a) {
  if (a.stage) return ['stage'];
  const m = MESTIERI.find((x) => diMestiere(a, x));
  return [...(m ? [`ruolo ${m.nome}`] : []), `settore ${a.area}`];
}

export function medianePerRuolo(annunci) {
  const g = new Map();
  for (const a of annunci) {
    if (a.pubblico || a.partTime) continue;
    const c = centroAnnuo(a); if (!c) continue;
    for (const k of gruppi(a)) { if (!g.has(k)) g.set(k, []); g.get(k).push(c); }
  }
  return new Map([...g].filter(([, l]) => l.length >= LIMITI.servono).map(([k, l]) => [k, mediana(l)]));
}

// null se la cifra è nella norma o non c'è abbastanza da confrontare
export function lontanaDalRuolo(a, mediane) {
  const c = centroAnnuo(a); if (!c || a.pubblico) return null;
  const k = gruppi(a).find((x) => mediane.has(x)); if (!k) return null;
  const rapporto = c / mediane.get(k);
  const basso = a.partTime ? LIMITI.bassoPartTime : a.stage ? LIMITI.bassoStage : LIMITI.basso;
  const alto = a.stage ? LIMITI.altoStage : VERTICE.test(a.titolo) ? LIMITI.altoVertice : LIMITI.alto;
  if (rapporto >= basso && rapporto <= alto) return null;
  return { gruppo: k, mediana: Math.round(mediane.get(k)), rapporto: Math.round(rapporto * 100) / 100, motivo: `cifra molto lontana dal ${k}: ${String(Math.round(rapporto * 100) / 100).replace('.', ',')} volte la mediana` };
}
