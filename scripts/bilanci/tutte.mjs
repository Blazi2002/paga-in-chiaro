// Tutte le aziende: le schede a cinque anni (data/bilanci.json, lette a occhio) e quelle brevi a due anni (data/bilanci-brevi.json, lette da due
// programmi diversi). Se un'azienda è in tutte e due vale quella a cinque anni.
import { existsSync, readFileSync } from 'node:fs';
const leggi = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).aziende : {});
export const FILE_BILANCI = ['data/bilanci-brevi.json', 'data/bilanci.json']; export const FILE_ANAGRAFICA = ['sources/aziende/anagrafica-brevi.json', 'sources/aziende/anagrafica.json'];
// sources/aziende/quote.json: la parte del solo gruppo e gli altri proventi, per spiegare le cifre diverse da quelle dei giornali (25/12)
export const bilanciTutti = () => { const t = Object.assign({}, ...FILE_BILANCI.map(leggi)); const q = leggi('sources/aziende/quote.json'); for (const [s, x] of Object.entries(q)) if (t[s]) t[s] = { ...t[s], quota: x }; return { aziende: t }; };
export const anagraficaTutta = () => Object.assign({}, ...FILE_ANAGRAFICA.map(leggi));
