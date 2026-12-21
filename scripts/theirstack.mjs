// Prova di TheirStack (richiesta di Christian del 22/12/2026). Solo valutazione: non pubblica e non compra niente.
// I dati del piano gratuito valgono solo per uso interno (condizioni d'uso, 4.12): i risultati vanno SOLO nel repository
// privato (privato/theirstack/), nei log pubblici finiscono solo i conteggi.
// La chiave arriva dal secret THEIRSTACK_API_KEY e non si stampa mai.
// Uso: node scripts/theirstack.mjs catalogo      saldo crediti, settori e schema dell'API (gratis)
//      node scripts/theirstack.mjs campione <piano.json>   esegue le ricerche del piano, 1 credito per annuncio, con tetto
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const API = 'https://api.theirstack.com';
const CARTELLA = 'privato/theirstack';
const chiave = process.env.THEIRSTACK_API_KEY;
if (!chiave) { console.error('manca il secret THEIRSTACK_API_KEY'); process.exit(2); }
mkdirSync(CARTELLA, { recursive: true });
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

async function chiedi(percorso, corpo) {
  const res = await fetch(API + percorso, {
    method: corpo ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${chiave}`, Accept: 'application/json', ...(corpo ? { 'Content-Type': 'application/json' } : {}) },
    ...(corpo ? { body: JSON.stringify(corpo) } : {}),
  });
  const testo = await res.text();
  let dati = null; try { dati = JSON.parse(testo); } catch { /* non JSON */ }
  const intestazioni = Object.fromEntries([...res.headers].filter(([k]) => /ratelimit|retry-after|credit/i.test(k)));
  return { stato: res.status, dati, testo, intestazioni };
}
// GDPR: niente nomi di selezionatori, email o telefoni, nemmeno nella copia privata
const pulisci = (a) => { const { hiring_team, reports_to, manager_roles, ...x } = a; for (const k of ['description', 'job_description']) if (x[k]) x[k] = String(x[k]).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]').replace(/(?:\+39|\b0\d{1,3}|\b3\d{2})[\s./-]?\d{3}[\s./-]?\d{3,4}\b/g, '[telefono]'); return x; };
const saldo = async () => (await chiedi('/v1/billing/credit-balance')).dati;
const salva = (nome, x) => writeFileSync(`${CARTELLA}/${nome}`, typeof x === 'string' ? x : JSON.stringify(x, null, 1) + '\n');

const [comando, file] = process.argv.slice(2);
if (comando === 'catalogo') {
  const s = await saldo(); salva('saldo.json', s); console.log('saldo crediti:', JSON.stringify(s));
  const o = await fetch(API + '/openapi.json'); salva('openapi.json', await o.text()); console.log('schema API:', o.status);
  const settori = [];
  for (let p = 0; p < 40; p++) {
    const r = await chiedi(`/v0/catalog/industries?limit=100&page=${p}`);
    const xs = Array.isArray(r.dati) ? r.dati : r.dati?.data || [];
    if (r.stato !== 200) { console.log('settori: HTTP', r.stato, r.testo.slice(0, 200)); break; }
    settori.push(...xs);
    if (xs.length < 100) break;
    await pausa(700);
  }
  salva('settori.json', settori); console.log('settori:', settori.length);
} else if (comando === 'campione') {
  // piano: { nome, tettoCrediti, pausaMs, ricerche: [{ id, gruppo, corpo }] }. Riparte da dove si era fermato.
  const piano = JSON.parse(readFileSync(file, 'utf8'));
  const F = `${piano.nome}.json`;
  const esito = existsSync(`${CARTELLA}/${F}`) ? JSON.parse(readFileSync(`${CARTELLA}/${F}`, 'utf8')) : { inizio: new Date().toISOString(), ricerche: {} };
  const spesi = () => Object.values(esito.ricerche).reduce((n, r) => n + r.annunci.length, 0);
  console.log('saldo prima:', JSON.stringify(await saldo()));
  for (const q of piano.ricerche) {
    if (esito.ricerche[q.id]) continue;
    if (spesi() + (q.corpo.limit || 25) > piano.tettoCrediti) { console.log(`tetto di ${piano.tettoCrediti} crediti: mi fermo`); break; }
    // mai pagare due volte lo stesso annuncio
    const visti = Object.values(esito.ricerche).flatMap((r) => r.annunci.map((a) => a.id));
    const corpo = q.gruppo === 'conteggio' ? q.corpo : { ...q.corpo, job_id_not: visti };
    let r = await chiedi('/v1/jobs/search', corpo);
    if (r.stato === 429) {
      const s = Math.min(3700, Number(r.intestazioni['retry-after'] || r.intestazioni['ratelimit-reset']?.split(',').pop() || 60) + 2);
      console.log(`429: aspetto ${s} s come chiede il servizio`); await pausa(s * 1000);
      r = await chiedi('/v1/jobs/search', corpo);
    }
    if (r.stato !== 200) { console.log(q.id, 'HTTP', r.stato, r.testo.slice(0, 300)); if ([401, 402, 403, 429].includes(r.stato)) break; esito.errori = [...(esito.errori || []), { id: q.id, stato: r.stato }]; continue; }
    esito.ricerche[q.id] = { gruppo: q.gruppo, metadati: r.dati.metadata, annunci: (r.dati.data || []).map(pulisci) };
    console.log(q.id, 'totale', r.dati.metadata?.total_results ?? '-', 'aziende', r.dati.metadata?.total_companies ?? '-', 'annunci ricevuti', r.dati.data?.length || 0, '| crediti spesi', spesi());
    salva(F, esito);
    await pausa(piano.pausaMs || 7000);
  }
  esito.saldoDopo = await saldo(); salva(F, esito);
  console.log('saldo dopo:', JSON.stringify(esito.saldoDopo));
} else { console.error('uso: node scripts/theirstack.mjs catalogo | campione <piano.json>'); process.exit(2); }
