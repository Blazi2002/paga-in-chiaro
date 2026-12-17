// Rilegge gli annunci delle aziende indicate e li rinormalizza con le regole attuali sui luoghi:
// quanti sono davvero in Italia e con RAL, e con quali luoghi.
import { readFileSync } from 'node:fs';
import { LETTORI } from '../fonti.mjs';
import { normalizza } from '../../src/normalizza.js';
const [da, a] = process.argv.slice(2).map(Number);
const fonti = JSON.parse(readFileSync('sources/cc-ordine.json', 'utf8')).fonti.slice(da - 1, a);
for (const f of fonti) {
  try {
    const lista = await LETTORI[f.ats]({ nome: f.nome, slug: f.slug, eu: f.eu, dominio: f.dominio }, { maxDettagli: 60 });
    const ral = [];
    for (const g of lista) { const r = normalizza(g); if (r.annuncio) ral.push(`${r.annuncio.citta || r.annuncio.luogo}«${String(g.luogo).slice(0, 50)}»`); }
    console.log(`LUOGHI ${JSON.stringify({ slug: f.slug, ral: ral.length, esempi: [...new Set(ral)].slice(0, 6) })}`);
  } catch (e) { console.log(`LUOGHI ${JSON.stringify({ slug: f.slug, errore: e.message.slice(0, 80) })}`); }
}
