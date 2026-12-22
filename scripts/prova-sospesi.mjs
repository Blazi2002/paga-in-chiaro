// Prova di una regola nuova sulle cifre PRIMA che vada online (richiesta di Christian del 22/12): rilegge le fonti che hanno
// annunci sospesi con il lettore vero (per i siti letti da sitemap usa la cache del giro notturno), applica normalizza e
// confronta con l'ultimo giro. Non tocca data/, non pubblica: scrive solo nel repository privato
// (privato/prove/sospesi-<data>.json) il testo degli annunci sospesi e l'esito; nel log solo conteggi.
// Uso: node scripts/prova-sospesi.mjs [--fonti nome,nome]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { PRIVATO } from './privato.mjs';
import { LETTORI } from './fonti.mjs';
import { contesto, dettaglioErrore, impostaIntervallo } from './rete.mjs';
import { caricaRegistro, caricaDecisioni, fonteAmmessa } from './registro.mjs';
import { normalizza, idDi } from '../src/normalizza.js';

const leggi = (f) => JSON.parse(readFileSync(f, 'utf8'));
const guardare = leggi('data/da-guardare.json').annunci;
const sospesi = new Map(guardare.map((a) => [a.id, a]));
const pubblicati = new Map(leggi('data/jobs.json').annunci.map((a) => [a.id, a]));
const i = process.argv.indexOf('--fonti');
const nomi = new Set(i > 0 ? process.argv[i + 1].split(',') : guardare.map((a) => a.fonte));
const registro = caricaRegistro(); const decisioni = caricaDecisioni();
for (const v of registro) if (v.host_lettura && +v.intervallo_ms) impostaIntervallo(v.host_lettura, +v.intervallo_ms);
const cache = new Map(existsSync('data-cache/agenzie.json') ? Object.entries(leggi('data-cache/agenzie.json')) : []);
const { aziende } = leggi('sources/aziende.json'); const { agenzie } = leggi('sources/agenzie.json');
const lavori = [
  ...aziende.filter((a) => nomi.has(a.nome)).map((a) => ({ nome: a.nome, fn: async () => (await LETTORI[a.ats](a)).map((g) => (a.agenzia ? { ...g, agenzia: true } : g)) })),
  ...agenzie.filter((a) => nomi.has(a.nome) && a.attiva !== false).map((a) => ({ nome: a.nome, fn: () => LETTORI.sitemap(a, { cache }) })),
].filter((l) => fonteAmmessa(registro, l.nome, decisioni).ok);
const out = { il: new Date().toISOString(), fonti: [], sospesi: [], cambiati: [] };
const cifra = (r) => (r ? `${r.da ?? ''}-${r.a ?? ''}/${r.periodo} ${r.tipo}` : null);
await Promise.all(lavori.map(async (l) => {
  const store = {}; let grezzi = []; let errore = null;
  try { grezzi = await contesto.run(store, l.fn); } catch (e) { errore = dettaglioErrore(e); }
  const c = { nome: l.nome, letti: grezzi.length, errore, bloccata: store.bloccata, rallentata: store.rallentata, prima: 0, sbloccati: 0, nuoviSospesi: 0 };
  for (const g of grezzi) {
    const id = idDi(g); let r; try { r = normalizza(g); } catch (e) { r = { scarto: `errore ${e.message}` }; }
    const x = r.annuncio;
    if (sospesi.has(id)) {
      c.prima++; if (x && !x.sospeso) c.sbloccati++;
      out.sospesi.push({ id, fonte: l.nome, motivoPrima: sospesi.get(id).motivo, grezzo: g, scarto: r.scarto, sospeso: x?.sospeso, ral: x?.ral, extra: Boolean(x?.extra), citta: x?.citta, luogo: x?.luogo });
    } else if (pubblicati.has(id)) {
      const p = pubblicati.get(id);
      if (r.scarto || x.sospeso || cifra(x.ral) !== cifra(p.ral) || Boolean(x.extra) !== Boolean(p.extra)) {
        if (x?.sospeso) c.nuoviSospesi++;
        out.cambiati.push({ id, fonte: l.nome, titolo: g.titolo, url: g.url, prima: `${cifra(p.ral)}${p.extra ? ' +var' : ''}`, dopo: r.scarto ? `scarto: ${r.scarto}` : x.sospeso ? `sospeso: ${x.sospeso}` : `${cifra(x.ral)}${x.extra ? ' +var' : ''}`, testo: String(g.testo || '').slice(0, 12000), retribuzione: g.retribuzione });
      }
    }
  }
  out.fonti.push(c);
}));
mkdirSync(join(PRIVATO, 'prove'), { recursive: true });
writeFileSync(join(PRIVATO, 'prove', `sospesi-${out.il.slice(0, 10)}.json`), JSON.stringify(out) + '\n');
console.log(`fonti ${out.fonti.length}, sospesi riletti ${out.sospesi.length}, sbloccati ${out.sospesi.filter((x) => x.ral && !x.sospeso).length}, pubblicati con un esito diverso ${out.cambiati.length}`);
for (const c of out.fonti) console.log(`${c.nome}: letti ${c.letti}, sospesi prima ${c.prima}, sbloccati ${c.sbloccati}${c.errore ? `, ERRORE ${c.errore}` : ''}`);
process.exit(0);
