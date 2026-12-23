// Prova di lettura di fonti candidate (o già collegate), senza accendere niente: legge gli annunci con il lettore vero,
// li passa da normalizza e salva tutto SOLO nel repository privato (privato/prove/<azienda>.json) per la verifica a mano.
// "rinvii": per ogni fonte collegata prova elenco e un annuncio e dice se un rinvio porta su un percorso vietato da robots.txt.
// Uso: node scripts/prova-lettori.mjs <elenco.json> <letture|nome,nome|rinvii>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { PRIVATO } from './privato.mjs';
import { LETTORI } from './fonti.mjs';
import { normalizza } from '../src/normalizza.js';
import { richiesta, contesto, RINVII_VIETATI, dettaglioErrore } from './rete.mjs';

const [file, quali = 'letture'] = process.argv.slice(2);
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
mkdirSync(join(PRIVATO, 'prove'), { recursive: true });

if (quali === 'rinvii') {
  delete process.env.SALVA_PAGINE;
  const jobs = JSON.parse(readFileSync('data/jobs.json', 'utf8')).annunci;
  const perHost = new Map();
  for (const a of jobs) { try { const h = new URL(a.url).host; if (!perHost.has(h)) perHost.set(h, []); if (perHost.get(h).length < 2) perHost.get(h).push(a); } catch { /* niente */ } }
  const { aziende } = JSON.parse(readFileSync('sources/aziende.json', 'utf8'));
  const { agenzie } = JSON.parse(readFileSync('sources/agenzie.json', 'utf8'));
  const prove = [
    ...[...perHost.values()].flat().map((a) => ({ nome: a.tramite || a.azienda, url: a.url })),
    ...agenzie.filter((a) => a.attiva !== false).flatMap((a) => [...(a.sitemaps || []), ...(a.elenchi || []), ...(a.paginaElenco ? [a.paginaElenco.replace('{n}', 1)] : [])].slice(0, 2).map((url) => ({ nome: a.nome, url }))),
    ...aziende.flatMap((a) => [a.elenco, a.url, ...(a.elenchi || []), a.ats === 'inrecruiting' && a.slug && !a.elenchi ? `https://${a.host || 'zinrec.intervieweb.it'}/${a.slug}/it/career` : null].filter(Boolean).map((url) => ({ nome: a.nome, url }))),
  ];
  const esiti = [];
  const code = new Map();
  for (const p of prove) { const h = new URL(p.url).host; if (!code.has(h)) code.set(h, []); code.get(h).push(p); }
  const liste = [...code.values()]; let i = 0;
  await Promise.all(Array.from({ length: 12 }, async () => {
    while (i < liste.length) for (const p of liste[i++]) {
      try { const r = await richiesta(p.url, { ms: 15000, tentativi: 0 }); await r.body?.cancel().catch(() => {}); esiti.push({ ...p, stato: r.status, arrivo: r.url !== p.url ? r.url : undefined }); } catch (e) { esiti.push({ ...p, stato: e.robots ? 'robots' : 'errore', errore: dettaglioErrore(e) }); }
    }
  }));
  writeFileSync(join(PRIVATO, 'prove', 'rinvii.json'), JSON.stringify(esiti, null, 1) + '\n');
  console.log(`RINVII: ${esiti.length} indirizzi, con rinvio ${esiti.filter((e) => e.arrivo).length}, vietati da robots.txt ${esiti.filter((e) => e.stato === 'robots').length}`);
  for (const e of esiti.filter((x) => x.stato === 'robots')) console.log(`VIETATO ${e.nome}: ${e.url} -> ${RINVII_VIETATI.get(e.url) || 'percorso stesso'}`);
  process.exit(0);
}

const dati = JSON.parse(readFileSync(file, 'utf8'));
const nomi = quali.toLowerCase().split(',').map((s) => s.trim());
const lista = /^letture\d+$/.test(quali) ? dati[quali] : dati.letture.filter((a) => quali === 'letture' || nomi.includes(a.nome.toLowerCase()));
await Promise.all(lista.map(async (az) => {
  const store = {}; let grezzi = []; let errore = null;
  try { grezzi = await contesto.run(store, () => LETTORI[az.lettore || az.ats](az, {})); } catch (e) { errore = dettaglioErrore(e); }
  const annunci = grezzi.map((g) => { let r; try { r = normalizza(g); } catch (e) { r = { scarto: `errore ${e.message}` }; } return { grezzo: g, esito: r.scarto ? { scarto: r.scarto } : r.annuncio }; });
  writeFileSync(join(PRIVATO, 'prove', `${slug(az.nome)}.json`), JSON.stringify({ nome: az.nome, il: new Date().toISOString(), config: az, errore, ...store, annunci }, null, 1) + '\n');
  const conta = annunci.reduce((m, a) => { const k = a.esito.scarto || (a.esito.sospeso ? 'sospeso' : 'pubblicabile'); m[k] = (m[k] || 0) + 1; return m; }, {});
  console.log(`PROVA ${az.nome}: letti ${grezzi.length}, ${JSON.stringify(conta)}${errore ? ' ERRORE ' + errore : ''}${store.bloccata ? ' BLOCCATA ' + store.bloccata : ''}${store.robots ? ' ROBOTS ' + store.robots : ''}`);
}));
process.exit(0);
