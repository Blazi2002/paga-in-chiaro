// Prova i sistemi con indirizzo "a slug" per tante aziende insieme. Uso: node scripts/trova-tanti.mjs "Nome1:slug1|slug2,Nome2"
import { LETTORI } from './fonti.mjs';
const ATS = ['greenhouse', 'lever', 'ashby', 'workable', 'recruitee', 'smartrecruiters', 'teamtailor', 'personio', 'breezy', 'inrecruiting'];
const voci = process.argv[2].split(',').map((x) => { const [nome, alt] = x.split(':'); const b = nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); return [nome, [...new Set([b.replace(/[^a-z0-9]+/g, ''), b.replace(/[^a-z0-9]+/g, '-'), ...(alt ? alt.split('|') : [])])]]; });
const lavori = voci.flatMap(([nome, slugs]) => slugs.flatMap((s) => ATS.flatMap((ats) => (ats === 'greenhouse' || ats === 'lever' ? [false, true] : [false]).map((eu) => [nome, s, ats, eu]))));
let i = 0;
await Promise.all(Array.from({ length: 10 }, async () => {
  while (i < lavori.length) {
    const [nome, s, ats, eu] = lavori[i++];
    try {
      const lista = await Promise.race([LETTORI[ats]({ nome, slug: s, eu }, { maxDettagli: 0 }), new Promise((_, no) => setTimeout(() => no(new Error('t')), 20000))]);
      if (lista.length) console.log(`TROVATO ${nome} ${ats}${eu ? '(eu)' : ''} slug=${s} annunci=${lista.length} italia=${lista.filter((g) => /ital|milan|roma|rome|torino|turin|bologna|firenze|napoli|IT\b/i.test(g.luogo || '')).length}`);
    } catch {}
  }
}));
