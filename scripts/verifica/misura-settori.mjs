// Misura dei tre metodi di classificazione dei settori sul set di riferimento etichettato a mano
// (test/dati/settori-riferimento.json, decisione di Christian del 20/12).
//   1. regole attuali: il settore pubblicato dal giro notturno
//   2. reparto + regole: regola forzata → reparto ATS → regole attuali
//   3. reparto + AI + regole: regola forzata → reparto ATS → AI (confidenza alta/media) → Altro da guardare
// Errore = settore fuori da quelli accettati per quell'annuncio. Tasso grezzo e pesato sul peso degli strati nel pubblicato.
import { readFileSync, existsSync } from 'node:fs';
import { settoreForzato } from '../../src/settori.js';
import { settoreDaReparto } from '../../src/reparti.js';
import { normalizzaTitolo, settoreMisto } from '../../src/settori-ai.js';

const rif = JSON.parse(readFileSync('test/dati/settori-riferimento.json', 'utf8')).annunci;
const pub = JSON.parse(readFileSync('data/jobs.json', 'utf8')).annunci;
const perId = new Map(pub.map((a) => [a.id, a]));
const ai = existsSync('data/settori-ai.json') ? JSON.parse(readFileSync('data/settori-ai.json', 'utf8')) : {};
const quota = {}; for (const a of pub) quota[a.area] = (quota[a.area] || 0) + 1;

const metodi = {
  'regole attuali': (a) => a.area,
  'reparto + regole': (a) => settoreForzato(a.titolo) || settoreDaReparto(a.reparto) || a.area,
  'reparto + AI + regole': (a) => settoreMisto({ forzato: settoreForzato(a.titolo), daReparto: settoreDaReparto(a.reparto), ai: ai[normalizzaTitolo(a.titolo)] }).settore,
};
const presenti = rif.filter((r) => perId.has(r.id));
console.log(`set di riferimento: ${rif.length} annunci, ancora pubblicati: ${presenti.length}; con reparto ATS: ${presenti.filter((r) => perId.get(r.id).reparto).length}; reparto che decide: ${presenti.filter((r) => settoreDaReparto(perId.get(r.id).reparto)).length}; titoli con AI in cache: ${presenti.filter((r) => ai[normalizzaTitolo(perId.get(r.id).titolo)]).length}`);
const esito = {};
for (const [nome, f] of Object.entries(metodi)) {
  const strati = {}; const errori = [];
  for (const r of presenti) {
    const a = perId.get(r.id); const s = f(a);
    const st = (strati[r.strato] ??= { n: 0, e: 0 }); st.n++;
    if (![r.settore, ...(r.anche || [])].includes(s)) { st.e++; errori.push(`${r.n}. ${a.titolo} — ${a.azienda}: "${s}" (giusto: ${[r.settore, ...(r.anche || [])].join(' / ')})`); }
  }
  const tot = presenti.length; const grezzo = errori.length / tot;
  const totQ = Object.keys(strati).reduce((s, k) => s + (quota[k] || 0), 0);
  const pesato = Object.entries(strati).reduce((s, [k, x]) => s + ((quota[k] || 0) / totQ) * (x.e / x.n), 0);
  esito[nome] = { errori: errori.length, grezzo, pesato };
  console.log(`\n${nome}: ${errori.length}/${tot} errori, grezzo ${(100 * grezzo).toFixed(1)}%, pesato ${(100 * pesato).toFixed(1)}%`);
  if (process.argv.includes('--errori')) errori.forEach((e) => console.log('  -', e));
}
if (process.argv.includes('--json')) console.log(JSON.stringify(esito));
