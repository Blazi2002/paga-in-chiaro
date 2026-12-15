// Estrazioni secondarie da un annuncio: benefit, modalità di lavoro,
// tipo di contratto, area di lavoro, città. Funzioni pure, usate sia dal
// sito sia dallo script che aggiorna gli annunci.

export const BENEFIT = [
  ['Buoni pasto', /buoni pasto|ticket restaurant|meal voucher|buono pasto/i],
  ['Welfare aziendale', /welfare/i],
  ['Assicurazione sanitaria', /assicurazione sanitaria|polizza sanitaria|fondo sanitario integrativo|copertura sanitaria|health insurance|private health/i],
  ['Bonus', /\bmbo\b|premio di risultato|premio (?:di )?produzione|bonus annual|annual bonus|performance bonus|bonus (?:sui|legat)/i],
  ['Stock option', /stock option|\besop\b|\brsu\b|equity package|piano azionario/i],
  ['Auto aziendale', /auto aziendale|company car/i],
  ['Formazione', /budget (?:per la |di )?formazione|formazione continua|learning budget|training budget|corsi di formazione|percorsi di formazione/i],
  ['Orario flessibile', /orario flessibile|flessibilit\w+ (?:oraria|di orario|in entrata)|flexible (?:working )?hours/i],
  ['Settimana corta', /settimana corta|(?:4|quattro) giorni (?:a|alla|lavorativi a) settimana|4[- ]day (?:work)?week|four[- ]day week/i],
  ['Palestra', /palestra|gympass|wellhub|\bgym\b/i],
  ['Supporto psicologico', /supporto psicologico|benessere psicologico|mental health|psicolog[oa] (?:aziendale|gratuit)/i],
  ['Mensa', /mensa aziendale|servizio mensa/i],
  ['Ferie extra', /ferie (?:aggiuntive|extra|illimitate)|giorni di ferie in più|unlimited (?:pto|holiday|vacation)|extra (?:days off|holidays)/i],
  ['Vitto e alloggio', /vitto e alloggio|alloggio (?:fornito|incluso|offerto)/i],
];

export function trovaBenefit(testo) {
  const t = String(testo || '');
  return BENEFIT.filter(([, re]) => re.test(t)).map(([nome]) => nome);
}

export function trovaModalita(testo, extra = {}) {
  const t = String(testo || '').toLowerCase();
  if (extra.remoto === true || /full[\s-]?remote|100\s?% (?:remote|da remoto)|completamente da remoto|interamente da remoto|fully remote/.test(t)) return 'Da remoto';
  if (extra.ibrido === true || /\bibrid|hybrid|smart[\s-]?working|lavoro agile/.test(t)) return 'Ibrido';
  if (/\bremote\b|da remoto/.test(t)) return 'Da remoto';
  return 'In sede';
}

export function trovaContratto(testo) {
  const t = String(testo || '').toLowerCase();
  if (/apprendistato/.test(t)) return 'Apprendistato';
  if (/tirocinio|\bstage\b|internship|\bintern\b/.test(t)) return 'Stage';
  if (/partita iva|\bp\.?\s?iva\b|freelance/.test(t)) return 'Partita IVA';
  if (/(?:tempo|contratto) indeterminato|\bpermanent\b|full[- ]time permanent/.test(t)) return 'Indeterminato';
  if (/(?:tempo|contratto) determinato|fixed[- ]term|somministrazione/.test(t)) return 'Determinato';
  return null;
}

const AREE = [
  ['Tecnologia', /develop|sviluppat|software|engineer(?!ing manager di produzione)|programmat|devops|\bdata\b|dati|cloud|cyber|sistemist|\bit\b|frontend|front[- ]end|backend|back[- ]end|full[- ]?stack|\bqa\b|tester|sre\b|machine learning|\bai\b|\bml\b|mobile/i],
  ['Design', /designer|\bux\b|\bui\b|grafic/i],
  ['Vendite', /sales|commerciale|account (?:manager|executive)|vendit|business develop|agente|key account/i],
  ['Marketing e comunicazione', /marketing|comunicazion|content|social media|brand|\bseo\b|copywriter|\bpr\b|ufficio stampa/i],
  ['Persone e HR', /\bhr\b|risorse umane|recruit|talent|people|payroll|paghe/i],
  ['Amministrazione e finanza', /contabil|amministra|financ|controller|controllo di gestione|accounting|tesoreria|fiscal|revisor|auditor/i],
  ['Assistenza clienti', /customer|assistenza clienti|call center|contact center|\bsupport\b|help ?desk/i],
  ['Logistica e operations', /magazzin|logistic|supply chain|operations|autista|driver|carrellist|acquisti|procurement|buyer|spedizion/i],
  ['Produzione e tecnici', /operai|operator[ei] |cnc|manutent|elettricist|meccanic|saldat|tecnico|produzione|montator|idraulic|ingegnere/i],
  ['Ristorazione e turismo', /camerier|cuoc|chef|barista|bartender|hostess|steward|receptionist|commis|sala|hotel|cucina|pizzaiol|chef de rang/i],
  ['Sanità', /infermier|\boss\b|medic|fisioterap|farmacist|odontoiatr|psicolog/i],
  ['Commercio e negozi', /addett[oa] (?:alle )?vendit|commess|store|negozio|cassier|retail|visual merchandis/i],
];

export function trovaArea(titolo, testo = '') {
  for (const [nome, re] of AREE) if (re.test(titolo)) return nome;
  for (const [nome, re] of AREE) if (re.test(String(testo).slice(0, 400))) return nome;
  return 'Altro';
}

const CITTA = ['Milano', 'Roma', 'Torino', 'Bologna', 'Firenze', 'Napoli', 'Genova', 'Venezia', 'Verona', 'Padova', 'Bari', 'Palermo', 'Catania', 'Brescia', 'Bergamo', 'Trento', 'Bolzano', 'Trieste', 'Udine', 'Parma', 'Modena', 'Reggio Emilia', 'Pisa', 'Perugia', 'Ancona', 'Pescara', 'Cagliari', 'Monza', 'Como', 'Varese', 'Vicenza', 'Treviso', 'Lecce', 'Salerno', 'Rimini', 'Ravenna', 'Ferrara', 'Livorno', 'Lucca', 'Pavia', 'Novara', 'Cuneo', 'Asti', 'Alessandria', 'Mantova', 'Cremona', 'Lodi', 'Piacenza', 'Siena', 'Arezzo', 'Prato', 'Pistoia', 'Latina', 'Frosinone', 'Caserta', 'Messina', 'Sassari', 'Taranto', 'Foggia', 'Cosenza', 'Reggio Calabria', "L'Aquila", 'Potenza', 'Campobasso', 'Aosta'];
const ALIAS = { milan: 'Milano', rome: 'Roma', turin: 'Torino', florence: 'Firenze', naples: 'Napoli', genoa: 'Genova', venice: 'Venezia', padua: 'Padova' };

export function trovaCitta(...testi) {
  const t = testi.filter(Boolean).join(' ');
  for (const [k, v] of Object.entries(ALIAS)) if (new RegExp(`\\b${k}\\b`, 'i').test(t)) return v;
  for (const c of CITTA) if (new RegExp(`\\b${c.replace("'", ".")}\\b`, 'i').test(t)) return c;
  return null;
}

export function inItalia(...testi) {
  const t = testi.filter(Boolean).join(' ');
  return /\bital(?:y|ia|ie|ien)\b/i.test(t) || /\bIT\b/.test(t) || trovaCitta(t) !== null;
}

export function htmlInTesto(html) {
  return String(html || '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/<\s*(br|\/p|\/li|\/h\d|\/div)\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n- ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&euro;/g, '€')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

// Porta una cifra a lordo annuo, per filtrare e ordinare.
export function annuo(valore, periodo, mensilita = 13) {
  if (valore === null || valore === undefined) return null;
  if (periodo === 'anno') return valore;
  if (periodo === 'mese') return valore * mensilita;
  if (periodo === 'ora') return valore * 1720;
  return null;
}
