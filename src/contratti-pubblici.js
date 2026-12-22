// Stipendi base dei contratti pubblici (ARAN), dal testo firmato. "annuo" = tabellare per 12 mensilità, a cui si aggiunge la tredicesima.
// Restano fuori le indennità: lo stipendio vero è più alto, quindi sulla scheda la cifra è sempre un minimo ("da").
// "dal" = date da cui vale ogni colonna. Un contratto non ancora firmato in via definitiva non entra.
// Aree e livelli: lo stipendio d'ingresso, senza differenziali di anzianità.
export const CONTRATTI_PUBBLICI = {
  locali: { nome: 'Funzioni locali 2025-2027', firma: '2026-10-28', dal: ['2026-01-01', '2027-01-01'], aree: { funzionari: [26304.27, 26776.35], istruttori: [24235.55, 24670.31], 'operatori esperti': [21559.19, 21945.59], operatori: [20690.51, 21060.47] } },
  centrali: { nome: 'Funzioni centrali 2025-2027', firma: '2026-08-06', dal: ['2026-01-01', '2027-01-01'], aree: { 'elevate professionalità': [36508.89, 37286.49], funzionari: [26735.93, 27304.73], assistenti: [22014.77, 22482.77], operatori: [20921.64, 21366.84] } },
  sanita: { nome: 'Sanità 2022-2024', firma: '2025-10-27', dal: ['2024-01-01'], aree: { 'elevata qualificazione': [34634.49], funzionari: [24918.93], assistenti: [22961.79], operatori: [21545.34], supporto: [20419.05], 'ricercatore sanitario': [26744.35] } },
  universita: { nome: 'Istruzione e ricerca 2025-2027 (università)', firma: '2026-07-01', dal: ['2026-01-01', '2027-01-01'], aree: { 'elevate professionalità': [30030.69, 30589.89], funzionari: [26694.39, 27191.31], collaboratori: [23399.88, 23835.6], operatori: [22299.67, 22714.87] } },
  ricerca: { nome: 'Istruzione e ricerca 2025-2027 (enti di ricerca)', firma: '2026-07-01', dal: ['2026-01-01', '2027-01-01'], aree: { 'I livello': [56695.61, 57647.93], 'II livello': [43952.37, 44690.73], 'III livello': [34705.29, 35288.37], 'IV livello': [31148.85, 31646.97], 'V livello': [28301.78, 28754.3], 'VI livello': [26041.51, 26457.91], 'VII livello': [23853.54, 24234.9], 'VIII livello': [22563.12, 22923.96] } },
  // l'area sanità (medici e dirigenti sanitari) dà già il totale con la tredicesima
  dirigentiSanita: { nome: 'Area sanità 2022-2024 (medici e dirigenti sanitari)', firma: '2026-02-27', dal: ['2024-01-01'], conTredicesima: true, aree: { dirigente: [50005.77] } },
};

// { min, contratto, area } alla data indicata; null se il contratto o l'area non ci sono
export function pagaDaTabella(contratto, area, oggi = new Date().toISOString().slice(0, 10)) {
  const c = CONTRATTI_PUBBLICI[contratto]; const v = c?.aree[area]; if (!v) return null;
  let k = -1; c.dal.forEach((d, i) => { if (d <= oggi) k = i; });
  if (k < 0) return null;
  return { min: Math.floor(c.conTredicesima ? v[k] : v[k] * 13 / 12), contratto: c.nome, area };
}

// La cifra scritta dall'ente è uno stipendio base di tabella? 'senza tredicesima', 'con tredicesima' o null.
// Si guardano tutte le colonne, anche quelle dell'anno dopo: molti enti scrivono già i valori del 2027 (22/12).
// Con "solo" = { contratto, area } vale soltanto lo stipendio di quell'area.
export function voceDiTabella(cifra, quota = 1, solo = null) {
  const voci = solo ? [CONTRATTI_PUBBLICI[solo.contratto]].filter(Boolean).map((c) => [c, c.aree[solo.area] || []]) : Object.values(CONTRATTI_PUBBLICI).map((c) => [c, Object.values(c.aree).flat()]);
  for (const [c, aree] of voci) for (const v of aree) {
    const senza = c.conTredicesima ? v * 12 / 13 : v; const con = c.conTredicesima ? v : v * 13 / 12;
    if (Math.abs(cifra - senza * quota) <= 2) return 'senza tredicesima';
    if (Math.abs(cifra - con * quota) <= 2) return 'con tredicesima';
  }
  return null;
}

// Si alza quando cambiano le tabelle o le regole di src/pa.js: il giro della notte rilegge tutti i bandi.
// La data finale fa cambiare versione da sola quando scatta una colonna nuova (1° gennaio 2027).
export const versionePa = (oggi) => `2026-12-22.4/${[...new Set(Object.values(CONTRATTI_PUBBLICI).flatMap((c) => c.dal))].filter((d) => d <= oggi).sort().pop()}`;
export const VERSIONE_PA = versionePa(new Date().toISOString().slice(0, 10));
