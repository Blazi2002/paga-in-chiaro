// Trasforma un annuncio grezzo (da scripts/fonti.mjs) nella scheda che il
// sito mostra. Tiene solo annunci in Italia con una retribuzione lorda.

import { agenziaPerSe } from './per-se.js';
import { analizza } from './analyzer.js';
import { CCNL } from './ccnl.js';
import { trovaBenefit, trovaModalita, ibridoDichiarato, trovaContratto, eStage, titoloStage, inItalia, annuo, entita, tempoParziale, SEDE_FISICA, RIFERITA_TEMPO_PIENO, categorieProtette, minimoDelContratto } from './extract.js';
import { trovaSettore } from './settori.js';
import { settoreAnalista } from './analisti.js';
import { trovaCompetenze, livelloRichiesto, anniRichiesti, studioRichiesto } from './competenze.js';
import { unisciCifre } from './cifre-doppie.js';
import { trovaLuogo, luogoDalTesto, scegliLuogo, sediDalCampo, sediElenco, sediDichiarate } from './geo.js';
import { controllaCoerenza, periodoAmbiguo, posizioniCifra, fissoScritto } from './coerenza.js';
import { scaduto } from './scadenze.js';
import { delGruppoEscluso } from './gruppo-escluso.js';

// id dell'annuncio (lo stesso che normalizza mette in annuncio.id): serve a dire perché un annuncio esce
export const idDi = (g) => hash(`${g.fonte}:${g.idEsterno}:${g.url}`);
function hash(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return (h >>> 0).toString(36);
}

function estratto(testo, start, end) {
  if (start == null) return null;
  const s = Math.max(0, start - 110);
  const e = Math.min(testo.length, end + 90);
  return (s > 0 ? '…' : '') + testo.slice(s, e).replace(/\s+/g, ' ').trim() + (e < testo.length ? '…' : '');
}

export const RUOLO_DI_VERTICE = /\b(chief|ceo|cto|cfo|coo|cio|ciso|vp|vice president|director|direttore|direttrice|head of|general manager|managing director|country manager|partner)\b/i;

// GDPR: dagli annunci togliamo email, telefoni e nomi dei referenti. Restano i contatti generici.
export function pulisciDatiPersonali(t) {
  return String(t || '')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email]')
    .replace(/(?:\+|00)?(?:39)?(?:3\d{2}|0\d{1,3})(?:[\s.-]?\d){6,8}\b/g, (m) => (m.replace(/\D/g, '').length >= 9 ? '[telefono]' : m))
    .replace(/\b([Rr]eferente|[Rr]ecruiter|[Rr]iferimento|[Cc]ontatt(?:are|a|o)|[Rr]ivolgersi a|[Cc]hiedere di|[Rr]ef\.)\s*:?\s*(?:il |la |dott\.?(?:ssa)? |sig\.?(?:ra)? )?[A-ZÀ-Ù][a-zà-ù]+(?:\s+[A-ZÀ-Ù][a-zà-ù]+){0,2}/g, '$1 [nome]');
}

// Lavori da remoto: li teniamo solo se il luogo dice Italia, oppure un'area che la include
// (Europe/EU/EMEA con l'Italia tra i paesi ammessi, o il fuso CET), e se il testo non chiede di vivere altrove.
const REMOTO = /\bremote\b|\bremoto\b|anywhere|work from home|full[- ]?remote|telelavoro/i;
const ITALIA = /\bital(?:y|ia|ie|ien)\b/i;
const ALTROVE = /(?:must|need to|required to|have to|should) (?:be )?(?:currently )?(?:based|located|living|resident|reside) in (?:the )?([^.;\n]{2,60})|(?:only|exclusively) (?:open to |considering )?(?:candidates|applicants|people|those) (?:who are )?(?:based|located|living|resident) in (?:the )?([^.;\n]{2,60})|(?:valid )?right to work in (?:the )?([^.;\n]{2,40})/i;
export function remotoAperto(luogo, testo = '') {
  if (!REMOTO.test(luogo) && !/^\s*(?:europe|emea|eu)\b/i.test(luogo)) return null;
  const m = String(testo).match(ALTROVE);
  const dove = m && (m[1] || m[2] || m[3]);
  if (dove && !inItalia(luogo) && !inItalia(dove) && !/europe|\beu\b|emea|anywhere|\bcet\b/i.test(dove)) return 'escluso';
  if (ITALIA.test(luogo) || /\bcet\b|central europe(?:an)? time/i.test(luogo)) return 'Italia (remoto)';
  if (/\beurope|\beu\b|emea|european union/i.test(luogo) || REMOTO.test(luogo)) {
    // l'Italia deve comparire tra i paesi ammessi
    const t = String(testo);
    for (const x of t.matchAll(new RegExp(ITALIA.source, 'gi'))) {
      const intorno = t.slice(Math.max(0, x.index - 140), x.index + 80);
      if (/remote|remoto|countr|paesi|based|locat|hire|hiring|resident|work from|eligible|time ?zone/i.test(intorno)) return 'Italia (remoto)';
    }
  }
  return null;
}

// "Candidati" deve portare alla pagina dell'annuncio, non alla home o a "Lavora con noi"
export function linkGenerico(url) {
  try {
    const u = new URL(url);
    const parti = u.pathname.split('/').filter(Boolean);
    if (u.search.length > 1) return false; // ?gh_jid=…, ?id=…: indica l'annuncio
    if (parti.length === 0) return true;
    return parti.length <= 2 && parti.every((p) => /^([a-z]{2}(-[a-z]{2})?|careers?|carriere|jobs?|lavora-con-noi|lavora_con_noi|work-with-us|join-us|opportunita|posizioni-aperte|offerte-di-lavoro|home)(\.html?)?$/i.test(p));
  } catch {
    return false; // indirizzo non valido: ci pensa il controllo dei dati mancanti
  }
}

const PAESI_TITOLO = 'spain|france|germany|portugal|united kingdom|uk|ireland|netherlands|belgium|poland|austria|switzerland|sweden|denmark|norway|finland|greece|romania|czech republic|hungary|croatia|usa|united states|canada|mexico|brazil|india|dach|benelux|nordics|iberia';
const TITOLO_ESTERO = [
  new RegExp(`\\b(?:${PAESI_TITOLO})\\b\\s*[([\\-–]?\\s*(?:remote|remoto|based)`, 'i'),
  new RegExp(`(?:remote|based in|located in)\\s*[-–:,]?\\s*(?:${PAESI_TITOLO})\\b`, 'i'),
  /españa|deutschland|österreich|sverige|nederland|polska|türkiye/i,
  // città estera tra parentesi in fondo al titolo: "BDR | Italian Market (Barcelona)" (verifica del 19/12)
  // paese tra parentesi: "Chef de cuisine - Obicà Giverny (Francia)" (22/12)
  /\((?:francia|france|spagna|spain|germania|germany|svizzera|switzerland|austria|belgio|belgium|olanda|paesi bassi|regno unito|uk|portogallo|portugal|grecia|greece|croazia|slovenia|lussemburgo|irlanda|ireland)\)/i,
  /\((?:barcelona|madrid|paris|london|berlin|lisbon|lisboa|dublin|amsterdam|munich|münchen|zurich|zürich|vienna|wien|warsaw|prague|praha)\)\s*$/i,
];
// "Solutions Consultant - Spain (Remote)", "Visual Merchandiser Zona Suroeste España": il posto è all'estero.
// "Export Manager Germania" resta: è un ruolo in Italia che segue un mercato estero.
export const titoloEstero = (t) => !/\bital(?:y|ia)\b/i.test(String(t || '')) && TITOLO_ESTERO.some((re) => re.test(String(t || '')));

// Alcuni siti (Engie, SuccessFactors) mettono nel titolo il segnaposto del modello ("${translations[locale].headerString}"):
// il titolo si ricava dall'indirizzo, "/job/Sassari-Manutentore-Elettrico-46346/1380944355/" → "Manutentore Elettrico"
// acquisti e pianificazione stanno in "Logistica e magazzino" ma sono lavori d'ufficio: lo smart working scritto vale (OTB, 22/12)
const RUOLO_UFFICIO = /\bpurchas|\bbuyer\b|\bprocurement\b|\bacquist|\bdemand plann|\bsupply plann/i;
// "Site Manager (Senigallia (AN), AN, IT, 60019)" (Acea, SuccessFactors): la coda con sigla, IT e CAP è l'indirizzo, non il titolo
const FASCIA_ROTTA = /(?:\btra|\bda|\bfrom|\bbetween)\s*(?:€|euro?)?\s*\d{1,3}[.,](?:\d{1,2}|\d{4,})\s*(?:€|euro?)?\s*(?:e|a|ed|to|and|[-–])\s*(?:€|euro?)?\s*\d{2,3}[.,’' ]\d{3}\b/i;
// "È previsto un inserimento in stage con indennità. In caso di assunzione come Analyst, la retribuzione sarà di 27.900 €" (Deloitte, 23/12):
// il posto è uno stage senza cifra, la RAL arriva solo dopo
export const cifraDopoLoStage = (t) => /inseriment\w+ (?:iniziale )?(?:in|con|tramite) (?:stage|tirocinio)[^€]{0,140}in caso di (?:successiva )?assunzione|(?:inseriment|ingress)\w+ iniziale[^.€]{0,40}(?:stage|tirocinio),? finalizzat\w+ all.assunzione[^.€]{0,60}\bRAL\b/i.test(String(t || ''));
// "tra EUR 33.000 e EUR 37.500 per il grade Consultant, tra EUR 39.000 e EUR 49.000 per il grade Senior Consultant" (Deloitte, 23/12):
// l'annuncio è per tutti e due i livelli, quindi la fascia va dal minimo del primo al massimo dell'ultimo
export function fasciaPerGrado(t) {
  const u = String(t || '').replace(/\s+/g, ' '); const euro = (x) => Number(x.replace(/[.,]00(?!\d)/, '').replace(/[.,]/g, ''));
  // "RAL minima 31.000 – RAL massima 46.000 € lordi annui", anche ripetuta per due livelli (Exprivia, 23/12)
  const minMax = [...u.matchAll(/\bRAL minima\s*:?\s*€?\s*(\d{2,3}[.,]\d{3}(?:[.,]00)?)\s*(?:€|euro)?\s*[-–—]?\s*RAL massima\s*:?\s*€?\s*(\d{2,3}[.,]\d{3}(?:[.,]00)?)/gi)].map((m) => [euro(m[1]), euro(m[2])]).filter(([a, b]) => a <= b);
  if (minMax.length) return { da: Math.min(...minMax.map((x) => x[0])), a: Math.max(...minMax.map((x) => x[1])), lordo: true };
  // "RAL per figure junior: 23.300€; RAL per figure con esperienza: da 28.000€ a 30.000€" (Zucchetti, 23/12): il posto è aperto a tutte e due
  const figure = [...u.matchAll(/\bRAL (?:di partenza )?per figure (junior|con esperienza)\s*:\s*(?:da\s*)?(\d{2,3}[.,]\d{3})\s*€?(?:\s*a\s*(\d{2,3}[.,]\d{3})\s*€)?/gi)];
  if (new Set(figure.map((m) => m[1].toLowerCase())).size === 2) { const n = figure.flatMap((m) => [m[2], m[3]]).filter(Boolean).map(euro); return { da: Math.min(...n), a: Math.max(...n), lordo: true }; }
  const m = String(t || '').replace(/\s+/g, ' ').match(/(?:la retribuzione|the (?:reference |gross |annual |fixed )*(?:salary|compensation|remuneration))\b.{0,600}/i);
  if (!m) return null;
  const frase = m[0].split(/L[’'] ?inquadramento|La definizione|The (?:employment level|grade and|definition)|In caso di stage|In the case of/i)[0];
  const gradi = new Set([...frase.matchAll(/per (?:il|la) (?:grade|posizione|livello)(?: di)? ([A-Z][a-z]+(?: [A-Z][a-z]+)?)|for (?:the )?([A-Z][a-z]+(?: [A-Z][a-z]+)?) (?:grade|position)/g)].map((x) => x[1] || x[2]));
  if (gradi.size < 2) return null;
  const cifre = [...frase.matchAll(/(?<![\d.,])(\d{2,3})[.,]?(\d{3})(?:[.,]\d{2})?(?![\d])/g)].map((x) => Number(x[1] + x[2])).filter((n) => n >= 15000 && n <= 250000);
  if (cifre.length < 2) return null;
  return { da: Math.min(...cifre), a: Math.max(...cifre), lordo: /lord[oi]|gross/i.test(frase) };
}
// Lette a mano il 23/12 tra le cifre più basse e più alte di ogni settore:
//  "between EUR [_80.000 ] gross and EUR [ 90.000 ] gross" (Marsh McLennan): le parentesi del modello nascondevano il massimo;
//  "RAL €17.400 (part time); €23.313,36 (full time)" (Var Group): per il posto a tempo pieno vale la seconda;
//  "€ 600 lordi/mese per 4h – € 900 per 6h" (I.M.C.): è una fascia, non 600 esatti.
export const cifreLeggibili = (t) => String(t || '')
  .replace(/\[\s*_*\s*(\d[\d.,]*)\s*_*\s*\]/g, '$1')
  .replace(/(?:€\s*)?\d[\d.,]*\d\s*€?\s*\(part[- ]?time\)\s*[;,/|]\s*(?=(?:€\s*)?\d[\d.,]*\d\s*€?\s*\(full[- ]?time\))/gi, '')
  .replace(/€\s*(\d{3,4})\s*(lord[ie])\s*\/\s*mese per \d+ ?h\s*[-–]\s*€\s*(\d{3,4}) per \d+ ?h/gi, 'tra € $1 e € $3 $2 al mese');
// "Candidatura spontanea Stage & Entry Level" (EY), "Spontaneous application" (WeRoad): non c'è un posto aperto, quindi non è un annuncio
export const candidaturaSpontanea = (titolo) => /candidatur\w* spontane|spontaneous (?:application|candidac)|unsolicited application|open application/i.test(String(titolo || ''));
export const senzaCodaIndirizzo = (t) => String(t || '').replace(/\s*\([^()]*(?:\([A-Z]{2}\))?,\s*[A-Z]{2},\s*IT(?:,\s*\d{5})?\)\s*$/, '') || t;
// "Paralegal - Milano - Pirola Careers" (23/12): il nome del sito carriere in coda non fa parte del titolo
export const senzaNomeDelSito = (t) => String(t || '').replace(/\s+[-–|]\s+(?:[\wÀ-ÿ&.']+ ){0,3}Careers\s*$/, '') || t;
export function titoloDaSegnaposto(titolo, link) {
  if (titolo && !/\$\{|\{\{|translations\[/.test(titolo)) return titolo;
  const slug = decodeURIComponent((String(link || '').match(/\/job\/([^/]+)\//) || [])[1] || '');
  const pezzi = slug.split('-').filter(Boolean);
  while (pezzi.length && /^\d+$/.test(pezzi.at(-1))) pezzi.pop();
  for (let n = Math.min(3, pezzi.length - 1); n >= 1; n--) {
    const prima = pezzi.slice(0, n).join(' ');
    const l = trovaLuogo(prima);
    if (l?.comune && l.comune.toLowerCase().replace(/[^a-z]/g, '') === prima.toLowerCase().replace(/[^a-z]/g, '')) { pezzi.splice(0, n); break; }
  }
  return pezzi.join(' ') || titolo;
}

// "Lordo" solo se la pagina lo dice (regola del 21/12): RAL, lordo, gross o equivalente vicino alla
// stessa cifra nel testo, oppure un campo che sul sito della fonte è etichettato come lordo. Altrimenti la scheda
// mostra "lordo o netto non indicato". Campi con l'etichetta "Retribuzione Lorda" sulla pagina (verificato sulle
// pagine originali del 21/12): Synergie.
const CAMPO_LORDO_SUL_SITO = /(?:^|\.)synergie-italia\.it$/i;
export const PAROLA_LORDO = /\blord[oiae]\b|\blord[oiae]\s|\bral\b|r\.a\.l\.?|\bgross\b|\bbrut(?:to|ta|ti|o|a)?\b|before tax/i;
export function campoLordo(g, r, a) {
  try { if (CAMPO_LORDO_SUL_SITO.test(new URL(g.url).hostname)) return 'lordo'; } catch { /* url non valido */ }
  const tt = `${g.titolo}\n${pulisciDatiPersonali(entita(String(g.testo || '')))}`;
  if (posizioniCifra(tt, r).some((p) => PAROLA_LORDO.test(tt.slice(Math.max(0, p.start - 90), p.end + 30)))) return 'lordo';
  // la stessa cifra scritta un po' diversa nel testo (1.689 € lordi contro 1690 nel campo), entro il 3%
  const c = a?.cifra;
  if (c?.tipo === 'lordo' && c.periodo === r.periodo) {
    const vic = (x, y) => x != null && y != null && Math.abs(x - y) / Math.max(x, y) <= 0.03;
    if (vic(c.da ?? c.a, r.da ?? r.a) && vic(c.a ?? c.da, r.a ?? r.da)) return 'lordo';
  }
  return 'non indicato';
}

export const DICE_NETTO = /\bnett[oaie]\b|\bnet[\s-]+(?:base |annual |monthly |yearly )?(?:salary|pay|wage|income|compensation|remuneration)\b|\b(?:gross|lord[oaie])\s*(?:\/|or|o|e|and)\s*net/i;
const LUOGO_ESTERO = /\bLuogo di lavoro\s*:\s*(?:Spagna|Francia|Germania|Portogallo|Svizzera|Austria|Regno Unito|Belgio|Paesi Bassi|Grecia|Croazia|Slovenia|Serbia|Romania|Polonia|Cina|India|Stati Uniti|Messico|Brasile|Emirati Arabi Uniti)\s*(?:,|\n|$)/;
const REMOTO_E_SEDE = (l) => /\(\s*(?:remote|remoto|da remoto)\s*\)/i.test(String(l || '')) && /\(\s*(?:on-?site|in sede|in presenza|hybrid|ibrido)\s*\)/i.test(String(l || ''));
export function normalizza(grezzo) {
  // il testo può arrivare dalla cache con entità HTML non ancora decodificate
  const g = { ...grezzo, titolo: grezzo.titolo && senzaNomeDelSito(senzaCodaIndirizzo(titoloDaSegnaposto(entita(String(grezzo.titolo)), grezzo.url))) };
  const testo = unisciCifre(cifreLeggibili(pulisciDatiPersonali(entita(String(g.testo || '')))));
  if (!g.titolo || !g.url) return { scarto: 'dati mancanti' };
  if (linkGenerico(g.url) && !(g.punto && new URL(g.url).hash)) return { scarto: 'link generico (non porta all\u2019annuncio)' };
  const remoto = remotoAperto(String(g.luogo || ''), testo);
  if (remoto === 'escluso') return { scarto: 'remoto non aperto all\'Italia' };
  if (!inItalia(g.luogo) && !remoto) return { scarto: 'fuori Italia' };
  // il titolo dice che il posto è all'estero anche se l'ATS lo mette "in Italy": "Spain (Remote)", "Zona Suroeste España"
  if (titoloEstero(g.titolo)) return { scarto: 'fuori Italia (lo dice il titolo)' };
  // il sito mette tutti gli annunci "in Italia", ma la scheda dice "Luogo di lavoro: Spagna, Catalogna" (OVS, 22/12)
  if (LUOGO_ESTERO.test(testo)) return { scarto: 'fuori Italia' };
  // nomi di città italiane che sono anche città estere (Nicosia, Cipro): servono altri indizi d'Italia
  if (/^\s*nicosia\s*$/i.test(String(g.luogo || '')) && !/ital|sicilia|enna/i.test(testo.slice(0, 3000))) return { scarto: 'fuori Italia' };
  // gruppo escluso per conflitto di interessi: nome, titolo, indirizzo (Intervieweb ospita anche lui), luogo e tutto il testo
  if (delGruppoEscluso(g.azienda, g.titolo, g.url, g.datore, testo)) return { scarto: 'azienda esclusa' };
  if (/\b(offerta|annuncio|posizione) (di )?(prova|test)\b|^(test|prova)$/i.test(g.titolo.trim())) return { scarto: 'annuncio di prova' };
  // data già passata nel titolo, o nel testo accanto a una scadenza o a un evento (recruiting day, colloqui…)
  if (scaduto({ titolo: g.titolo, testo, pubblicato: dataIso(g.pubblicato)?.slice(0, 10) || null, oggi: g.oggi || new Date().toISOString().slice(0, 10) })) return { scarto: 'scaduto (data già passata)' };

  const a = analizza(`${g.titolo}\n${testo}`);
  let ral = null;
  let dove = null;
  let daGuardare = null;
  if (g.retribuzione) {
    const { origine, ...r } = g.retribuzione;
    ral = { ...r, tipo: campoLordo(g, r, a), dichiarata: 'campo dell’annuncio' };
    // il campo dice "lorda" ma il testo scrive la stessa cifra come netta ("800 € netti mensili"): vale il testo,
    // e una cifra solo netta non si pubblica (misura cifre 21/12, n. 18)
    const tt = `${g.titolo}\n${testo}`;
    if (posizioniCifra(tt, r).some((p) => /^\s*(?:€|euro|eur)?\s*(?:nett[oia]|net\b)/i.test(tt.slice(p.end, p.end + 20)))) return { scarto: 'solo netto' };
    // campo della pagina arrotondato rispetto al testo (Banco BPM: campo 32.300, testo "RAL €32.233"): vale la cifra del testo
    const vicine = (x, y) => x != null && y != null && x !== y && Math.abs(x - y) / Math.max(x, y) <= 0.03;
    if (origine === 'campo pagina' && a.cifra?.tipo === 'lordo' && a.cifra.periodo === r.periodo && r.da === r.a && (a.cifra.a ?? a.cifra.da) === a.cifra.da && vicine(a.cifra.da, r.da)) {
      ral = { da: a.cifra.da, a: a.cifra.a, periodo: a.cifra.periodo, tipo: a.cifra.tipo, mensilita: a.cifra.mensilita, dichiarata: 'testo dell’annuncio' };
      dove = estratto(`${g.titolo}\n${testo}`, a.cifra.start, a.cifra.end);
    }
    // dati strutturati JobPosting e testo dell'annuncio in disaccordo: vince il testo, la scheda va guardata a mano
    if (origine === 'jsonld' && a.cifra && a.cifra.tipo !== 'netto') {
      const campo = annuo(r.da ?? r.a, r.periodo, 13);
      const scritto = annuo(a.cifra.da ?? a.cifra.a, a.cifra.periodo, a.cifra.mensilita || 13);
      if (campo && scritto && Math.abs(campo - scritto) / Math.max(campo, scritto) > 0.15) {
        ral = { da: a.cifra.da, a: a.cifra.a, periodo: a.cifra.periodo, tipo: a.cifra.tipo, mensilita: a.cifra.mensilita, dichiarata: 'testo dell’annuncio' };
        dove = estratto(`${g.titolo}\n${testo}`, a.cifra.start, a.cifra.end);
        daGuardare = 'dati strutturati e testo diversi';
      }
    }
  } else if (a.cifra && a.cifra.tipo !== 'netto') {
    ral = { da: a.cifra.da, a: a.cifra.a, periodo: a.cifra.periodo, tipo: a.cifra.tipo, mensilita: a.cifra.mensilita, dichiarata: 'testo dell’annuncio' };
    dove = estratto(`${g.titolo}\n${testo}`, a.cifra.start, a.cifra.end);
  }
  // il campo dà una cifra sola, il testo dice che è un minimo ("a partire da 45.000 €"): in scheda "da 45.000 €"
  if (ral && ral.da != null && ral.da === ral.a && a.cifra && a.cifra.a == null && a.cifra.periodo === ral.periodo && Math.abs(a.cifra.da - ral.da) / ral.da <= 0.01) ral.a = null;
  if (ral && cifraDopoLoStage(testo)) return { scarto: 'senza RAL' };
  if (!ral) return { scarto: a.cifra?.tipo === 'netto' ? 'solo netto' : 'senza RAL' };
  // Agenti a provvigione e partite IVA: la cifra è un guadagno stimato, non uno stipendio (filtro di qualità)
  const autonomo = /(?:p\.?\s?iva\b|partita iva)(?!\s*[.:]?\s*(?:n\.?\s*)?(?:it\s*)?\d)|procacciator|enasarco|agent[ei] di commercio|lavoratore autonomo|solo provvigion|potenziale (?:di )?guadagno|independent contractor/i.test(`${g.titolo}\n${testo.slice(0, 4000)}`);
  if (autonomo && !/\bral\b|retribuzione (?:annua )?lorda|stipendio (?:annuo|mensile) lordo|contratto (?:a tempo|di lavoro dipendente)/i.test(dove || '')) return { scarto: 'provvigioni o partita IVA' };
  ral = periodoPlausibile(ral);
  if (ral.da && ral.a && ral.a / ral.da > 4) return { scarto: 'cifra non plausibile' };
  // "compresa tra € 23.00 e € 26.000" (Gruppo Pirola), "tra EUR 37.0000 e EUR 40.000" (Deloitte, 23/12): il minimo è scritto male.
  // Non si indovina, e l'altro estremo da solo sarebbe una cifra esatta falsa
  if (ral.da === ral.a && FASCIA_ROTTA.test(testo)) return { scarto: 'cifra non plausibile' };
  const gradi = ral.periodo === 'anno' && fasciaPerGrado(testo);
  if (gradi) ral = { ...ral, da: gradi.da, a: gradi.a, ...(gradi.lordo ? { tipo: 'lordo' } : {}) };
  if (ral.periodo === 'ora' && Math.max(ral.da || 0, ral.a || 0) > 50) return { scarto: 'cifra non plausibile' };

  const mens = ral.mensilita || (a.ccnl?.id ? CCNL[a.ccnl.id].mensilita : 13);
  let annuaDa = annuo(ral.da ?? ral.a, ral.periodo, mens);
  let annuaA = annuo(ral.a ?? ral.da, ral.periodo, mens);
  if (!annuaDa || annuaDa < 6000 || annuaA > 500000) return { scarto: 'cifra non plausibile' };
  if (titoloStage(g.titolo) && annuaDa > 40000) return { scarto: 'cifra non plausibile' };
  // Sopra i 150.000 € teniamo la cifra solo per ruoli di vertice: sotto, è quasi sempre un errore
  // (30.000 moltiplicato per 12, un range in dollari, uno zero di troppo).
  // vale per tutte le fonti: anche i siti delle agenzie a volte sbagliano uno zero (es. 250.000 € per un autista)
  if (annuaA > 150000 && !RUOLO_DI_VERTICE.test(g.titolo)) return { scarto: 'cifra non plausibile' };

  const tutto = `${g.titolo}\n${testo}`;
  // controllo di coerenza sulla cifra (20/12): se è ambigua l'annuncio resta sospeso finché non lo guardiamo a mano
  const campoStip = g.retribuzione ? { da: g.retribuzione.da, a: g.retribuzione.a, periodo: g.retribuzione.periodo } : null;
  let coerenza = periodoAmbiguo(tutto, ral, a.cifra) || controllaCoerenza({ testo: tutto, ral, campo: campoStip, scritto: a.cifra });
  // la cifra letta comprende il variabile ma la pagina scrive anche il fisso: si mostra solo il fisso, "+ variabile"
  const fisso = (coerenza?.sospeso || coerenza?.compreso) && ral.periodo === 'anno' ? fissoScritto(tutto) : null;
  if (fisso && fisso.a <= (ral.a ?? ral.da) && fisso.da >= 12000) {
    ral = { da: fisso.da, a: fisso.a, periodo: 'anno', tipo: 'lordo', dichiarata: 'testo dell’annuncio' };
    dove = estratto(tutto, fisso.start, fisso.end);
    coerenza = { extra: true, estratto: dove };
    annuaDa = fisso.da; annuaA = fisso.a;
  }
  const settoreContenuto = settoreAnalista(g.titolo, testo); // business analyst e analisti funzionali: decide il testo (23/12)
  const settore = settoreContenuto || trovaSettore(g.titolo, testo);
  // cifra di un part-time riferita al tempo pieno ("(AL 100%)"), scritta accanto alla cifra
  if (dove && RIFERITA_TEMPO_PIENO.test(dove)) ral = { ...ral, tempoPieno: true };
  // minimo del contratto collettivo (Bracco, Ferrero, Brembo): è una base, non l'offerta
  if (ral.da != null && (ral.a == null || ral.a === ral.da)) {
    const posti = [...posizioniCifra(tutto, ral), ...(a.cifra && a.cifra.da === ral.da ? [{ start: a.cifra.start, end: a.cifra.end }] : [])];
    if (posti.some((p) => minimoDelContratto(tutto, p.start, p.end))) ral = { ...ral, a: null, minimoCcnl: true };
  }
  // "lordo o netto non indicato", ma da qualche parte la pagina dice "netto": in Quanto paga non conta (23/12)
  if (ral.tipo === 'non indicato' && DICE_NETTO.test(tutto)) ral = { ...ral, citaNetto: true };
  // g.piuRegioni: la fonte elenca posti in più regioni senza un comune (GPI, Barchetti): non se ne sceglie uno dal testo
  const posto = g.piuRegioni ? null : scegliLuogo({ luogo: g.luogo, testo, titolo: g.titolo, url: g.url, sede: g.sedeUnica });
  // solo dove il campo è un elenco di città (Avature: Deloitte, Enel). Altrove "Rho, Milano" è comune e provincia, "Varese | Ispra" nome e città
  const piuSedi = g.elencoSedi ? sediElenco(g.luogo, posto) : ['avature', 'allibo'].includes(g.fonte) ? sediDalCampo(g.luogo) : sediDichiarate(g.testo); const sedi = piuSedi?.some((l) => l.comune === posto?.comune) ? piuSedi : null; // tutte le città scritte nel campo
  const partTime = typeof g.tempoParziale === 'boolean' && !/\b(?:3[6-9]|40)\s*(?:h\b|ore\b)/i.test(g.titolo) ? g.tempoParziale : tempoParziale(g.titolo, testo, a.orario);
  // stage e tirocini: mostrati a parte, con il rimborso mensile, e fuori dalle mediane degli stipendi
  const posCifra = posizioniCifra(tutto, ral)[0] || (a.cifra ? { start: a.cifra.start, end: a.cifra.end } : null);
  const stage = eStage(g.titolo, testo, ral, { partTime: partTime === true, contesto: posCifra ? tutto.slice(Math.max(0, posCifra.start - 60), posCifra.end + 40) : '' });
  // a tempo pieno, meno di 12.000 € l'anno non è uno stipendio: è un budget per la formazione, un codice, o un part-time che non lo dice
  // (Camunda 1.000 €, Rina "I480", Alfasigma "5": 23/12). Meglio senza annuncio che con una cifra sbagliata
  if (!stage && partTime !== true && annuaA < 12000 && !/apprendist|a chiamata|intermittent|part[- ]?time/i.test(`${g.titolo}\n${g.contrattoCampo || ''}`) && trovaContratto(tutto, { stage, campo: g.contrattoCampo }) !== 'Apprendistato') return { scarto: 'cifra non plausibile' };
  const perSe = Boolean(agenziaDi(g)) && agenziaPerSe(testo, g.titolo, agenziaDi(g));
  return {
    annuncio: {
      id: hash(`${g.fonte}:${g.idEsterno}:${g.url}`),
      titolo: g.titolo.trim(),
      azienda: (g.azienda || '').trim() || 'Azienda non indicata',
      // agenzia per il lavoro che pubblica l'annuncio (null = annuncio dell'azienda) e azienda cliente, se dichiarata
      // l'agenzia che assume per sé è un'azienda come le altre: fuori dal tetto (23/12)
      tramite: perSe ? null : agenziaDi(g),
      ...(perSe ? { internoAgenzia: true } : {}),
      ...(daGuardare ? { daGuardare } : {}),
      // reparto o team dichiarato dall'ATS: non si mostra, serve a scegliere il settore
      ...(g.reparto ? { reparto: String(g.reparto).slice(0, 120) } : {}),
      ...(coerenza?.sospeso ? { sospeso: coerenza.sospeso, estrattoSospeso: coerenza.estratto } : {}),
      // bonus o variabile oltre alla RAL fissa: sul sito l'etichetta "+ variabile"
      ...(coerenza?.extra ? { extra: true } : {}),
      // il variabile è dentro la cifra: etichetta "variabile compreso", fuori da Quanto paga (23/12)
      ...(coerenza?.compreso ? { compreso: true } : {}),
      cliente: agenziaDi(g) && !perSe ? clienteDichiarato(testo, g.titolo, agenziaDi(g)) : null,
      ...(agenziaDi(g) && !perSe && settoreClienteDichiarato(testo) ? { settoreCliente: settoreClienteDichiarato(testo) } : {}),
      ...(sedi ? { sedi } : {}),
      citta: posto?.comune ?? null,
      provincia: posto?.sigla ?? null,
      regione: posto?.regione ?? null,
      luogo: remoto && !posto?.comune ? 'Italia (remoto)' : g.luogo,
      modalita: remoto && !SEDE_FISICA.has(settore) && !g.modalitaCampo && !REMOTO_E_SEDE(g.luogo) && !ibridoDichiarato(tutto) ? 'Da remoto' : trovaModalita(tutto, { remotoESede: REMOTO_E_SEDE(g.luogo), remotoNelLuogo: /\(\s*(?:remote|remoto|da remoto)\s*\)/i.test(String(g.luogo || '')), remoto: g.remoto, ibrido: g.ibrido, campo: g.modalitaCampo }, { sedeFisica: SEDE_FISICA.has(settore) && !RUOLO_UFFICIO.test(g.titolo) }),
      contratto: trovaContratto(tutto, { stage, campo: g.contrattoCampo }),
      partTime,
      stage,
      ...(categorieProtette(g.titolo, testo) ? { protette: true } : {}),
      area: settore,
      ...(settoreContenuto ? { settoreContenuto } : {}),
      // per il confronto con il CV: cosa chiede l'annuncio
      comp: trovaCompetenze(testo, { titolo: g.titolo }),
      livello: livelloRichiesto(g.titolo, testo),
      anniMin: anniRichiesti(testo),
      studio: studioRichiesto(testo),
      ral,
      ralAnnua: { da: Math.round(annuaDa), a: Math.round(annuaA) },
      benefit: trovaBenefit(tutto),
      ccnl: a.confronto ? { nome: a.confronto.ccnl, livello: a.confronto.livello, esito: a.confronto.esito, minimoAnnuo: Math.round(a.confronto.minimi.anno) } : a.ccnl?.nome ? { nome: a.ccnl.nome } : null,
      fasciaLarga: Boolean(ral.da && ral.a && ral.a / ral.da > 1.5),
      dove,
      url: String(g.url || '').replace(/&amp;/g, '&'),
      fonte: g.fonte,
      pubblicato: dataIso(g.pubblicato),
    },
  };
}

// Agenzie per il lavoro: annunci letti dai loro siti, o arrivati da Adzuna/Jooble con il loro nome
const AGENZIE = /\b(randstad|adecco|manpower(?:group)?|gi ?group|umana|synergie|openjobmetis|etjca|lavoro ?pi[uù]|temporary|orienta|e-work|ali (?:spa|agenzia)|maw|work ?force|hunters? group|page personnel|michael page|hays|kelly services|quanta|in ?job|articolo ?1|men at work|start people|eurointerim|sapiens|trenkwalder|tempi moderni|humangest|gempi|staff ?(?:spa|s\.p\.a)|technical ?hr|during|lavorint|job ?italia|risorse (?:spa|s\.p\.a)|generazione vincente|helpcode|halley|cooperjob|team ?work agenzia|agenzia per il lavoro|filiale di)\b/i;
export function agenziaDi(g) {
  if (g.fonte === 'agenzia' || g.agenzia === true) return (g.azienda || '').trim() || 'Agenzia per il lavoro';
  // aggregatori e bacheca Workable: l'azienda che pubblica può essere un'agenzia
  if (['adzuna', 'jooble', 'workable'].includes(g.fonte) && AGENZIE.test(g.azienda || '')) return g.azienda.trim();
  return null;
}
// Azienda cliente dichiarata nel testo dell'agenzia: solo nomi propri chiari (con forma societaria o "per conto di").
const FORMA = '(?:S\\.?\\s?p\\.?\\s?A\\.?|S\\.?\\s?r\\.?\\s?l\\.?|Spa|SpA|Srl|S\\.?n\\.?c\\.?|Group|Gruppo|Holding)';
const NOME = "([A-ZÀ-Ù][A-Za-zÀ-ÿ0-9&'’.\\-]+(?:\\s+[A-ZÀ-Ù0-9][A-Za-zÀ-ÿ0-9&'’.\\-]+){0,4})";
const CLIENTE_RE = [
  new RegExp(`[Pp]er conto (?:di|del(?:la)?|dell')\\s+(?:cliente\\s+)?${NOME}`),
  new RegExp(`(?:[Nn]ostr[oa] (?:azienda )?client[ea]|[Aa]zienda client[ea]|[Cc]liente)\\s*,?\\s+${NOME}\\s+${FORMA}`),
  new RegExp(`${NOME}\\s+${FORMA}[,]?\\s+(?:nostr[oa] client|azienda client|cliente)`),
  new RegExp(`(?:[Rr]icerca|[Ss]eleziona|[Cc]erca)\\s+per\\s+${NOME}\\s+${FORMA}`),
];
const NON_NOMI = /^(Prestigios\w*|Comune|Ente|Site|Sito|Societ\w*|Aziend\w*|Important\w*|Nota|Primaria|Prestigiosa|Azienda|Società|Societa|Realtà|Realta|Il|La|Lo|Un|Una|Nostro|Nostra|Cliente|Leader|Multinazionale|Storica|Solida|Gruppo|Group|Per|Del|Della|Settore|Ns|Spa|Srl)\b/;
// Settore dell'azienda cliente dichiarato dall'agenzia ("azienda cliente operante nel settore automotive",
// "realtà leader nel settore farmaceutico", "our client, a company in the banking sector")
const SETTORE_CLIENTE = [
  /(?:client[ea]|aziend[ae]|realtà|societ[àa]|gruppo|multinazionale|impresa)[^.\n]{0,60}?\b(?:operante|attiv[ao]|leader|specializzat[ao]|che opera)\s+(?:nel|nella|nei|negli|nell'|in)\s+(?:(?:settore|ambito|campo|mercato|comparto)\s+(?:del|della|dei|degli|delle|dell')?\s*)?([a-zà-ù'\- ]{3,40}?)(?=[,.;:()\n]|\s+(?:con|che|e|per|ricerca|sita|situat|in provincia|un|una|uno|a\s+[A-Z]))/i,
  /client[ea]?[^.\n]{0,40}?\bdel\s+settore\s+([a-zà-ù'\- ]{3,40}?)(?=[,.;:()\n]|\s+(?:con|che|e|per|ricerca|sita|un|una|uno|un'))/i,
  /(?:our|a)\s+client[^.\n]{0,40}?\bin\s+the\s+([a-z\- ]{3,30}?)\s+(?:sector|industry|field)/i,
];
export function settoreClienteDichiarato(testo) {
  const t = String(testo || '').slice(0, 4000);
  for (const re of SETTORE_CLIENTE) {
    const m = t.match(re);
    const v = m && m[1].trim().toLowerCase().replace(/^(?:del|della|dei|degli|delle|dell'|di|il|la|lo|l')\s*/, '').trim();
    if (v && v.length >= 3 && !/^(?:proprio|suo|nostro|loro|italia|lombardia|settore|ambito|mercato|campo|comparto|contesto)$/.test(v)) return v;
  }
  return null;
}

export function clienteDichiarato(testo, titolo, agenzia) {
  const t = `${titolo || ''}\n${testo || ''}`.slice(0, 4000);
  for (const re of CLIENTE_RE) {
    const m = t.match(re);
    if (!m) continue;
    let nome = m[1].replace(new RegExp(`\\s+${FORMA}\\.?$`), '').replace(/[.,]+$/, '').replace(/\s+(?:Ricerca|Ricerchiamo|Cerca|Seleziona|Per|Con|Che|Spa|Srl)$/i, '').trim();
    // NOMI TUTTI MAIUSCOLI -> Nomi Con Iniziale Maiuscola (lasciando sigle corte come TSG)
    if (nome === nome.toUpperCase() && nome.length > 4) nome = nome.toLowerCase().replace(/(^|\s)(\S)/g, (x, sp, c) => sp + c.toUpperCase());
    if (nome.length < 3 || NON_NOMI.test(nome) || AGENZIE.test(nome) || (agenzia && nome.toLowerCase().includes(agenzia.toLowerCase().split(' ')[0]))) continue;
    return nome;
  }
  return null;
}

// Data di pubblicazione in AAAA-MM-GG; null se illeggibile (mai un errore che ferma il giro).
export function dataIso(v) {
  if (v == null || v === '') return null;
  const t = String(v).trim();
  const it = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
  const d = it ? new Date(Date.UTC(+it[3], +it[2] - 1, +it[1])) : new Date(typeof v === 'number' ? v : t);
  if (Number.isNaN(d.getTime())) return null;
  const anno = d.getUTCFullYear();
  if (anno < 2000 || anno > 2100) return null;
  return d.toISOString().slice(0, 10);
}

// Il periodo dichiarato a volte è sbagliato alla fonte (es. "25.000–35.000 al mese").
// Se la cifra è impossibile per quel periodo, la riportiamo al periodo giusto.
export function periodoPlausibile(ral) {
  const v = Math.max(ral.da || 0, ral.a || 0);
  let periodo = ral.periodo;
  if (periodo === 'ora' && v >= 200) periodo = v >= 9000 ? 'anno' : 'mese';
  else if (periodo === 'giorno' && v >= 1000) periodo = v >= 9000 ? 'anno' : 'mese';
  else if (periodo === 'mese' && v >= 9000) periodo = 'anno';
  else if (periodo === 'anno' && v >= 600 && v < 5000) periodo = 'mese';
  return periodo === ral.periodo ? ral : { ...ral, periodo, periodoCorretto: ral.periodo };
}
