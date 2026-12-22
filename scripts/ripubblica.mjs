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
import { applicaTetto, applicaTettoConTotale } from './tetto.mjs';
import { caricaRegistro, caricaDecisioni, fonteAmmessa } from './registro.mjs';
import { scegliLuogo, trovaLuogo, senzaNomiComposti, luogoDichiarato } from '../src/geo.js';
import { trovaModalita, tempoParziale, SEDE_FISICA, RIFERITA_TEMPO_PIENO } from '../src/extract.js';
import { scaduto } from '../src/scadenze.js';
import { esclusoDa } from '../src/esclusioni.js';
import { caricaPagine } from './verifica/pagine.mjs';

const prova = process.argv.includes('--prova');
const oggi = new Date().toISOString().slice(0, 10);
// testi delle pagine già salvate dalle verifiche (nessuna richiesta nuova alle fonti)
const PAGINE = caricaPagine();
const SEDI = new Map([...JSON.parse(readFileSync('sources/aziende.json', 'utf8')).aziende, ...JSON.parse(readFileSync('sources/agenzie.json', 'utf8')).agenzie].filter((x) => x.sede).map((x) => [x.nome, x.sede]));
const dati = JSON.parse(readFileSync('data/jobs.json', 'utf8'));
const tolti = [];
const cambiati = { settore: 0, titolo: 0, cifra: 0, luogo: 0, modalita: 0, partTime: 0, tempoPieno: 0 };
const settoriCambiati = {};
const annunci = [];
const registro = caricaRegistro();
const decisioni = caricaDecisioni();
const nomeFonte = (a) => (a.fonte === 'agenzia' ? a.azienda : a.tramite && a.tramite !== a.azienda ? a.tramite : a.azienda);
const ESCLUSIONI = JSON.parse(readFileSync('sources/esclusioni.json', 'utf8')).esclusioni;
for (const a of dati.annunci) {
  // esclusioni su richiesta: sempre, prima di tutto
  if (esclusoDa(a, ESCLUSIONI)) { tolti.push({ motivo: 'escluso su richiesta', a }); continue; }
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
  // verifica di Christian del 20/12: scadenze, bonus trimestrali, luoghi, modalità, part-time
  const pagina = PAGINE.get(a.id) || '';
  const sc = scaduto({ titolo: a.titolo, testo: `${pagina}\n${a.dove || ''}`, pubblicato: a.pubblicato || a.vistoDal, oggi });
  if (sc) { tolti.push({ motivo: `scaduto (${sc})`, a }); continue; }
  if (a.ral?.dichiarata?.startsWith('testo') && a.dove && /trimestr|semestr|quarter/i.test(a.dove) && !analizza(a.dove).cifra) { tolti.push({ motivo: 'la cifra è un bonus di periodo, non lo stipendio', a }); continue; }
  {
    // senza il testo completo il comune trovato la notte (spesso dal testo) si tiene, salvo che contraddica il campo luogo
    // della fonte (es. "Friuli-Venezia Giulia, UD" pubblicato come Venezia) o che il campo stesso dia un comune
    const nuovo = scegliLuogo({ luogo: a.luogo, testo: pagina, titolo: a.titolo, url: a.url, sede: SEDI.get(a.azienda) });
    const campo = trovaLuogo(a.luogo || '');
    // più sedi nel campo ("Lazio | Lombardia", "Marghera | Vicenza"): se il comune o la regione di prima ci sono, non c'è contraddizione
    const nl = (x) => senzaNomiComposti(String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`´]/g, "'").replace(/\s+/g, ' ')).replace(/-/g, ' ');
    const giaNelCampo = (a.citta && nl(a.luogo).includes(nl(a.citta.split('/')[0]))) || (a.regione && nl(a.luogo).includes(nl(a.regione)) && (!campo?.sigla || !a.provincia || campo.sigla === a.provincia));
    const contraddice = campo && a.regione && !giaNelCampo && (campo.regione !== a.regione || (campo.sigla && a.provincia && campo.sigla !== a.provincia));
    const dichiarato = pagina ? luogoDichiarato(pagina) : null;
    const p = !nuovo ? null : dichiarato?.comune || (dichiarato?.sigla && !dichiarato.comune && a.citta && dichiarato.sigla === a.provincia) ? nuovo : !a.citta ? (nuovo.comune || !a.regione || contraddice ? nuovo : null) : (campo?.comune && !giaNelCampo) || contraddice ? nuovo : null;
    if (p && ((p.comune ?? null) !== (a.citta ?? null) || (p.sigla ?? null) !== (a.provincia ?? null) || (p.regione ?? null) !== (a.regione ?? null))) {
      a.citta = p.comune ?? null; a.provincia = p.sigla ?? null; a.regione = p.regione ?? null; cambiati.luogo++;
    }
  }
  if (a.dove && RIFERITA_TEMPO_PIENO.test(a.dove) && !a.ral.tempoPieno) { a.ral = { ...a.ral, tempoPieno: true }; cambiati.tempoPieno++; }
  if (pagina) {
    const pt = tempoParziale(a.titolo, pagina.replace(/offerte di lavoro - part time - smart working - senza diploma/gi, ' '));
    if (pt !== Boolean(a.partTime)) { a.partTime = pt; cambiati.partTime++; }
  } else if (/part[\s-]?time/i.test(a.titolo) && !/full[\s-]?time/i.test(a.titolo) && !a.partTime) { a.partTime = true; cambiati.partTime++; }
  const s = trovaSettore(a.titolo);
  if (s !== ALTRO && s !== a.area) { const k = `${a.area} → ${s}`; settoriCambiati[k] = (settoriCambiati[k] || 0) + 1; a.area = s; cambiati.settore++; }
  // "Da remoto" solo se il testo lo dice come modalità, e mai per un ruolo con sede fisica senza "full remote"
  if (a.modalita === 'Da remoto') {
    // menu dei siti delle agenzie ("part time - smart working - senza diploma") tolti: non parlano di questo annuncio
    const pulita = pagina.replace(/offerte di lavoro - part time - smart working - senza diploma/gi, ' ');
    const m = pagina ? trovaModalita(`${a.titolo}\n${pulita}`, { remotoNelLuogo: /\bremote\b|\bremoto\b/i.test(a.luogo || '') }, { sedeFisica: SEDE_FISICA.has(a.area) }) : SEDE_FISICA.has(a.area) ? 'In sede' : a.modalita;
    if (m !== a.modalita) { a.modalita = m; cambiati.modalita++; }
  }
  annunci.push({ ...a, dove: null, soloFatti: true }); // solo fatti e link per ogni fonte (regola del 22/12)
}
// il tetto alle agenzie si riapplica dopo aver cambiato i settori: ogni settore resta entro il 15% / 25% (20/12)
const regole = JSON.parse(readFileSync('sources/regole.json', 'utf8'));
const QUAL = new Set(regole.settoriQualificati || []);
const primaTetto = annunci.length;
const quotaDi = (s) => (QUAL.has(s) ? regole.quotaQualificati : regole.quotaAgenzie);
const tetto = regole.quotaAgenzieTotale != null ? applicaTettoConTotale(annunci, quotaDi, regole.quotaAgenzieTotale, QUAL) : applicaTetto(annunci, quotaDi, regole.tettoPer || 'settore');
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
