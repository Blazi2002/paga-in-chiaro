// Dallo stipendio lordo al netto e ritorno, tutto nel browser: nessun dato parte da qui.
// Regole prese solo da fonti ufficiali; ogni anno ha le sue, con il collegamento e la data. Se una regola non è definitiva, `definitivo` è false e la pagina lo scrive.
// Il risultato è quello dell'anno intero "a regime": le addizionali di un anno si pagano in busta l'anno dopo, qui stanno nell'anno a cui si riferiscono.

export const REGOLE = {
  2026: {
    definitivo: true,
    scaglioni: [[28000, 0.23], [50000, 0.33], [Infinity, 0.43]],
    primaFascia: 56224, massimale: 122295, // INPS, circolare 6 del 30/1/2026
  },
  2027: {
    definitivo: false,
    perche: 'La legge di bilancio 2027 è passata alla Camera il 22 dicembre 2026 e aspetta il voto del Senato. I limiti INPS del 2027 escono di solito a fine gennaio: fino ad allora usiamo quelli del 2026.',
    scaglioni: [[28000, 0.23], [55000, 0.33], [Infinity, 0.43]],
    primaFascia: 56224, massimale: 122295,
  },
};
const cent = (v) => Math.round((v + Number.EPSILON) * 100) / 100;
// i rapporti delle detrazioni si prendono con quattro decimali, senza arrotondare (TUIR, art. 13, comma 6)
const quattro = (v) => Math.floor(v * 10000 + 1e-7) / 10000;

export function aScaglioni(imponibile, scaglioni) {
  let t = 0; let da = 0;
  for (const [fino, al] of scaglioni) { if (imponibile > da) t += (Math.min(imponibile, fino) - da) * al; da = fino; }
  return t;
}
export function contributi(lordo, { aliquota = 0.0949, dopo1995 = true } = {}, R) {
  const base = dopo1995 ? Math.min(lordo, R.massimale) : lordo;
  return base * aliquota + Math.max(0, base - R.primaFascia) * 0.01;
}
export function detrazioneLavoro(r) {
  if (r <= 0) return 0;
  let d = r <= 15000 ? 1955 : r <= 28000 ? 1910 + 1190 * quattro((28000 - r) / 13000) : r <= 50000 ? 1910 * quattro((50000 - r) / 22000) : 0;
  if (r > 25000 && r <= 35000) d += 65;
  return d;
}
// taglio del cuneo (legge 207/2024, commi 4-9): fino a 20.000 € una somma che non paga tasse, da 20.000 a 40.000 € una detrazione
export function cuneo(r) {
  if (r <= 0) return { somma: 0, detrazione: 0 };
  if (r <= 20000) return { somma: r * (r <= 8500 ? 0.071 : r <= 15000 ? 0.053 : 0.048), detrazione: 0 };
  if (r <= 32000) return { somma: 0, detrazione: 1000 };
  if (r <= 40000) return { somma: 0, detrazione: 1000 * quattro((40000 - r) / 8000) };
  return { somma: 0, detrazione: 0 };
}
export function addizionale(imponibile, a) {
  if (!a || imponibile <= (a.esenzione || 0)) return 0;
  return aScaglioni(imponibile, a.scaglioni);
}

// lordo = RAL dell'anno (già in proporzione alle ore, se part-time). fondo = quota del lavoratore al fondo pensione, in % della RAL
export function netto({ ral, anno = 2026, mensilita = 13, aliquota = 0.0949, dopo1995 = true, regionale = null, comunale = null, fondo = 0 }) {
  const R = REGOLE[anno]; const lordo = Math.max(0, Number(ral) || 0);
  const inps = cent(contributi(lordo, { aliquota, dopo1995 }, R));
  const pensione = cent(Math.min(lordo * fondo, 5300));
  const imponibile = cent(lordo - inps - pensione);
  const lorda = cent(aScaglioni(imponibile, R.scaglioni));
  const dLavoro = cent(detrazioneLavoro(imponibile)); const c = cuneo(imponibile);
  const dCuneo = cent(c.detrazione); const somma = cent(c.somma);
  const irpef = cent(Math.max(0, lorda - dLavoro - dCuneo));
  // trattamento integrativo: fino a 15.000 €, se l'imposta supera la detrazione per lavoro diminuita di 75 €
  const integrativo = imponibile <= 15000 && lorda > dLavoro - 75 ? 1200 : 0;
  // le addizionali si pagano solo se è dovuta l'IRPEF
  const regione = irpef > 0 ? cent(addizionale(imponibile, regionale)) : 0; const comune = irpef > 0 ? cent(addizionale(imponibile, comunale)) : 0;
  const annuo = cent(imponibile - irpef - regione - comune + somma + integrativo);
  return { anno, definitivo: R.definitivo, lordo, inps, pensione, imponibile, lorda, dLavoro, dCuneo, irpef, regione, comune, somma, integrativo, annuo, mese: cent(annuo / mensilita), mensilita };
}

// Dal netto al lordo: la RAL più bassa che dà almeno quel netto al mese. Il netto non cresce sempre col lordo (alle soglie dei bonus fa un gradino),
// quindi si cerca prima a passi di 100 € e poi si affina dentro il primo passo buono
export function lordoDaNetto(mese, opzioni = {}) {
  const f = (ral) => netto({ ...opzioni, ral }).mese; let su = null;
  for (let r = 0; r <= 400000; r += 100) if (f(r) >= mese) { su = r; break; }
  if (su === null) return null;
  let giu = Math.max(0, su - 100); while (su - giu > 1) { const m = Math.floor((su + giu) / 2); if (f(m) >= mese) su = m; else giu = m; }
  return su;
}
