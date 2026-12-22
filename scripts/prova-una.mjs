// Un solo tentativo su un indirizzo, autorizzato da Christian: prima robots.txt, poi UNA richiesta con lo User-Agent dichiarato.
// Nessun nuovo tentativo, nessun aggiramento. Stampa solo il codice HTTP e, se è 200, quanti annunci dichiara la risposta.
// Uso (workflow sonda.yml): node scripts/prova-una.mjs <indirizzo>
import { robotsConsente, richiesta, dettaglioErrore } from './rete.mjs';

const url = process.argv[2];
try {
  if (!(await robotsConsente(url))) { console.log('ESITO robots.txt: vietato, nessuna richiesta fatta'); process.exit(0); }
  console.log('ESITO robots.txt: permesso');
  const res = await richiesta(url, { tentativi: 0, accetta: 'application/json' });
  const testo = await res.text();
  let annunci = null;
  try { const d = JSON.parse(testo); annunci = d.count ?? d.data?.length ?? null; } catch { /* non è JSON */ }
  console.log(`ESITO HTTP ${res.status}, tipo ${res.headers.get('content-type')}, annunci dichiarati ${annunci}`);
} catch (e) { console.log(`ESITO ${e.bloccata ? 'BLOCCATA' : e.rallentata ? 'RALLENTATA' : e.robots ? 'ROBOTS' : 'ERRORE'}: ${dettaglioErrore(e)}`); }
process.exit(0);
