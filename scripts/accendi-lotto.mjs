// Applica le decisioni prese a mano su un lotto di aziende (letto da un file JSON):
//   accese: voce del registro in "collegata" + riga in sources/aziende.json
//   spente: passano da scripts/decisione.mjs (stato protetto, registro delle decisioni)
//   scartate: voce del registro in "esclusa" con il motivo (falso abbinamento, annunci esteri, freelance)
// Uso: node scripts/accendi-lotto.mjs sources/lotti/<file>.json
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { delGruppoEscluso } from '../src/gruppo-escluso.js';
import { caricaRegistro, salvaRegistro, voceRegistro } from './registro.mjs';

const lotto = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const oggi = lotto.data || new Date().toISOString().slice(0, 10);
const trova = (reg, x) => reg.find((v) => v.endpoint === x.slug && v.ats === x.ats) || voceRegistro(reg, x.slug);

// 1. spente: una decisione manuale ciascuna, prima di tutto il resto
for (const x of lotto.spente || []) {
  const reg = caricaRegistro();
  const v = trova(reg, x);
  if (!v) { console.error(`?? ${x.slug}: voce non trovata`); continue; }
  v.tos_url = x.tos_url; v.tos_esito = 'vietata'; v.tos_estratto = x.estratto;
  salvaRegistro(reg, { manuale: [v.azienda] });
  execFileSync('node', ['scripts/decisione.mjs', v.azienda, 'spenta', 'vietata_tos', x.motivo], { stdio: 'inherit', env: { ...process.env, DATA_DECISIONE: oggi } });
}

const reg = caricaRegistro();
const aziende = JSON.parse(readFileSync('sources/aziende.json', 'utf8'));
const lista = aziende.aziende || aziende.fonti || aziende;
const giaInLista = (x) => lista.some((a) => a.ats === x.ats && (x.slug ? a.slug === x.slug : a.nome === x.nome));

// 2. accese
for (const x of lotto.accese || []) {
  // gruppo escluso per conflitto di interessi: non si collega mai, nemmeno per sbaglio
  if (delGruppoEscluso(x.nome, x.slug, x.identita, JSON.stringify(x.config || {}))) { console.error('!! azienda esclusa: non si collega'); continue; }
  let v = trova(reg, x);
  if (!v && x.nuova) { v = { azienda: x.nome, ats: x.ats, endpoint: x.endpoint || x.slug }; reg.push(v); }
  if (!v) { console.error(`?? ${x.slug}: voce non trovata`); continue; }
  if (v.decisione_manuale && /\|\s*spenta\s*\|/.test(v.decisione_manuale)) { console.error(`!! ${x.slug}: spenta a mano, non la tocco`); continue; }
  v.azienda = x.nome;
  Object.assign(v, {
    robots_ok: true, robots_controllato_il: oggi,
    tos_url: x.tos_url, tos_esito: 'consentito', tos_estratto: x.estratto,
    stato: 'collegata', annunci_italia: x.annunci, tasso_ral: '',
    verifica_manuale: `${oggi}, ${x.verifica}`,
    note: `Accesa il ${oggi} (Common Crawl, condizioni d'uso lette a mano dai file di scarica-tos). Identità: ${x.identita}`,
  });
  if (x.soloFatti) { v.solo_fatti = true; v.decisione_manuale = `${oggi} | accesa | ${x.motivoSoloFatti}`; }
  if (!giaInLista(x)) lista.push({ nome: x.nome, ats: x.ats, slug: x.slug, ...(x.eu ? { eu: true } : {}), ...(x.agenzia ? { agenzia: true } : {}) });
  console.log(`accesa: ${x.nome} (${x.ats}/${x.slug})${x.soloFatti ? ' solo_fatti' : ''}${x.agenzia ? ' agenzia' : ''}`);
}

// 3. scartate
for (const x of lotto.scartate || []) {
  const v = trova(reg, x);
  if (!v || v.stato === 'collegata') continue;
  v.stato = 'esclusa';
  v.note = `Scartata il ${oggi}: ${x.motivo}`;
  console.log(`scartata: ${x.slug}: ${x.motivo}`);
}

writeFileSync('sources/aziende.json', JSON.stringify(aziende, null, 2) + '\n');
salvaRegistro(reg, { manuale: [...(lotto.accese || []).map((x) => x.nome)] });
