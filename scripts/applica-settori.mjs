// Applica al pubblicato il metodo dei settori scelto in sources/regole.json → "metodoSettori" (decisione del 20/12):
//   "regole"  (oggi): niente da fare, vale il settore del giro notturno;
//   "reparto": regola forzata → reparto ATS → regole;
//   "misto":   regola forzata → reparto ATS → AI (data/settori-ai.json) → "Altro" e lista da guardare a mano.
// Si passa a "reparto" o "misto" solo se la misura sul set di riferimento sta sotto il 5% (scripts/verifica/misura-settori.mjs).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { settoreDefinitivo, tettoSulPubblicato, fontiSoloQualificati, togliNonQualificati } from './settore-definitivo.mjs';
import { scriviDatiSito } from './dati-sito.mjs';

const regole = JSON.parse(readFileSync('sources/regole.json', 'utf8'));
const metodo = regole.metodoSettori || 'regole';
if (metodo === 'regole') { console.log('metodo dei settori: regole (nessun cambio)'); process.exit(0); }
const dati = JSON.parse(readFileSync('data/jobs.json', 'utf8'));
// descrizioni del giro (cache privata): servono per la chiave degli annunci di agenzia (settore del cliente)
const descr = existsSync('data-cache/descrizioni.json') ? JSON.parse(readFileSync('data-cache/descrizioni.json', 'utf8')) : {};
const ai = existsSync('data/settori-ai.json') ? JSON.parse(readFileSync('data/settori-ai.json', 'utf8')) : {};
const daGuardare = [];
const sospesi = []; // titoli dubbi senza risposta dell'AI: fuori finché non risponde (24/12)
let cambiati = 0;
for (const a of dati.annunci) {
  const r = settoreDefinitivo(a, { metodo, ai, descrizione: descr[a.id]?.d || '' });
  const s = r.settore;
  if (r.sospeso) sospesi.push(a);
  if (r.daGuardare) daGuardare.push({ id: a.id, titolo: a.titolo, azienda: a.azienda, motivo: r.metodo === 'ai-bassa' ? 'confidenza bassa' : r.sospeso ? 'titolo dubbio non ancora classificato dall\'AI: sospeso, fuori dal sito' : 'titolo non ancora classificato dall\'AI: vale la regola' });
  if (s !== a.area) { a.area = s; cambiati++; }
}
if (sospesi.length) { const via = new Set(sospesi); dati.annunci = dati.annunci.filter((a) => !via.has(a)); console.log(`titoli dubbi senza risposta dell'AI: sospesi ${sospesi.length}`); }
// gli annunci hanno cambiato settore: il tetto alle agenzie si ricontrolla sul settore che va online
const nonQualificati = togliNonQualificati(dati.annunci, fontiSoloQualificati(), regole.settoriQualificati || []);
if (nonQualificati.length) console.log(`fonti solo per i settori qualificati: tolti ${nonQualificati.length}`);
const { esito, tolti } = tettoSulPubblicato(dati.annunci, regole); tolti.push(...nonQualificati);
if (tolti.length || sospesi.length) {
  console.log(`tetto agenzie ricontrollato dopo i settori: tolti ${tolti.length}`);
  if (existsSync('data/stats.json')) {
    const stats = JSON.parse(readFileSync('data/stats.json', 'utf8'));
    if (stats.tettoAgenzie) Object.assign(stats.tettoAgenzie, { agenziePubblicate: esito.agenziePubblicate, toltiDopoISettori: tolti.length });
    const n = dati.annunci.length; const agenzia = dati.annunci.filter((a) => a.tramite).length;
    stats.conRal = n;
    if (stats.quote) { stats.quote.agenzia = agenzia; stats.quotePercento = Object.fromEntries(Object.entries(stats.quote).map(([k, v]) => [k, Math.round((v / n) * 1000) / 10])); }
    writeFileSync('data/stats.json', JSON.stringify(stats, null, 1) + '\n');
  }
  // "Usciti oggi, per causa": anche questi escono per il tetto
  if (existsSync('data/usciti.json')) {
    const u = JSON.parse(readFileSync('data/usciti.json', 'utf8'));
    if (u.data === dati.aggiornato) {
      let ieri = new Set(); try { ieri = new Set(JSON.parse(execFileSync('git', ['show', 'HEAD:data/jobs.json'], { encoding: 'utf8', maxBuffer: 1 << 30 })).annunci.map((x) => x.id)); } catch { /* senza git: niente confronto con ieri */ }
      const cera = tolti.filter((x) => ieri.has(x.id)).length;
      const ceraS = sospesi.filter((x) => ieri.has(x.id)).length; if (ceraS) { u.perCausa['titolo dubbio, in attesa dell’AI'] = ceraS; u.usciti += ceraS; }
      if (typeof u.nuovi === 'number') u.nuovi -= sospesi.length - ceraS;
      if (cera) { u.perCausa['tetto alle agenzie'] = (u.perCausa['tetto alle agenzie'] || 0) + cera; u.usciti += cera; }
      if (typeof u.nuovi === 'number') u.nuovi -= tolti.length - cera;
      u.ora = dati.annunci.length;
      writeFileSync('data/usciti.json', JSON.stringify(u, null, 1) + '\n');
    }
  }
}
const compatto = (o) => JSON.stringify(o, (k, v) => (v === null || v === false ? undefined : v));
writeFileSync('data/jobs.json', `{"aggiornato":${JSON.stringify(dati.aggiornato)},"esempio":false,"totaleSenzaTetto":${dati.totaleSenzaTetto},${dati.ripubblicato ? `"ripubblicato":${JSON.stringify(dati.ripubblicato)},` : ''}"annunci":[\n${dati.annunci.map(compatto).join(',\n')}\n]}\n`);
scriviDatiSito({ aggiornato: dati.aggiornato, esempio: false, annunci: dati.annunci });
writeFileSync('data/settori-da-guardare.json', JSON.stringify({ aggiornato: dati.aggiornato, metodo, annunci: daGuardare }, null, 1) + '\n');
console.log(`metodo dei settori: ${metodo}; settori cambiati: ${cambiati}; da guardare a mano: ${daGuardare.length}`);
