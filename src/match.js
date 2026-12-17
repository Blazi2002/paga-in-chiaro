// Match tra un CV e gli annunci. Tutto avviene nel browser: il CV non lascia il dispositivo.
// Il punteggio (0–100) mette insieme quattro cose, sempre spiegate all'utente:
//   ruolo      quanto il titolo dell'annuncio somiglia al tuo ruolo o al tuo CV   (40%)
//   competenze quante competenze chieste dall'annuncio sono nel tuo CV           (35%)
//   settore    se l'annuncio è nei settori in cui hai lavorato                    (13%)
//   esperienza se i tuoi anni di esperienza sono in linea con il livello chiesto (12%)
// Se l'annuncio non elenca competenze, il loro peso passa a ruolo e settore.
import { trovaCompetenze } from './competenze.js';

// inglese → italiano, per confrontare "developer" con "sviluppatore"
const SINONIMI = {
  developer: 'sviluppatore', programmer: 'sviluppatore', programmatore: 'sviluppatore', engineer: 'ingegnere', engineering: 'ingegnere',
  accountant: 'contabile', accounting: 'contabile', contabilita: 'contabile', bookkeeper: 'contabile', sales: 'vendite', seller: 'vendite', venditore: 'vendite', commerciale: 'vendite',
  warehouse: 'magazzino', magazziniere: 'magazzino', magazzinieri: 'magazzino', storekeeper: 'magazzino', driver: 'autista', autisti: 'autista',
  mulettista: 'carrellista', mulettisti: 'carrellista', carrellisti: 'carrellista', forklift: 'carrellista', muletto: 'carrellista',
  infermieri: 'infermiere', infermiera: 'infermiere', camerieri: 'cameriere', cameriera: 'cameriere', cuochi: 'cuoco', operai: 'operaio', impiegata: 'impiegato', impiegati: 'impiegato', nurse: 'infermiere', nursing: 'infermiere',
  waiter: 'cameriere', waitress: 'cameriere', cook: 'cuoco', chef: 'cuoco', analyst: 'analista', analysis: 'analista', assistant: 'assistente',
  consultant: 'consulente', consulting: 'consulente', technician: 'tecnico', technical: 'tecnico', welder: 'saldatore', electrician: 'elettricista',
  maintenance: 'manutentore', manutenzione: 'manutentore', designer: 'designer', buyer: 'acquisti', procurement: 'acquisti', purchasing: 'acquisti',
  logistics: 'logistica', quality: 'qualita', recruiter: 'selezione', recruiting: 'selezione', cashier: 'cassiere', clerk: 'impiegato',
  operator: 'operatore', worker: 'operaio', production: 'produzione', customer: 'clienti', cliente: 'clienti', marketing: 'marketing',
  manager: 'responsabile', head: 'responsabile', lead: 'responsabile', receptionist: 'receptionist', secretary: 'segretaria', segretario: 'segretaria',
  teacher: 'insegnante', educator: 'educatore', pharmacist: 'farmacista', mechanic: 'meccanico', architect: 'architetto', lawyer: 'avvocato', legal: 'legale',
  administrative: 'amministrativo', administration: 'amministrativo', amministrazione: 'amministrativo', finance: 'finanza', financial: 'finanza',
  software: 'software', data: 'dati', dato: 'dati', store: 'negozio', shop: 'negozio', retail: 'negozio', cleaning: 'pulizie', cleaner: 'pulizie', pulizia: 'pulizie',
};
const VUOTE = new Set(('m f nb mf fm fmnb mfnb x e ed o od di da del della dei degli delle in a al alla ai agli alle con per su tra fra il lo la i gli le un uno una the and of for to with at '
  + 'junior senior jr sr stage tirocinio tirocinante intern internship part time full tempo determinato indeterminato categorie categoria protette protetta legge art l 68 99 '
  + 'zona sede settore presso cerca cercasi ricerca ricerchiamo nuovo nuova nuove apertura appartenente appartenenti team area group gruppo spa srl s.p.a '
  + 'italia italy job lavoro offerta posizione addetto addetta addetti addette figura risorsa risorse specialist specialista expert esperto esperta '
  + 'professional professionista collaboratore collaboratrice anche turni weekend sostituzione maternita').split(/\s+/));

const togliAccenti = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function radice(parola) {
  let w = togliAccenti(parola.toLowerCase());
  w = SINONIMI[w] || w;
  return w.length > 7 ? w.slice(0, 7) : w;
}
export function parole(testo, escluse = new Set()) {
  const out = new Set();
  for (const w of togliAccenti(String(testo || '').toLowerCase()).split(/[^a-z0-9+#]+/)) {
    if (w.length < 2 || VUOTE.has(w) || /^\d+$/.test(w) || escluse.has(w)) continue;
    out.add(radice(w));
  }
  return out;
}

// Prepara gli annunci una volta sola: parole del titolo e loro peso (le parole rare pesano di più)
export function preparaIndice(annunci) {
  const citta = new Set();
  for (const a of annunci) if (a.citta) for (const w of togliAccenti(a.citta.toLowerCase()).split(/[^a-z]+/)) if (w.length > 2) citta.add(w);
  const df = new Map();
  for (const a of annunci) {
    a._tok = [...parole(a.titolo, citta)];
    for (const t of a._tok) df.set(t, (df.get(t) || 0) + 1);
  }
  const n = annunci.length || 1;
  const idf = new Map([...df].map(([t, k]) => [t, Math.log(1 + n / k)]));
  return { idf, citta };
}

// --- dal CV al profilo
const MESI_CV = { gen: 1, gennaio: 1, jan: 1, january: 1, feb: 2, febbraio: 2, february: 2, mar: 3, marzo: 3, march: 3, apr: 4, aprile: 4, april: 4, mag: 5, maggio: 5, may: 5, giu: 6, giugno: 6, jun: 6, june: 6, lug: 7, luglio: 7, jul: 7, july: 7, ago: 8, agosto: 8, aug: 8, august: 8, set: 9, settembre: 9, sep: 9, sept: 9, september: 9, ott: 10, ottobre: 10, oct: 10, october: 10, nov: 11, novembre: 11, november: 11, dic: 12, dicembre: 12, dec: 12, december: 12 };
const NOMI_MESE = Object.keys(MESI_CV).sort((a, b) => b.length - a.length).join('|');
const STUDIO_VICINO = /laurea|laureat|diploma|universit|liceo|istituto|scuola|master|corso di|dottorato|phd|bachelor|degree|accademia|its\b|education|formazione|istruzione/i;

export function anniDiEsperienza(testo, oggi = new Date()) {
  const t = togliAccenti(String(testo || '').toLowerCase());
  const anno = '((?:19|20)\\d{2})';
  const mese = `(?:(0?[1-9]|1[0-2])[/.-]|(${NOMI_MESE})\\.?\\s+)?`;
  const fine = `(?:${mese}${anno}|(oggi|presente|attuale|in corso|current|present|now|ad oggi|today))`;
  const re = new RegExp(`${mese}${anno}\\s*(?:-|–|—|al|a|to|fino a|until|>)\\s*${fine}`, 'g');
  const periodi = [];
  const adesso = oggi.getFullYear() * 12 + oggi.getMonth() + 1;
  for (const m of t.matchAll(re)) {
    // la riga della data (e la successiva, se la data è da sola): se parla di studi non è lavoro
    const inizioRiga = t.lastIndexOf('\n', m.index) + 1;
    let fineRiga = t.indexOf('\n', m.index + m[0].length);
    if (fineRiga < 0) fineRiga = t.length;
    let riga = t.slice(inizioRiga, fineRiga);
    if (riga.replace(m[0], '').trim().length < 6) riga += ' ' + t.slice(fineRiga + 1, t.indexOf('\n', fineRiga + 1) >>> 0 || t.length).slice(0, 120);
    if (STUDIO_VICINO.test(riga.slice(0, 160))) continue;
    const inizio = Number(m[3]) * 12 + (Number(m[1]) || MESI_CV[m[2]] || 1);
    const finisce = m[7] ? adesso : Number(m[6]) * 12 + (Number(m[4]) || MESI_CV[m[5]] || 12);
    if (inizio > adesso || finisce < inizio || finisce - inizio > 12 * 45) continue;
    periodi.push([inizio, Math.min(finisce, adesso)]);
  }
  if (!periodi.length) {
    const m = t.match(/(\d{1,2})\s*(?:\+\s*)?(?:anni|years)\s+(?:di\s+)?(?:esperienza|experience)/);
    return m ? Math.min(40, Number(m[1])) : null;
  }
  periodi.sort((a, b) => a[0] - b[0]);
  let mesi = 0;
  let [s, e] = periodi[0];
  for (const [a, b] of periodi.slice(1)) {
    if (a <= e) e = Math.max(e, b);
    else { mesi += e - s; [s, e] = [a, b]; }
  }
  mesi += e - s;
  return Math.round((mesi / 12) * 10) / 10;
}

export function studioDelCv(testo) {
  const t = String(testo || '').toLowerCase();
  if (/\b(laurea|laureat[oa]|bachelor|master of|master'?s|msc|bsc|phd|dottorato|degree in|ingegneria|economia e|giurisprudenza)\b/.test(t)) return 'laurea';
  if (/\b(diploma|diplomat[oa]|maturit[aà]|perito|ragioneria|liceo|istituto tecnico|istituto professionale|high school)\b/.test(t)) return 'diploma';
  return null;
}

// Città del CV: la prima città degli annunci che compare all'inizio del CV (di solito l'indirizzo)
export function cittaDelCv(testo, cittaNote) {
  const inizio = String(testo || '').slice(0, 1800);
  const note = new Set(cittaNote);
  // "20123 Milano" o "Milano (MI)": l'indirizzo vince su tutto
  for (const m of inizio.matchAll(/\b\d{5}\s+([A-ZÀ-Ù][A-Za-zÀ-ù' ]{2,30}?)(?=\s*(?:\(|,|-|–|\n|$|\s{2}|\s+[a-z@]))/g)) {
    const c = m[1].trim();
    if (note.has(c)) return c;
  }
  let migliore = null;
  for (const c of cittaNote) {
    if (c.length < 4) continue;
    const re = new RegExp(`(?<![A-Za-zÀ-ù])${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-zÀ-ù])`);
    const m = re.exec(inizio);
    if (m && (!migliore || m.index < migliore.i)) migliore = { c, i: m.index };
  }
  return migliore?.c || null;
}

// Righe del CV che dicono che lavoro hai fatto: le prime righe (di solito nome e ruolo)
// e quelle delle esperienze, cioè con un intervallo di date. Contano più del resto del CV.
const DATA_INTERVALLO = new RegExp(`((?:19|20)\\d{2})\\s*(?:-|–|—|al|a|to|fino a)\\s*((?:(?:${NOMI_MESE})\\.?\\s+|\\d{1,2}[/.-])?(?:19|20)\\d{2}|oggi|presente|attuale|in corso|current|present|now|ad oggi)`, 'i');
export function righeDiRuolo(testo) {
  const righe = String(testo || '').split(/\n+/).map((r) => r.trim()).filter(Boolean);
  const out = [];
  righe.slice(0, 4).forEach((r) => { if (!/@|\d{3}[\s.]?\d{3}|via |viale |piazza |corso /i.test(r) && r.length < 70) out.push(r); });
  righe.forEach((r, i) => {
    if (!DATA_INTERVALLO.test(r) || STUDIO_VICINO.test(r)) return;
    let resto = r.replace(new RegExp(`(?:(?:${NOMI_MESE})\\.?\\s+|\\d{1,2}[/.-])?(?:19|20)\\d{2}`, 'gi'), ' ').replace(/oggi|presente|attuale|in corso|current|present|now/gi, ' ').replace(/^[\s:–—-]+/, '');
    if (resto.replace(/[^a-zà-ù]/gi, '').length < 4 && righe[i + 1]) resto = righe[i + 1];
    resto = resto.replace(/^\s*(esperienz[a-z]*|experience|lavoro|work|ruolo|posizione)\s*(professional[ei]|lavorativ[ae])?\s*:?/i, '');
    const pezzi = resto.split(/[.;]|\s[-–—]\s|:\s/).map((x) => x.trim()).filter((x) => x.replace(/[^a-zà-ù]/gi, '').length >= 4);
    if (pezzi[0]) out.push(pezzi[0].slice(0, 90));
  });
  return out;
}

export function leggiProfilo(testoCv, { ruolo = '', cittaNote = [] } = {}) {
  const ruoli = righeDiRuolo(testoCv);
  return {
    ruoliCv: ruoli,
    ruoliTok: parole(ruoli.join(' ')),
    comp: new Set(trovaCompetenze(testoCv)),
    anni: anniDiEsperienza(testoCv),
    studio: studioDelCv(testoCv),
    citta: cittaDelCv(testoCv, cittaNote),
    token: parole(testoCv),
    ruolo,
    ruoloTok: parole(ruolo),
  };
}

// --- punteggio
const LIVELLI = { stage: [0, 1], junior: [0, 3], medio: [2, 8], senior: [5, 40], dirigente: [10, 40] };

// Somiglianza del titolo: col ruolo che cerchi, coi ruoli del CV, e (meno) con tutto il CV
function titoloSimile(a, profilo, indice) {
  const r = profilo.ruoloTok.size ? somiglianza(a._tok, profilo.ruoloTok, indice.idf) : 0;
  const c = profilo.ruoliTok?.size ? somiglianza(a._tok, profilo.ruoliTok, indice.idf) : 0;
  const tutto = somiglianza(a._tok, profilo.token, indice.idf);
  return Math.max(r, profilo.ruoloTok.size ? 0.85 * c : c, 0.45 * tutto);
}

function somiglianza(tokJob, tokCv, idf) {
  if (!tokJob.length || !tokCv.size) return 0;
  let tot = 0;
  let ok = 0;
  for (const t of tokJob) {
    const w = idf.get(t) || 1;
    tot += w;
    if (tokCv.has(t)) ok += w;
  }
  return tot ? ok / tot : 0;
}

export function esperienzaOk(a, anni) {
  const liv = a.livello || (a.anniMin >= 5 ? 'senior' : a.anniMin >= 2 ? 'medio' : null);
  if (!liv && a.anniMin == null) return { e: 0.85 };
  if (anni == null) return { e: 0.7 };
  const [lo, hi] = LIVELLI[liv || 'medio'];
  const min = Math.max(lo, a.anniMin ?? 0);
  if (anni < min) return { e: Math.max(0, 1 - (min - anni) / 3), nota: `chiede ${a.anniMin ? `almeno ${a.anniMin} anni` : liv === 'senior' ? 'un profilo senior' : 'più esperienza'}` };
  if (anni > hi + 4) return { e: 0.6, nota: liv === 'stage' ? 'è uno stage' : 'è per profili più junior' };
  return { e: 1 };
}

export function punteggio(a, profilo, indice, aree = new Set()) {
  const T = titoloSimile(a, profilo, indice);
  const chieste = a.comp || [];
  const hai = chieste.filter((c) => profilo.comp.has(c));
  const mancano = chieste.filter((c) => !profilo.comp.has(c));
  const S = chieste.length ? Math.min(1, hai.length / Math.min(chieste.length, 6)) : null;
  const A = aree.has(a.area) ? 1 : 0;
  const { e: E, nota } = esperienzaOk(a, profilo.anni);
  let grezzo = chieste.length >= 2
    ? 0.40 * T + 0.35 * S + 0.13 * A + 0.12 * E
    : 0.58 * T + 0.20 * A + 0.14 * E + (chieste.length === 1 ? 0.08 * S : 0.08 * T);
  const note = [];
  if (nota) note.push(nota);
  if (a.studio === 'laurea' && profilo.studio !== 'laurea') { grezzo *= 0.85; note.push('chiede la laurea'); }
  return { p: Math.max(0, Math.min(100, Math.round(grezzo * 100))), T, hai, mancano, note };
}

// Settori del profilo: quelli degli annunci il cui titolo somiglia di più al CV o al ruolo cercato
export function areeDelProfilo(annunci, profilo, indice) {
  const peso = {};
  let tot = 0;
  for (const a of annunci) {
    const t = titoloSimile(a, profilo, indice);
    if (t >= 0.6 && a.area && a.area !== 'Altro') { peso[a.area] = (peso[a.area] || 0) + t; tot += t; }
  }
  return new Set(Object.entries(peso).filter(([, w]) => w / (tot || 1) >= 0.12).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k]) => k));
}

export function calcolaMatch(annunci, profilo, indice) {
  const aree = areeDelProfilo(annunci, profilo, indice);
  for (const a of annunci) a._match = punteggio(a, profilo, indice, aree);
  return aree;
}
