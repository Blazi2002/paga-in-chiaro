// Misura dei luoghi sul set di riferimento etichettato a mano alla cieca (decisione di Christian del 21/12).
// Confronta il luogo pubblicato (o ricalcolato con il codice di oggi) con l'etichetta e divide gli errori per tipo.
// Uso: node scripts/verifica/misura-luoghi.mjs [--rif test/dati/luoghi-riferimento.json] [--ricalcola] [--parte sviluppo|prova|tutto] [--errori] [--salva] [--nome X]
//   --ricalcola  rifà la scelta del luogo con il codice di oggi dagli ingressi salvati dal giro
//                (data-cache/luoghi-ingressi.json, cache privata: solo dentro GitHub Actions)
//   --rigido     con --ricalcola: ordine rigido campo → indirizzo → titolo → testo (senza l'eccezione del posto dichiarato)
//   --parte      sviluppo = annunci con n dispari (si guardano gli errori per correggere le regole),
//                prova = n pari (non si guardano: servono a misurare "dopo" alla cieca), tutto = entrambi
//   --errori     elenca gli errori (mai per la parte "prova", per non contaminarla)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { scegliLuogo } from '../../src/geo.js';
import { remotoAperto } from '../../src/normalizza.js';
import { SEDE_FISICA } from '../../src/extract.js';

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const rifFile = arg('--rif') || 'test/dati/luoghi-riferimento.json';
const parte = arg('--parte') || 'tutto';
const ricalcola = process.argv.includes('--ricalcola');
const rigido = process.argv.includes('--rigido'); // ordine rigido campo → indirizzo → titolo → testo, per confronto
const rif = JSON.parse(readFileSync(rifFile, 'utf8'));
const { annunci } = JSON.parse(readFileSync('data/jobs.json', 'utf8'));
const perId = new Map(annunci.map((a) => [a.id, a]));
const ingressi = ricalcola && existsSync('data-cache/luoghi-ingressi.json') ? JSON.parse(readFileSync('data-cache/luoghi-ingressi.json', 'utf8')) : null;
if (ricalcola && !ingressi) { console.log('ingressi dei luoghi non disponibili (data-cache/luoghi-ingressi.json): misuro il pubblicato'); }

const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const primo = (c) => norm(String(c || '').split('/')[0]);

// luogo pubblicato, o ricalcolato dagli ingressi con il codice di oggi (stessa logica di src/normalizza.js)
function luogoDi(a) {
  const ing = ingressi?.[a.id];
  if (!ing) return { citta: a.citta || null, provincia: a.provincia || null, regione: a.regione || null, luogo: a.luogo || '', modalita: a.modalita || '' };
  const posto = scegliLuogo({ luogo: ing.c, testo: ing.d, titolo: a.titolo, url: ing.u, sede: ing.s, rigido });
  const remoto = remotoAperto(String(ing.c || ''), ing.d);
  return {
    citta: posto?.comune ?? null, provincia: posto?.sigla ?? null, regione: posto?.regione ?? null,
    luogo: remoto && !posto?.comune ? 'Italia (remoto)' : ing.c,
    modalita: remoto && !SEDE_FISICA.has(a.area) ? 'Da remoto' : a.modalita,
  };
}

// giudizio: { ok, tipo } — tipi d'errore: vuoto, meno preciso, area presa come comune, comune sbagliato, omonimo,
// sedi multiple, estero, remoto non riconosciuto, remoto inventato
export function giudica(e, p) {
  const remotoPub = p.luogo === 'Italia (remoto)' || (p.modalita === 'Da remoto' && !p.citta);
  const nulla = !p.citta && !p.provincia && !p.regione;
  if (e.tipo === 'estero') return { ok: false, tipo: 'estero' };
  if (e.tipo === 'remoto') return remotoPub || p.modalita === 'Da remoto' ? { ok: true } : { ok: false, tipo: 'remoto non riconosciuto' };
  if (e.tipo === 'italia') return p.citta ? { ok: false, tipo: 'area presa come comune' } : { ok: true };
  if (remotoPub && nulla) return { ok: false, tipo: 'remoto inventato' };
  if (nulla) return { ok: false, tipo: 'vuoto' };
  const comuni = (e.comuni || []).map(primo);
  if (e.tipo === 'comune' || e.tipo === 'piu-sedi') {
    if (p.citta && comuni.includes(primo(p.citta))) {
      const i = comuni.indexOf(primo(p.citta));
      const sigla = (e.sigle || [])[i] || e.sigla;
      return !sigla || !p.provincia || sigla === p.provincia ? { ok: true } : { ok: false, tipo: 'omonimo' };
    }
    if (!p.citta) {
      const sigle = e.sigle || (e.sigla ? [e.sigla] : []);
      if (p.provincia ? sigle.includes(p.provincia) : (e.regioni || [e.regione]).includes(p.regione)) return { ok: false, tipo: 'meno preciso' };
      return { ok: false, tipo: 'comune sbagliato' };
    }
    return { ok: false, tipo: e.tipo === 'piu-sedi' ? 'sedi multiple' : 'comune sbagliato' };
  }
  if (e.tipo === 'provincia') {
    if (p.citta) return { ok: false, tipo: 'area presa come comune' };
    return p.provincia === e.sigla ? { ok: true } : { ok: false, tipo: p.provincia ? 'comune sbagliato' : 'meno preciso' };
  }
  if (e.tipo === 'regione') {
    if (p.citta) return { ok: false, tipo: 'area presa come comune' };
    if (p.provincia) return { ok: false, tipo: 'area presa come comune' };
    return p.regione === e.regione ? { ok: true } : { ok: false, tipo: 'comune sbagliato' };
  }
  return { ok: false, tipo: 'etichetta sconosciuta' };
}

// con etichette alternative ("anche"): giusto se una qualsiasi va bene; il tipo d'errore è quello dell'etichetta principale
export function giudicaTutto(e, p) {
  const primo = giudica(e, p);
  if (primo.ok) return primo;
  return (e.anche || []).some((x) => giudica(x, p).ok) ? { ok: true } : primo;
}

if (process.argv[1] && process.argv[1].endsWith('misura-luoghi.mjs')) {
  const voci = rif.annunci.filter((e) => parte === 'tutto' || (parte === 'sviluppo' ? e.n % 2 === 1 : e.n % 2 === 0));
  const presenti = voci.filter((e) => perId.has(e.id));
  const esiti = presenti.map((e) => ({ e, a: perId.get(e.id), ...giudicaTutto(e, luogoDi(perId.get(e.id))) }));
  const errori = esiti.filter((x) => !x.ok);
  // peso: quota di ogni settore (strato dell'estrazione) nel pubblicato di oggi
  const pubPerSettore = annunci.reduce((m, a) => ((m[a.area] = (m[a.area] || 0) + 1), m), {});
  const strati = {};
  for (const x of esiti) { const s = x.e.strato || x.a.area; (strati[s] ||= { n: 0, e: 0 }).n++; if (!x.ok) strati[s].e++; }
  const totQ = Object.keys(strati).reduce((t, k) => t + (pubPerSettore[k] || 0), 0) || 1;
  const pesato = Object.entries(strati).reduce((t, [k, x]) => t + ((pubPerSettore[k] || 0) / totQ) * (x.e / x.n), 0);
  const perTipo = errori.reduce((m, x) => ((m[x.tipo] = (m[x.tipo] || 0) + 1), m), {});
  const esito = { parte, ricalcolato: Boolean(ingressi), annunci: esiti.length, errori: errori.length, grezzo: errori.length / Math.max(1, esiti.length), pesato, perTipo };
  console.log(`luoghi (${parte}${ingressi ? ', ricalcolati con il codice di oggi' : ', pubblicati'}): ${errori.length}/${esiti.length} errori, grezzo ${(esito.grezzo * 100).toFixed(1)}%, pesato ${(pesato * 100).toFixed(1)}%`);
  console.log('per tipo:', JSON.stringify(perTipo));
  if (process.argv.includes('--errori')) {
    if (parte === 'sviluppo') for (const x of errori) { const p = luogoDi(x.a); console.log(`  ${x.e.n}. ${x.e.titolo} — ${x.e.azienda}: [${x.tipo}] pubblicato ${p.citta || '-'} ${p.provincia || ''} ${p.regione || ''} ${p.luogo === 'Italia (remoto)' ? '(remoto)' : ''}; giusto ${x.e.tipo} ${(x.e.comuni || []).join('/') || ''} ${x.e.sigla || ''} ${x.e.regione || ''}`); }
    else console.log('  (elenco degli errori solo per la parte "sviluppo": la parte "prova" resta alla cieca)');
  }
  if (process.argv.includes('--salva')) {
    mkdirSync('data/verifica', { recursive: true });
    const f = `data/verifica/misura-luoghi-${new Date().toISOString().slice(0, 10)}-${parte}${arg('--nome') ? `-${arg('--nome')}` : ''}.json`;
    writeFileSync(f, JSON.stringify({ il: new Date().toISOString(), ...esito }, null, 1) + '\n');
    console.log('salvato', f);
  }
}
