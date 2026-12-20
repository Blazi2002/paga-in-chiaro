// Ripubblica il sito dai dati già raccolti oggi (data/jobs.json), senza nessuna richiesta alle fonti,
// riapplicando le regole corrette su luoghi, settori, cifre e titoli. Serve quando una correzione importante
// (es. annunci esteri pubblicati come italiani) non può aspettare il giro della notte.
// Limiti: il testo completo degli annunci non è salvato, quindi
// - il settore cambia solo se il titolo basta a deciderlo (come fa il giro, che guarda prima il titolo);
// - le cifre si ricontrollano sulla frase salvata ("dove"): OTE e decimali orari;
// - tetto agenzie, nomi delle fonti e agenzie nuove restano al giro della notte.
// Uso: node scripts/ripubblica.mjs [--prova]
import { readFileSync, writeFileSync } from 'node:fs';
import { inItalia } from '../src/extract.js';
import { titoloEstero } from '../src/normalizza.js';
import { trovaSettore, ALTRO } from '../src/settori.js';
import { analizza } from '../src/analyzer.js';
import { titoloDaSegnaposto } from '../src/normalizza.js';
import { scriviDatiSito } from './dati-sito.mjs';
import { applicaTetto } from './tetto.mjs';
import { caricaRegistro, caricaDecisioni, fonteAmmessa } from './registro.mjs';

const prova = process.argv.includes('--prova');
const dati = JSON.parse(readFileSync('data/jobs.json', 'utf8'));
const tolti = [];
const cambiati = { settore: 0, titolo: 0, cifra: 0 };
const settoriCambiati = {};
const annunci = [];
const registro = caricaRegistro();
const decisioni = caricaDecisioni();
const nomeFonte = (a) => (a.fonte === 'agenzia' ? a.azienda : a.tramite && a.tramite !== a.azienda ? a.tramite : a.azienda);
for (const a of dati.annunci) {
  // fonti spente a mano dopo la raccolta di oggi: i loro annunci escono subito
  if (!fonteAmmessa(registro, nomeFonte(a), decisioni).ok && !fonteAmmessa(registro, a.azienda, decisioni).ok) { tolti.push({ motivo: 'fonte spenta', a }); continue; }
  if ((a.modalita !== 'Da remoto' && !inItalia(a.luogo || '')) || titoloEstero(a.titolo)) { tolti.push({ motivo: 'fuori Italia', a }); continue; }
  {
    const t = titoloDaSegnaposto(a.titolo, a.url);
    if (t !== a.titolo) { a.titolo = t; cambiati.titolo++; }
  }
  if (a.dove && /\bote\b|on[- ]target/i.test(a.dove) && !analizza(a.dove).cifra) { tolti.push({ motivo: 'cifra OTE, non RAL', a }); continue; }
  if (a.ral?.periodo === 'ora' && Number.isInteger(a.ral.da) && a.dove) {
    const c = analizza(a.dove).cifra;
    if (c && c.periodo === 'ora' && Math.trunc(c.da) === a.ral.da && c.da !== a.ral.da) {
      const f = c.da / a.ral.da;
      a.ral = { ...a.ral, da: c.da, a: c.a };
      a.ralAnnua = { da: Math.round(a.ralAnnua.da * f), a: Math.round(a.ralAnnua.a * (c.a / (a.ral.a || c.a))) };
      cambiati.cifra++;
    }
  }
  const s = trovaSettore(a.titolo);
  if (s !== ALTRO && s !== a.area) { const k = `${a.area} → ${s}`; settoriCambiati[k] = (settoriCambiati[k] || 0) + 1; a.area = s; cambiati.settore++; }
  annunci.push(a);
}
// il tetto alle agenzie si riapplica dopo aver cambiato i settori: ogni settore resta entro il 15% / 25% (20/12)
const regole = JSON.parse(readFileSync('sources/regole.json', 'utf8'));
const QUAL = new Set(regole.settoriQualificati || []);
const primaTetto = annunci.length;
const tetto = applicaTetto(annunci, (s) => (QUAL.has(s) ? regole.quotaQualificati : regole.quotaAgenzie), regole.tettoPer || 'settore');
if (annunci.length < primaTetto) console.log(`tetto agenzie riapplicato: tolti ${primaTetto - annunci.length} annunci di agenzia (pubblicati ${tetto.agenziePubblicate})`);
console.log(`annunci: ${dati.annunci.length} → ${annunci.length}; tolti ${tolti.length}`);
for (const t of tolti) console.log(`  tolto (${t.motivo}): ${t.a.azienda} | ${t.a.titolo} | ${String(t.a.luogo).slice(0, 60)}`);
console.log('cambiati:', JSON.stringify(cambiati));
console.log('settori:', JSON.stringify(Object.entries(settoriCambiati).sort((x, y) => y[1] - x[1])));
if (prova) process.exit(0);
const compatto = (o) => JSON.stringify(o, (k, v) => (v === null || v === false ? undefined : v));
writeFileSync('data/jobs.json', `{"aggiornato":${JSON.stringify(dati.aggiornato)},"esempio":false,"totaleSenzaTetto":${dati.totaleSenzaTetto},"ripubblicato":${JSON.stringify(new Date().toISOString())},"annunci":[\n${annunci.map(compatto).join(',\n')}\n]}\n`);
scriviDatiSito({ aggiornato: dati.aggiornato, esempio: false, annunci });
const stats = JSON.parse(readFileSync('data/stats.json', 'utf8'));
stats.conRal = annunci.length;
stats.ripubblicato = { quando: new Date().toISOString(), tolti: tolti.map((t) => ({ motivo: t.motivo, azienda: t.a.azienda, titolo: t.a.titolo, luogo: t.a.luogo })), cambiati, settoriCambiati };
writeFileSync('data/stats.json', JSON.stringify(stats, null, 1) + '\n');
