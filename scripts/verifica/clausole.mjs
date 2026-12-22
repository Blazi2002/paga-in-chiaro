// Cerca nelle condizioni d'uso i divieti espressi della regola definitiva del 22/12: bot, estrazione, banche dati, link,
// pubblicazione. Serve a non farsi sfuggire una clausola nella rilettura a mano (Meat Crew: "creare un collegamento con il
// Sito" senza autorizzazione, sfuggita alle 01:15 del 22/12). Segnala, non decide: ogni clausola trovata si legge per intero.
// Uso: node scripts/verifica/clausole.mjs <file di testo o cartelle…>
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const NO = String.raw`(?:non (?:può|potrà|possono|è (?:consentit|permess|autorizzat)\w*|sono (?:consentit|permess)\w*)|vietat\w+|proibit\w+|divieto|si asterrà|may not|must not|shall not|cannot|can not|not (?:permitted|allowed)|prohibited|forbidden|agree not to|prohíbe\w*|prohibid\w*|without (?:our|the|its|prior|express)|senza (?:il |la |previ|preventiv|espress|autorizzazione|consenso))`;
const vicino = (cosa, prima = 420, dopo = 160) => new RegExp(`${NO}[^.]{0,${prima}}?(?:${cosa})|(?:${cosa})[^.]{0,${dopo}}?${NO}`, 'gi');
export const DIVIETI = {
  bot: vicino(String.raw`\bbots?\b|\brobots?\b|spider|crawl|scrap(?:e|ing|er)|(?:mezzi|sistemi|strumenti|processi) automati\w+|automated (?:means|tools?|systems?|data|process\w*)|automatic (?:means|devices?|process\w*)`),
  estrazione: vicino(String.raw`\bestra(?:rre|zione)|\bextract(?:ion|ing)?\b|data[\s-]?mining|systematic\w*|sistematic\w*`),
  banche_dati: vicino(String.raw`(?:costitu|cre|costru|build|creat|compil|stor)\w*[^.]{0,60}(?:banc(?:a|he) (?:di )?dati|databases?|retrieval system)`),
  link: vicino(String.raw`(?:creare|inserire|realizzare|stabilire|includere)[^.]{0,30}(?:collegament|link)|deep[\s-]?link|(?:establish|create|place|post)\w*[^.]{0,20}\blinks?\b|\blinks? (?:to|verso|al|alla) |link ipertestual|collegament\w* ipertestual`),
  pubblicazione: vicino(String.raw`\b(?:ri)?pubblica(?:re|rli|zione|ti|ta|te|to)\b|\b(?:re)?publish(?:ed|ing)?\b|publicly display|comunicaci(?:ó|&oacute;)n p(?:ú|&uacute;)blica`),
};
// Regola finale di Christian (22/12, 08:00): il divieto di pubblicare o distribuire i contenuti senza consenso è una clausola
// generica, si segnala ma non spegne la fonte. Spengono solo bot, estrazione, banche dati e link.
export const GENERICHE = ['pubblicazione'];
export const divietiEspressi = (testo) => Object.keys(clausole(testo)).filter((t) => !GENERICHE.includes(t));
export function clausole(testo) {
  const t = String(testo || '').replace(/\s+/g, ' ');
  const esito = {};
  for (const [tipo, rx] of Object.entries(DIVIETI)) {
    const trovate = [...t.matchAll(rx)].map((m) => t.slice(Math.max(0, m.index - 80), m.index + m[0].length + 80).trim());
    if (trovate.length) esito[tipo] = [...new Set(trovate)];
  }
  return esito;
}

if (process.argv[1]?.endsWith('clausole.mjs')) {
  const file = (p) => (statSync(p).isDirectory() ? readdirSync(p).flatMap((x) => file(join(p, x))) : /legale[^/]*\.txt$/.test(p) ? [p] : []);
  for (const p of process.argv.slice(2)) for (const f of file(p)) {
    const testo = readFileSync(f, 'utf8');
    for (const [tipo, xs] of Object.entries(clausole(testo))) console.log(`${tipo}\t${(testo.match(/^URL: (\S+)/) || [])[1] || f}\t${xs.slice(0, 2).map((x) => x.slice(0, 420)).join(' ‖ ')}`);
  }
}
