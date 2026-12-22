// Lingua di un annuncio e versioni tradotte dello stesso posto (Christian, 22/12, 19:33).
// CNH pubblica ogni posto in 5-6 lingue: 69 schede per una quindicina di posti. Online ne resta una sola: italiano, poi inglese, poi le altre.
const PAROLE = {
  it: 'il lo la gli le di del della dei delle che per con una sono nel nella alla ai al si come più anche presso o e è offriamo ricerca esperienza lavoro',
  en: 'the of and to in for with is are you your we our will as on be this that or have work experience team from at',
  de: 'der die das und mit für von zu im den des ein eine sie wir ist sind auf als bei oder ihre werden arbeit erfahrung',
  es: 'el los las de del que para con una y en por su es son como más o al se trabajo experiencia nuestro equipo usted será',
  fr: 'le les des du et une pour avec dans est sont vous nous votre sur au aux qui ou en travail expérience notre poste',
  pt: 'o os as do da dos das que para com uma e em no na por é são seu sua como mais ou ao trabalho experiência nossa você não',
};
const INSIEMI = Object.fromEntries(Object.entries(PAROLE).map(([k, v]) => [k, new Set(v.split(' '))]));
const TITOLO = {
  de: /[äöüß]|ingenieur\b|entwickl|leiter\b|\bfür\b|spezialist\b|\bEinkauf\b|\bKonstrukt|\b(?:Mitarbeiter|Vertriebs|Berater)/i,
  pt: /ç(?:ã|õ)|\bEngenheir|Sênior|Júnior|\bNegócios\b|\bVendas\b|\bDesenvolvimento\b|\bProduto\b|\bEquipe\b|\bLíder\b/i,
  es: /ñ|ción\b|\bIngenier[oaí]|\bDesarrollo\b|\bNegocios\b|\bVentas\b|\bCompras\b|\bEspecialista\b|\bproductos\b|\bcumplimiento\b|\bsénior\b|\bPRECIOS\b/i,
  fr: /\bIngénieur|\bDéveloppement\b|\bResponsable du\b|\bChef de(?: la)?\b|\bChargé|\bVendeu(?:r|se)\b|D['’]AFFAIRES|\bTARIFICATION\b|\bConseill(?:er|ère)\b/i,
};
export function linguaTitolo(titolo) {
  for (const k of ['pt', 'es', 'fr', 'de']) if (TITOLO[k].test(String(titolo || ''))) return k;
  return null;
}
// lingua del testo: la più frequente tra le parole comuni, solo se stacca nettamente; altrimenti null
export function linguaTesto(testo) {
  const p = String(testo || '').toLowerCase().match(/\p{L}+/gu) || []; if (p.length < 40) return null;
  const n = Object.fromEntries(Object.keys(INSIEMI).map((k) => [k, 0])); for (const w of p) for (const k in INSIEMI) if (INSIEMI[k].has(w)) n[k]++;
  const [a, b] = Object.entries(n).sort((x, y) => y[1] - x[1]); return a[1] >= p.length * 0.08 && a[1] >= b[1] * 1.15 ? a[0] : null;
}

const ORDINE = ['it', 'en', 'fr', 'es', 'de', 'pt'];
const numero = (u) => { const m = String(u || '').match(/\/(\d{8,})\/?(?:[?#].*)?$/); return m ? Number(m[1]) : null; };
const parole = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z]{3,}/g) || [];
const contenuto = (x, y) => { const a = parole(x), b = parole(y); return a.length > 0 && (a.every((w) => b.includes(w)) || b.every((w) => a.includes(w))); };
// le competenze riconosciute non dipendono dalla lingua: due traduzioni hanno quasi le stesse
const stesseCompetenze = (x, y) => { const a = new Set(x.comp || []), b = new Set(y.comp || []); if (!a.size && !b.size) return true; const c = [...a].filter((k) => b.has(k)).length; return c / (a.size + b.size - c) >= 0.5; };

// Versioni tradotte dello stesso posto sui siti SuccessFactors: stessa azienda, stessa città, stesso settore, numeri di annuncio consecutivi
// (a passi di 100) e lingue diverse. Ritorna gli annunci da togliere, con l'id di quello che resta.
export function versioniTradotte(annunci) {
  const gruppi = new Map(); const via = [];
  for (const a of annunci) { const n = numero(a.url); if (n == null || a.tramite || a.fonte !== 'successfactors') continue; const k = `${a.azienda}|${a.citta}`; if (!gruppi.has(k)) gruppi.set(k, []); gruppi.get(k).push({ a, n, l: a.lingua || linguaTitolo(a.titolo) }); }
  const grado = (x) => { const i = ORDINE.indexOf(x.l); return i < 0 ? 1.5 : i; };
  const chiudi = (s) => { if (s.length < 2) return; const [resta, ...altri] = [...s].sort((x, y) => grado(x) - grado(y) || x.n - y.n); for (const x of altri) via.push({ annuncio: x.a, resta: resta.a.id }); };
  for (const l of gruppi.values()) {
    l.sort((x, y) => x.n - y.n); let serie = [];
    for (const x of l) {
      const u = serie.at(-1); const passo = u ? x.n - u.n : 0;
      const vicino = u && passo > 0 && passo <= 300 && passo % 100 === 0;
      const ripetuta = serie.some((y) => y.l && y.l === x.l); const stesso = serie.some((y) => y.l === x.l && contenuto(y.a.titolo, x.a.titolo));
      const estera = x.l && !['it', 'en'].includes(x.l) || serie.some((y) => y.l && !['it', 'en'].includes(y.l));
      // italiano e inglese soltanto: servono anche le stesse competenze, perché due posti vicini possono avere lingue diverse per caso
      if (vicino && x.l && u.l && (!ripetuta || (stesso && estera)) && (estera || (stesseCompetenze(u.a, x.a) && u.a.ral?.da === x.a.ral?.da && u.a.contratto === x.a.contratto))) serie.push(x);
      else { chiudi(serie); serie = [x]; }
    }
    chiudi(serie);
  }
  return via;
}
