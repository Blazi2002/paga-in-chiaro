// Avvio: carica gli annunci, prepara le due sezioni e gestisce la navigazione.
import { initCerca } from './cerca.js';
import { initControlla } from './controlla.js';
import { $ } from './ui.js';
import { decodifica } from './formato.js';
import { preparaConcorsi } from './concorsi.js';

async function caricaDati() {
  if (window.__DATI__) return { dati: decodifica(window.__DATI__), stats: window.__STATS__ };
  const [d, s, c] = await Promise.all([
    fetch('data/elenco.json').then((r) => r.json()).then(decodifica),
    fetch('data/stats.json').then((r) => r.json()).catch(() => null),
    // concorsi pubblici: file a parte; se manca, il sito funziona lo stesso
    fetch('data/concorsi-sito.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
  ]);
  return { dati: { ...d, annunci: [...d.annunci, ...preparaConcorsi(c)] }, stats: s };
}

function vista() {
  const controlla = location.hash === '#controlla';
  $('vista-cerca').hidden = controlla;
  $('vista-controlla').hidden = !controlla;
  for (const a of document.querySelectorAll('nav a')) a.setAttribute('aria-current', (a.getAttribute('href') === '#controlla') === controlla ? 'page' : 'false');
}

async function avvia() {
  window.addEventListener('hashchange', vista);
  vista();
  initControlla();
  try {
    const { dati, stats } = await caricaDati();
    initCerca(dati, stats);
  } catch {
    $('risultati').innerHTML = '<div class="vuoto"><p>Non riesco a caricare gli annunci. Ricarica la pagina tra poco.</p></div>';
  }
}

avvia();
