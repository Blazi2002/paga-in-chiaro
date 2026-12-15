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

function luogo(nome, sigla) {
  const [provincia, regione] = PROVINCE[sigla] || [null, null];
  return { comune: nome, sigla, provincia, regione };
}

export function trovaLuogo(...testi) {
  const testo = testi.filter(Boolean).join(' | ');
  if (!testo.trim()) return null;
  const n = norm(testo);
  const sigleNelTesto = [...testo.matchAll(/\(([A-Z]{2})\)/g)].map((m) => m[1]).filter((s) => PROVINCE[s]);

  // 1. un pezzo del testo è esattamente un comune
  for (const parte of testo.split(/[|,;/()]| - | – /)) {
    let k = norm(parte).replace(/^(?:sede di |comune di |citta di )/, '');
    k = ALIAS[k] || k;
    const trovati = PER_NOME.get(k);
    if (!trovati) continue;
    const scelto = trovati.find((c) => sigleNelTesto.includes(c[1]))
      || trovati.find((c) => n.includes(norm(PROVINCE[c[1]][0])))
      || trovati.find((c) => CAPOLUOGHI.includes(c))
      || trovati[0];
    return luogo(...scelto);
  }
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
  if (sigleNelTesto.length) {
    const s = sigleNelTesto[0];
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
