// Ultimo controllo prima di pubblicare: gli annunci delle fonti spente non vanno online, nemmeno se il giro della notte si è
// fermato e i dati sono ancora quelli di ieri (successo il 22/12). Chi chiede di uscire deve sparire entro 48 ore comunque.
// Toglie soltanto; non cambia data/jobs.json, solo i file che il sito legge (data/elenco.json, data/dettagli, conteggio).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { caricaRegistro, caricaDecisioni, voceRegistro, spenta } from './registro.mjs';
import { scriviDatiSito } from './dati-sito.mjs';

export function senzaSpente(annunci, registro, decisioni) {
  const memo = new Map();
  const off = (n) => { if (!n) return false; if (!memo.has(n)) memo.set(n, spenta(voceRegistro(registro, n), decisioni)); return memo.get(n); };
  // annunci di agenzia: conta l'agenzia (tramite), non l'azienda cliente nominata
  return annunci.filter((a) => !off(a.tramite || a.azienda));
}

export function togliSpente() {
  if (!existsSync('data/jobs.json')) return 0;
  const dati = JSON.parse(readFileSync('data/jobs.json', 'utf8'));
  const restano = senzaSpente(dati.annunci, caricaRegistro(), caricaDecisioni());
  const tolti = dati.annunci.length - restano.length;
  if (!tolti) return 0;
  scriviDatiSito({ ...dati, annunci: restano });
  if (existsSync('data/stats.json')) {
    const s = JSON.parse(readFileSync('data/stats.json', 'utf8'));
    s.conRal = restano.length;
    writeFileSync('data/stats.json', JSON.stringify(s, null, 1) + '\n');
  }
  return tolti;
}
