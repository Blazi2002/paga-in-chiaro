// Controllo del registro prima del giro notturno: nessuna fonte spenta (condizioni d'uso, blocco,
// decisione manuale) può risultare accesa. Se ne trova, scrive l'avviso in cima al riepilogo ed esce con errore:
// il giro non parte e restano online i dati di ieri.
import { appendFileSync } from 'node:fs';
import { caricaRegistro, caricaDecisioni, violazioni } from './registro.mjs';

const problemi = violazioni(caricaRegistro(), caricaDecisioni());
if (problemi.length) {
  const avviso = ['## ⚠️ GIRO FERMATO: fonti spente risultano accese nel registro', '', 'Restano online i dati di ieri. Da correggere con scripts/decisione.mjs:', '', ...problemi.map((p) => `- **${p.azienda}**: ${p.motivo}`), ''].join('\n');
  console.error(avviso);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, avviso + '\n');
  process.exit(1);
}
console.log('Registro: nessuna fonte spenta risulta accesa.');
