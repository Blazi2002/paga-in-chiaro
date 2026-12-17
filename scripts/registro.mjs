// Registro delle fonti: data/registro_fonti.yaml, una voce per azienda o fonte.
// Il giro notturno legge solo le fonti con stato "collegata" e robots_ok: true.
// YAML semplice (elenco di voci con valori semplici), letto e scritto senza librerie.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const FILE_REGISTRO = join(root, 'data/registro_fonti.yaml');
export const CAMPI = ['azienda', 'gruppo', 'settore', 'sito_carriere', 'ats', 'endpoint', 'robots_ok', 'robots_controllato_il', 'tos_url', 'tos_esito', 'tos_estratto', 'stato', 'annunci_italia', 'tasso_ral', 'verifica_manuale', 'note'];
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
export const caricaRegistro = () => (existsSync(FILE_REGISTRO) ? daYaml(readFileSync(FILE_REGISTRO, 'utf8')) : []);
export const salvaRegistro = (voci) => writeFileSync(FILE_REGISTRO, yaml(voci));
const chiave = (n) => String(n || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');
export const voceRegistro = (voci, nome) => voci.find((v) => chiave(v.azienda) === chiave(nome)) || null;
