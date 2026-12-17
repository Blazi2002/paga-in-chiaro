// Leva 2 — Aziende internazionali con ruoli in Italia o da remoto aperti all'Italia.
// Per ogni candidata prova gli indirizzi sugli ATS con API pubblica documentata, legge gli annunci
// e conta quelli validi (Italia o remoto aperto all'Italia, con stipendio in EUR).
// Stampa "REMOTO {...}" per azienda. Uso: node scripts/remoti.mjs [nome1,nome2]
import { readFileSync } from 'node:fs';
import { LETTORI } from './fonti.mjs';
import { normalizza } from '../src/normalizza.js';
import { contesto } from './rete.mjs';
import { caricaRegistro, voceRegistro } from './registro.mjs';

const solo = process.argv[2] ? new Set(process.argv[2].split(',').map((s) => s.trim().toLowerCase())) : null;
const FINE = Date.now() + Number(process.env.REMOTI_MINUTI || 50) * 60000;
const ATS = ['greenhouse', 'lever', 'ashby', 'smartrecruiters', 'workable', 'recruitee', 'personio', 'teamtailor'];
function conTempo(p, ms) {
  let t;
  return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('tempo scaduto')), ms); })]).finally(() => clearTimeout(t));
}
const registro = caricaRegistro();
const giaFonti = new Set(JSON.parse(readFileSync('sources/aziende.json', 'utf8')).aziende.map((a) => a.nome.toLowerCase()));
const visti = new Set();
const candidati = readFileSync('sources/remoti-candidati.txt', 'utf8').split('\n').filter((r) => r.trim() && !r.startsWith('#')).map((r) => {
  const [nome, slug] = r.split('|').map((x) => x.trim());
  return { nome, slugs: slug.split(',').map((x) => x.trim()).filter(Boolean) };
}).filter((c) => {
  const k = c.nome.toLowerCase();
  if (visti.has(k) || giaFonti.has(k)) return false;
  visti.add(k);
  const v = voceRegistro(registro, c.nome);
  if (v && ['bloccata', 'vietata_tos', 'esclusa'].includes(v.stato)) { console.log(`SALTO ${c.nome}: ${v.stato}`); return false; }
  return !solo || solo.has(k);
});
console.log(`Candidate: ${candidati.length}`);

async function trova(c) {
  const trovati = [];
  await Promise.all(ATS.map(async (ats) => {
    for (const slug of c.slugs) {
      try {
        const l = await conTempo(LETTORI[ats]({ nome: c.nome, slug }, { maxDettagli: 0 }), 40000);
        if (l.length) { trovati.push({ ats, slug, annunci: l.length }); return; }
      } catch {}
    }
  }));
  return trovati.sort((a, b) => b.annunci - a.annunci);
}

async function valuta(c) {
  const store = {};
  return contesto.run(store, async () => {
    const t = await trova(c);
    if (!t.length) return { nome: c.nome, esito: 'nessun ATS trovato' };
    const { ats, slug } = t[0];
    const lista = await conTempo(LETTORI[ats]({ nome: c.nome, slug }, { maxDettagli: 300 }), 10 * 60000);
    const scarti = {};
    const validi = [];
    for (const g of lista) {
      let r;
      try { r = normalizza(g); } catch { continue; }
      if (r.annuncio) validi.push(r.annuncio);
      else scarti[r.scarto] = (scarti[r.scarto] || 0) + 1;
    }
    const inItalia = lista.length - (scarti['fuori Italia'] || 0) - (scarti["remoto non aperto all'Italia"] || 0) - (scarti['dati mancanti'] || 0);
    return {
      nome: c.nome, ats, slug, altri: t.slice(1).map((x) => `${x.ats}:${x.slug}`), letti: lista.length, italiaORemoto: inItalia, validi: validi.length,
      remoti: validi.filter((a) => a.modalita === 'Da remoto').length, scarti,
      esempi: validi.slice(0, 4).map((a) => ({ titolo: a.titolo.slice(0, 60), luogo: a.citta || a.luogo, ral: `${a.ral.da}-${a.ral.a} ${a.ral.periodo}`, dove: (a.dove || 'campo dell\'ATS').slice(0, 110), url: a.url })),
      bloccata: store.bloccata || null, robots: store.robots || null,
    };
  });
}

let i = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  while (i < candidati.length && Date.now() < FINE) {
    const c = candidati[i++];
    try { console.log(`REMOTO ${JSON.stringify(await conTempo(valuta(c), 12 * 60000))}`); } catch (e) { console.log(`REMOTO ${JSON.stringify({ nome: c.nome, errore: String(e.message).slice(0, 120) })}`); }
  }
}));
process.exit(0);
