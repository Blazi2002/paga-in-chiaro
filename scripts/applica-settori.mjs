// Applica al pubblicato il metodo dei settori scelto in sources/regole.json → "metodoSettori" (decisione del 20/12):
//   "regole"  (oggi): niente da fare, vale il settore del giro notturno;
//   "reparto": regola forzata → reparto ATS → regole;
//   "misto":   regola forzata → reparto ATS → AI (data/settori-ai.json) → "Altro" e lista da guardare a mano.
// Si passa a "reparto" o "misto" solo se la misura sul set di riferimento sta sotto il 5% (scripts/verifica/misura-settori.mjs).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { settoreForzato } from '../src/settori.js';
import { settoreDaReparto } from '../src/reparti.js';
import { rispostaAI, settoreMisto, repartoUtile } from '../src/settori-ai.js';
import { scriviDatiSito } from './dati-sito.mjs';

const regole = JSON.parse(readFileSync('sources/regole.json', 'utf8'));
const metodo = regole.metodoSettori || 'regole';
if (metodo === 'regole') { console.log('metodo dei settori: regole (nessun cambio)'); process.exit(0); }
const dati = JSON.parse(readFileSync('data/jobs.json', 'utf8'));
// descrizioni del giro (cache privata): servono per la chiave degli annunci di agenzia (settore del cliente)
const descr = existsSync('data-cache/descrizioni.json') ? JSON.parse(readFileSync('data-cache/descrizioni.json', 'utf8')) : {};
const ai = existsSync('data/settori-ai.json') ? JSON.parse(readFileSync('data/settori-ai.json', 'utf8')) : {};
const daGuardare = [];
let cambiati = 0;
for (const a of dati.annunci) {
  const forzato = settoreForzato(a.titolo);
  const daReparto = settoreDaReparto(repartoUtile(a));
  let s;
  if (metodo === 'reparto') s = forzato || daReparto || a.area;
  else {
    const r = settoreMisto({ forzato, daReparto, ai: rispostaAI(ai, a, descr[a.id]?.d || ''), regole: a.area });
    s = r.settore;
    if (r.daGuardare) daGuardare.push({ id: a.id, titolo: a.titolo, azienda: a.azienda, motivo: r.metodo === 'ai-bassa' ? 'confidenza bassa' : 'titolo non ancora classificato dall\'AI: vale la regola' });
  }
  if (s !== a.area) { a.area = s; cambiati++; }
}
const compatto = (o) => JSON.stringify(o, (k, v) => (v === null || v === false ? undefined : v));
writeFileSync('data/jobs.json', `{"aggiornato":${JSON.stringify(dati.aggiornato)},"esempio":false,"totaleSenzaTetto":${dati.totaleSenzaTetto},${dati.ripubblicato ? `"ripubblicato":${JSON.stringify(dati.ripubblicato)},` : ''}"annunci":[\n${dati.annunci.map(compatto).join(',\n')}\n]}\n`);
scriviDatiSito({ aggiornato: dati.aggiornato, esempio: false, annunci: dati.annunci });
writeFileSync('data/settori-da-guardare.json', JSON.stringify({ aggiornato: dati.aggiornato, metodo, annunci: daGuardare }, null, 1) + '\n');
console.log(`metodo dei settori: ${metodo}; settori cambiati: ${cambiati}; da guardare a mano: ${daGuardare.length}`);
