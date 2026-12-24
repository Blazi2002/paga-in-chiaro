// Controlli automatici dopo ogni giro: cifre da guardare a mano e fonti che calano di colpo.
// Scrive data/controlli.json e, su GitHub, un riepilogo nella pagina del giro.
import { readFileSync, writeFileSync, appendFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RUOLO_DI_VERTICE } from '../src/normalizza.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const STAGE = /\b(stage|stagista|tirocin|internship|intern|apprendist)/i;

export function controlla(annunci, prec = []) {
  const voce = (a, motivo) => ({ motivo, azienda: a.azienda, titolo: a.titolo, citta: a.citta || null, cifra: `${a.ral.da ?? ''}-${a.ral.a ?? ''} ${a.ral.periodo}`, annua: `${a.ralAnnua.da}-${a.ralAnnua.a}`, url: a.url });
  const sospetti = [];
  for (const a of annunci) {
    const da = a.ralAnnua.da ?? a.ralAnnua.a;
    const fino = a.ralAnnua.a ?? a.ralAnnua.da;
    if (fino > 120000 && !RUOLO_DI_VERTICE.test(a.titolo)) sospetti.push(voce(a, 'sopra 120K senza ruolo di vertice'));
    if (da < 10000 && !a.partTime && !STAGE.test(a.titolo)) sospetti.push(voce(a, 'sotto 10K annui, non part-time né stage'));
    if (a.ral.da && a.ral.a && a.ral.a / a.ral.da > 2.5) sospetti.push(voce(a, 'fascia molto ampia'));
    if (a.ral.periodo === 'ora' && Math.max(a.ral.da || 0, a.ral.a || 0) > 35) sospetti.push(voce(a, 'oltre 35 € l’ora'));
    if (a.daGuardare) sospetti.push(voce(a, a.daGuardare));
  }
  const conta = (l) => l.reduce((m, a) => ((m[a.azienda] = (m[a.azienda] || 0) + 1), m), {});
  const oggi = conta(annunci);
  const ieri = conta(prec);
  const cali = Object.entries(ieri)
    .filter(([az, n]) => n >= 20 && (oggi[az] || 0) < n * 0.5)
    .map(([az, n]) => ({ azienda: az, ieri: n, oggi: oggi[az] || 0 }));
  const senzaCitta = annunci.filter((a) => !a.citta).length;
  const altro = annunci.filter((a) => a.area === 'Altro').length;
  return { totale: annunci.length, sospetti, cali, senzaCitta, settoreAltro: altro };
}

// Fonti: bloccate stanotte, crollate rispetto alla notte prima (letti sotto la metà, almeno 20 il giorno prima)
export function controllaFonti(fonti = [], fontiPrec = []) {
  const ieri = new Map(fontiPrec.map((f) => [f.nome, f.letti || 0]));
  return {
    bloccate: fonti.filter((f) => f.bloccata).map((f) => ({ nome: f.nome, motivo: f.bloccata })),
    robotsVieta: fonti.filter((f) => f.robots).map((f) => ({ nome: f.nome, percorso: f.robots })),
    crollate: fonti.filter((f) => (ieri.get(f.nome) || 0) >= 20 && (f.letti || 0) < ieri.get(f.nome) * 0.5).map((f) => ({ nome: f.nome, ieri: ieri.get(f.nome), oggi: f.letti || 0, errore: f.errore || null })),
    saltate: fonti.filter((f) => f.saltata).map((f) => ({ nome: f.nome, stato: f.saltata })),
  };
}

// Elenchi forse tagliati (Christian, 23/12, 10:32). Due casi: il lettore si è fermato per un suo limite e lo dice (tagliato), oppure il
// numero di annunci è quello di una pagina intera (10, 15, 20, 25, 50, 100…). Il numero tondo può essere vero: si guarda il sito una volta
// e si scrive in sources/elenchi-verificati.json. Le API che danno tutto in una risposta sola non hanno pagine da perdere.
const TUTTO_IN_UNA_RISPOSTA = new Set(['greenhouse', 'lever', 'ashby', 'recruitee', 'personio', 'breezy']);
export const numeroDiPagina = (n) => [10, 15, 20, 25].includes(n) || (n >= 50 && n % 50 === 0);
export function elenchiTagliati(fonti = [], verificati = []) {
  const ok = new Set(verificati.map((v) => `${v.nome}|${v.letti}`));
  return fonti.filter((f) => f.letti > 0 && (f.tagliato || (numeroDiPagina(f.letti) && !TUTTO_IN_UNA_RISPOSTA.has(f.ats) && !ok.has(`${f.nome}|${f.letti}`))))
    .map((f) => ({ nome: f.nome, letti: f.letti, certo: Boolean(f.tagliato), motivo: f.tagliato || `esattamente ${f.letti} annunci: forse è solo la prima pagina` }));
}

export function agenziePerSettore(annunci, tetto) {
  const r = {};
  // agenzie per settore: pubblicati ora, e letti prima del tetto (per vedere quanto il tetto taglia)
  const prima = tetto?.perSettorePrima || {};
  const perSettore = {};
  for (const a of annunci) {
    const x = (perSettore[a.area || 'Altro'] ??= { aziende: 0, agenzie: 0 });
    if (a.tramite) x.agenzie++;
    else x.aziende++;
  }
  r.agenziePerSettore = Object.entries(perSettore).map(([settore, x]) => ({ settore, ...x, quota: Math.round((x.agenzie / Math.max(1, x.aziende + x.agenzie)) * 1000) / 10, agenzieLette: prima[settore]?.agenzie ?? null })).sort((a, b) => b.quota - a.quota);
  r.settoriQuasiTuttiAgenzie = r.agenziePerSettore.filter((x) => x.quota > 30 && x.aziende + x.agenzie >= 20).map((x) => x.settore);
  return r;
}

const oraRoma = (iso) => new Date(iso).toLocaleString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });

export function scriviControlli(annunci, prec, extra = {}) {
  const r = controlla(annunci, prec);
  r.fonti = controllaFonti(extra.fonti, extra.fontiPrec);
  const fileVer = join(root, 'sources/elenchi-verificati.json');
  r.fonti.tagliate = elenchiTagliati(extra.fonti, existsSync(fileVer) ? JSON.parse(readFileSync(fileVer, 'utf8')).fonti : []);
  for (const f of r.fonti.tagliate) console.log(`${process.env.GITHUB_ACTIONS ? '::warning title=Elenco forse tagliato::' : ''}${f.nome}: ${f.motivo}`);
  r.fonti.ferme = (extra.fonti || []).filter((f) => f.ferma).map((f) => ({ nome: f.nome, motivo: f.ferma }));
  for (const f of r.fonti.ferme) console.log(`${process.env.GITHUB_ACTIONS ? '::warning title=Fonte fermata::' : ''}${f.nome}: ${f.motivo}`);
  r.quote = extra.quote || null;
  Object.assign(r, agenziePerSettore(annunci, extra.tetto));
  r.robotsCambiati = extra.robotsCambiati || [];
  r.sospesi = extra.sospesi || { totale: 0, perFonte: [] };
  r.conExtra = extra.conExtra ?? null;
  r.campioneExtra = extra.campioneExtra || [];
  r.avvio = extra.avvio || null;
  writeFileSync(join(root, 'data/controlli.json'), JSON.stringify(r, null, 1) + '\n');
  const perMotivo = r.sospetti.reduce((m, s) => ((m[s.motivo] = (m[s.motivo] || 0) + 1), m), {});
  const testo = [
    `## Controlli del giro`,
    ...(r.avvio ? [`Avvio: **${r.avvio.evento}**${r.avvio.creato ? `, chiesto alle ${oraRoma(r.avvio.creato)} (ora italiana)` : ''}${r.avvio.minutiInCoda != null ? `, partito dopo ${r.avvio.minutiInCoda} min di coda` : ''}${r.avvio.evento === 'workflow_dispatch' ? '' : ' ⚠️ non è partito dall’avvio esterno'}.`, ''] : []),
    `Annunci pubblicati: **${r.totale}**. Senza città: ${r.senzaCitta}. Settore "Altro": ${r.settoreAltro}.`,
    '',
    `### Cifre da guardare a mano (${r.sospetti.length})`,
    ...Object.entries(perMotivo).map(([m, n]) => `- ${m}: ${n}`),
    ...r.sospetti.slice(0, 25).map((s) => `  - ${s.azienda}: ${s.titolo} (${s.cifra}) ${s.url}`),
    '',
    `### Annunci sospesi: cifra ambigua, non pubblicati (${r.sospesi.totale})`,
    'Lista completa in data/da-guardare.json; si sbloccano con data/cifre-controllate.json.',
    ...r.sospesi.perFonte.map((f) => `- ${f.quota > 10 ? '⚠️ ' : ''}${f.nome}: ${f.sospesi} su ${f.totale} (${String(f.quota).replace('.', ',')}%)`),
    '',
    `### Pubblicati con "+ variabile" (${r.conExtra ?? '—'})`,
    ...(r.campioneExtra.length ? ['20 a caso da controllare a mano (fino al 27/12):', ...r.campioneExtra.map((x) => `- ${x.azienda}: ${x.titolo} (${x.cifra}) ${x.url}${x.dove ? `\n  “${x.dove}”` : ''}`)] : []),
    '',
    `### Aziende che calano di colpo (${r.cali.length})`,
    ...r.cali.map((c) => `- ${c.azienda}: da ${c.ieri} a ${c.oggi}`),
    '',
    `### Fonti bloccate stanotte (${r.fonti.bloccate.length}): passate da sole a "bloccata" nel registro`,
    ...r.fonti.bloccate.map((f) => `- ${f.nome}: ${f.motivo}`),
    ...(r.fonti.robotsVieta.length ? ['', `### robots.txt vieta un percorso letto (${r.fonti.robotsVieta.length})`, ...r.fonti.robotsVieta.map((f) => `- ${f.nome}: ${f.percorso}`)] : []),
    '',
    `### Elenchi tagliati o sospetti (${r.fonti.tagliate.length})`,
    ...r.fonti.tagliate.map((f) => `- ${f.certo ? '⚠️ ' : ''}${f.nome}: ${f.motivo}`),
    '',
    `### Fonti crollate rispetto a ieri (${r.fonti.crollate.length})`,
    ...r.fonti.crollate.map((f) => `- ${f.nome}: da ${f.ieri} a ${f.oggi}${f.errore ? ` (${f.errore})` : ''}`),
    '',
    `### Da dove vengono gli annunci`,
    ...(r.quote ? Object.entries(r.quote).map(([k, v]) => `- ${k}: ${v} (${Math.round((v / Math.max(1, r.totale)) * 1000) / 10}%)`) : ['- non calcolato']),
    '',
    '### Agenzie per settore (tetto: 25% dentro ogni settore)',
    '| Settore | Aziende | Agenzie | Quota agenzie | Agenzie lette prima del tetto |',
    '|---|---|---|---|---|',
    ...r.agenziePerSettore.map((x) => `| ${x.settore} | ${x.aziende} | ${x.agenzie} | ${x.quota}%${x.quota > 30 ? ' ⚠️' : ''} | ${x.agenzieLette ?? '—'} |`),
    ...(r.settoriQuasiTuttiAgenzie.length ? ['', `⚠️ Settori sopra il 30% di agenzie: ${r.settoriQuasiTuttiAgenzie.join(', ')}`] : []),
    '',
    `### robots.txt cambiati da ieri (${r.robotsCambiati.length})`,
    ...r.robotsCambiati.map((h) => `- ${h}`),
  ].join('\n');
  console.log(`\nControlli: ${r.sospetti.length} cifre da guardare, ${r.cali.length} aziende in calo forte, ${r.fonti.bloccate.length} fonti bloccate, ${r.fonti.crollate.length} fonti crollate, ${r.robotsCambiati.length} robots.txt cambiati.`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, testo + '\n');
  return r;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dati = JSON.parse(readFileSync(join(root, 'data/jobs.json'), 'utf8'));
  const r = scriviControlli(dati.annunci, []);
  console.log(JSON.stringify(r.sospetti.reduce((m, s) => ((m[s.motivo] = (m[s.motivo] || 0) + 1), m), {})));
  for (const s of r.sospetti.slice(0, 40)) console.log(' ', s.motivo, '|', s.azienda, '|', s.titolo.slice(0, 50), '|', s.cifra);
}
