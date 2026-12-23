// Agenzie che assumono per sé (Christian, 23/12, 10:32): "Synergie per sé: sì, fuori dal tetto, solo se il testo dice chiaramente che il
// datore è Synergie. Stessa regola per le altre agenzie." In quel caso l'annuncio è dell'agenzia come azienda, non "tramite agenzia".
const prot = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// un cliente nominato da qualche parte: nel dubbio resta un annuncio d'agenzia. "Gestione dei clienti" è una mansione, non un datore.
const CLIENTE = /(?:per (?:conto di|(?:una? |il |la )?(?:importante|nota|solida|prestigios[ao]|storic[ao]|strutturata)?\s*(?:nostr[oa] )?(?:azienda|societ[aà]|realt[aà]|cliente|gruppo)\b(?! synergie))|nostr[oa] (?:azienda |societ[aà] )?client[ea]\b|(?:azienda|societ[aà]|ditta) (?:nostra )?client[ea]\b|client[ea] finale|presso (?:il |l['’])?(?:cliente|azienda client)|utilizzatric|our client\b)/i;
// Il testo dell'agenzia cerca, o si amplia, "per il proprio staff interno", "per l'organico interno", "per la nostra filiale di…".
// Non basta "collaborerà con il team interno" (è quello del cliente), né "la nostra sede di…" (spesso parla il cliente).
const CERCA = '(?:ricerc|selezion|cerc|assum|inseri|amplia|potenzia|rafforza|far parte)\\w*';
const INTERNO = [
  new RegExp(`${CERCA}[^.]{0,110}\\b(?:organico|staff) interno\\b(?! (?:di|del|della|dell['’]) ?(?!filiale|nostr|propri))`, 'i'),
  /\b(?:propri[oa]|nostr[oa]) (?:organico|staff) intern[oa]\b/i,
  new RegExp(`${CERCA}[^.]{0,60}\\bper (?:il |l['’])?(?:proprio|nostro) team\\b`, 'i'),
  new RegExp(`${CERCA}[^.]{0,80}\\bper (?:la )?(?:propria|nostra) filiale\\b`, 'i'),
];
const RUOLO_AGENZIA = /\brecruit|selezione del personale|talent acquisition|head ?hunt|\bhr\b/i;
const NOSTRA_SEDE = new RegExp(`${CERCA}[^.]{0,60}\\bper (?:la )?(?:propria|nostra) sede\\b`, 'i');
export function agenziaPerSe(testo, titolo, agenzia) {
  const t = `${titolo || ''}. ${testo || ''}`.replace(/\s+/g, ' '); const nome = String(agenzia || '').trim().split(/\s+/)[0]; if (nome.length < 3) return false;
  if (CLIENTE.test(t)) return false;
  // il programma dell'agenzia per chi lavora da lei ("#BeSynergiePeople")
  if (new RegExp(`\\bBe ?${prot(nome)} ?People`, 'i').test(t)) return true;
  if (!INTERNO.some((r) => r.test(t)) && !(RUOLO_AGENZIA.test(titolo) && NOSTRA_SEDE.test(t))) return false;
  return new RegExp(`\\b${prot(nome)}\\b`, 'i').test(testo || '');
}
