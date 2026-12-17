// Stima della tabella dei settori: annunci pubblicati oggi, meno le fonti spente, più le fonti accese oggi.
import { readFileSync } from 'node:fs';
import { LETTORI } from '../fonti.mjs';
import { normalizza } from '../../src/normalizza.js';
import { trovaSettore } from '../../src/settori.js';
const NUOVE = process.argv[2].split(',');
const SPENTE = new Set(['KPMG', 'WeRoad', 'TheFork', 'PwC', 'Engineering']);
const az = JSON.parse(readFileSync('sources/aziende.json', 'utf8')).aziende;
const ag = JSON.parse(readFileSync('sources/agenzie.json', 'utf8')).agenzie;
const pubblicati = JSON.parse(readFileSync('data/jobs.json', 'utf8')).annunci;
const conta = {}; const per = {};
const add = (s, k) => { conta[s] = conta[s] || { prima: 0, dopo: 0 }; conta[s][k]++; };
for (const a of pubblicati) { const s = trovaSettore(a.titolo, `${a.area || ''} ${a.dove || ''}`); add(s, 'prima'); if (!SPENTE.has(a.azienda)) add(s, 'dopo'); }
for (const nome of NUOVE) {
  const c = az.find((a) => a.nome === nome) || { ...ag.find((a) => a.nome === nome), ats: 'sitemap' };
  try {
    const lista = await LETTORI[c.ats](c, { maxDettagli: 300, cache: new Map() });
    let italia = 0, ral = 0;
    for (const g of lista) { const r = normalizza(g); if (r.scarto !== 'fuori Italia' && r.scarto !== 'dati mancanti') italia++; if (r.annuncio && !r.annuncio.stage) { ral++; add(r.annuncio.area, 'dopo'); } else if (r.annuncio) ral++; }
    per[nome] = { letti: lista.length, italia, ral };
  } catch (e) { per[nome] = { errore: e.message }; }
}
console.log('SETTORI ' + JSON.stringify(conta));
console.log('PERFONTE ' + JSON.stringify(per));
