// Riconosce comune, provincia e regione da un testo di luogo
// ("Milan, Metropolitan City of Milan, Italy", "Schio (VI)", "Provincia di Varese"...).

import { COMUNI, PROVINCE } from './geo-dati.js';

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'`´]/g, "'").replace(/\s+/g, ' ').trim();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// nomi stranieri o abbreviati -> nome del comune
const ALIAS = {
  milan: 'milano', mailand: 'milano', rome: 'roma', turin: 'torino', florence: 'firenze', naples: 'napoli', genoa: 'genova', venice: 'venezia',
  padua: 'padova', syracuse: 'siracusa', mantua: 'mantova', leghorn: 'livorno', bozen: 'bolzano', 'reggio emilia': "reggio nell'emilia",
  'reggio calabria': 'reggio di calabria', 'forli': "forli'", 'pesaro urbino': 'pesaro', 'monza brianza': 'monza', 'l aquila': "l'aquila",
  'sesto s. giovanni': 'sesto san giovanni',
  // frazioni e nomi corti visti nell'archivio (20/12)
  mestre: 'venezia', marghera: 'venezia',
  // località turistiche che sono frazioni (Club del Sole e simili, controllo del 21/12)
  'lido di pomposa': 'comacchio', 'lido di spina': 'comacchio', 'lido degli estensi': 'comacchio', 'lido delle nazioni': 'comacchio', 'vigna sul mar': 'comacchio',
  'marina romea': 'ravenna', 'marina di ravenna': 'ravenna', 'punta marina': 'ravenna', 'lido adriano': 'ravenna', 'milano marittima': 'cervia',
  'lido di jesolo': 'jesolo', 'marina julia': 'monfalcone', 'bellamonte': 'predazzo', 'sottomarina': 'chioggia', 'bibione': 'san michele al tagliamento', 'lido di venezia': 'venezia',
  'sesto san giovannni': 'sesto san giovanni', 'lido di camaiore': 'camaiore', 'marina di pietrasanta': 'pietrasanta', 'ostia': 'roma', 'lido di ostia': 'roma', frattocchie: 'marino', pontecagnano: 'pontecagnano faiano', 'puegnago sul garda': 'puegnago del garda', puegnago: 'puegnago del garda', corigliano: 'corigliano-rossano', 'corigliano calabro': 'corigliano-rossano', 'marino frattocchie': 'marino', 'fiumicino aeroporto': 'fiumicino', torrazza: 'torrazza piemonte', 'passo corese': 'fara in sabina', 'cologna spiaggia': 'roseto degli abruzzi', 'caslino al piano': 'cadorago', 'agrate': 'agrate brianza', 'san donato': 'san donato milanese', 'pozzuoli (na)': 'pozzuoli',
  // refusi visti nei titoli (luoghi del 21/12)
  'zola pedrosa': 'zola predosa',
};

const REGIONI_EN = {
  lombardy: 'Lombardia', piedmont: 'Piemonte', tuscany: 'Toscana', sicily: 'Sicilia', sardinia: 'Sardegna', apulia: 'Puglia',
  'aosta valley': "Valle d'Aosta", 'trentino-south tyrol': 'Trentino-Alto Adige', 'south tyrol': 'Trentino-Alto Adige',
  'friuli-venezia giulia': 'Friuli-Venezia Giulia', 'emilia-romagna': 'Emilia-Romagna', latium: 'Lazio',
};

const PER_NOME = new Map();
// varianti dei nomi (verifica del 20/12): i comuni bilingui "Bolzano/Bozen", "Brunico/Bruneck" si cercano
// anche per ciascuna parte; quelli con l'apostrofo anche senza ("Pomigliano DArco", "Casirate Dadda")
const varianti = (nome) => {
  const out = new Set([norm(nome)]);
  for (const parte of nome.split('/')) out.add(norm(parte));
  for (const v of [...out]) if (v.includes("'")) { out.add(v.replace(/'/g, '')); out.add(v.replace(/'/g, ' ')); }
  return [...out].filter(Boolean);
};
for (const [nome, sigla] of COMUNI) {
  for (const k of varianti(nome)) {
    if (!PER_NOME.has(k)) PER_NOME.set(k, []);
    if (!PER_NOME.get(k).some((c) => c[0] === nome && c[1] === sigla)) PER_NOME.get(k).push([nome, sigla]);
  }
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
  // "Lana/Lana", "Bolzano/Bozen": il nome italiano basta quando le due forme coincidono
  const [it, de] = String(nome).split('/');
  return { comune: de && norm(de) === norm(it) ? it : nome, sigla, provincia, regione };
}

// "s. giuliano milanese" → "san giuliano milanese", se esiste un comune con quel nome
function santoEsteso(k) {
  const m = !PER_NOME.has(k) && k.match(/^s(?:\.\s*|\s+)([a-z'].+)$/);
  return (m && ['san ', 'santa ', 'santo ', "sant'", 'santi '].map((p) => p + m[1]).find((x) => PER_NOME.has(x))) || k;
}
// il testo è esattamente il nome di un comune (o di una frazione nota): per i campi strutturati e gli indirizzi
export function comuneEsatto(nome, sigla = null) {
  // "SAN DONA' DI PIAVE", "CANTU'": l'apostrofo al posto dell'accento
  let k = norm(nome).replace(/([aeiou])'(?= |$)/g, '$1');
  k = ALIAS[k] || k;
  // "S. Giuliano Milanese" → San Giuliano Milanese (JYSK, 21/12)
  k = santoEsteso(k);
  const trovati = PER_NOME.get(k);
  if (!trovati) return null;
  const c = (sigla && trovati.find((x) => x[1] === sigla)) || trovati.find((x) => CAPOLUOGHI.includes(x)) || trovati[0];
  return luogo(...c);
}
export const capoluogo = (l) => Boolean(l?.comune && CAPOLUOGHI.some(([n, s]) => s === l.sigla && norm(n) === norm(String(l.comune).split('/')[0])));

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
    // "Città di Castello" è il nome del comune: il prefisso "città di" si toglie solo se il nome intero non è un comune
    let k = norm(parte);
    if (!PER_NOME.has(ALIAS[k] || k)) k = k.replace(/^(?:sede di |comune di |citta di )/, '');
    k = santoEsteso(ALIAS[k] || k);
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
  // "Provincia di Lecco", "in provincia di Belluno": la provincia, non il capoluogo (luoghi del 21/12)
  const mp0 = n.match(/(?:provincia(?: (?:nord|sud|est|ovest)(?:[- ](?:est|ovest))?)? di|province of)\s+([a-z' -]+)/);
  if (mp0) {
    const nome = mp0[1].trim();
    const sigla = PROV_PER_NOME.get(nome) || PROV_PER_NOME.get(nome.split(' ')[0]) || PROV_PER_NOME.get(nome.split(/ (?:e|\(|nord|sud|est|ovest)\b/)[0]);
    if (sigla) return { comune: null, sigla, provincia: PROVINCE[sigla][0], regione: PROVINCE[sigla][1] };
  }
  // 2. un capoluogo citato dentro il testo (anche con nome inglese)
  // i nomi di regione e di provincia composti contengono nomi di comuni ("Friuli Venezia Giulia" → Venezia,
  // "Valle d'Aosta" → Aosta, "Forlì-Cesena" → Cesena): si tolgono prima di cercare un capoluogo (verifica del 20/12)
  let k2 = senzaNomiComposti(n);
  for (const [en, it] of Object.entries(ALIAS)) k2 = k2.replace(new RegExp(`(^|[^a-z])${esc(en)}(?![a-z])`, 'g'), `$1${it}`);
  let meglio = null;
  for (const [re, nome, sigla] of CAPO_RE) {
    const m = k2.match(re);
    if (m && (!meglio || m.index < meglio.i)) meglio = { i: m.index, nome, sigla };
  }
  // una sigla di provincia scritta nel luogo ("Friuli-Venezia Giulia, UD") vince su un capoluogo di un'altra provincia
  if (meglio && (!sigleNelTesto.length || sigleNelTesto.includes(meglio.sigla))) return luogo(meglio.nome, meglio.sigla);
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
  // 3b. province dal nome composto ("Monza e Brianza", "Forlì-Cesena"): la provincia, non un comune
  const nt = n.replace(/-/g, ' ');
  for (const [re, sigla] of PROVINCE_COMPOSTE) if (re.test(nt) && PROVINCE[sigla]) return { comune: null, sigla, provincia: PROVINCE[sigla][0], regione: PROVINCE[sigla][1] };
  // 4. solo la regione ("Friuli Venezia Giulia" scritto con o senza trattini)
  for (const r of REGIONI) if (nt.includes(norm(r).replace(/-/g, ' '))) return { comune: null, sigla: null, provincia: null, regione: r };
  for (const [en, r] of Object.entries(REGIONI_EN)) if (n.includes(en)) return { comune: null, sigla: null, provincia: null, regione: r };
  return null;
}

const NOMI_COMPOSTI = /friuli[- ]?venezia[- ]?giulia|venezia[- ]giulia|emilia[- ]?romagna|trentino[- ]?alto[- ]?adige(?:\/s[uü]dtirol)?|trentino[- ]?s[uü]dtirol|valle d'aosta|vallee d'aoste|aosta valley|monza e (?:della )?brianza|forli[- ]?cesena|pesaro (?:e )?urbino|massa[- ]?carrara|barletta[- ]?andria[- ]?trani|verbano[- ]?cusio[- ]?ossola|carbonia[- ]?iglesias|sud sardegna/g;
const PROVINCE_COMPOSTE = [[/monza e (?:della )?brianza/, 'MB'], [/forli cesena/, 'FC'], [/pesaro (?:e )?urbino/, 'PU'], [/massa carrara/, 'MS'], [/barletta andria trani/, 'BT'], [/verbano cusio ossola/, 'VB'], [/sud sardegna|carbonia iglesias/, 'SU']];
export const senzaNomiComposti = (n) => String(n).replace(NOMI_COMPOSTI, ' ');

// Sede indicata nel testo dell'annuncio: "Sede di lavoro: Schio"
const soloLaProvincia = (l) => ({ comune: null, sigla: l.sigla, provincia: l.provincia, regione: l.regione });
export function luogoDalTesto(testo) {
  // tutte le occorrenze, nell'ordine: "Sede Treviso", "sulla sede di Roma", "Luogo di lavoro: Italia, Trentino-Alto Adige, Bolzano"
  // (verifica del 20/12); la sede legale o amministrativa non è il posto di lavoro
  const re = /(?:sede di lavoro|luogo di lavoro|sede operativa|work location|location|(?:sulla|nella|presso la) sede di|(?:delle|nelle|presso le) sedi di|sede(?! legale| amministrativa| centrale| sociale))\s*:?\s*([^\n.;:•·]{2,60})/gi;
  let regione = null;
  for (const m of String(testo || '').matchAll(re)) {
    // "(area Novate Milanese)", "(zona Lambrate)": il posto preciso tra parentesi viene prima
    const tra = m[1].match(/\((?:area|zona)\s+([^)]+)\)/i);
    const pezzi = [...(tra ? [tra[1]] : []), ...m[1].split(/\s*,\s*/)];
    for (const pezzoGrezzo of pezzi) {
      // "Zone limitrofe a Palazzolo", "vicinanze Levate", "Hinterland Nord Milano": il comune è dopo ("Zone" è anche un comune bresciano)
      const pezzo = pezzoGrezzo.replace(/^\s*(?:zone limitrofe a|zone limitrofe|zona di|zona|vicinanze(?: di)?|dintorni di|nei pressi di|area di|hinterland(?: (?:nord|sud|est|ovest))?(?: di)?)\s+/i, '');
      const parole = pezzo.trim().split(/\s+/);
      if (!/^[A-ZÀ-Ü]/.test(parole[0] || '')) continue;
      // prova le prime 1-5 parole come nome di comune, dalla più lunga
      for (let n = Math.min(5, parole.length); n >= 1; n--) {
        const k = norm(parole.slice(0, n).join(' ').replace(/[,()]+$/, ''));
        const c = PER_NOME.get(ALIAS[k] || k);
        if (c && !AMBIGUI.has(k)) {
          const l = luogo(...(c.find((x) => CAPOLUOGHI.includes(x)) || c[0]));
          if (/^\s*hinterland/i.test(pezzoGrezzo) && capoluogo(l)) { regione ||= soloLaProvincia(l); break; } // "Hinterland Milano Ovest": non è Milano (24/12)
          return l;
        }
      }
    }
    const altro = regione ? null : trovaLuogo(m[1]); regione ||= altro?.comune && /\bhinterland\b/i.test(m[1]) && capoluogo(altro) ? soloLaProvincia(altro) : altro;
  }
  // nessuna etichetta, ma "in provincia di Belluno (BL)" nel testo: la provincia (Umana, luoghi del 21/12)
  if (!regione?.sigla) {
    const mp = String(testo || '').match(/\b(?:in|nella)\s+provincia\s+di\s+([A-ZÀ-Ü][A-Za-zÀ-ÿ'’ -]{2,30}?)\s*(?:\(([A-Z]{2})\))?(?=[\s,.;:)]|$)/);
    const p = mp && trovaLuogo(`provincia di ${mp[1]}`);
    if (p?.sigla && (!mp[2] || mp[2] === p.sigla)) return p;
  }
  return regione;
}

// Luogo dall'indirizzo dell'annuncio (verifica del 20/12: ITA Airways "…/job/Roma-Phase-InOut-Specialist-RM/…"
// aveva il comune vuoto). Solo forme sicure:
//  - SuccessFactors "/job/<Comune>-<titolo>-<PR>/": il comune in testa e la sigla della sua provincia in coda;
//  - "/job/<Comune>-<titolo>/" senza sigla: solo se il comune in testa è un capoluogo;
//  - "…_<comune>_<codice>/" (Randstad) e "…-<comune>-italy-jid-…" (Accor).
export function luogoDaUrl(url) {
  let path;
  try { path = decodeURIComponent(new URL(url).pathname); } catch { return null; }
  const prova = (parole, sigla, soloCapoluogo) => {
    for (let n = Math.min(4, parole.length); n >= 1; n--) {
      const k0 = norm(parole.slice(0, n).join(' ').replace(/[()]/g, ''));
      const k = ALIAS[k0] || k0;
      const trovati = PER_NOME.get(k);
      if (!trovati || AMBIGUI.has(k)) continue;
      const c = sigla ? trovati.find((x) => x[1] === sigla) : trovati.find((x) => CAPOLUOGHI.includes(x)) || (trovati.length === 1 ? trovati[0] : null);
      // senza sigla, in testa a un titolo: capoluogo, oppure un nome di comune di almeno due parole ("Pomigliano DArco")
      if (c && (!soloCapoluogo || CAPOLUOGHI.includes(c) || (n >= 2 && trovati.length === 1))) return luogo(...c);
    }
    return null;
  };
  const sf = path.match(/\/job\/([^/]+)\/\d+/);
  if (sf) {
    const p = sf[1].split('-').filter(Boolean);
    const sigla = [...p].reverse().find((x) => /^[A-Z]{2}$/.test(x) && PROVINCE[x] && x !== 'IT');
    const r = sigla ? prova(p, sigla) : prova(p, null, true);
    if (r) return r;
  }
  const rs = path.match(/_([a-z'-]+)_[0-9a-f-]{8,}\/?$/i);
  if (rs) { const r = prova(rs[1].split('-'), null, false) || null; if (r) return r; }
  const ac = path.match(/-([a-z-]+)-italy-jid-\d+/i);
  if (ac) {
    const p = ac[1].split('-');
    for (let i = p.length - 1; i >= Math.max(0, p.length - 4); i--) { const r = prova(p.slice(i), null, false); if (r) return r; }
  }
  return null;
}

// Scelta del luogo dell'annuncio (usata dal giro notturno e dalla ripubblicazione):
// il campo luogo della fonte se dà un comune; altrimenti testo, titolo, indirizzo e sede unica dell'azienda,
// purché il comune trovato stia nella provincia o regione indicata dal campo (se il campo ne indica una).
export function scegliLuogo({ luogo: campo = '', testo = '', titolo = '', url = '', sede = '', rigido = false } = {}) {
  let dalCampo = trovaLuogo(campo);
  // "PROVINCIA DI MONZA E BRIANZA | Via Tommaso Grossi 9, Monza | MONZA": è la provincia del cliente, non il Comune di Monza (Studio Santagostino: 20 annunci, 23/12).
  // Il comune si dice solo se lo scrivono il titolo o il testo
  const province = [...String(campo).matchAll(/(?:^|\|)\s*provincia d(?:i|ell['’])\s*([^|]+?)\s*(?=\|)/gi)].map((m) => trovaLuogo(m[1])).filter((l) => l?.sigla);
  if (province.length && !rigido) {
    const s = new Set(province.map((l) => l.sigla)); const r = new Set(province.map((l) => l.regione));
    if (r.size > 1) return luogoDichiarato(testo)?.comune ? scegliLuogo({ testo, titolo, url, sede }) : null;
    dalCampo = { comune: null, sigla: s.size === 1 ? province[0].sigla : null, provincia: s.size === 1 ? province[0].provincia : null, regione: province[0].regione };
  }
  // "Brand Expert - Lombardia", "Sales Area Manager - Lazio" con il capoluogo nel campo (la sede dell'azienda): si gira per la regione (23/12)
  if (!rigido && dalCampo?.comune && capoluogo(dalCampo) && /\b(?:sales area manager|area sales manager|capo area|brand expert|field (?:promoter|specialist)|agente (?:di commercio|plurimandatari\w+|monomandatari\w+))\b/i.test(titolo)) {
    const r = String(titolo).split(/\s[-–|]\s|[()|]/).slice(1).map((x) => REGIONI.find((y) => norm(y) === norm(x.replace(/^(?:regione|zona|area)\s+/i, '')))).find(Boolean);
    if (r && r === dalCampo.regione) return { comune: null, sigla: null, provincia: null, regione: r };
  }
  // ordine rigido (solo per la misura del 21/12): campo → indirizzo → titolo → testo, senza eccezioni
  if (rigido) return (dalCampo?.comune && dalCampo) || [luogoDaUrl(url), luogoDalTitolo(titolo), luogoDalTesto(testo), sede ? trovaLuogo(sede) : null].find((c) => c?.comune) || dalCampo || null;
  // il posto di lavoro dichiarato nel testo ("Sede di lavoro: Fiumicino Aeroporto", "Work location: Ozzano dell'Emilia (BO)",
  // "📍 Sede di lavoro Alta Valle Susa (TO)") vince sul campo luogo, che spesso è la sede legale o la filiale (controllo del 20/12)
  // "Work Location: Veneto, Italy", "Zona di lavoro: Veneto", "Work location: Northern Italy" con campo "Milano" (Bolton, 23/12): il venditore
  // lavora nella regione o nell'area, non nella sede dell'azienda
  const zona = String(testo || '').match(/(?:work location|zona di lavoro|area di lavoro)\s*:\s*([^\n.;•·,(]{4,40})/i)?.[1].trim();
  if (zona && dalCampo?.comune) {
    const r = REGIONI.find((x) => norm(x) === norm(zona) || norm(REGIONI_EN[norm(zona)] || '') === norm(x));
    if (r && r !== dalCampo.regione) return { comune: null, sigla: null, provincia: null, regione: r };
    if (/^(?:nort?h(?:ern|en)?|south(?:ern)?|cent(?:er|ral)|nord|sud|centro)[\s-]*(?:-\s*)?(?:east|west|est|ovest)?\s*(?:italy|italia)?$/i.test(zona)) return null;
  }
  // "Tecnico strumentista - Cantiere Brindisi" con campo "Veggiano (PD)", la sede dell'azienda: si lavora in cantiere (Orion, 23/12)
  const cantiere = String(titolo || '').match(/\bcantiere(?: di)?\s+([A-ZÀ-Ü][A-Za-zÀ-ÿ'’ ]{2,30}?)\s*(?:$|[-–|(,])/i); const inCantiere = cantiere && trovaLuogo(`${cantiere[1]}, Italia`);
  if (inCantiere?.comune) return inCantiere;
  const dich = luogoDichiarato(testo);
  // più sedi dichiarate ("Roma o Milano") che comprendono quella del campo: vale il campo
  const nelDichiarato = dalCampo?.comune && dich && norm((dich.testo.match(/,/g) || []).length >= 2 ? dich.elenco : dich.testo.replace(/\([^)]*\)/g, ' ')).includes(norm(String(dalCampo.comune).split('/')[0]));
  const soloProvincia = dich && /provincia di|in provincia|hinterland|zone limitrofe|dintorni/i.test(dich.testo);
  if (dich?.comune && (!nelDichiarato || (soloProvincia && norm(dich.comune) !== norm(String(dalCampo.comune))))) { const { testo: _t, elenco: _e, ...l } = dich; return l; }
  // "provincia di Lecco (LC)", "Hinterland Nord Milano": la provincia, non il capoluogo (controllo del 21/12)
  if (dich?.sigla && dalCampo?.comune && dalCampo.sigla === dich.sigla && (soloProvincia || !dich.testo.toLowerCase().includes(String(dalCampo.comune).toLowerCase().split('/')[0]))) return { comune: null, sigla: dich.sigla, provincia: dich.provincia, regione: dich.regione };
  // "Job location: Club Med in Italy or France": più paesi, il campo (sede dell'ufficio) non dice il posto di lavoro
  if (/location:\s*[^.\n]{0,40}\b(?:italy|italia)\s+(?:or|o|and|e|\/)\s+(?:france|francia|spain|spagna|switzerland|svizzera|greece|grecia|portugal|portogallo|abroad|estero)\b/i.test(testo)) return null;
  // il campo elenca comuni di 3 o più province della stessa regione ("Rome | Latina | Frosinone | Viterbo | Rieti"):
  // il lavoro è nella regione, non nel primo comune (luoghi del 21/12)
  const sigleCampo = new Set(String(campo).split('|').map((p) => trovaLuogo(p)).filter((l) => l?.sigla).map((l) => l.sigla));
  if (sigleCampo.size >= 3 && new Set([...sigleCampo].map((s) => PROVINCE[s]?.[1])).size === 1) {
    const regione = PROVINCE[[...sigleCampo][0]][1];
    return { comune: null, sigla: null, provincia: null, regione };
  }
  // il campo dà il capoluogo, il titolo nomina dopo il ruolo un altro comune della stessa regione che non è capoluogo
  // ("Promoter PETFOOD SAN DONA' DI PIAVE" con campo "Treviso", "Merchandiser Tech - Viadana" con "Mantua"): vale il titolo
  const dalTitolo = luogoDalTitolo(titolo);
  if (dalCampo?.comune && dalTitolo?.comune && dalTitolo.comune !== dalCampo.comune && dalTitolo.regione === dalCampo.regione && capoluogo(dalCampo) && !capoluogo(dalTitolo)) return dalTitolo;
  // campo "Milano, IT", ma il paragrafo "Location" dice "Nerviano (MI)" o "Nerviano, Milano" (Chiesi, 22/12): vale il comune scritto,
  // solo se sta nella stessa provincia e non è il capoluogo. Lo stesso per "Sede: Castel Guelfo di Bologna, Via dell'Agricoltura n. 6" e
  // "Sede: Via Baggi, n. 28 – Bassano del Grappa (VI)" (Whitelab, 23/12)
  if (dalCampo?.comune && capoluogo(dalCampo)) {
    const m = String(testo || '').replace(/(\bsede\s*:\s*)(?:via|viale|corso|piazza|piazzale|strada|largo)\s[^\n]{2,60}?\d+\s?[a-z]?\s*[–-]\s*/gi, '$1')
      .match(/(?:^|\n|[.*•]\s*)\s*(?:Location|Località|Sede(?=\s*:))\s*:?\s*\n?\s*([A-ZÀ-Ü][A-Za-zÀ-ÿ'’ ]{2,30}?)\s*(?:\([A-Z]{2}\)|,\s*[A-Z][a-zà-ü]+)/);
    const p = m && trovaLuogo(`${m[1]}, Italia`);
    if (p?.comune && p.sigla === dalCampo.sigla && p.comune !== dalCampo.comune && !capoluogo(p)) return p;
  }
  if (dalCampo?.comune) return dalCampo;
  // senza comune nel campo: indirizzo → titolo → testo → sede unica dell'azienda (ordine deciso il 21/12)
  const candidati = [luogoDaUrl(url), luogoDalTitolo(titolo), luogoDalTesto(testo), sede ? trovaLuogo(sede) : null];
  const compatibile = (c) => c?.comune && (!dalCampo || (dalCampo.sigla ? c.sigla === dalCampo.sigla : !dalCampo.regione || c.regione === dalCampo.regione));
  return candidati.find(compatibile) || dalCampo || candidati.find(Boolean) || null;
}

// Più comuni nel campo della fonte ("Milano, Roma, Torino": 15 annunci Deloitte su 30 nel controllo del 23/12 ne mostravano uno solo).
// Vale solo se ogni pezzo è il nome esatto di un comune; "Milano, Lombardia, Italia" resta un posto solo.
export function sediDalCampo(campo) {
  const pezzi = String(campo || '').split(/\s*[,;|/]\s*/).filter((x) => x && !/^(?:it|ita|ital(?:y|ia))$/i.test(x)); if (pezzi.length < 2 || pezzi.length > 12) return null;
  const l = []; for (const x of pezzi) { const c = comuneEsatto(x) || (/^(?:rome|milan|turin|naples|florence|genoa|venice|padua)$/i.test(x) ? trovaLuogo(x) : null); if (!c?.comune) return null; if (!l.some((y) => y.comune === c.comune)) l.push({ comune: c.comune, sigla: c.sigla, regione: c.regione }); }
  return l.length > 1 ? l : null;
}

// "Sede di lavoro: Torino/Milano", "Sede: Roma o Milano (ibrido)": due sedi scritte, si mostrano tutte (Telepass e BDO, 23/12). Vale solo se ogni
// pezzo, fino alla parentesi o alla fine della riga, è il nome esatto di un comune
export function sediDichiarate(testo) {
  // la pagina può avere prima un "Luogo di lavoro: Italia, Piemonte, Torino": si guardano tutte le righe, vale la prima con più comuni
  for (const m of senzaFormazione(testo).matchAll(/(?:(?:^|\n|[.;•·]\s*)\s*(?:sed[ei](?:\s+di\s+lavoro)?|luogo\s+di\s+lavoro|work\s+location|workplace)|(?:una delle|nelle|le)\s+seguenti\s+sedi)\s*:\s*([^\n.;•·(]{5,160})/gi)) { const l = elencoComuni(m[1]); if (l) return l; }
  return null;
}
function elencoComuni(riga) {
  const pezzi = riga.trim().split(/\s*,\s*(?:oppure|ed?|or|and|o)\s+|\s*[,/]\s*|\s+(?:oppure|ed?|or|and|o)\s+/i).map((x) => x.replace(/\s+offices?$/i, '').trim()).filter(Boolean); if (pezzi.length < 2 || pezzi.length > 14) return null;
  const INGLESI = { milan: 'Milano', rome: 'Roma', turin: 'Torino', naples: 'Napoli', florence: 'Firenze', genoa: 'Genova', venice: 'Venezia', padua: 'Padova' };
  const l = []; for (const x of pezzi) { const c = comuneEsatto(INGLESI[x.toLowerCase()] || x); if (!c?.comune) return null; if (!l.some((y) => y.comune === c.comune)) l.push({ comune: c.comune, sigla: c.sigla, regione: c.regione }); }
  // "Rho, Milano" è comune e provincia, non due sedi
  if (l.length === 2 && l[0].sigla === l[1].sigla && /,/.test(riga)) return null;
  return l.length > 1 ? l : null;
}

// "Rimini, Emilia Romagna | Bologna, Emilia Romagna | Vicenza, Veneto": ogni pezzo fra le barre è una sede (Whitelab, 23/12).
// Se il testo dà il comune preciso di una provincia dell'elenco (Bassano del Grappa per Vicenza), si mostra quello.
export function sediElenco(campo, posto) {
  const l = []; for (const x of String(campo || '').split(/\s*\|\s*/).filter(Boolean)) {
    const c = trovaLuogo(x); if (!c?.comune) return null;
    const d = posto?.comune && posto.sigla === c.sigla ? posto : c; if (!l.some((y) => y.comune === d.comune)) l.push({ comune: d.comune, sigla: d.sigla, regione: d.regione });
  }
  return l.length > 1 && l.length <= 12 ? l : null;
}

// Luogo dal titolo: solo dopo il ruolo ("Addetto Vendite - Mestre (VE)", "Sales Assistant OVS (Cantù)", "… a Bologna"),
// mai la prima parola del titolo: "Perito/a Chimico" non è il comune di Perito (verifica del 20/12)
export function luogoDalTitolo(titolo) {
  const t = String(titolo || '');
  const pezzi = t.split(/\s[-–|]\s|[()[\]]|,\s/).map((x) => x.trim()).filter(Boolean).slice(1);
  const dopoPreposizione = t.match(/\b(?:a|di|in|presso|zona|sede di|area)\s+([A-ZÀ-Ü][\wÀ-ÿ'’ ]{2,40})$/);
  if (dopoPreposizione) pezzi.push(dopoPreposizione[1]);
  for (const p of pezzi) {
    const l = trovaLuogo(p.replace(/\b(?:nuova apertura|appartenente alle categorie protette)\b/gi, ''));
    if (l) return l;
  }
  // il comune in fondo al titolo senza separatori ("Promoter PETFOOD SAN DONA' DI PIAVE", "Promoter Pet food Zola Pedrosa"):
  // prima le parole finali più lunghe; mai il titolo intero, mai parole che sono anche nomi comuni ("Vita")
  const parole = t.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').trim().split(/\s+/);
  for (let k = Math.min(4, parole.length - 1); k >= 1; k--) {
    const fine = parole.slice(-k).join(' ');
    if (!/^[A-ZÀ-Ü]/.test(fine) || (k === 1 && /^(?:vita|sala|campo|monte|porto|villa|ponte|marina|terme|re|lana)$/i.test(fine))) continue;
    const l = comuneEsatto(fine);
    if (l) return l;
  }
  return null;
}

// Posto di lavoro dichiarato con un'etichetta forte (non "sede legale", non "filiale di riferimento")
// "tre mesi di formazione presso la sede di Pastorano (CE)": è dove ci si forma, non dove si lavora (Orion, Messina: 23/12)
const senzaFormazione = (t) => String(t || '').replace(/\b(?:formazione|affiancamento|training)\b[^.;\n]{0,80}\bpresso la sede di\s+[^\n.;,(]{2,40}(?:\([A-Z]{2}\))?/gi, ' ');
export function luogoDichiarato(testo) {
  const m = senzaFormazione(testo).match(/(?:sede di lavoro|luogo di lavoro|dove lavorerai\s*\?|work location|località di lavoro|📍\s*sede(?: di lavoro)?|presso la sede di|\bsede\s*:)\s*:?\s*([^\n.;•·]{2,60})/i);
  if (!m) return null;
  // "La sede di lavoro è Castel d'Azzano (Verona), ma farai parte di…": si tolgono il verbo e la frase che segue
  const pezzo = m[1].replace(/^(?:è|e'|sarà|si trova)\s+(?:(?:a|ad|in|presso|sita|situata|hq|headquarter)\s+)*/i, '').replace(/\s*,?\s+ma\s.*$/i, '').replace(/’/g, "'").replace(/\s+(?:il presente|l'offerta|la sede non|orario|contratto|tipologia|job summary|candidati|ambito)\b.*$/i, '');
  // "Full remote, ma si prediligono profili su Roma…": non è un posto di lavoro
  if (/remot/i.test(pezzo)) return null;
  // indirizzi: "Via Vicenza 25, 39100 Bolzano BZ" → la via non è il comune; si tolgono via e CAP
  const senzaVia = pezzo
    .replace(/\b(?:via|viale|v\.le|piazza|p\.za|piazzale|corso|c\.so|largo|strada|vicolo|contrada)\s+[^,\d]{1,40}?\s*\d*[a-z]?\s*(?:,|(?=\s\d{5}\b)|$)/gi, ' ')
    .replace(/\b\d{5}\b/g, ' ').replace(/\s+/g, ' ').trim();
  const l = luogoDalTesto(`Sede di lavoro: ${senzaVia}`) || trovaLuogo(senzaVia);
  // l'elenco completo delle sedi può andare oltre i 60 caratteri (Enel: "Sede: Torino, Milano, … Firenze, Bari, Palermo")
  return l ? { ...l, testo: pezzo, elenco: String(testo).slice(m.index, m.index + 400).split(/\n|\.\s/)[0] } : null;
}
