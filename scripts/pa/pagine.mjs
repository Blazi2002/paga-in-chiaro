// Studio delle fonti della pubblica amministrazione: scarica un elenco breve di indirizzi (condizioni d'uso, robots.txt, prove)
// con le regole di sempre: robots.txt prima di tutto, User-Agent dichiarato, una richiesta al secondo per dominio, stop a 403/429.
// Copie complete solo nel repository privato (pa/<data>/). Uso: node scripts/pa/pagine.mjs sources/pa/<elenco>.json
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { PRIVATO } from '../privato.mjs';
import { richiesta, robotsConsente, dettaglioErrore } from '../rete.mjs';

const elenco = JSON.parse(readFileSync(process.argv[2], 'utf8')).pagine;
const dir = `${PRIVATO}/pa/${new Date().toISOString().slice(0, 10)}`;
mkdirSync(dir, { recursive: true });
const indice = []; const visti = new Set();
const segna = (r) => { indice.push(r); console.log(`PAGINA ${r.nome} | ${r.esito} | ${r.tipo || ''} | ${r.byte ?? ''} | ${r.arrivo && r.arrivo !== r.url ? r.arrivo : ''}`); };
const prendi = async (p) => {
  try {
    const res = await richiesta(p.url, { metodo: p.metodo, corpo: p.corpo && JSON.stringify(p.corpo), intestazioni: p.corpo ? { 'Content-Type': 'application/json' } : {}, tentativi: 0, ms: 40000 });
    const b = Buffer.from(await res.arrayBuffer());
    const tipo = res.headers.get('content-type') || '';
    writeFileSync(`${dir}/${p.nome}.${/json/.test(tipo) ? 'json' : /pdf/.test(tipo) ? 'pdf' : /xml|rss/.test(tipo) ? 'xml' : /plain/.test(tipo) ? 'txt' : /zip/.test(tipo) ? 'zip' : 'html'}`, b.subarray(0, 20e6));
    segna({ ...p, esito: `HTTP ${res.status}`, tipo, byte: b.length, arrivo: res.url });
  } catch (e) { segna({ ...p, esito: `${e.name}: ${dettaglioErrore(e)}` }); }
};
for (const p of elenco) {
  const host = new URL(p.url).host;
  if (!visti.has(host)) { visti.add(host); await prendi({ nome: `robots-${host}`, url: `https://${host}/robots.txt` }); }
  if (!(await robotsConsente(p.url))) { segna({ ...p, esito: 'VIETATO da robots.txt, non letto' }); continue; }
  await prendi(p);
}
writeFileSync(`${dir}/indice-${process.argv[2].split('/').pop()}`, JSON.stringify({ il: new Date().toISOString(), indice }, null, 1));
process.exit(0);
