// Agenzie che assumono per sé (Christian, 23/12, 10:32): "Synergie per sé: sì, fuori dal tetto, solo se il testo dice chiaramente che il
// datore è Synergie. Stessa regola per le altre agenzie." In quel caso l'annuncio è dell'agenzia come azienda, non "tramite agenzia".
const prot = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// un cliente nominato da qualche parte: nel dubbio resta un annuncio d'agenzia. "Gestione dei clienti" è una mansione, non un datore.
const CLIENTE = /(?:per (?:conto di|(?:una? |il |la )?(?:importante|nota|solida|prestigios[ao]|storic[ao]|strutturata)?\s*(?:nostr[oa] )?(?:azienda|societ[aà]|realt[aà]|cliente|gruppo)\b(?! synergie))|nostr[oa] (?:azienda |societ[aà] )?client[ea]\b|(?:azienda|societ[aà]|ditta) (?:nostra )?client[ea]\b|client[ea] finale|presso (?:il |l['’])?(?:cliente|azienda client)|utilizzatric|our client\b)/i;
const INTERNO = [
  /(?:staff|organico|team|personale) intern[oa]\b(?! (?:del|al|dell['’])\s?(?:cliente|azienda))/i,
  /(?:risorsa|figura|posizione|ruolo|contratto|assunzione)[^.\n]{0,40}\binterna? (?:all['’]agenzia|alla (?:filiale|sede) di|a )/i,
  /(?:ricerc|selezion|cerc|assum)\w*[^.\n]{0,80}\bper (?:la |le |il |i )?(?:propri[aeo]|nostr[aeo]|suo|sua) (?:filial[ei]|sede|headquarter|staff|team|struttura|organico|direzione|squadra)\b/i,
  /(?:ampliament|potenziament|rafforzament)\w+ (?:del|della|dei) (?:propri[oa]|nostr[oa]) (?:staff|team|organico|squadra|struttura|rete)/i,
  /entr(?:are|erai) a far parte (?:dello staff|del team|della squadra|del mondo) (?:di |intern)/i,
];
export function agenziaPerSe(testo, titolo, agenzia) {
  const t = `${titolo || ''}\n${testo || ''}`.replace(/\s+/g, ' '); const nome = String(agenzia || '').trim().split(/\s+/)[0]; if (!nome || nome.length < 3) return false;
  if (CLIENTE.test(t)) return false;
  // il nome dell'agenzia deve comparire come datore nella stessa frase, o esserci il suo programma ("#BeSynergiePeople")
  if (new RegExp(`\\bBe ?${prot(nome)} ?People`, 'i').test(t)) return true;
  if (!INTERNO.some((r) => r.test(t))) return false;
  return new RegExp(`\\b${prot(nome)}\\b`, 'i').test(t);
}
