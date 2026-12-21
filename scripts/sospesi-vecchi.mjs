// Elenco del lunedì (decisione di Christian del 21/12): annunci sospesi dal controllo cifre da più di 7 giorni,
// prima i settori qualificati, per decidere se sbloccarli o scartarli (data/cifre-controllate.json).
// Uso: node scripts/sospesi-vecchi.mjs [giorni=7]
import { readFileSync, writeFileSync } from 'node:fs';
const giorni = Number(process.argv[2] || 7);
const { aggiornato, annunci = [] } = JSON.parse(readFileSync('data/da-guardare.json', 'utf8'));
const Q = new Set(JSON.parse(readFileSync('sources/regole.json', 'utf8')).settoriQualificati);
const oggi = String(aggiornato || new Date().toISOString()).slice(0, 10);
const eta = (d) => Math.round((Date.parse(oggi) - Date.parse(d)) / 86400000);
const vecchi = annunci.filter((x) => x.sospesoDal && eta(x.sospesoDal) > giorni)
  .map((x) => ({ ...x, giorni: eta(x.sospesoDal), qualificato: Q.has(x.area) }))
  .sort((a, b) => b.qualificato - a.qualificato || b.giorni - a.giorni);
writeFileSync('data/sospesi-oltre-7-giorni.json', JSON.stringify({ aggiornato: oggi, giorni, totale: vecchi.length, qualificati: vecchi.filter((x) => x.qualificato).length, annunci: vecchi }, null, 1) + '\n');
console.log(`sospesi da più di ${giorni} giorni: ${vecchi.length} (qualificati ${vecchi.filter((x) => x.qualificato).length})`);
for (const x of vecchi.slice(0, 60)) console.log(`${x.qualificato ? '★' : ' '} ${x.giorni} gg | ${x.area || '-'} | ${x.azienda} | ${x.titolo} | ${x.cifra} | ${x.motivo} | ${x.url}`);
