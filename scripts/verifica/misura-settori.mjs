// Misura dei tre metodi di classificazione dei settori sul set di riferimento etichettato a mano
// (test/dati/settori-riferimento.json, decisione di Christian del 20/12).
//   1. regole attuali: il settore pubblicato dal giro notturno
//   2. reparto + regole: regola forzata → reparto ATS → regole attuali
//   3. reparto + AI + regole: regola forzata → reparto ATS → AI (confidenza alta/media) → Altro da guardare
// Errore = settore fuori da quelli accettati per quell'annuncio. Tasso grezzo e pesato sul peso degli strati nel pubblicato.
import { readFileSync, existsSync } from 'node:fs';
import { settoreForzato, trovaSettore } from '../../src/settori.js';
import { writeFileSync } from 'node:fs';
import { settoreDaReparto } from '../../src/reparti.js';
import { normalizzaTitolo, rispostaAI, settoreMisto, repartoUtile } from '../../src/settori-ai.js';

const argv = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const rif = JSON.parse(readFileSync(argv('--rif') || 'test/dati/settori-riferimento.json', 'utf8')).annunci;
const pub = JSON.parse(readFileSync('data/jobs.json', 'utf8')).annunci;
const perId = new Map(pub.map((a) => [a.id, a]));
const fileAi = (argv('--ai') || 'data/settori-ai.json').split(',');
const aiPer = Object.fromEntries(fileAi.filter((f) => existsSync(f)).map((f) => [f, JSON.parse(readFileSync(f, 'utf8'))]));
const ai = Object.values(aiPer)[0] || {};
// descrizioni del giro (cache privata, solo dentro GitHub Actions): le regole attuali si ricalcolano con il codice di oggi
const descr = existsSync('data-cache/descrizioni.json') ? JSON.parse(readFileSync('data-cache/descrizioni.json', 'utf8')) : null;
const regoleOggi = (a) => (descr ? trovaSettore(a.titolo, descr[a.id]?.d || '') : a.area);
const quota = {}; for (const a of pub) quota[a.area] = (quota[a.area] || 0) + 1;

const metodi = {
  'regole attuali': (a) => regoleOggi(a),
  'reparto + regole': (a) => settoreForzato(a.titolo) || settoreDaReparto(repartoUtile(a)) || regoleOggi(a),
};
for (const [f, c] of Object.entries(aiPer)) metodi[`reparto + AI + regole [${f.replace(/^data\/(?:verifica\/)?/, '')}]`] = (a) => settoreMisto({ forzato: settoreForzato(a.titolo), daReparto: settoreDaReparto(repartoUtile(a)), ai: rispostaAI(c, a, descr?.[a.id]?.d || '') }).settore;
const presenti = rif.filter((r) => perId.has(r.id));
console.log(`set di riferimento: ${rif.length} annunci, ancora pubblicati: ${presenti.length}; con reparto ATS: ${presenti.filter((r) => perId.get(r.id).reparto).length}; reparto che decide: ${presenti.filter((r) => settoreDaReparto(perId.get(r.id).reparto)).length}; titoli con AI in cache: ${presenti.filter((r) => rispostaAI(ai, perId.get(r.id), descr?.[r.id]?.d || '')).length}; reparto usato (non agenzie): ${presenti.filter((r) => settoreDaReparto(repartoUtile(perId.get(r.id)))).length}`);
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
  esito[nome] = { errori: errori.length, annunci: tot, grezzo, pesato, elenco: errori };
  console.log(`\n${nome}: ${errori.length}/${tot} errori, grezzo ${(100 * grezzo).toFixed(1)}%, pesato ${(100 * pesato).toFixed(1)}%`);
  if (process.argv.includes('--errori')) errori.forEach((e) => console.log('  -', e));
}
console.log(`\nregole ricalcolate con il codice di oggi: ${descr ? 'sì (descrizioni del giro)' : 'no (settore pubblicato)'}`);
if (process.argv.includes('--salva')) writeFileSync(`data/verifica/misura-settori-${new Date().toISOString().slice(0, 10)}${argv('--nome') ? '-' + argv('--nome') : ''}.json`, JSON.stringify({ il: new Date().toISOString(), regoleRicalcolate: Boolean(descr), esito }, null, 1) + '\n');
