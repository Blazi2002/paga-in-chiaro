// Cancello di qualità del giro notturno (regola di Christian del 21/12/2026: "la qualità può solo salire, mai scendere";
// docs/decisioni-operative.md). Gira dopo la lettura e la classificazione, prima di salvare e pubblicare.
//
// Per ogni indicatore (cifre, settori, luoghi, modalità, contratto) confronta il pubblicato di stanotte con i set di
// riferimento etichettati a mano alla cieca:
//   cifre    — test/dati/cifre-riferimento.json e test/dati/cifre-minimi-riferimento.json (cifra, periodo, etichetta lordo/netto, da non pubblicare);
//   settori  — test/dati/settori-riferimento.json + settori-riferimento-2.json;
//   luoghi   — test/dati/luoghi-riferimento.json;
//   modalità — sources/verifica/decisioni-cieco-2026-12-21.json (campo modalita) e test/dati/modalita-orario-riferimento.json;
//   orario — test/dati/modalita-orario-riferimento.json (part-time o tempo pieno, sesto indicatore dal 22/12);
//   contratto — test/dati/contratto-riferimento.json (richiesta di Christian del 22/12).
// Un annuncio del set che stanotte non è pubblicato (scaduto, tolto dal tetto…) tiene il suo ultimo esito misurato
// (data/qualita/stato.json): così il set resta fisso e il tasso si confronta con quello della notte prima.
// Tasso = annunci sbagliati / annunci con un esito (grezzo, non pesato).
//
// Soglie a cricchetto (data/qualita/soglie.json, salvate dal giro): l'ultimo tasso misurato è la soglia massima.
// Margine per il rumore (decisione di Christian del 21/12, 20:34): errori attesi alla soglia = soglia × annunci misurati.
//   - almeno 2 errori in più → BLOCCA: esce con errore, il giro non salva e non pubblica (resta il sito di ieri),
//     scrive il blocco in data/qualita/blocchi.json e il riepilogo dice quali annunci sono peggiorati;
//   - 1 errore in più (meno di 2) → ⚠️ segnalato, non blocca, la soglia resta quella;
//   - nessun errore in più → la soglia scende al tasso di stanotte (mai sale) e lo stato si aggiorna.
// Annunci cambiati alla fonte: se titolo, luogo o descrizione di un annuncio del set non sono più quelli della notte
// prima (impronta in data/qualita/stato.json), l'etichetta può essere vecchia: l'annuncio esce dalla misura finché
// non viene rietichettato sulla pagina nuova, ed è segnalato.
// Fonti spente per decisione di Christian (22/12, Randstad e Manpower): i loro annunci escono dai set (data/qualita/esclusi.json,
// scritto da scripts/escludi-dal-riferimento.mjs). La soglia non cambia e non si allarga: agli errori ammessi sul set intero
// si tolgono gli errori che quegli annunci avevano nell'ultima misura, quindi sui rimasti gli errori ammessi restano gli stessi.
// Le soglie non si allargano mai: lo script non le alza e test/cricchetto.test.js controlla la cronologia.
//
// Uso: node scripts/controlla-qualita.mjs [--prova]   (--prova: misura e stampa, non scrive niente)
import { readFileSync, writeFileSync, existsSync, mkdirSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { confronta as confrontaCifra } from './verifica/misura-cifre.mjs';
import { giudicaTutto as giudicaLuogo } from './verifica/misura-luoghi.mjs';
import { problemi, chiaveAnnuncio } from './stesso-annuncio.mjs';

const leggi = (f) => JSON.parse(readFileSync(f, 'utf8'));
const prova = process.argv.includes('--prova');
const FILE_SOGLIE = 'data/qualita/soglie.json';
const FILE_STATO = 'data/qualita/stato.json';
const FILE_ESCLUSI = 'data/qualita/esclusi.json';
const NOMI = { cifre: 'cifre', settori: 'settori', luoghi: 'luoghi', modalita: 'modalità', contratto: 'contratto', orario: 'orario' };

const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// ogni set: elenco di { id, giudica(annuncio) → { ok, tipo? } }
export function setDiRiferimento() {
  const sets = { cifre: [], settori: [], luoghi: [], modalita: [], contratto: [], orario: [] };
  // cifre
  const rc = leggi('test/dati/cifre-riferimento.json');
  const cc = new Map(leggi(rc.campione).campione.map((a) => [a.n, a.id]));
  for (const e of rc.etichette) {
    if (e.escluso) continue;
    sets.cifre.push({ id: cc.get(e.n), giudica: (a) => { const r = confrontaCifra(a, e); return r.errori.length ? { ok: false, tipo: r.errori.join('+') } : { ok: true }; } });
  }
  // minimi, massimi e fasce mostrati come cifra esatta (Christian, 22/12 09:06)
  const giaCifre = new Set(sets.cifre.map((v) => v.id));
  for (const e of leggi('test/dati/cifre-minimi-riferimento.json').annunci) {
    if (giaCifre.has(e.id)) continue;
    sets.cifre.push({ id: e.id, giudica: (a) => { const r = confrontaCifra(a, e); return r.errori.length ? { ok: false, tipo: r.errori.join('+') } : { ok: true }; } });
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
  // modalità e orario: 178 annunci etichettati alla cieca il 22/12 (Christian, 08:27). Il set di prima aveva pochi "Da remoto"
  // e non vedeva gli errori; l'orario (part-time o tempo pieno) è il sesto indicatore
  const gia = new Set(sets.modalita.map((v) => v.id));
  for (const e of leggi('test/dati/modalita-orario-riferimento.json').annunci) {
    const giuste = [e.modalita, ...(e.anche || [])];
    if (!gia.has(e.id)) sets.modalita.push({ id: e.id, giudica: (a) => (giuste.includes(a.modalita) ? { ok: true } : { ok: false, tipo: `${a.modalita || 'vuota'} invece di ${e.modalita}` }) });
    const orari = [e.orario, ...(e.ancheOrario || [])];
    sets.orario.push({ id: e.id, giudica: (a) => { const v = a.partTime ? 'part-time' : 'tempo pieno'; return orari.includes(v) ? { ok: true } : { ok: false, tipo: `${v} invece di ${e.orario}` }; } });
  }
  // tipo di contratto: "non indicato" quando il sito non lo mostra
  for (const e of leggi('test/dati/contratto-riferimento.json').annunci) {
    const giusti = [e.contratto, ...(e.anche || [])];
    sets.contratto.push({ id: e.id, giudica: (a) => { const v = a.contratto || 'non indicato'; return giusti.includes(v) ? { ok: true } : { ok: false, tipo: `${v} invece di ${e.contratto}` }; } });
  }
  return sets;
}

// impronta del contenuto alla fonte (non dei campi che calcoliamo noi): titolo, luogo come scritto, descrizione
// l'inizio della pagina com'era scritto (p), non il pezzo scelto per il modello (d): il 24/12 cambiare quel pezzo ha fatto sembrare cambiati 600 annunci
export const inizioPagina = (x) => x?.p ?? x?.d ?? x ?? '';
export function impronta(a, descrizione = '') {
  const t = [a.titolo, a.luogo, String(descrizione || '').replace(/\s+/g, ' ').trim()].join('\n');
  return createHash('sha1').update(t).digest('hex').slice(0, 16);
}

// misura: esiti di stanotte + esiti precedenti per gli annunci non pubblicati; esclusi gli annunci cambiati alla fonte
export function misura(annunci, statoPrima = {}, { impronte = {}, improntePrima = {}, cambiatiPrima = {}, oggi = '', esclusi = {} } = {}) {
  const perId = new Map(annunci.map((a) => [a.id, a]));
  const cambiati = { ...cambiatiPrima };
  const nuoviCambiati = [];
  for (const [id, imp] of Object.entries(impronte)) {
    if (improntePrima[id] && improntePrima[id] !== imp && !cambiati[id]) {
      cambiati[id] = { il: oggi, titolo: perId.get(id)?.titolo || null, azienda: perId.get(id)?.azienda || null };
      nuoviCambiati.push(id);
    }
  }
  const sets = setDiRiferimento();
  const risultato = {}; const stato = {}; const peggiorati = {}; const primaVolta = {};
  for (const [ind, voci] of Object.entries(sets)) {
    const prima = statoPrima[ind] || {};
    const esiti = {};
    let misurati = 0; let ereditati = 0; let errori = 0;
    for (const v of voci) {
      if (!v.id || cambiati[v.id] || esclusi[ind]?.[v.id]) continue;
      const a = perId.get(v.id);
      let esito;
      if (a) { esito = v.giudica(a); misurati++; } else if (prima[v.id]) { esito = prima[v.id]; ereditati++; } else continue;
      esiti[v.id] = esito.ok ? { ok: true } : { ok: false, tipo: esito.tipo || null };
      if (!esito.ok) errori++;
      if (a && prima[v.id]?.ok && !esito.ok) (peggiorati[ind] ||= []).push({ id: v.id, titolo: a.titolo, azienda: a.azienda, tipo: esito.tipo || null });
      if (a && !prima[v.id] && !esito.ok) (primaVolta[ind] ||= []).push({ id: v.id, titolo: a.titolo, azienda: a.azienda, tipo: esito.tipo || null });
    }
    const conEsito = Object.keys(esiti).length;
    risultato[ind] = { annunci: conEsito, misuratiStanotte: misurati, ereditati, errori, tasso: conEsito ? +(errori / conEsito).toFixed(4) : null };
    stato[ind] = esiti;
  }
  return { risultato, stato, peggiorati, primaVolta, cambiati, nuoviCambiati };
}

// cricchetto: fuori soglia se il tasso supera la soglia; altrimenti la soglia scende al tasso (non sale mai)
export const MARGINE = 2; // annunci sbagliati in più rispetto alla soglia per bloccare
// congelati: per ogni indicatore, gli annunci esclusi dal set e quanti erano sbagliati nell'ultima misura
export function congela(esclusi = {}) {
  // "contato": usciti prima dell'ultima soglia, che è già il tasso sugli annunci rimasti (Christian, 22/12, 21:02)
  return Object.fromEntries(Object.entries(esclusi).map(([ind, ids]) => { const v = Object.values(ids).filter((x) => !x.contato); return [ind, { annunci: v.length, errori: v.filter((x) => !x.ok).length }]; }).filter(([, f]) => f.annunci));
}
export function decidi(soglie, risultato, congelati = {}) {
  const sopra = []; const attenzione = []; const nuove = { ...soglie };
  for (const [ind, r] of Object.entries(risultato)) {
    if (r.tasso == null) continue;
    if (soglie[ind] == null) { nuove[ind] = r.tasso; continue; }
    const f = congelati[ind] || { annunci: 0, errori: 0 };
    const inPiu = r.errori + f.errori - soglie[ind] * (r.annunci + f.annunci); // errori oltre quelli ammessi dalla soglia
    // tolleranza 0,05 annunci: le soglie sono salvate con 4 decimali, gli errori sono numeri interi
    if (inPiu >= MARGINE - 0.05) sopra.push(ind);
    else if (inPiu > 0.05) attenzione.push(ind);
    else nuove[ind] = Math.min(soglie[ind], f.annunci ? +((r.errori + f.errori) / (r.annunci + f.annunci)).toFixed(4) : r.tasso);
  }
  return { sopra, attenzione, nuove: sopra.length ? { ...soglie } : nuove };
}

// dopo un giro riuscito: per gli indicatori con annunci usciti dal set, la soglia passa al tasso sugli annunci rimasti, se è più basso
export function consolida(nuove, risultato, congelati, esclusi) {
  const fatte = [];
  for (const [ind, r] of Object.entries(risultato)) {
    if (!congelati[ind]?.annunci || r.tasso == null || r.tasso > nuove[ind]) continue;
    nuove[ind] = r.tasso; for (const x of Object.values(esclusi[ind] || {})) x.contato = true; fatte.push(ind);
  }
  return fatte;
}

if (process.argv[1]?.endsWith('controlla-qualita.mjs')) {
  const jobs = leggi('data/jobs.json');
  // prima di tutto: una fonte che porta gli annunci di un'altra (almeno 3 e almeno metà dei suoi) ferma tutto. Uno o due annunci uguali li ha già
  // sospesi il giro; se qualcuno è rimasto si toglie qui, senza fermare gli altri (Christian, 24/12, 16:12)
  const { blocchi: stessi, via } = problemi(jobs);
  if (stessi.length) {
    const testo = [`### PUBBLICAZIONE BLOCCATA: una fonte porta gli annunci di un'altra azienda (${stessi.length})`, ...stessi.slice(0, 20).map((x) => `- ${x.azienda}: ${x.titolo} (${x.tipo})`), 'Se sono davvero la stessa azienda o lo stesso gruppo: sources/aziende-nomi.json (uguali, gruppi, stessiAnnunci).'].join('\n');
    console.error(testo); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, testo + '\n');
    if (!prova) { const F = 'data/qualita/blocchi.json'; const b = existsSync(F) ? leggi(F) : []; b.push({ data: jobs.aggiornato, indicatori: ['stesso annuncio'], risultato: { 'stesso annuncio': { errori: stessi.length, annunci: jobs.annunci.length, soglia: 0 } }, colpevoli: { 'stesso annuncio': stessi } }); mkdirSync('data/qualita', { recursive: true }); writeFileSync(F, JSON.stringify(b, null, 1) + '\n'); }
    process.exit(1);
  }
  if (via.size && !prova) {
    const righe = readFileSync('data/jobs.json', 'utf8').split('\n'); const riga = (r) => { try { return JSON.parse(r.replace(/,$/, '')); } catch { return null; } };
    const tenute = righe.slice(1, -2).filter((r) => { const a = riga(r); return !a || !via.has(chiaveAnnuncio(a)); }).map((r) => r.replace(/,$/, ''));
    writeFileSync('data/jobs.json', `${righe[0]}\n${tenute.join(',\n')}\n${righe.slice(-2).join('\n')}`); jobs.annunci = leggi('data/jobs.json').annunci; console.warn(`Stesso annuncio sotto due aziende: ${via.size} tolti prima di pubblicare`);
  }
  const soglie = existsSync(FILE_SOGLIE) ? leggi(FILE_SOGLIE) : { soglie: {} };
  const prima = existsSync(FILE_STATO) ? leggi(FILE_STATO) : {};
  // descrizioni del giro (cache privata del workflow, se c'è) per riconoscere gli annunci cambiati alla fonte
  const descr = existsSync('data-cache/descrizioni.json') ? leggi('data-cache/descrizioni.json') : {};
  const esclusi = existsSync(FILE_ESCLUSI) ? leggi(FILE_ESCLUSI).annunci : {};
  const congelati = congela(esclusi);
  const idSet = new Set(Object.values(setDiRiferimento()).flat().map((v) => v.id).filter(Boolean));
  const impronte = {};
  for (const a of jobs.annunci) if (idSet.has(a.id)) impronte[a.id] = impronta(a, inizioPagina(descr[a.id]));
  const { risultato, stato, peggiorati, primaVolta, cambiati, nuoviCambiati } = misura(jobs.annunci, prima.esiti || {},
    { impronte, improntePrima: prima.impronte || {}, cambiatiPrima: prima.cambiati || {}, oggi: jobs.aggiornato, esclusi });
  const { sopra, attenzione, nuove } = decidi(soglie.soglie, risultato, congelati);
  // soglia sul set di stanotte: uguale a quella salvata, tranne quando dal set sono usciti annunci di fonti spente
  for (const [ind, r] of Object.entries(risultato)) { const f = congelati[ind]; const s = soglie.soglie[ind]; if (f?.annunci && s != null && r.annunci) r.sogliaSulSet = +((s * (r.annunci + f.annunci) - f.errori) / r.annunci).toFixed(4); }
  const righe = [];
  for (const [ind, r] of Object.entries(risultato)) {
    const s = soglie.soglie[ind];
    const segno = sopra.includes(ind) ? '❌' : attenzione.includes(ind) ? '⚠️' : '✅';
    const f = congelati[ind] || { annunci: 0, errori: 0 };
    const ammessi = s != null ? (s * (r.annunci + f.annunci) - f.errori).toFixed(1) : '–';
    righe.push(`${segno} ${NOMI[ind]}: ${r.errori} su ${r.annunci} = ${(r.tasso * 100).toFixed(1)}% (soglia ${s != null ? (s * 100).toFixed(1) + '%' : 'nessuna'}, cioè ${ammessi} errori ammessi; blocca da ${MARGINE} in più; misurati stanotte ${r.misuratiStanotte}, ereditati ${r.ereditati}${f.annunci ? `, fuori dal set ${f.annunci} di fonti spente` : ''})`);
  }
  const dett = Object.entries(peggiorati).flatMap(([ind, xs]) => xs.map((x) => `   - ${NOMI[ind]}: ${x.azienda} | ${x.titolo} (${x.id}) → ${x.tipo || 'sbagliato'}`));
  // sbagliati e misurati per la prima volta: di solito fonti appena accese o riaperte (Chiesi, 23/12)
  const dettPrima = Object.entries(primaVolta).flatMap(([ind, xs]) => xs.map((x) => `   - ${NOMI[ind]}: ${x.azienda} | ${x.titolo} (${x.id}) → ${x.tipo || 'sbagliato'}`));
  const camb = nuoviCambiati.map((id) => `   - ${cambiati[id].azienda} | ${cambiati[id].titolo} (${id})`);
  const daRietichettare = Object.keys(cambiati).length;
  const testo = ['### Cancello di qualità (la qualità può solo salire)', ...righe,
    ...(dett.length ? ['Annunci del set di riferimento giusti ieri e sbagliati stanotte:', ...dett] : []),
    ...(dettPrima.length ? ['Annunci del set misurati stanotte per la prima volta e sbagliati:', ...dettPrima] : []),
    ...(camb.length ? ['Annunci del set cambiati alla fonte stanotte (fuori dalla misura finché non si rietichettano):', ...camb] : []),
    ...(daRietichettare ? [`Annunci del set da rietichettare sulla pagina nuova: ${daRietichettare} (data/qualita/stato.json → cambiati)`] : [])].join('\n');
  console.log(testo);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, testo + '\n');
  mkdirSync('data/qualita', { recursive: true });
  const FILE_BLOCCHI = 'data/qualita/blocchi.json';
  const blocchi = existsSync(FILE_BLOCCHI) ? leggi(FILE_BLOCCHI) : [];
  if (sopra.length) {
    if (!prova) {
      blocchi.push({ data: jobs.aggiornato, indicatori: sopra, risultato: Object.fromEntries(sopra.map((k) => [k, { ...risultato[k], soglia: soglie.soglie[k] }])),
        colpevoli: Object.fromEntries(sopra.map((k) => [k, [...(peggiorati[k] || []), ...(primaVolta[k] || []).map((x) => ({ ...x, primaVolta: true }))]])) });
      writeFileSync(FILE_BLOCCHI, JSON.stringify(blocchi, null, 1) + '\n');
    }
    console.error(`\nPUBBLICAZIONE BLOCCATA: peggiorano ${sopra.map((x) => NOMI[x]).join(', ')} di almeno ${MARGINE} annunci. Il sito resta quello di ieri.`);
    process.exit(1);
  }
  if (!prova) {
    // la soglia diventa il tasso misurato stanotte sul set di stanotte; gli annunci usciti dal set non contano più nei conti
    const datiEsclusi = existsSync(FILE_ESCLUSI) ? leggi(FILE_ESCLUSI) : null;
    if (datiEsclusi) { const cambiate = consolida(nuove, risultato, congelati, datiEsclusi.annunci); if (cambiate.length) writeFileSync(FILE_ESCLUSI, JSON.stringify(datiEsclusi, null, 1) + '\n'); }
    writeFileSync(FILE_SOGLIE, JSON.stringify({ nota: soglie.nota, aggiornate: jobs.aggiornato, soglie: nuove }, null, 1) + '\n');
    writeFileSync(FILE_STATO, JSON.stringify({ aggiornato: jobs.aggiornato, risultato, attenzione, esiti: stato, impronte: { ...(prima.impronte || {}), ...impronte }, cambiati }) + '\n');
    const storico = existsSync('data/qualita/storico.json') ? leggi('data/qualita/storico.json') : [];
    storico.push({ data: jobs.aggiornato, ...Object.fromEntries(Object.entries(risultato).map(([k, r]) => [k, r.tasso])), ...(attenzione.length ? { attenzione } : {}) });
    writeFileSync('data/qualita/storico.json', JSON.stringify(storico, null, 1) + '\n');
  }
}
