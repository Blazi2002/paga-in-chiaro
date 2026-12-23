// Agenzie che assumono per sé (Christian, 23/12, 10:32): "Synergie per sé: sì, fuori dal tetto, solo se il testo dice chiaramente che il
// datore è Synergie. Stessa regola per le altre agenzie." In quel caso l'annuncio è dell'agenzia come azienda, non "tramite agenzia".
const prot = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// un cliente nominato da qualche parte: nel dubbio resta un annuncio d'agenzia. "Gestione dei clienti" è una mansione, non un datore.
const CLIENTE = /(?:per (?:conto di|(?:una? |il |la )?(?:importante|nota|solida|prestigios[ao]|storic[ao]|strutturata)?\s*(?:nostr[oa] )?(?:azienda|societ[aà]|realt[aà]|cliente|gruppo)\b(?! synergie))|nostr[oa] (?:azienda |societ[aà] )?client[ea]\b|(?:azienda|societ[aà]|ditta) (?:nostra )?client[ea]\b|client[ea] finale|presso (?:il |l['’])?(?:cliente|azienda client)|utilizzatric|our client\b)/i;
// Il testo dell'agenzia cerca, o si amplia, "per il proprio staff interno", "per l'organico interno", "per la nostra filiale di…".
// Non basta "collaborerà con il team interno" (è quello del cliente), né "la nostra sede di…" (spesso parla il cliente).
const CERCA = '(?:ricerc|selezion|cerc|assum|inseri|amplia|potenzia|rafforza|far parte)\\w*';
const INTERNO = [
  new RegExp(`${CERCA}[^.]{0,110}\\b(?:organico|staff) interno\\b(?! (?:di|del|della|dell['’])\\b(?! ?(?:filiale|nostr|propri)))`, 'i'),
  /\b(?:propri[oa]|nostr[oa]) (?:organico|staff) intern[oa]\b/i,
  new RegExp(`${CERCA}[^.]{0,60}\\bper (?:il |l['’])?(?:proprio|nostro) team\\b`, 'i'),
  new RegExp(`${CERCA}[^.]{0,80}\\bper (?:la )?(?:propria|nostra) filiale\\b`, 'i'),
];
const RUOLO_AGENZIA = /\brecruit|selezione del personale|talent acquisition|head ?hunt|\bhr\b/i;
const NOSTRO_TEAM = new RegExp(`${CERCA}[^.]{0,110}\\b(?:nel|del|per il) (?:proprio|nostro) (?:team|staff)\\b`, 'i');
const NOSTRA_SEDE = new RegExp(`${CERCA}[^.]{0,60}\\bper (?:la )?(?:propria|nostra) sede\\b`, 'i');
export function agenziaPerSe(testo, titolo, agenzia) {
  const t = `${titolo || ''}. ${testo || ''}`.replace(/\s+/g, ' '); const nome = String(agenzia || '').trim().split(/\s+/)[0]; if (nome.length < 3) return false;
  if (CLIENTE.test(t)) return false;
  // il programma dell'agenzia per chi lavora da lei ("#BeSynergiePeople")
  if (new RegExp(`\\bBe ?${prot(nome)} ?People`, 'i').test(t)) return true;
  if (!INTERNO.some((r) => r.test(t)) && !(RUOLO_AGENZIA.test(titolo) && (NOSTRA_SEDE.test(t) || NOSTRO_TEAM.test(t)))) return false;
  return new RegExp(`\\b${prot(nome)}\\b`, 'i').test(testo || '');
}

// Lo stesso annuncio di un'agenzia in più città conta una volta sola, con le città elencate: stesso titolo, stessa cifra e stesso testo,
// tolti i nomi delle città. Se il testo cambia sono posti diversi e restano separati.
export const improntaTesto = (testo, luoghi = []) => {
  let t = ` ${String(testo || '').toLowerCase()} `;
  for (const l of luoghi.filter(Boolean)) t = t.split(String(l).toLowerCase()).join(' ');
  return t.replace(/https?:\S+|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?|\([a-z]{2}\)/g, ' ').replace(/[^a-zà-ù0-9€]+/g, ' ').trim();
};
export function unisciCitta(annunci, impronte) {
  const gruppi = new Map(); const tolti = [];
  for (const a of annunci) {
    if (!(a.tramite || a.internoAgenzia) || !a.citta || !impronte.get(a.id)) continue;
    const titolo = improntaTesto(a.titolo, [a.citta, a.provincia ? `(${a.provincia})` : '', a.regione]);
    const k = [a.tramite || a.azienda, a.cliente || '', titolo, a.ral.da, a.ral.a, a.ral.periodo, impronte.get(a.id)].join('|');
    if (!gruppi.has(k)) gruppi.set(k, []); gruppi.get(k).push(a);
  }
  for (const g of gruppi.values()) {
    if (new Set(g.map((a) => a.citta)).size < 2) continue;
    g.sort((x, y) => String(y.pubblicato).localeCompare(String(x.pubblicato)) || x.citta.localeCompare(y.citta, 'it'));
    const [primo, ...altri] = g; const viste = new Set();
    primo.sedi = g.filter((a) => !viste.has(a.citta) && viste.add(a.citta)).map((a) => ({ comune: a.citta, sigla: a.provincia, regione: a.regione, url: a.url }));
    tolti.push(...altri.map((a) => ({ id: a.id, resta: primo.id })));
  }
  return tolti;
}
