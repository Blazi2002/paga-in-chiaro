// Fase 2 — Verifica di una fonte prima di accenderla: legge gli annunci col lettore, ne prende 10 a caso
// (5 se sono meno di 10) e controlla sulla pagina originale che la cifra mostrata ci sia davvero.
// Uso: node scripts/verifica.mjs [file con { fonti: [config...] } | --censimento] [nome1,nome2]
// Stampa una riga "VERIFICA {...}" per fonte.
import { readFileSync } from 'node:fs';
import { LETTORI } from './fonti.mjs';
import { normalizza } from '../src/normalizza.js';
import { richiesta, contesto } from './rete.mjs';
import { htmlInTesto } from '../src/extract.js';
import { numeriNelTesto, presente } from './numeri.mjs';

const arg = process.argv[2] || '--censimento';
const solo = process.argv[3] ? new Set(process.argv[3].split(',').map((s) => s.trim().toLowerCase())) : null;
let fonti;
if (arg === '--censimento') {
  fonti = JSON.parse(readFileSync('data/censimento.json', 'utf8')).aziende.filter((r) => r.proposta === 'collegare' && r.lettore).map((r) => ({ nome: r.azienda, ...r.lettore }));
} else fonti = JSON.parse(readFileSync(arg, 'utf8')).fonti;
fonti = fonti.filter((f) => !solo || solo.has(f.nome.toLowerCase()));

function conTempo(p, ms) {
  let t;
  return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('tempo scaduto')), ms); })]).finally(() => clearTimeout(t));
}
const mescola = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
for (const f of fonti) {
  const lettore = LETTORI[f.ats];
  if (!lettore) { console.log(`VERIFICA ${JSON.stringify({ nome: f.nome, errore: `nessun lettore per ${f.ats}` })}`); continue; }
  const store = {};
  try {
    const lista = await contesto.run(store, () => conTempo(lettore(f, { maxDettagli: 60 }), 6 * 60000));
    const conRal = [];
    let italia = 0;
    for (const g of lista) {
      let r;
      try { r = normalizza(g); } catch { continue; }
      if (r.scarto !== 'fuori Italia' && r.scarto !== 'dati mancanti') italia++;
      if (r.annuncio) conRal.push({ a: r.annuncio, g });
    }
    const quanti = conRal.length >= 10 ? 10 : Math.min(5, conRal.length);
    const campione = mescola(conRal).slice(0, quanti);
    const esiti = [];
    for (const { a, g } of campione) {
      let testo = '';
      let come = 'pagina originale';
      try {
        const res = await richiesta(a.url, { ms: 20000, accetta: 'text/html,*/*', tentativi: 0 });
        testo = htmlInTesto(await res.text());
      } catch (e) { come = `pagina non leggibile (${String(e.message).slice(0, 40)})`; }
      // se la pagina è vuota (fatta in JavaScript), confrontiamo col testo dell'annuncio dato dall'ATS
      const titoloInPagina = testo.toLowerCase().includes(a.titolo.toLowerCase().slice(0, 25));
      if (testo.length < 300 || !titoloInPagina) { testo = `${g.testo || ''} ${JSON.stringify(g.retribuzione || '')}`; come = come === 'pagina originale' ? 'testo dell\'ATS (pagina fatta in JavaScript)' : come + ', testo dell\'ATS'; }
      const numeri = numeriNelTesto(testo);
      const ok = presente(a.ral.da, numeri) && presente(a.ral.a, numeri);
      // controllo di senso: la frase della cifra parla di budget, sconti, bonus? Va guardata a mano
      const sospetto = /budget|discount|sconto|bonus|voucher|ticket|provvigion|commission|allowance for|guadagno/i.test(a.dove || '');
      esiti.push({ ok: ok && !sospetto, sospetto, titolo: a.titolo.slice(0, 60), cifra: `${a.ral.da ?? ''}-${a.ral.a ?? ''} ${a.ral.periodo}`, annua: `${a.ralAnnua.da}-${a.ralAnnua.a}`, dove: (a.dove || '').slice(0, 140), come, url: a.url });
    }
    const errati = esiti.filter((e) => !e.ok);
    console.log(`VERIFICA ${JSON.stringify({ nome: f.nome, ats: f.ats, letti: lista.length, italia, conRal: conRal.length, controllati: esiti.length, corretti: esiti.length - errati.length, errati, esempi: esiti.filter((e) => e.ok).slice(0, 3), bloccata: store.bloccata || null, robots: store.robots || null })}`);
  } catch (e) {
    console.log(`VERIFICA ${JSON.stringify({ nome: f.nome, ats: f.ats, errore: String(e.message).slice(0, 160), bloccata: store.bloccata || null })}`);
  }
}
process.exit(0);
