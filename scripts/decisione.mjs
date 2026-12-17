// L'unico modo per cambiare lo stato di una fonte spenta: una decisione manuale esplicita.
// Uso: node scripts/decisione.mjs "<azienda>" <spenta|accesa|esclusa> <stato> "<motivo>"
//   es. node scripts/decisione.mjs "KPMG" spenta vietata_tos "condizioni d'uso: vietano scraper e bot"
//       node scripts/decisione.mjs "KPMG" accesa collegata "feed ufficiale concesso da KPMG il ..."
// Aggiorna la voce del registro (stato + decisione_manuale) e aggiunge la decisione a data/decisioni_manuali.json.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { caricaRegistro, salvaRegistro, voceRegistro, STATI, FILE_DECISIONI } from './registro.mjs';

const [nome, azione, stato, motivo] = process.argv.slice(2);
if (!nome || !['spenta', 'accesa', 'esclusa'].includes(azione) || !STATI.includes(stato) || !motivo) {
  console.error('uso: node scripts/decisione.mjs "<azienda>" <spenta|accesa|esclusa> <stato> "<motivo>"');
  process.exit(2);
}
if (azione === 'accesa' && stato !== 'collegata') { console.error('una decisione "accesa" vuole lo stato collegata'); process.exit(2); }
if (azione !== 'accesa' && stato === 'collegata') { console.error('una fonte spenta non può essere "collegata"'); process.exit(2); }
const data = process.env.DATA_DECISIONE || new Date().toISOString().slice(0, 10);
const registro = caricaRegistro();
let v = voceRegistro(registro, nome);
if (!v) { v = { azienda: nome }; registro.push(v); }
v.stato = stato;
v.decisione_manuale = `${data} | ${azione} | ${motivo}`;
salvaRegistro(registro, { manuale: [v.azienda] });
const log = existsSync(FILE_DECISIONI) ? JSON.parse(readFileSync(FILE_DECISIONI, 'utf8')) : { nota: 'Decisioni manuali sulle fonti: solo aggiunte. Scritto da scripts/decisione.mjs.', decisioni: [] };
log.decisioni.push({ azienda: v.azienda, data, azione, stato, motivo });
writeFileSync(FILE_DECISIONI, JSON.stringify(log, null, 1) + '\n');
console.log(`${v.azienda}: ${azione} (${stato}) dal ${data}: ${motivo}`);
