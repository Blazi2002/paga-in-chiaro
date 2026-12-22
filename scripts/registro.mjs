// Registro delle fonti: data/registro_fonti.yaml, una voce per azienda o fonte.
// Il giro notturno legge solo le fonti con stato "collegata" e robots_ok: true.
// YAML semplice (elenco di voci con valori semplici), letto e scritto senza librerie.
import { readFileSync, writeFileSync, existsSync, renameSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const FILE_REGISTRO = process.env.REGISTRO_FILE ? resolve(process.env.REGISTRO_FILE) : join(root, 'data/registro_fonti.yaml');
// Registro delle decisioni manuali (solo aggiunte, mai riscritto da processi automatici): seconda difesa se il registro
// venisse sostituito da una versione vecchia.
export const FILE_DECISIONI = process.env.DECISIONI_FILE ? resolve(process.env.DECISIONI_FILE) : join(root, 'data/decisioni_manuali.json');
export const CAMPI = ['azienda', 'gruppo', 'settore', 'sito_carriere', 'ats', 'endpoint', 'robots_ok', 'robots_controllato_il', 'tos_url', 'tos_esito', 'tos_estratto', 'stato', 'decisione_manuale', 'solo_fatti', 'condizioni', 'annunci_italia', 'tasso_ral', 'verifica_manuale', 'note'];
// condizioni: esito della lettura delle condizioni d'uso. limiti = c'è una clausola che limita uso, copia, lettura automatica o link
// (annunci "a rischio" nel report della sera); nessun_limite = lette, nessun divieto; non_trovate = non trovate o non leggibili
export const CONDIZIONI = ['limiti', 'nessun_limite', 'non_trovate'];
export const STATI = ['collegata', 'in_attesa', 'bloccata', 'vietata_tos', 'portale_non_trovato', 'da_fare', 'esclusa'];

function valore(v) {
  if (v === null || v === undefined) return '""';
  if (typeof v === 'boolean' || typeof v === 'number') return String(v);
  return JSON.stringify(String(v));
}
export function yaml(voci) {
  const righe = ['# Registro delle fonti di Paga in chiaro. Il giro notturno legge solo stato: collegata con robots_ok: true.', '# Stati: ' + STATI.join(' | '), ''];
  for (const v of voci) {
    const chiavi = [...CAMPI.filter((k) => k in v), ...Object.keys(v).filter((k) => !CAMPI.includes(k))];
    chiavi.forEach((k, i) => righe.push(`${i === 0 ? '- ' : '  '}${k}: ${valore(v[k])}`));
  }
  return righe.join('\n') + '\n';
}
function leggiValore(t) {
  const s = t.trim();
  if (s.startsWith('"')) return JSON.parse(s);
  if (s === 'true' || s === 'false') return s === 'true';
  if (s === 'null' || s === '~' || s === '') return null;
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  return s;
}
export function daYaml(testo) {
  const voci = [];
  let cur = null;
  for (const riga of String(testo).split('\n')) {
    if (!riga.trim() || riga.trim().startsWith('#')) continue;
    const m = riga.match(/^(-\s|\s\s)([A-Za-z_]+):\s?(.*)$/);
    if (!m) continue;
    if (m[1] === '- ') { cur = {}; voci.push(cur); }
    if (cur) cur[m[2]] = leggiValore(m[3]);
  }
  return voci;
}
export const caricaRegistro = (file = FILE_REGISTRO) => (existsSync(file) ? daYaml(readFileSync(file, 'utf8')) : []);
const chiave = (n) => String(n || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');
export const voceRegistro = (voci, nome) => voci.find((v) => chiave(v.azienda) === chiave(nome)) || null;

// --- Protezione delle decisioni ---------------------------------------------------------------
// decisione_manuale: "AAAA-MM-GG | spenta | motivo" (oppure "accesa" o "esclusa"), scritta solo da scripts/decisione.mjs.
// Una fonte "spenta" (vietata_tos, bloccata, o spenta a mano) non cambia stato per nessun processo automatico.
export const STATI_PROTETTI = ['vietata_tos', 'bloccata'];
export function decisione(v) {
  const m = String(v?.decisione_manuale || '').match(/^(\d{4}-\d{2}-\d{2})\s*\|\s*(spenta|accesa|esclusa)\s*\|\s*(.*)$/i);
  return m ? { data: m[1], azione: m[2].toLowerCase(), motivo: m[3].trim() } : null;
}
export const caricaDecisioni = (file = FILE_DECISIONI) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).decisioni || [] : []);
export function ultimaDecisione(decisioni, nome) {
  return decisioni.filter((d) => chiave(d.azienda) === chiave(nome)).sort((a, b) => String(a.data).localeCompare(String(b.data))).pop() || null;
}
// La fonte non deve essere letta: stato protetto, oppure ultima decisione manuale di spegnimento (nel registro o nel registro delle decisioni)
export function spenta(v, decisioni = []) {
  if (!v) return false;
  if (STATI_PROTETTI.includes(v.stato)) return true;
  const d = decisione(v);
  const u = ultimaDecisione(decisioni, v.azienda);
  const ultima = [d, u].filter(Boolean).sort((a, b) => String(a.data).localeCompare(String(b.data))).pop();
  return Boolean(ultima && ultima.azione !== 'accesa');
}
// Il giro notturno legge una fonte solo se ammessa qui
export function fonteAmmessa(registro, nome, decisioni = []) {
  const v = voceRegistro(registro, nome);
  if (!v) {
    const u = ultimaDecisione(decisioni, nome);
    return u && u.azione !== 'accesa' ? { ok: false, motivo: 'spenta a mano' } : { ok: true, nuova: true };
  }
  if (spenta(v, decisioni)) return { ok: false, v, motivo: v.stato };
  return { ok: v.stato === 'collegata' && v.robots_ok !== false, v };
}
// Regola definitiva del 22/12: ogni fonte mostra sempre e solo dati di fatto e il link, nessuna frase dell'annuncio.
// Vale anche per le fonti nuove o non ancora nel registro (il campo solo_fatti resta come traccia delle decisioni).
export const soloFatti = () => true;
export function soloFattiAnnuncio(annuncio) {
  const { dove, ...resto } = annuncio;
  return { ...resto, dove: null, soloFatti: true };
}

// Contraddizioni nel registro: una fonte spenta a mano che risulta accesa
export function violazioni(registro, decisioni = []) {
  const out = [];
  for (const v of registro) {
    const d = decisione(v);
    if (v.stato === 'collegata' && d && d.azione !== 'accesa') out.push({ azienda: v.azienda, motivo: `accesa, ma decisione manuale: ${v.decisione_manuale}` });
  }
  for (const d of decisioni) {
    const u = ultimaDecisione(decisioni, d.azienda);
    if (u !== d || u.azione === 'accesa') continue;
    const v = voceRegistro(registro, d.azienda);
    if (v && v.stato === 'collegata') out.push({ azienda: v.azienda, motivo: `accesa, ma nel registro delle decisioni è "${u.azione}" dal ${u.data}: ${u.motivo}` });
  }
  return out;
}

// Modifiche respinte nell'ultimo salvataggio (per i log e il riepilogo)
export const RESPINTE = [];
// Salva il registro. Le voci spente restano come sono, qualunque cosa contenga "voci",
// salvo le aziende indicate esplicitamente in "manuale" (solo scripts/decisione.mjs lo usa).
export function salvaRegistro(voci, { manuale = [], file = FILE_REGISTRO, fileDecisioni = FILE_DECISIONI } = {}) {
  const prima = caricaRegistro(file);
  const decisioni = caricaDecisioni(fileDecisioni);
  const aMano = new Set(manuale.map(chiave));
  const nomi = new Set([...prima.map((v) => v.azienda), ...decisioni.map((d) => d.azienda)]);
  for (const nome of nomi) {
    if (aMano.has(chiave(nome))) continue;
    const p = voceRegistro(prima, nome);
    const u = ultimaDecisione(decisioni, nome);
    const protettaPrima = p && spenta(p, decisioni);
    const daLog = u && u.azione !== 'accesa' && !(decisione(p) && String(decisione(p).data) > String(u.data));
    if (!protettaPrima && !daLog) continue;
    let n = voceRegistro(voci, nome);
    if (!n) {
      if (!p) continue;
      voci.push({ ...p });
      RESPINTE.push({ azienda: nome, motivo: 'voce protetta cancellata: ripristinata' });
      continue;
    }
    // stato e decisione: quelli della decisione manuale più recente, altrimenti quelli di prima
    const stato = daLog ? (u.stato || (p && STATI_PROTETTI.includes(p.stato) ? p.stato : 'esclusa')) : p.stato;
    const dec = daLog ? `${u.data} | ${u.azione} | ${u.motivo}` : p.decisione_manuale;
    if (n.stato !== stato || (dec && n.decisione_manuale !== dec)) {
      RESPINTE.push({ azienda: nome, motivo: `tentativo di cambiare "${stato}" in "${n.stato}": respinto` });
      n.stato = stato;
      if (dec) n.decisione_manuale = dec;
      if (p) for (const k of ['tos_url', 'tos_esito', 'tos_estratto']) if (p[k]) n[k] = p[k];
    }
  }
  if (RESPINTE.length) console.warn(`Registro: ${RESPINTE.length} modifiche automatiche a fonti protette respinte: ${RESPINTE.slice(0, 10).map((r) => `${r.azienda} (${r.motivo})`).join('; ')}`);
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, yaml(voci));
  renameSync(tmp, file);
}
