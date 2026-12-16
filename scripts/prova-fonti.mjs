// Prova di fonti candidate: legge, normalizza e dice quanti annunci in Italia e quanti con RAL.
// Uso: node scripts/prova-fonti.mjs sources/candidate.json [nome1,nome2]
import { readFileSync } from 'node:fs';
import { LETTORI } from './fonti.mjs';
import { normalizza } from '../src/normalizza.js';
const { candidate } = JSON.parse(readFileSync(process.argv[2] || 'sources/candidate.json', 'utf8'));
const solo = process.argv[3] ? new Set(process.argv[3].split(',')) : null;
for (const az of candidate.filter((c) => !solo || solo.has(c.nome))) {
  const t0 = Date.now();
  try {
    const lettore = LETTORI[az.ats];
    const lista = await Promise.race([lettore(az, { maxDettagli: az.maxDettagli ?? 40 }), new Promise((_, no) => setTimeout(() => no(new Error('oltre 6 minuti')), 360000))]);
    const scarti = {};
    const ok = [];
    for (const g of lista) {
      let r;
      try { r = normalizza(g); } catch (e) { r = { scarto: 'errore ' + e.message }; }
      if (r.annuncio) ok.push(r.annuncio); else { scarti[r.scarto] = (scarti[r.scarto] || 0) + 1; if (r.scarto === 'cifra non plausibile') console.log('  NONPLAUS', g.titolo, '|', JSON.stringify(g.retribuzione), '|', (g.testo || '').match(/.{0,80}(?:€|euro|RAL).{0,80}/i)?.[0]); }
    }
    const italia = lista.length - (scarti['fuori Italia'] || 0);
    console.log(`PROVA ${JSON.stringify({ nome: az.nome, ats: az.ats, letti: lista.length, italia, conRal: ok.length, scarti, sec: Math.round((Date.now() - t0) / 1000), esempi: ok.slice(0, 4).map((a) => `${a.titolo} | ${a.citta || a.luogo} | ${a.ralAnnua.da}-${a.ralAnnua.a} | ${(a.dove || a.ral.dichiarata).slice(0, 120)}`), luoghi: lista.slice(0, 3).map((g) => g.luogo) })}`);
  } catch (e) {
    console.log(`PROVA ${JSON.stringify({ nome: az.nome, ats: az.ats, errore: e.message.slice(0, 200), sec: Math.round((Date.now() - t0) / 1000) })}`);
  }
}
