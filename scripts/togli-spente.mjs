// Ultimo controllo prima di pubblicare: gli annunci delle fonti spente non vanno online, nemmeno se il giro della notte si è
// fermato e i dati sono ancora quelli di ieri (successo il 22/12). Chi chiede di uscire deve sparire entro 48 ore comunque.
// Toglie soltanto; non cambia data/jobs.json, solo i file che il sito legge (data/elenco.json, data/dettagli, conteggio).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { caricaRegistro, caricaDecisioni, voceRegistro, spenta } from './registro.mjs';
import { scriviDatiSito } from './dati-sito.mjs';
import { applicaEsclusioni } from '../src/esclusioni.js';
import { senzaRitirati, caricaRitirati } from './ritirati.mjs';

export function senzaSpente(annunci, registro, decisioni) {
  const memo = new Map();
  const off = (n) => { if (!n) return false; if (!memo.has(n)) memo.set(n, spenta(voceRegistro(registro, n), decisioni)); return memo.get(n); };
  // annunci di agenzia: conta l'agenzia (tramite), non l'azienda cliente nominata
  return annunci.filter((a) => !off(a.tramite || a.azienda));
}

export function togliSpente() {
  if (!existsSync('data/jobs.json')) return 0;
  const dati = JSON.parse(readFileSync('data/jobs.json', 'utf8'));
  // gli annunci che sappiamo sbagliati escono con la prima pubblicazione, senza aspettare il giro (Christian, 24/12)
  const restano = senzaRitirati(senzaSpente(dati.annunci, caricaRegistro(), caricaDecisioni()), caricaRitirati());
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

// Concorsi pubblici: se inPA è spenta nel registro, escono tutti anche senza il giro della notte. Lo stesso per le esclusioni su richiesta.
export function togliConcorsi() {
  const file = 'data/concorsi-sito.json'; if (!existsSync(file)) return 0;
  const dati = JSON.parse(readFileSync(file, 'utf8')); const { fonte } = JSON.parse(readFileSync('sources/pa/concorsi.json', 'utf8'));
  const off = spenta(voceRegistro(caricaRegistro(), fonte), caricaDecisioni());
  const escl = existsSync('sources/esclusioni.json') ? JSON.parse(readFileSync('sources/esclusioni.json', 'utf8')).esclusioni : [];
  const restano = off ? [] : applicaEsclusioni(dati.annunci, escl).tenuti;
  if (restano.length === dati.annunci.length) return 0;
  writeFileSync(file, JSON.stringify({ ...dati, annunci: restano }) + '\n');
  return dati.annunci.length - restano.length;
}
