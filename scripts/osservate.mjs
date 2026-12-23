// Annunci nuovi da leggere a mano delle fonti in osservazione (sources/osservate.json; Christian, 23/12, 14:38).
// Stampa, per ogni fonte, gli annunci entrati dopo l'accensione e non ancora letti, fino ai primi N. Uso: node scripts/osservate.mjs
import { readFileSync } from 'node:fs';
export function daLeggere(oss, annunci, oggi) {
  return oss.fonti.filter((f) => oggi <= f.finoAl).map((f) => {
    const letti = oss.letti?.[f.nome] || [];
    const nuovi = annunci.filter((a) => (a.tramite || a.azienda) === f.nome && a.vistoDal > f.accesa && !letti.includes(a.id));
    return { nome: f.nome, letti: letti.length, nuovi: nuovi.slice(0, Math.max(0, f.primi - letti.length)) };
  });
}
if (process.argv[1]?.endsWith('osservate.mjs')) {
  const oggi = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
  for (const f of daLeggere(JSON.parse(readFileSync('sources/osservate.json', 'utf8')), JSON.parse(readFileSync('data/jobs.json', 'utf8')).annunci, oggi)) {
    console.log(`${f.nome}: letti ${f.letti}, da leggere ${f.nuovi.length}`); for (const a of f.nuovi) console.log(`  ${a.id} | ${a.titolo} | ${a.ral.da ?? ''}-${a.ral.a ?? ''} ${a.ral.periodo} | ${a.citta || a.regione || ''} | ${a.url}`);
  }
}
