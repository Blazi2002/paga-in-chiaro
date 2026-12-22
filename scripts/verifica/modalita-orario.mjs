// Modalità e orario (richiesta di Christian del 22/12, 08:27): quanti annunci online cambiano con il codice di oggi rispetto a
// un codice di prima, e campione di annunci mai etichettati per la misura alla cieca.
// Legge il testo dalla cache privata del giro (data-cache/luoghi-ingressi.json): nessuna richiesta alle fonti.
// Nel repository privato: prove/modalita-orario-<data>.json (valori prima/dopo di tutti, testo solo di chi cambia).
// Uso: node scripts/verifica/modalita-orario.mjs <cartella del codice di prima>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { resolve } from 'node:path';
import { PRIVATO } from '../privato.mjs';
import { normalizza } from '../../src/normalizza.js';

const leggi = (f) => JSON.parse(readFileSync(f, 'utf8'));
const prima = process.argv[2] ? (await import(resolve(process.argv[2], 'src/normalizza.js'))).normalizza : normalizza;
const jobs = leggi('data/jobs.json').annunci;
const ing = leggi('data-cache/luoghi-ingressi.json');
const testi = {}; // testo e luogo di tutti, per provare le regole senza rileggere le fonti: solo nel repository privato
const out = { il: new Date().toISOString(), annunci: [] };
let senza = 0;
for (const a of jobs) {
  const x = ing[a.id];
  if (!x?.d) { senza++; continue; }
  testi[a.id] = { d: x.d, c: x.c || a.luogo };
  // la cifra può stare in un campo che la cache non ha: se ne aggiunge una finta, qui contano solo modalità e orario
  const g = { titolo: a.titolo, url: a.url, azienda: a.tramite || a.azienda, luogo: x.c || a.luogo, testo: `${x.d}\nRetribuzione annua lorda: 30.000 €`, fonte: a.fonte, ...(a.tramite ? { agenzia: true } : {}) };
  const f = (n) => { try { const r = n(g).annuncio; return r ? { modalita: r.modalita, partTime: Boolean(r.partTime), contratto: r.contratto || null } : null; } catch { return null; } };
  const p = f(prima); const d = f(normalizza);
  if (!p || !d) { senza++; continue; }
  const online = { modalita: a.modalita, partTime: Boolean(a.partTime), contratto: a.contratto || null };
  const cambia = ['modalita', 'partTime', 'contratto'].filter((k) => p[k] !== d[k] && online[k] === p[k]);
  out.annunci.push({ id: a.id, azienda: a.tramite || a.azienda, titolo: a.titolo, url: a.url, online, prima: p, dopo: d, cambia, ...(cambia.length ? { testo: x.d.slice(0, 12000) } : {}) });
}
mkdirSync(`${PRIVATO}/prove`, { recursive: true });
writeFileSync(`${PRIVATO}/prove/modalita-orario-${out.il.slice(0, 10)}.json`, JSON.stringify(out) + '\n');
writeFileSync(`${PRIVATO}/prove/testi-${out.il.slice(0, 10)}.json.gz`, gzipSync(JSON.stringify(testi)));
const n = (k) => out.annunci.filter((x) => x.cambia.includes(k)).length;
console.log(`online ${jobs.length}, confrontati ${out.annunci.length}, senza testo ${senza}; cambiano modalità ${n('modalita')}, orario ${n('partTime')}, contratto ${n('contratto')}`);
for (const k of ['modalita', 'partTime', 'contratto']) console.log(`il valore ricalcolato sul codice di prima coincide con quello online: ${k} ${out.annunci.filter((x) => x.prima[k] === x.online[k]).length}`);
