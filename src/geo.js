// Riconosce comune, provincia e regione da un testo di luogo
// ("Milan, Metropolitan City of Milan, Italy", "Schio (VI)", "Provincia di Varese"...).

import { COMUNI, PROVINCE } from './geo-dati.js';

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'`´]/g, "'").replace(/\s+/g, ' ').trim();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// nomi stranieri o abbreviati -> nome del comune
const ALIAS = {
  milan: 'milano', rome: 'roma', turin: 'torino', florence: 'firenze', naples: 'napoli', genoa: 'genova', venice: 'venezia',
  padua: 'padova', syracuse: 'siracusa', mantua: 'mantova', leghorn: 'livorno', bozen: 'bolzano', 'reggio emilia': "reggio nell'emilia",
  'reggio calabria': 'reggio di calabria', 'forli': "forli'", 'pesaro urbino': 'pesaro', 'monza brianza': 'monza', 'l aquila': "l'aquila",
  'sesto s. giovanni': 'sesto san giovanni', 'san donato': 'san donato milanese', 'pozzuoli (na)': 'pozzuoli',
};

const REGIONI_EN = {
  lombardy: 'Lombardia', piedmont: 'Piemonte', tuscany: 'Toscana', sicily: 'Sicilia', sardinia: 'Sardegna', apulia: 'Puglia',
  'aosta valley': "Valle d'Aosta", 'trentino-south tyrol': 'Trentino-Alto Adige', 'south tyrol': 'Trentino-Alto Adige',
  'friuli-venezia giulia': 'Friuli-Venezia Giulia', 'emilia-romagna': 'Emilia-Romagna', latium: 'Lazio',
};

const PER_NOME = new Map();
for (const [nome, sigla] of COMUNI) {
  const k = norm(nome);
  if (!PER_NOME.has(k)) PER_NOME.set(k, []);
  PER_NOME.get(k).push([nome, sigla]);
}

// capoluoghi: il comune che porta il nome (o la prima parte) della provincia
const CAPOLUOGHI = [];
const PROV_PER_NOME = new Map();
for (const [sigla, [nomeProv]] of Object.entries(PROVINCE)) {
  PROV_PER_NOME.set(norm(nomeProv), sigla);
  for (const pezzo of [nomeProv, nomeProv.split(/[-–]| e /)[0]]) {
    const c = PER_NOME.get(norm(pezzo))?.find((x) => x[1] === sigla);
    if (c) {
      CAPOLUOGHI.push(c);
      PROV_PER_NOME.set(norm(pezzo), sigla);
      break;
    }
  }
}
const CAPO_RE = CAPOLUOGHI
  .map(([nome, sigla]) => [new RegExp(`(?:^|[^a-z'])${esc(norm(nome))}(?![a-z])`), nome, sigla])
  .sort((a, b) => b[1].length - a[1].length);
const REGIONI = [...new Set(Object.values(PROVINCE).map((p) => p[1]))];

// --- Omonimi esteri: comuni che si chiamano come città o parole straniere ("Cologne" = Colonia, "Ne" = Nebraska,
// "Pau" in Francia, "Burgos" in Spagna, "Arona" a Tenerife). Senza un segno d'Italia nel testo non li riconosciamo.
export const AMBIGUI = new Set(['ne', 're', 'bee', 'cis', 'uri', 'lei', 'pau', 'none', 'rio', 'paese',
  'cologne', 'burgos', 'arona', 'nicosia', 'sale', 'rose', 'bard', 'augusta', 'ales', 'albi', 'chatillon', 'saint-denis', 'salo', 'salo\'']);
// Segni che un luogo è all'estero (paesi, stati, regioni straniere)
const FORESTIERO = new RegExp('(^|[^a-z])(' + [
  'germany', 'germania', 'deutschland', 'france', 'francia', 'spain', 'spagna', 'espana', 'españa', 'portugal', 'portogallo', 'united kingdom', 'regno unito', 'uk', 'england', 'inghilterra', 'scotland', 'wales', 'ireland', 'irlanda',
  'netherlands', 'paesi bassi', 'olanda', 'belgium', 'belgio', 'luxembourg', 'switzerland', 'svizzera', 'schweiz', 'suisse', 'austria', 'osterreich', 'poland', 'polonia', 'czech', 'czechia', 'slovakia', 'hungary', 'ungheria',
  'romania', 'bulgaria', 'greece', 'grecia', 'cyprus', 'cipro', 'turkey', 'turchia', 'turkiye', 'sweden', 'svezia', 'norway', 'norvegia', 'denmark', 'danimarca', 'finland', 'finlandia', 'estonia', 'latvia', 'lithuania', 'lituania',
  'croatia', 'croazia', 'slovenia', 'serbia', 'albania', 'malta', 'ukraine', 'ucraina', 'russia', 'israel', 'egypt', 'morocco', 'tunisia', 'south africa', 'nigeria', 'kenya',
  'united states', 'stati uniti', 'usa', 'canada', 'mexico', 'messico', 'brazil', 'brasile', 'argentina', 'chile', 'colombia', 'peru', 'australia', 'new zealand', 'japan', 'giappone', 'china', 'cina', 'india', 'singapore',
  'philippines', 'indonesia', 'malaysia', 'thailand', 'vietnam', 'korea', 'united arab emirates', 'uae', 'saudi arabia', 'qatar', 'dominican republic',
  'nebraska', 'california', 'texas', 'new york', 'florida', 'ohio', 'oregon', 'washington', 'massachusetts', 'illinois', 'colorado', 'georgia', 'virginia', 'north carolina', 'south carolina', 'kentucky', 'utah', 'arizona', 'nevada',
  'alabama', 'alaska', 'arkansas', 'connecticut', 'delaware', 'hawaii', 'idaho', 'indiana', 'iowa', 'kansas', 'louisiana', 'maine', 'maryland', 'michigan', 'minnesota', 'mississippi', 'missouri', 'montana', 'new hampshire', 'new jersey', 'new mexico', 'north dakota', 'south dakota', 'oklahoma', 'pennsylvania', 'rhode island', 'tennessee', 'vermont', 'west virginia', 'wisconsin', 'wyoming',
  'pays de la loire', 'provence', 'grand est', 'hauts-de-france',
  'ontario', 'quebec', 'british columbia', 'alberta', 'north rhine-westphalia', 'nordrhein-westfalen', 'bavaria', 'bayern', 'baden-wurttemberg', 'hesse', 'hessen', 'berlin', 'hamburg', 'koln', 'munchen', 'munich',
  'ile-de-france', 'catalonia', 'catalunya', 'andalusia', 'madrid', 'tenerife', 'canary islands', 'canarias', 'castilla', 'nouvelle-aquitaine', 'occitanie', 'auvergne', 'bretagne', 'normandie',
].map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![a-z])');
const STATI_USA = /,\s*(AK|AZ|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|MA|MD|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|SC|SD|TX|UT|WA|WV|WI|WY)\b(?!\))/; // senza le sigle che sono anche province italiane (MI, PA, TN, VA, ME, MT, OR, AR, MO, RI, VT, CA, CO, CT, AL, MN, MS)
// Segni d'Italia nel testo: "Italia/Italy", sigla di provincia tra parentesi, IT, nome di regione o di provincia
const GENERICHE = /^(?:sede|sedi|provincia|prov\.?|zona|area|presso|ufficio|filiale|stabilimento|italia|italy|)$/;
const PER_PROVINCIA = new Map();
for (const [nome, sigla] of COMUNI) { if (!PER_PROVINCIA.has(sigla)) PER_PROVINCIA.set(sigla, []); PER_PROVINCIA.get(sigla).push(norm(nome)); }
function distanza(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
// la sigla tra parentesi è affidabile se prima c'è un comune italiano (anche scritto con un errore: "Villese (GO)"),
// un comune di quella provincia o una parola generica
function siglaAffidabile(prima, sigla) {
  const k = norm(prima).replace(/^.*\b(?:a|in|di|presso)\s+/, '');
  if (GENERICHE.test(k) || PER_NOME.has(k) || PER_NOME.has(k.split(' ').pop()) || !/[a-z]/.test(k)) return true;
  const soglia = k.length >= 6 ? 2 : 1;
  return (PER_PROVINCIA.get(sigla) || []).some((c) => distanza(k, c) <= soglia);
}
function segnoItaliano(t) {
  const n = norm(t);
  if (/(^|[^a-z])(ital(?:y|ia|ie|ien|ian|iano|iana))(?![a-z])/.test(n) || /(^|[^A-Za-z])IT([^A-Za-z]|$)/.test(t)) return true;
  // una sigla tra parentesi è un segno d'Italia solo dopo un comune italiano o una parola generica ("Sede (CO)"),
  // non dopo "Paris (FR)" o "Lyon (FR)"
  if ([...String(t).matchAll(/([^|,;()]*?)\s*\(([A-Z]{2})\)/g)].some((m) => PROVINCE[m[2]] && siglaAffidabile(m[1], m[2]))) return true;
  if (REGIONI.some((r) => n.includes(norm(r))) || Object.keys(REGIONI_EN).some((r) => n.includes(r))) return true;
  return /(provincia di|province of|metropolitan city of|citta metropolitana di)/.test(n);
}
export function estero(t) {
  const s = String(t || '');
  return (FORESTIERO.test(norm(s)) || (STATI_USA.test(s) && !/\((?:[A-Z]{2})\)/.test(s))) && !segnoItaliano(s);
}

function luogo(nome, sigla) {
  const [provincia, regione] = PROVINCE[sigla] || [null, null];
  return { comune: nome, sigla, provincia, regione };
}

export function trovaLuogo(...testi) {
  // più sedi separate da "|": quelle chiaramente all'estero non contano
  const tutte = testi.filter(Boolean).join(' | ');
  const testo = tutte.split('|').filter((p) => !estero(p)).join(' | ');
  if (!testo.trim()) return null;
  const italiano = segnoItaliano(testo);
  // tutto il luogo parla di un paese straniero e non c'è nessun segno d'Italia ("Albany, OR | Oregon",
  // "Paris | 66 Rue de Rome | France"): valgono solo i capoluoghi scritti come sede a sé ("Milan | Berlin, Germany")
  const soloCapoluoghi = !italiano && (FORESTIERO.test(norm(tutte)) || STATI_USA.test(tutte));
  const n = norm(testo);
  // sigle di provincia: "(RE)", oppure "RE" da solo tra virgole ("Emilia-Romagna, RE, IT")
  const sigleNelTesto = [...testo.matchAll(/\(([A-Z]{2})\)|(?:^|[,|]\s*)([A-Z]{2})(?=\s*(?:[,|]|$))/g)].filter((m) => m[1] || !soloCapoluoghi).map((m) => m[1] || m[2]).filter((s) => s !== 'IT' && PROVINCE[s]);

  // 1. un pezzo del testo è esattamente un comune
  for (const parte of testo.split(/[|,;/()]| - | – /)) {
    // "RE", "AT", "CO" scritti in maiuscolo da soli sono sigle di provincia, non i comuni Re, ...
    if (/^\s*[A-Z]{2}\s*$/.test(parte) && PROVINCE[parte.trim()]) continue;
    // "Rho MI", "Salò BS": comune seguito dalla sigla della sua provincia
    const conSigla = parte.trim().match(/^(.+?)\s+([A-Z]{2})$/);
    if (conSigla && PROVINCE[conSigla[2]]) {
      const c = PER_NOME.get(norm(conSigla[1]))?.find((x) => x[1] === conSigla[2]);
      if (c) return luogo(...c);
    }
    let k = norm(parte).replace(/^(?:sede di |comune di |citta di )/, '');
    k = ALIAS[k] || k;
    const trovati = PER_NOME.get(k);
    if (!trovati) continue;
    if (AMBIGUI.has(k) && !italiano) continue; // "Ne", "Cologne", "Pau" da soli: non bastano
    if (soloCapoluoghi && !trovati.some((c) => CAPOLUOGHI.includes(c))) continue;
    const scelto = trovati.find((c) => sigleNelTesto.includes(c[1]))
      || trovati.find((c) => n.includes(norm(PROVINCE[c[1]][0])))
      || trovati.find((c) => CAPOLUOGHI.includes(c))
      || trovati[0];
    return luogo(...scelto);
  }
  if (soloCapoluoghi) return null;
  // 2. un capoluogo citato dentro il testo (anche con nome inglese)
  let k2 = n;
  for (const [en, it] of Object.entries(ALIAS)) k2 = k2.replace(new RegExp(`(^|[^a-z])${esc(en)}(?![a-z])`, 'g'), `$1${it}`);
  let meglio = null;
  for (const [re, nome, sigla] of CAPO_RE) {
    const m = k2.match(re);
    if (m && (!meglio || m.index < meglio.i)) meglio = { i: m.index, nome, sigla };
  }
  if (meglio) return luogo(meglio.nome, meglio.sigla);
  // 3. una provincia ("Provincia di Varese", "(VA)")
  const mp = n.match(/(?:provincia di|province of|metropolitan city of|citta metropolitana di)\s+([a-z' -]+)/);
  if (mp) {
    const sigla = PROV_PER_NOME.get(mp[1].trim()) || PROV_PER_NOME.get(mp[1].trim().split(' ')[0]);
    if (sigla) return { comune: null, sigla, provincia: PROVINCE[sigla][0], regione: PROVINCE[sigla][1] };
  }
  // una sigla da sola dopo un nome che non è un comune italiano ("Fort Morgan, CO", "Bethel, ME", "Dubois, PA")
  // senza nessun altro segno d'Italia è uno stato USA, non una provincia: vale solo tra parentesi
  // "Paris (FR)", "Cergy-Pontoise (FR)": la sigla tra parentesi vale solo se prima c'è un comune italiano
  // o una parola generica ("Sede (CO)"); altrimenti è la sigla di un paese (verifica del 19/12: Octopus in Francia → Lazio)
  const sigleSicure = italiano ? sigleNelTesto : [...testo.matchAll(/([^|,;()]*?)\s*\(([A-Z]{2})\)/g)]
    .filter((m) => PROVINCE[m[2]] && siglaAffidabile(m[1], m[2]))
    .map((m) => m[2]);
  if (sigleSicure.length) {
    const s = sigleSicure[0];
    return { comune: null, sigla: s, provincia: PROVINCE[s][0], regione: PROVINCE[s][1] };
  }
  // 4. solo la regione
  for (const r of REGIONI) if (n.includes(norm(r))) return { comune: null, sigla: null, provincia: null, regione: r };
  for (const [en, r] of Object.entries(REGIONI_EN)) if (n.includes(en)) return { comune: null, sigla: null, provincia: null, regione: r };
  return null;
}

// Sede indicata nel testo dell'annuncio: "Sede di lavoro: Schio"
export function luogoDalTesto(testo) {
  const m = String(testo || '').match(/(?:sede di lavoro|luogo di lavoro|sede operativa|work location|location|sede)\s*:\s*([^\n.;:•·]{2,60})/i);
  if (!m) return null;
  // prova le prime 1-5 parole come nome di comune, dalla più lunga
  const parole = m[1].trim().split(/\s+/);
  for (let n = Math.min(5, parole.length); n >= 1; n--) {
    const k = norm(parole.slice(0, n).join(' ').replace(/[,()]+$/, ''));
    const c = PER_NOME.get(ALIAS[k] || k);
    if (c) return luogo(...(c.find((x) => CAPOLUOGHI.includes(x)) || c[0]));
  }
  return trovaLuogo(m[1]);
}
