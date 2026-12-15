// Prova a capire quale ATS usa un'azienda, tentando gli indirizzi pubblici
// più comuni. Uso: npm run trova -- "Nome Azienda" [slug-alternativo ...]
import { LETTORI } from './fonti.mjs';

const nome = process.argv[2];
if (!nome) {
  console.log('Uso: npm run trova -- "Nome Azienda" [slug ...]');
  process.exit(1);
}
const base = nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const slug = new Set([base.replace(/[^a-z0-9]+/g, ''), base.replace(/[^a-z0-9]+/g, '-'), ...process.argv.slice(3)]);

for (const s of slug) {
  for (const [ats, lettore] of Object.entries(LETTORI)) {
    for (const eu of ats === 'greenhouse' || ats === 'lever' ? [false, true] : [false]) {
      try {
        const lista = await lettore({ nome, slug: s, eu }, { maxDettagli: 3 });
        if (lista.length) {
          const italia = lista.filter((g) => /ital|milan|roma|rome|torino|turin|bologna|firenze|napoli/i.test(g.luogo)).length;
          console.log(`✓ ${ats}${eu ? ' (eu)' : ''} slug "${s}": ${lista.length} annunci, ${italia} in Italia`);
          console.log(`  { "nome": "${nome}", "ats": "${ats}", "slug": "${s}"${eu ? ', "eu": true' : ''} }`);
        }
      } catch {
        // non trovato su questo ATS
      }
    }
  }
}
