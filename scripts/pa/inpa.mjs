// Studio inPA: elenco dei bandi aperti dalla ricerca pubblica del portale (la stessa chiamata che fa la pagina "Bandi e avvisi",
// senza accesso), 100 per pagina, una richiesta al secondo, robots.txt prima di tutto. Contenuti CC-BY 3.0: si cita la fonte.
// Salva solo nel repository privato: pa/<data>/inpa-aperti.json. Uso: node scripts/pa/inpa.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { PRIVATO } from '../privato.mjs';
import { richiesta, robotsConsente, ROBOTS, dettaglioErrore } from '../rete.mjs';

const dir = `${PRIVATO}/pa/${new Date().toISOString().slice(0, 10)}`; mkdirSync(dir, { recursive: true });
const base = 'https://portale.inpa.gov.it/concorsi-smart/api/concorso-public-area/search-better';
const corpo = { text: '', categoriaId: null, regioneId: null, status: ['OPEN'], settoreId: null, provinciaCodice: null, dateFrom: null, dateTo: null, livelliAnzianitaIds: null, tipoImpiegoId: null, salaryMin: null, salaryMax: null, enteRiferimentoName: '', searchOnDataPubblicazione: true };
const tutti = []; let totale = null;
try {
  const ok = await robotsConsente(`${base}?page=0&size=100`);
  const r = await ROBOTS.get('portale.inpa.gov.it');
  console.log(`ESITO robots portale.inpa.gov.it: stato ${r.stato}, permesso ${ok}, testo: ${r.testo.replace(/\s+/g, ' ').slice(0, 200)}`);
  if (!ok) process.exit(0);
  for (let p = 0; p < 60; p++) {
    const res = await richiesta(`${base}?page=${p}&size=100`, { metodo: 'POST', corpo: JSON.stringify(corpo), intestazioni: { 'Content-Type': 'application/json' }, accetta: 'application/json', tentativi: 1, ms: 40000 });
    if (!res.ok) { console.log(`ESITO pagina ${p}: HTTP ${res.status}`); break; }
    const d = await res.json(); totale = d.totalElements; tutti.push(...(d.content || []));
    if (d.last || !(d.content || []).length) break;
  }
} catch (e) { console.log(`ESITO errore: ${dettaglioErrore(e)}`); }
writeFileSync(`${dir}/inpa-aperti.json`, JSON.stringify({ il: new Date().toISOString(), totale, bandi: tutti }));
console.log(`ESITO bandi aperti dichiarati ${totale}, letti ${tutti.length}, campi: ${Object.keys(tutti[0] || {}).join(',')}`);
process.exit(0);
