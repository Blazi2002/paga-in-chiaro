// "Stipendio netto" (Christian, 23/12/2026, 00:16): dalla RAL al netto e ritorno, regole 2026. Tutto nel browser: nessun dato esce o si salva.
// Ogni numero qui sotto viene dal testo originale della norma (FONTI), letto il 23/12/2026. Il secondo calcolo, scritto a parte in Python,
// rilegge i documenti originali e deve dare gli stessi centesimi: test/dati/netto-casi.json.
import { PROVINCE } from './province.js';

export const ANNO = 2026;
const N = 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:';
export const FONTI = {
  irpef: { nome: 'Testo unico imposte sui redditi, art. 11', anno: 2026, link: `${N}decreto.del.presidente.della.repubblica:1986-12-22;917~art11` },
  famiglia: { nome: 'Testo unico imposte sui redditi, art. 12', anno: 2026, link: `${N}decreto.del.presidente.della.repubblica:1986-12-22;917~art12` },
  lavoro: { nome: 'Testo unico imposte sui redditi, art. 13', anno: 2026, link: `${N}decreto.del.presidente.della.repubblica:1986-12-22;917~art13` },
  cuneo: { nome: 'Legge 207/2024, art. 1, commi 4-9', anno: 2026, link: `${N}legge:2024-12-30;207~art1` },
  integrativo: { nome: 'Decreto-legge 3/2020, art. 1', anno: 2026, link: `${N}decreto.legge:2020-02-05;3~art1` },
  inps: { nome: 'INPS, circolare 6 del 2026', anno: 2026, link: 'https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2026/01/Circolare_15151/Allegati/16546_Circolare-numero-6-del-30-01-2026.pdf' },
  ivs: { nome: 'INPS, circolare 23 del 2007', anno: 2026, link: 'https://www.inps.it/bussola/visualizzadoc.aspx?sVirtuaLURL=%2Fcircolari%2FCircolare+numero+23+del+24-1-2007.htm' },
  apprendisti: { nome: 'INPS, circolare 91 del 2023', anno: 2026, link: 'https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2023/11/Circolare_14314/Allegati/14908_Circolare-numero-91-del-10-11-2023.pdf' },
  integrazioni: { nome: 'INPS, circolare 76 del 2022', anno: 2026, link: 'https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2022/06/Circolare_13870/Allegati/15008_Circolare-numero-76-del-30-06-2022.pdf' },
  regionale: { nome: 'Dipartimento delle Finanze, addizionale regionale', anno: 2026, link: 'https://www1.finanze.gov.it/finanze2/dipartimentopolitichefiscali/fiscalitalocale/addregirpef/addregirpef.php?reg=' },
  comunale: { nome: 'Dipartimento delle Finanze, addizionale comunale', anno: 2026, link: 'https://www1.finanze.gov.it/finanze2/dipartimentopolitichefiscali/fiscalitalocale/nuova_addcomirpef/download/tabella.htm' },
  fondo: { nome: 'Decreto legislativo 252/2005, art. 8', anno: 2026, link: `${N}decreto.legislativo:2005-12-05;252~art8` },
  buoni: { nome: 'Testo unico imposte sui redditi, art. 51', anno: 2026, link: `${N}decreto.del.presidente.della.repubblica:1986-12-22;917~art51` },
  premio: { nome: 'Legge 199/2025, art. 1, comma 9; legge 208/2015, art. 1, commi 182-187', anno: 2026, link: `${N}legge:2025-12-30;199~art1` },
};

export const R = {
  scaglioni: [[28000, 23], [50000, 33], [null, 43]],
  ivs: 9.19, ivsApprendisti: 5.84, cigs: 0.30, fisFino5: 0.50 / 3, fisOltre5: 0.80 / 3, aggiuntiva: 1, primaFascia: 56224, massimale: 122295,
  fondoMax: 5300, buonoCarta: 4, buonoElettronico: 10, premioMax: 5000, premioAliquota: 1, premioRedditoMax: 80000,
};
const G = [28000, 50000, null]; const Q = [15000, 28000, 50000, null]; const sc = (l, a) => a.map((x, i) => [l[i], x]);
// Addizionali regionali 2026: codice del Dipartimento, scaglioni e, dove serve, regola propria (r = reddito imponibile, f = famiglia)
const quotaFigli = (f, n) => n * f.quota;
export const REGIONI = {
  Abruzzo: { cod: '01', al: sc(G, [1.67, 2.87, 3.33]) },
  Basilicata: { cod: '02', al: 1.23 },
  'Provincia di Bolzano': { cod: '03', al: sc(G, [1.23, 1.23, 1.73]), detrae: (r, f) => (r <= 90000 ? 430.5 + 340 * quotaFigli(f, f.figli) : 0) + (r > 50000 ? Math.min(125, (125 * (r - 50000)) / 25000) : 0) },
  Calabria: { cod: '04', al: 1.73 },
  Campania: { cod: '05', al: sc(Q, [1.73, 2.96, 3.20, 3.33]), detrae: (r, f) => (r <= 28000 && f.figli >= 2 ? 30 * quotaFigli(f, f.figli) : 0) },
  'Emilia-Romagna': { cod: '06', al: sc(Q, [1.33, 1.93, 2.78, 3.33]) },
  'Friuli-Venezia Giulia': { cod: '07', al: (r) => (r <= 15000 ? 0.70 : 1.23) },
  Lazio: { cod: '08', al: (r) => (r <= 28000 ? 1.73 : sc([15000, null], [1.73, 3.33])), detrae: (r) => (r > 28000 && r <= 30000 ? 60 : 0) },
  Liguria: { cod: '09', al: sc(G, [1.23, 3.18, 3.23]) },
  Lombardia: { cod: '10', al: sc(Q, [1.23, 1.58, 1.72, 1.73]) },
  Marche: { cod: '11', al: sc(Q, [1.23, 1.53, 1.70, 1.73]) },
  Molise: { cod: '12', al: sc(Q, [2.03, 2.23, 3.63, 3.63]) },
  Piemonte: { cod: '13', al: sc(Q, [1.62, 2.68, 3.31, 3.33]), detrae: (r, f) => (f.figliSotto30 > 2 ? 100 * quotaFigli(f, f.figliSotto30) : 0) },
  Puglia: { cod: '14', al: sc(Q, [1.33, 2.13, 3.23, 3.33]), detrae: (r, f) => (f.figli > 3 ? 20 * quotaFigli(f, f.figli) : 0) },
  Sardegna: { cod: '15', al: 1.23, detrae: (r, f) => (r <= 50000 ? 200 * quotaFigli(f, f.minorenni) : 0) },
  Sicilia: { cod: '16', al: 1.23 },
  Toscana: { cod: '17', al: sc(Q, [1.42, 1.43, 3.32, 3.33]) },
  'Provincia di Trento': { cod: '18', al: (r) => (r <= 30000 ? 0 : sc([50000, null], [1.23, 1.73])), detrae: (r, f) => (r <= 50000 ? 246 * quotaFigli(f, f.figli) : 0) },
  Umbria: { cod: '19', al: (r) => (r <= 28000 ? 1.23 : sc(Q, [1.73, 3.02, 3.12, 3.33])), detrae: (r) => (r > 28000 && r <= 50000 ? 150 : 0) },
  "Valle d'Aosta": { cod: '20', al: (r) => (r <= 15000 ? 0 : 1.23) },
  Veneto: { cod: '21', al: 1.23 },
};
const SARDEGNA = { OT: 1, OG: 1, VS: 1, CI: 1, SU: 1 };
export const regioneDi = (pr) => (pr === 'TN' ? 'Provincia di Trento' : pr === 'BZ' ? 'Provincia di Bolzano' : SARDEGNA[pr] ? 'Sardegna' : PROVINCE[pr]?.[1] || null);

const c2 = (x) => Math.round((x + (x < 0 ? -1e-7 : 1e-7)) * 100) / 100; // al centesimo, mezzo centesimo in su
const q4 = (x) => Math.floor(x * 1e4 + 1e-7) / 1e4; // "si assume nelle prime quattro cifre decimali"
export function aScaglioni(r, al) { if (typeof al === 'number') return (r * al) / 100; let t = 0; let da = 0; for (const [a, p] of al) { const su = a ?? Infinity; if (r > da) t += ((Math.min(r, su) - da) * p) / 100; da = su; } return t; }

// quota dei contributi a carico del lavoratore, in % (senza l'aliquota aggiuntiva): voce per voce
export function aliquoteInps({ contratto, dipendenti, settore, aliquotaPropria }) {
  if (aliquotaPropria != null) return { pensione: aliquotaPropria, altre: 0 };
  const cigs = dipendenti === 'oltre15' ? R.cigs : 0; const fis = settore === 'servizi' ? (dipendenti === 'fino5' ? R.fisFino5 : R.fisOltre5) : 0;
  return { pensione: contratto === 'apprendistato' ? R.ivsApprendisti : R.ivs, altre: cigs + fis };
}
export const BASE = { mensilita: 13, partTime: 100, contratto: 'normale', dipendenti: 'oltre15', settore: 'industria', aliquotaPropria: null, primaDel1996: false, regione: 'Lombardia', comunale: { esente: 0, al: 0 }, coniuge: false, figliSotto18: 0, figli18_20: 0, figli21_29: 0, quotaFigli: 100, ascendenti: 0, fondoPct: 0, fondoAziendaPct: 0, buono: 0, buonoCarta: false, buoniGiorni: 220, premio: 0 };

export function detrazioneLavoro(r) {
  let d = 0;
  if (r <= 0) return 0; if (r <= 15000) d = 1955; else if (r <= 28000) d = 1910 + 1190 * q4((28000 - r) / 13000); else if (r <= 50000) d = 1910 * q4((50000 - r) / 22000);
  return c2(d) + (r > 25000 && r <= 35000 ? 65 : 0);
}
export function detrazioneConiuge(r) {
  if (r <= 0) return 800; let d = 0;
  if (r <= 15000) d = r === 15000 ? 690 : 800 - 110 * q4(r / 15000); else if (r <= 40000) d = 690; else if (r <= 80000) d = 690 * q4((80000 - r) / 40000);
  const più = r > 29000 && r <= 29200 ? 10 : r > 29200 && r <= 34700 ? 20 : r > 34700 && r <= 35000 ? 30 : r > 35000 && r <= 35100 ? 20 : r > 35100 && r <= 35200 ? 10 : 0;
  return c2(d) + più;
}
export function detrazioneFigli(r, n, quota) { if (!n) return 0; const tetto = 95000 + 15000 * (n - 1); const q = q4((tetto - r) / tetto); return q > 0 && q < 1 ? c2(950 * n * q * quota) : 0; }
export function detrazioneAscendenti(r, n) { if (!n) return 0; const q = q4((80000 - r) / 80000); return q > 0 && q < 1 ? c2(750 * n * q) : 0; }

export function netto(ralPiena, opzioni = {}) {
  const o = { ...BASE, ...opzioni }; const ral = c2((ralPiena * o.partTime) / 100);
  const quota = o.quotaFigli / 100; const f = { quota, minorenni: o.figliSotto18, figli: o.figliSotto18 + o.figli18_20 + o.figli21_29, figliSotto30: o.figliSotto18 + o.figli18_20 + o.figli21_29 };
  const buoniTassati = c2(Math.max(0, o.buono - (o.buonoCarta ? R.buonoCarta : R.buonoElettronico)) * o.buoniGiorni); const premio = Math.min(R.premioMax, Math.max(0, o.premio));
  // 1. contributi INPS
  const i = aliquoteInps(o); const base = ral + buoniTassati; const tetto = o.primaDel1996 ? Infinity : R.massimale;
  const contributi = (b) => c2((Math.min(b, tetto) * i.pensione) / 100) + c2((b * i.altre) / 100) + c2((Math.max(0, Math.min(b, tetto) - R.primaFascia) * R.aggiuntiva) / 100);
  const pensione = c2((Math.min(base, tetto) * i.pensione) / 100); const altre = c2((base * i.altre) / 100); const aggiuntiva = c2((Math.max(0, Math.min(base, tetto) - R.primaFascia) * R.aggiuntiva) / 100);
  const inps = c2(pensione + altre + aggiuntiva);
  // 2. fondo pensione: si deduce fino a 5.300 euro, contando anche la quota dell'azienda
  const fondo = c2((ral * o.fondoPct) / 100); const fondoAzienda = c2((ral * o.fondoAziendaPct) / 100); const dedotto = Math.max(0, Math.min(fondo, c2(R.fondoMax - fondoAzienda))); const fondoTassato = Math.max(0, c2(fondoAzienda - R.fondoMax));
  const r = Math.max(0, c2(base - inps - dedotto + fondoTassato));
  // 3. IRPEF e detrazioni
  const lorda = c2(aScaglioni(r, R.scaglioni)); const dLav = detrazioneLavoro(r); const dCon = o.coniuge ? detrazioneConiuge(r) : 0; const dFig = detrazioneFigli(r, o.figli21_29, quota); const dAsc = detrazioneAscendenti(r, o.ascendenti);
  const dCuneo = r > 20000 && r <= 32000 ? 1000 : r > 32000 && r <= 40000 ? c2((1000 * (40000 - r)) / 8000) : 0;
  const irpef = Math.max(0, c2(lorda - dLav - dCon - dFig - dAsc - dCuneo));
  // 4. somme che si aggiungono al netto
  const cuneo = r > 0 && r <= 20000 ? c2((r * (r <= 8500 ? 7.1 : r <= 15000 ? 5.3 : 4.8)) / 100) : 0;
  const fam = dCon + dFig + dAsc; const integrativo = r <= 15000 ? (lorda > dLav - 75 ? 1200 : 0) : r <= 28000 ? Math.min(1200, Math.max(0, c2(fam + dLav - lorda))) : 0;
  // 5. addizionali: dovute solo se è dovuta l'IRPEF
  const reg = REGIONI[o.regione]; const alR = typeof reg.al === 'function' ? reg.al(r) : reg.al; const dovuta = irpef > 0;
  const regionale = dovuta ? Math.max(0, c2(c2(aScaglioni(r, alR)) - c2(reg.detrae ? reg.detrae(r, f) : 0))) : 0;
  const comunale = dovuta && r > (o.comunale.esente || 0) ? c2(aScaglioni(r, o.comunale.al)) : 0;
  const annuo = c2(ral - inps - fondo - irpef - regionale - comunale + cuneo + integrativo);
  // 6. premio di risultato: contributi INPS come il resto, poi 1% al posto dell'IRPEF
  const premioInps = premio ? c2(contributi(base + premio) - contributi(base)) : 0; const premioImposta = c2(((premio - premioInps) * R.premioAliquota) / 100); const premioNetto = c2(premio - premioInps - premioImposta);
  return { ral, mensilita: o.mensilita, annuo, mese: c2(annuo / o.mensilita), inps, pensione, altre, aggiuntiva, fondo, dedotto, imponibile: r, lorda, dLav, dCon, dFig, dAsc, dCuneo, irpef, regionale, comunale, cuneo, integrativo, premio, premioInps, premioImposta, premioNetto, buoni: c2(o.buono * o.buoniGiorni), buoniTassati, aliquote: i };
}

// da netto al mese a RAL: la RAL più bassa, in euro interi, che dà almeno quel netto
export function lordoDaNetto(mese, opzioni = {}) {
  if (!(mese > 0)) return null; const da = (x) => netto(x, opzioni).mese; const PASSO = 100;
  let k = 0; while (da(k) < mese) { k += PASSO; if (k > 1000000) return null; }
  for (let x = Math.max(0, k - PASSO); x <= k; x++) if (da(x) >= mese) return x;
  return k;
}
