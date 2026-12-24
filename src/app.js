// Avvio: carica gli annunci, prepara le due sezioni e gestisce la navigazione.
import { initCerca, impostaAziende } from './cerca.js';
import { initQuantoPaga } from './quanto-paga.js';
import { initStipendioNetto } from './stipendio-netto.js';
import { initControlla } from './controlla.js';
import { $ } from './ui.js';
import { decodifica } from './formato.js';
import { preparaConcorsi } from './concorsi.js';

async function caricaDati() {
  if (window.__DATI__) return { dati: decodifica(window.__DATI__), stats: window.__STATS__ };
  const pagine = document.querySelector('meta[name=pagine-aziende]')?.content; // sezione Aziende accesa: link dal nome nelle schede
  const [d, s, c, az] = await Promise.all([
    fetch('data/elenco.json').then((r) => r.json()).then(decodifica),
    fetch('data/stats.json').then((r) => r.json()).catch(() => null),
    // concorsi pubblici: file a parte; se manca, il sito funziona lo stesso
    fetch('data/concorsi-sito.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
    pagine ? fetch(pagine).then((r) => (r.ok ? r.json() : null)).catch(() => null) : null,
  ]);
  impostaAziende(az);
  return { dati: { ...d, annunci: [...d.annunci, ...preparaConcorsi(c)] }, stats: s };
}

// ogni parte della pagina ha titolo e descrizione suoi (scheda del browser, preferiti, condivisione); per Google sono la stessa pagina, la home
const TESTATE = {
  'quanto-paga': ['Quanto paga un lavoro: stipendi per ruolo e città', 'Cerca un ruolo e vedi lo stipendio tipico, dal più basso al più alto, calcolato dagli annunci aperti con la cifra scritta.'],
  'stipendio-netto': ['Stipendio netto: dalla RAL al mese in busta', 'Scrivi la RAL e vedi quanto resta al mese, con contributi, IRPEF e addizionali spiegati voce per voce.'],
};
// una vista per indirizzo: #controlla, e le sezioni che hanno la loro parte nella pagina
let CASA;
function vista() {
  const v = location.hash.slice(1); const ora = $(`vista-${v}`) ? v : 'cerca';
  for (const x of document.querySelectorAll('[id^="vista-"]')) x.hidden = x.id !== `vista-${ora}`;
  for (const a of document.querySelectorAll('nav a')) a.setAttribute('aria-current', a.getAttribute('href').startsWith('#') && a.getAttribute('href').slice(1) === (ora === 'cerca' ? '' : ora) ? 'page' : 'false');
  const desc = document.querySelector('meta[name=description]'); CASA ||= [document.title, desc.content]; [document.title, desc.content] = TESTATE[ora] || CASA;
  document.dispatchEvent(new CustomEvent('vista', { detail: ora }));
}

async function avvia() {
  window.addEventListener('hashchange', vista);
  vista();
  initControlla();
  try {
    const { dati, stats } = await caricaDati();
    initCerca(dati, stats);
    initQuantoPaga(dati);
    initStipendioNetto();
  } catch {
    $('risultati').innerHTML = '<div class="vuoto"><p>Non riesco a caricare gli annunci. Ricarica la pagina tra poco.</p></div>';
  }
}

avvia();
