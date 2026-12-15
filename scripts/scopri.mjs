// Prova i nomi in sources/candidati.json su tutti gli ATS supportati e
// aggiunge a sources/aziende.json quelli che hanno annunci in Italia.
// Uso: node scripts/scopri.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LETTORI } from './fonti.mjs';
import { inItalia } from '../src/extract.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fileAz = join(root, 'sources/aziende.json');
const registro = JSON.parse(readFileSync(fileAz, 'utf8'));
const { nomi } = JSON.parse(readFileSync(join(root, 'sources/candidati.json'), 'utf8'));
const noti = new Set(registro.aziende.map((a) => `${a.ats}:${a.slug}`.toLowerCase()));
const nomiNoti = new Set(registro.aziende.map((a) => a.nome.toLowerCase()));

const slugDi = (nome) => {
  const b = nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  return [...new Set([b.replace(/[^a-z0-9]+/g, ''), b.replace(/[^a-z0-9]+/g, '-'), b.replace(/[^a-z0-9]+/g, '_')])];
};

let aggiunte = 0;
for (const nome of nomi) {
  if (nomiNoti.has(nome.toLowerCase())) continue;
  let trovata = false;
  for (const slug of slugDi(nome)) {
    for (const [ats, lettore] of Object.entries(LETTORI)) {
      for (const eu of ats === 'greenhouse' || ats === 'lever' ? [false, true] : [false]) {
        if (trovata || noti.has(`${ats}:${slug}`)) continue;
        try {
          const lista = await lettore({ nome, slug, eu }, { maxDettagli: 0 });
          const italia = lista.filter((g) => inItalia(g.luogo)).length;
          if (italia > 0) {
            registro.aziende.push({ nome, ats, slug, ...(eu ? { eu: true } : {}) });
            noti.add(`${ats}:${slug}`);
            trovata = true;
            aggiunte++;
            console.log(`+ ${nome}: ${ats}${eu ? ' (eu)' : ''} "${slug}", ${italia} annunci in Italia`);
          }
        } catch {
          // non c'è su questo ATS
        }
      }
    }
  }
  if (!trovata) console.log(`- ${nome}: nessuna pagina carriere trovata`);
}

writeFileSync(fileAz, JSON.stringify(registro, null, 2) + '\n');
console.log(`\nAggiunte ${aggiunte} aziende.`);
