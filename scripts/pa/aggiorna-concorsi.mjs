// Concorsi pubblici da inPA, ogni notte. Scrive data/concorsi.json (stato: annunci e bandi già letti) e data/concorsi-sito.json
// (quello che il sito carica). Stanno fuori da data/jobs.json: così non entrano nelle mediane, nel tetto alle agenzie e nelle pagine Stipendi.
// Si leggono i bandi nuovi e quelli pubblicati (per accorgersi di proroghe, revoche e chiusure), mai portale.inpa.gov.it.
// Uso: node scripts/pa/aggiorna-concorsi.mjs [--prova <cartella>]   (--prova: ignora la data di accensione e scrive altrove)
import { readFileSync, writeFileSync, existsSync, mkdirSync, appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { leggiTesto, dettaglioErrore } from '../rete.mjs';
import { caricaRegistro, caricaDecisioni, fonteAmmessa } from '../registro.mjs';
import { paginaInpa, annuncioDaBando, concorsoScaduto, adessoRoma } from '../../src/pa.js';
import { applicaEsclusioni } from '../../src/esclusioni.js';
import { delGruppoEscluso } from '../../src/gruppo-escluso.js';
import { VERSIONE_PA } from '../../src/contratti-pubblici.js';
import { gruppoConcorso } from '../../src/concorsi.js';

const leggi = (f, vuoto) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : vuoto);
export const idConcorso = (url) => (String(url).match(/concorso_id=([a-z0-9-]+)/i) || [])[1] || null;
export const indirizzi = (xml) => [...new Set([...String(xml).matchAll(/<loc>\s*(.*?)\s*<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&').replace('://inpa.gov.it', '://www.inpa.gov.it')))].filter((u) => idConcorso(u) && new URL(u).hostname === 'www.inpa.gov.it');

// quali pagine leggere stanotte: i bandi mai visti e quelli online; tutti se sono cambiate le regole di lettura
export function daLeggere(urls, stato, versione) {
  const online = new Set((stato.annunci || []).map((a) => a.id)); const rifai = stato.versione !== versione;
  return urls.filter((u) => { const id = idConcorso(u); return rifai || online.has(id) || !(id in (stato.scartati || {})); });
}

export function numeri(annunci, prima = null) {
  const c = (f) => annunci.filter(f).length;
  const r = { totale: annunci.length, dalBando: c((a) => a.pubblico.cifra === 'bando'), dallaTabella: c((a) => a.pubblico.cifra === 'tabella'), sud: c((a) => /campania|puglia|sicilia|sardegna|calabria|basilicata|molise|abruzzo/i.test(a.regione || '')) };
  if (prima) { const p = new Set(prima.map((a) => a.id)); const o = new Set(annunci.map((a) => a.id)); r.nuovi = c((a) => !p.has(a.id)); r.usciti = prima.filter((a) => !o.has(a.id)).length; }
  return r;
}

export async function aggiorna({ config, stato, oggi, adesso, leggiPagina, esclusioni = [], fine = Infinity, log = console.log }) {
  const urls = indirizzi(await leggiPagina(config.sitemap));
  // lista crollata: meglio i dati di ieri che un sito svuotato
  if (stato.annunci?.length > 100 && urls.length < stato.annunci.length) throw new Error(`la lista di inPA ha solo ${urls.length} bandi, ieri ne avevamo ${stato.annunci.length} online: tengo quelli di ieri`);
  const vivi = new Set(urls.map(idConcorso)); const prima = new Map((stato.annunci || []).map((a) => [a.id, a]));
  const nuovi = new Map(); const scartati = Object.fromEntries(Object.entries(stato.versione === VERSIONE_PA ? stato.scartati || {} : {}).filter(([id]) => vivi.has(id)));
  const coda = daLeggere(urls, stato, VERSIONE_PA); let letti = 0; let errori = 0; let fermata = null;
  for (const u of coda) {
    if (Date.now() > fine) { fermata = 'tempo massimo'; break; }
    const id = idConcorso(u);
    try {
      const { annuncio, motivo } = annuncioDaBando({ url: u, ...paginaInpa(await leggiPagina(u)) }, oggi); letti++;
      // "gruppi" nella configurazione: online solo quelli accesi; senza, tutti
      const spento = annuncio && config.gruppi && !config.gruppi.includes(gruppoConcorso(annuncio));
      if (annuncio && !spento && !delGruppoEscluso(annuncio.azienda, annuncio.titolo)) nuovi.set(id, { id, ...annuncio }); else scartati[id] = motivo || (spento ? `gruppo spento: ${gruppoConcorso(annuncio)}` : 'escluso');
    } catch (e) {
      if (e.bloccata || e.robots) throw Object.assign(new Error(dettaglioErrore(e)), { bloccata: true });
      errori++; if (e.rallentata || errori > 30) { fermata = dettaglioErrore(e); break; }
    }
  }
  // non riletti stanotte (errore di rete, giro fermato): restano come ieri finché sono nella lista e non scaduti
  for (const [id, a] of prima) if (!nuovi.has(id) && !(id in scartati) && vivi.has(id)) nuovi.set(id, a);
  let annunci = [...nuovi.values()].filter((a) => !config.gruppi || config.gruppi.includes(gruppoConcorso(a))).filter((a) => !concorsoScaduto(a.pubblico.scade, a.pubblico.ora, adesso));
  annunci = applicaEsclusioni(annunci, esclusioni).tenuti;
  annunci.sort((x, y) => String(y.pubblicato).localeCompare(String(x.pubblicato)) || x.id.localeCompare(y.id));
  log(`inPA: ${urls.length} bandi nella lista, ${letti} letti, ${errori} errori${fermata ? `, fermato (${fermata})` : ''}, ${annunci.length} concorsi online`);
  return { aggiornato: oggi, versione: VERSIONE_PA, annunci, scartati, lista: urls.length, letti, errori, fermata };
}

export function scrivi(dir, stato, prima) {
  mkdirSync(dir, { recursive: true });
  const riga = (o) => JSON.stringify(o, (k, v) => (v === null || v === false ? undefined : v));
  writeFileSync(`${dir}/concorsi.json`, `{"aggiornato":${JSON.stringify(stato.aggiornato)},"versione":${JSON.stringify(stato.versione)},"annunci":[\n${stato.annunci.map(riga).join(',\n')}\n],"scartati":${JSON.stringify(stato.scartati)}}\n`);
  writeFileSync(`${dir}/concorsi-sito.json`, `{"aggiornato":${JSON.stringify(stato.aggiornato)},"annunci":[\n${stato.annunci.map(riga).join(',\n')}\n]}\n`);
  const n = numeri(stato.annunci, prima); const motivi = Object.values(stato.scartati).reduce((m, x) => ((m[x] = (m[x] || 0) + 1), m), {});
  writeFileSync(`${dir}/concorsi-stats.json`, JSON.stringify({ aggiornato: stato.aggiornato, lista: stato.lista ?? null, letti: stato.letti ?? null, errori: stato.errori ?? null, fermata: stato.fermata ?? null, ...n, motivi }, null, 1) + '\n');
  return n;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const config = leggi('sources/pa/concorsi.json'); const i = process.argv.indexOf('--prova'); const dir = i > 0 ? process.argv[i + 1] : 'data';
  const adesso = adessoRoma(); const oggi = adesso.slice(0, 10); const stato = leggi(`${dir}/concorsi.json`, { annunci: [], scartati: {} });
  const riepilogo = (t) => { console.log(t); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n### Concorsi pubblici (inPA)\n${t}\n`); };
  if (i < 0 && config.attiva !== true) { riepilogo(`Fermi: ${config.perche}`); process.exit(0); }
  if (i < 0 && oggi < config.dal) { riepilogo(`Accesi dal ${config.dal}: stanotte non si legge niente.`); process.exit(0); }
  const vuoto = { aggiornato: oggi, versione: VERSIONE_PA, annunci: [], scartati: {} };
  if (i < 0 && !fonteAmmessa(caricaRegistro(), config.fonte, caricaDecisioni()).ok) { scrivi(dir, vuoto, stato.annunci); riepilogo('⚠️ Fonte spenta nel registro: nessun concorso online.'); process.exit(0); }
  try {
    const nuovo = await aggiorna({ config, stato, oggi, adesso, leggiPagina: (u) => leggiTesto(u, { ms: 40000 }), esclusioni: leggi('sources/esclusioni.json', { esclusioni: [] }).esclusioni, fine: Date.now() + config.minuti * 60000 });
    const n = scrivi(dir, nuovo, stato.annunci);
    riepilogo(`Online ${n.totale}: ${n.dalBando} con la cifra dal bando, ${n.dallaTabella} dalla tabella del contratto. Nuovi ${n.nuovi}, usciti ${n.usciti}. Letti ${nuovo.letti} di ${nuovo.lista}${nuovo.fermata ? `. ⚠️ Fermato: ${nuovo.fermata}` : ''}.`);
  } catch (e) {
    // bloccata (403, verifica anti-bot, robots.txt): i suoi annunci escono, come per ogni fonte. Altri errori: restano quelli di ieri.
    if (e.bloccata) scrivi(dir, vuoto, stato.annunci);
    riepilogo(`⚠️ ${e.bloccata ? 'inPA ci blocca, concorsi tolti dal sito' : 'Lettura non riuscita, restano i concorsi di ieri'}: ${e.message}`);
    process.exit(1);
  }
  process.exit(0);
}
