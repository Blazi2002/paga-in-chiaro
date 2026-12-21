// Cancello di qualità del giro notturno (regola di Christian del 21/12/2026: "la qualità può solo salire, mai scendere";
// docs/decisioni-operative.md). Gira dopo la lettura e la classificazione, prima di salvare e pubblicare.
//
// Per ogni indicatore (cifre, settori, luoghi, modalità) confronta il pubblicato di stanotte con i set di
// riferimento etichettati a mano alla cieca:
//   cifre    — test/dati/cifre-riferimento.json (cifra, periodo, etichetta lordo/netto, da non pubblicare);
//   settori  — test/dati/settori-riferimento.json + settori-riferimento-2.json;
//   luoghi   — test/dati/luoghi-riferimento.json;
//   modalità — sources/verifica/decisioni-cieco-2026-12-21.json (campo modalita).
// Un annuncio del set che stanotte non è pubblicato (scaduto, tolto dal tetto…) tiene il suo ultimo esito misurato
// (data/qualita/stato.json): così il set resta fisso e il tasso si confronta con quello della notte prima.
// Tasso = annunci sbagliati / annunci con un esito (grezzo, non pesato).
//
// Soglie a cricchetto (data/qualita/soglie.json, salvate dal giro): l'ultimo tasso misurato è la soglia massima.
//   - tasso di stanotte > soglia → BLOCCA: esce con errore, il giro non salva e non pubblica (resta il sito di ieri),
//     e il riepilogo dice quali annunci sono peggiorati;
//   - tasso ≤ soglia → la soglia scende al tasso di stanotte (mai sale) e lo stato si aggiorna.
// Le soglie non si allargano mai: lo script non le alza e test/cricchetto.test.js controlla la cronologia.
//
// Uso: node scripts/controlla-qualita.mjs [--prova]   (--prova: misura e stampa, non scrive niente)
import { readFileSync, writeFileSync, existsSync, mkdirSync, appendFileSync } from 'node:fs';
import { confronta as confrontaCifra } from './verifica/misura-cifre.mjs';
import { giudicaTutto as giudicaLuogo } from './verifica/misura-luoghi.mjs';

const leggi = (f) => JSON.parse(readFileSync(f, 'utf8'));
const prova = process.argv.includes('--prova');
const FILE_SOGLIE = 'data/qualita/soglie.json';
const FILE_STATO = 'data/qualita/stato.json';
const NOMI = { cifre: 'cifre', settori: 'settori', luoghi: 'luoghi', modalita: 'modalità' };

const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// ogni set: elenco di { id, giudica(annuncio) → { ok, tipo? } }
export function setDiRiferimento() {
  const sets = { cifre: [], settori: [], luoghi: [], modalita: [] };
  // cifre
  const rc = leggi('test/dati/cifre-riferimento.json');
  const cc = new Map(leggi(rc.campione).campione.map((a) => [a.n, a.id]));
  for (const e of rc.etichette) {
    if (e.escluso) continue;
    sets.cifre.push({ id: cc.get(e.n), giudica: (a) => { const r = confrontaCifra(a, e); return r.errori.length ? { ok: false, tipo: r.errori.join('+') } : { ok: true }; } });
  }
  // settori: i due set (se un annuncio è in entrambi vale l'etichetta più recente)
  const visti = new Map();
  for (const f of ['test/dati/settori-riferimento.json', 'test/dati/settori-riferimento-2.json']) {
    for (const e of leggi(f).annunci) visti.set(e.id, e);
  }
  for (const [id, e] of visti) {
    const giusti = [e.settore, ...(e.anche || [])];
    sets.settori.push({ id, giudica: (a) => (giusti.includes(a.area) ? { ok: true } : { ok: false, tipo: `${a.area || 'nessuno'} invece di ${e.settore}` }) });
  }
  // luoghi
  for (const e of leggi('test/dati/luoghi-riferimento.json').annunci) {
    sets.luoghi.push({ id: e.id, giudica: (a) => giudicaLuogo(e, { citta: a.citta || null, provincia: a.provincia || null, regione: a.regione || null, luogo: a.luogo || '', modalita: a.modalita || '' }) });
  }
  // modalità
  const dc = leggi('sources/verifica/decisioni-cieco-2026-12-21.json');
  const camp = new Map(leggi('sources/verifica/campione-cieco-2026-12-21.json').campione.map((a) => [String(a.n), a.id]));
  for (const [n, d] of Object.entries(dc.decisioni)) {
    if (!d.modalita?.length || !camp.get(n)) continue;
    const giuste = d.modalita.map(norm);
    sets.modalita.push({ id: camp.get(n), giudica: (a) => (giuste.includes(norm(a.modalita)) ? { ok: true } : { ok: false, tipo: `${a.modalita || 'vuota'} invece di ${d.modalita[0]}` }) });
  }
  return sets;
}

// misura: esiti di stanotte + esiti precedenti per gli annunci non pubblicati
export function misura(annunci, statoPrima = {}) {
  const perId = new Map(annunci.map((a) => [a.id, a]));
  const sets = setDiRiferimento();
  const risultato = {}; const stato = {}; const peggiorati = {};
  for (const [ind, voci] of Object.entries(sets)) {
    const prima = statoPrima[ind] || {};
    const esiti = {};
    let misurati = 0; let ereditati = 0; let errori = 0;
    for (const v of voci) {
      if (!v.id) continue;
      const a = perId.get(v.id);
      let esito;
      if (a) { esito = v.giudica(a); misurati++; } else if (prima[v.id]) { esito = prima[v.id]; ereditati++; } else continue;
      esiti[v.id] = esito.ok ? { ok: true } : { ok: false, tipo: esito.tipo || null };
      if (!esito.ok) errori++;
      if (a && prima[v.id]?.ok && !esito.ok) (peggiorati[ind] ||= []).push({ id: v.id, titolo: a.titolo, azienda: a.azienda, tipo: esito.tipo || null });
    }
    const conEsito = Object.keys(esiti).length;
    risultato[ind] = { annunci: conEsito, misuratiStanotte: misurati, ereditati, errori, tasso: conEsito ? +(errori / conEsito).toFixed(4) : null };
    stato[ind] = esiti;
  }
  return { risultato, stato, peggiorati };
}

// cricchetto: fuori soglia se il tasso supera la soglia; altrimenti la soglia scende al tasso (non sale mai)
export function decidi(soglie, risultato) {
  const sopra = []; const nuove = { ...soglie };
  for (const [ind, r] of Object.entries(risultato)) {
    if (r.tasso == null) continue;
    if (soglie[ind] != null && r.tasso > soglie[ind] + 1e-9) sopra.push(ind);
    else nuove[ind] = soglie[ind] == null ? r.tasso : Math.min(soglie[ind], r.tasso);
  }
  return { sopra, nuove: sopra.length ? { ...soglie } : nuove };
}

if (process.argv[1]?.endsWith('controlla-qualita.mjs')) {
  const jobs = leggi('data/jobs.json');
  const soglie = existsSync(FILE_SOGLIE) ? leggi(FILE_SOGLIE) : { soglie: {} };
  const statoPrima = existsSync(FILE_STATO) ? leggi(FILE_STATO).esiti || {} : {};
  const { risultato, stato, peggiorati } = misura(jobs.annunci, statoPrima);
  const { sopra, nuove } = decidi(soglie.soglie, risultato);
  const righe = [];
  for (const [ind, r] of Object.entries(risultato)) {
    const s = soglie.soglie[ind];
    const fuori = sopra.includes(ind);
    righe.push(`${fuori ? '❌' : '✅'} ${NOMI[ind]}: ${r.errori} su ${r.annunci} = ${(r.tasso * 100).toFixed(1)}% (soglia ${s != null ? (s * 100).toFixed(1) + '%' : 'nessuna'}; misurati stanotte ${r.misuratiStanotte}, ereditati ${r.ereditati})`);
  }
  const dett = Object.entries(peggiorati).flatMap(([ind, xs]) => xs.map((x) => `   - ${NOMI[ind]}: ${x.azienda} | ${x.titolo} (${x.id}) → ${x.tipo || 'sbagliato'}`));
  const testo = ['### Cancello di qualità (la qualità può solo salire)', ...righe, ...(dett.length ? ['Annunci del set di riferimento giusti ieri e sbagliati stanotte:', ...dett] : [])].join('\n');
  console.log(testo);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, testo + '\n');
  if (sopra.length) {
    console.error(`\nPUBBLICAZIONE BLOCCATA: peggiorano ${sopra.map((x) => NOMI[x]).join(', ')}. Il sito resta quello di ieri.`);
    process.exit(1);
  }
  if (!prova) {
    writeFileSync(FILE_SOGLIE, JSON.stringify({ nota: soglie.nota, aggiornate: jobs.aggiornato, soglie: nuove }, null, 1) + '\n');
    mkdirSync('data/qualita', { recursive: true });
    writeFileSync(FILE_STATO, JSON.stringify({ aggiornato: jobs.aggiornato, risultato, esiti: stato }) + '\n');
    const storico = existsSync('data/qualita/storico.json') ? leggi('data/qualita/storico.json') : [];
    storico.push({ data: jobs.aggiornato, ...Object.fromEntries(Object.entries(risultato).map(([k, r]) => [k, r.tasso])) });
    writeFileSync('data/qualita/storico.json', JSON.stringify(storico, null, 1) + '\n');
  }
}
