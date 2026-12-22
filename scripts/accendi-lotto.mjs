// Applica le decisioni prese a mano su un lotto di aziende (letto da un file JSON):
//   accese: voce del registro in "collegata" + riga in sources/aziende.json
//   spente: passano da scripts/decisione.mjs (stato protetto, registro delle decisioni)
//   scartate: voce del registro in "esclusa" con il motivo (falso abbinamento, annunci esteri, freelance)
// Uso: node scripts/accendi-lotto.mjs sources/lotti/<file>.json
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { delGruppoEscluso } from '../src/gruppo-escluso.js';
import { caricaRegistro, salvaRegistro, voceRegistro, caricaDecisioni, fonteAmmessa } from './registro.mjs';

const lotto = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const oggi = lotto.data || new Date().toISOString().slice(0, 10);
const trova = (reg, x) => (x.slug && reg.find((v) => v.endpoint === x.slug && v.ats === x.ats)) || voceRegistro(reg, x.nome) || voceRegistro(reg, x.slug);

// 1. spente: una decisione manuale ciascuna, prima di tutto il resto
for (const x of lotto.spente || []) {
  const reg = caricaRegistro();
  let v = x.slug ? trova(reg, x) : voceRegistro(reg, x.nome);
  if (!v && x.nuova) { v = { azienda: x.nome, ats: x.ats || '', endpoint: '' }; reg.push(v); }
  if (!v) { console.error(`?? ${x.slug || x.nome}: voce non trovata`); continue; }
  if (/\|\s*spenta\s*\|/.test(v.decisione_manuale || '')) { console.log(`già spenta: ${v.azienda}`); continue; }
  v.tos_url = x.tos_url; v.tos_esito = 'vietata'; v.tos_estratto = x.estratto;
  salvaRegistro(reg, { manuale: [v.azienda] });
  execFileSync('node', ['scripts/decisione.mjs', v.azienda, 'spenta', x.stato || 'vietata_tos', x.motivo], { stdio: 'inherit', env: { ...process.env, DATA_DECISIONE: oggi } });
}

// 1b. riaccese: fonti spente a mano che rientrano per una nuova regola di Christian. Serve la decisione scritta (x.motivo)
// e passano da scripts/decisione.mjs come ogni altra fonte protetta; il cancello di qualità sta in x.verifica.
for (const x of lotto.riaccese || []) {
  if (delGruppoEscluso(x.nome, x.slug, JSON.stringify(x.config || {}))) { console.error('!! azienda esclusa: non si collega'); continue; }
  if (!x.motivo || !x.verifica || !x.tos_url) { console.error(`!! ${x.nome}: mancano motivo, verifica o condizioni`); continue; }
  const r = caricaRegistro();
  const v = voceRegistro(r, x.nome);
  if (!v) { console.error(`?? ${x.nome}: voce non trovata`); continue; }
  if (v.stato === 'collegata') { console.log(`già collegata: ${v.azienda}`); continue; }
  Object.assign(v, { robots_ok: true, robots_controllato_il: oggi, tos_url: x.tos_url, tos_esito: 'silente', condizioni: x.condizioni || 'limiti', solo_fatti: true, annunci_italia: x.annunci, verifica_manuale: `${oggi}, ${x.verifica}`, note: x.note || '', ...(x.ats ? { ats: x.ats } : {}), ...(x.endpoint ? { endpoint: x.endpoint } : {}), ...(x.estratto ? { tos_estratto: x.estratto } : {}) });
  salvaRegistro(r, { manuale: [v.azienda] });
  execFileSync('node', ['scripts/decisione.mjs', v.azienda, 'accesa', 'collegata', x.motivo], { stdio: 'inherit', env: { ...process.env, DATA_DECISIONE: oggi } });
  // nome da mostrare sul sito ("tsgitalia" → "TSG Italia"): solo maiuscole e spazi, la voce del registro resta la stessa
  if (x.mostra) {
    const uguale = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, '');
    if (uguale(x.mostra) !== uguale(v.azienda)) { console.error(`!! ${x.nome}: "${x.mostra}" è un altro nome`); process.exit(1); }
    const r2 = caricaRegistro(); voceRegistro(r2, v.azienda).azienda = x.mostra; salvaRegistro(r2, { manuale: [x.mostra] }); v.azienda = x.mostra;
  }
  const [file, campo] = x.dove === 'agenzie' ? ['sources/agenzie.json', 'agenzie'] : ['sources/aziende.json', 'aziende'];
  const f = JSON.parse(readFileSync(file, 'utf8'));
  if (!f[campo].some((a) => a.nome === v.azienda)) { f[campo].push({ nome: v.azienda, ...x.config }); writeFileSync(file, JSON.stringify(f, null, 2) + '\n'); }
}

const reg = caricaRegistro();
const aziende = JSON.parse(readFileSync('sources/aziende.json', 'utf8'));
const lista = aziende.aziende || aziende.fonti || aziende;
const giaInLista = (x) => lista.some((a) => a.ats === x.ats && (x.slug ? a.slug === x.slug : a.nome === x.nome));

// 2. accese
for (const x of lotto.accese || []) {
  // gruppo escluso per conflitto di interessi: non si collega mai, nemmeno per sbaglio
  if (delGruppoEscluso(x.nome, x.slug, x.identita, JSON.stringify(x.config || {}))) { console.error('!! azienda esclusa: non si collega'); continue; }
  // la stessa azienda può stare nel registro sotto un'altra voce già spenta (Rocco Forte Hotels, 22/12): vale la decisione
  const altra = reg.find((r) => r.azienda.toLowerCase() === x.nome.toLowerCase() && /\|\s*spenta\s*\|/.test(r.decisione_manuale || ''));
  if (altra || fonteAmmessa(reg, x.nome, caricaDecisioni()).motivo === 'spenta a mano') { console.error(`!! ${x.nome}: già spenta (${altra?.decisione_manuale || 'decisione manuale'}), non la tocco`); continue; }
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
    note: x.note || `Accesa il ${oggi} (Common Crawl, condizioni d'uso lette a mano dai file di scarica-tos). Identità: ${x.identita}`,
    ...(x.ats ? { ats: x.ats } : {}), ...(x.endpoint ? { endpoint: x.endpoint } : {}), ...(x.tos_esito ? { tos_esito: x.tos_esito } : {}), ...(x.sito ? { sito_carriere: x.sito } : {}), ...(x.settore ? { settore: x.settore } : {}), ...(x.condizioni ? { condizioni: x.condizioni } : {}),
    ...(x.nuova ? { tipo_fonte: 'azienda', categoria: 'Grandi aziende (richiesta del 21/12)' } : {}),
  });
  if (x.soloFatti) { v.solo_fatti = true; v.decisione_manuale = `${oggi} | accesa | ${x.motivoSoloFatti}`; }
  if (x.dove === 'agenzie') {
    // siti letti con il lettore di elenchi/sitemap: stanno in sources/agenzie.json
    const f = JSON.parse(readFileSync('sources/agenzie.json', 'utf8'));
    if (!f.agenzie.some((a) => a.nome === x.nome)) { f.agenzie.push({ nome: x.nome, ...x.config }); writeFileSync('sources/agenzie.json', JSON.stringify(f, null, 2) + '\n'); }
  } else if (!giaInLista(x)) lista.push({ nome: x.nome, ats: x.ats, ...(x.slug ? { slug: x.slug } : {}), ...(x.config || {}), ...(x.eu ? { eu: true } : {}), ...(x.agenzia ? { agenzia: true } : {}) });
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
