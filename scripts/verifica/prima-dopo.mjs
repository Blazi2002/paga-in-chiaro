// Cosa cambierebbe con le regole di adesso, su TUTTI gli annunci pubblicati di cui il runner ha già il testo (cache della notte):
// nessuna richiesta ai siti. Serve a vedere se una regola nata da un errore del campione sbaglia altrove (Christian, 23/12, 21:23).
// Uso (workflow Sonda): node scripts/verifica/prima-dopo.mjs [quanti per tipo]
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { normalizza, idDi } from '../../src/normalizza.js';
import { settoreForzato } from '../../src/settori.js';

const jobs = new Map(JSON.parse(readFileSync('data/jobs.json', 'utf8')).annunci.map((a) => [a.id, a])); const max = Number(process.argv[2] || 60);
const grezzi = new Map();
if (existsSync('data-cache/agenzie.json')) for (const c of Object.values(JSON.parse(readFileSync('data-cache/agenzie.json', 'utf8')))) if (c?.grezzo) grezzi.set(idDi(c.grezzo), c.grezzo);
if (existsSync('data-cache/letture.json.gz')) for (const g of JSON.parse(gunzipSync(readFileSync('data-cache/letture.json.gz')).toString('utf8')).grezzi) if (!g._gia) grezzi.set(idDi(g), g);
const diff = { luogo: [], sedi: [], settore: [], contratto: [], modalita: [], cifra: [], sospesi: [], orario: [] }; let n = 0;
const dove = (a) => [a.citta, a.provincia, a.regione].filter(Boolean).join(' ') || 'Italia';
for (const [id, g] of grezzi) {
  const p = jobs.get(id); if (!p) continue; let a; try { a = normalizza(g).annuncio; } catch { continue; } if (!a) continue; n++;
  const riga = `${a.titolo.slice(0, 70)} | ${a.azienda}`;
  if (dove(a) !== dove(p)) diff.luogo.push(`${dove(p)} → ${dove(a)} | ${riga} | ${String(g.luogo).slice(0, 60)}`);
  const piu = (x) => (x.sedi || []).map((l) => l.comune).join('+'); if (piu(a) !== piu(p)) diff.sedi.push(`${piu(p) || p.citta} → ${piu(a) || a.citta} | ${riga} | ${String(g.luogo).slice(0, 60)}`);
  if ((a.contratto || '') !== (p.contratto || '')) diff.contratto.push(`${p.contratto} → ${a.contratto} | ${riga}`);
  if ((a.modalita || '') !== (p.modalita || '')) diff.modalita.push(`${p.modalita} → ${a.modalita} | ${riga}`);
  if (JSON.stringify([a.ral?.da, a.ral?.a]) !== JSON.stringify([p.ral?.da, p.ral?.a])) diff.cifra.push(`${p.ral?.da}-${p.ral?.a} → ${a.ral?.da}-${a.ral?.a} | ${riga}`);
  if (Boolean(a.partTime) !== Boolean(p.partTime)) diff.orario.push(`${Boolean(p.partTime)} → ${Boolean(a.partTime)} | ${riga}`);
  if (a.sospeso) diff.sospesi.push(`${a.sospeso} | ${riga}`);
}
for (const p of jobs.values()) { const f = settoreForzato(p.titolo); if (f && f !== p.area) diff.settore.push(`${p.area} → ${f} | ${p.titolo.slice(0, 70)} | ${p.azienda}`); }
console.log(`Annunci pubblicati ${jobs.size}, con il testo in cache ${n}`);
for (const [k, l] of Object.entries(diff)) { console.log(`\n== ${k}: ${l.length} cambi`); l.slice(0, max).forEach((x) => console.log('  ' + x)); }
