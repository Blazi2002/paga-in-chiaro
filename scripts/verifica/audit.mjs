// Controllo completo del pubblicato (verifica di Christian del 20/12): luoghi, modalità, part-time, scadenze.
// Nessuna richiesta alle fonti: usa data/jobs.json e le pagine già salvate dalle verifiche.
// Uso: node scripts/verifica/audit.mjs [data/jobs.json]
import { readFileSync, writeFileSync } from 'node:fs';
import { trovaLuogo, luogoDaUrl, luogoDalTitolo, luogoDalTesto, senzaNomiComposti } from '../../src/geo.js';
import { trovaModalita, SEDE_FISICA } from '../../src/extract.js';
import { scaduto } from '../../src/scadenze.js';
import { caricaPagine } from './pagine.mjs';

const file = process.argv[2] || 'data/jobs.json';
const { annunci, aggiornato } = JSON.parse(readFileSync(file, 'utf8'));
const oggi = new Date().toISOString().slice(0, 10);
const P = caricaPagine();
// i nomi composti si tolgono prima: "Friuli-Venezia Giulia" non conferma Venezia
const nl = (x) => senzaNomiComposti(String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`´]/g, "'").replace(/\s+/g, ' ')).replace(/-/g, ' ');
const fonteDi = (a) => a.tramite || a.azienda;

// un luogo trovato contraddice quello pubblicato se è in un'altra regione, o in un'altra provincia quando entrambi la dicono
const contro = (pub, x) => x && x.regione && pub.regione && (x.regione !== pub.regione || (x.sigla && pub.provincia && x.sigla !== pub.provincia));
const perFonte = {};
const incoerenti = [];
const remoti = [];
for (const a of annunci) {
  const f = (perFonte[fonteDi(a)] ??= { annunci: 0, senzaComune: 0, senzaProvincia: 0, incoerenti: 0 });
  f.annunci++;
  if (!a.citta) f.senzaComune++;
  if (!a.provincia) f.senzaProvincia++;
  const pub = { regione: a.regione, provincia: a.provincia };
  // incoerente: nessuna fonte (campo, titolo, indirizzo, pagina) conferma il luogo pubblicato e almeno una indica un altro posto.
  // Con più sedi nel campo ("Roma, Milano, Torino") basta che quella pubblicata sia tra queste.
  const pagina = P.get(a.id) || '';
  const fonti = { campo: trovaLuogo(a.luogo || ''), titolo: luogoDalTitolo(a.titolo), indirizzo: luogoDaUrl(a.url), pagina: pagina ? luogoDalTesto(pagina) : null };
  const nelCampo = (a.citta && nl(a.luogo).includes(nl(a.citta.split('/')[0]))) || (!a.citta && a.regione && nl(a.luogo).includes(nl(a.regione)));
  const conferma = nelCampo || Object.values(fonti).some((x) => x && x.regione === a.regione && (!x.sigla || !a.provincia || x.sigla === a.provincia) && (!x.comune || !a.citta || x.comune === a.citta));
  const motivi = conferma ? [] : Object.entries(fonti).filter(([, x]) => contro(pub, x)).map(([k, x]) => `${k}: ${x.comune || x.provincia || x.regione}`);
  if (motivi.length) { f.incoerenti++; incoerenti.push({ id: a.id, fonte: fonteDi(a), titolo: a.titolo, luogo: a.luogo, pubblicato: `${a.citta || '-'} (${a.provincia || '-'}, ${a.regione || '-'})`, motivi }); }
  if (a.modalita === 'Da remoto') {
    const p = P.get(a.id);
    const dalTesto = p ? trovaModalita(`${a.titolo}\n${p.replace(/offerte di lavoro - part time - smart working - senza diploma/gi, ' ')}`, { remotoNelLuogo: /\bremote\b|\bremoto\b/i.test(a.luogo || '') }, { sedeFisica: SEDE_FISICA.has(a.area) }) : null;
    remoti.push({ id: a.id, fonte: fonteDi(a), titolo: a.titolo, settore: a.area, luogo: a.luogo, pagina: Boolean(p), dalTesto, ok: dalTesto === 'Da remoto' });
  }
}
const scaduti = annunci.map((a) => ({ a, m: scaduto({ titolo: a.titolo, testo: `${P.get(a.id) || ''}\n${a.dove || ''}`, pubblicato: a.pubblicato || a.vistoDal, oggi }) })).filter((x) => x.m)
  .map(({ a, m }) => ({ id: a.id, fonte: fonteDi(a), titolo: a.titolo, motivo: m }));
const tot = annunci.length;
const r = {
  file, aggiornato, totale: tot,
  luoghi: { senzaComune: annunci.filter((a) => !a.citta).length, senzaProvincia: annunci.filter((a) => !a.provincia).length, soloRegione: annunci.filter((a) => !a.provincia && a.regione).length, nessunLuogo: annunci.filter((a) => !a.regione).length, incoerenti: incoerenti.length },
  remoti: { totale: remoti.length, conPagina: remoti.filter((x) => x.pagina).length, confermati: remoti.filter((x) => x.ok).length, nonConfermati: remoti.filter((x) => x.pagina && !x.ok).length },
  partTime: annunci.filter((a) => a.partTime).length,
  scaduti: scaduti.length,
  perFonte: Object.entries(perFonte).filter(([, f]) => f.senzaComune || f.incoerenti).map(([nome, f]) => ({ nome, ...f })).sort((x, y) => y.senzaComune + y.incoerenti - x.senzaComune - x.incoerenti),
  incoerenti, remotiNonConfermati: remoti.filter((x) => x.pagina && !x.ok), scadutiLista: scaduti,
};
writeFileSync(file.replace(/jobs\.json$/, 'audit.json').replace(/^data\//, 'data/verifica/'), JSON.stringify(r, null, 1) + '\n');
console.log(JSON.stringify({ totale: r.totale, luoghi: r.luoghi, remoti: r.remoti, partTime: r.partTime, scaduti: r.scaduti }, null, 1));
for (const f of r.perFonte.slice(0, 25)) console.log(`  ${f.nome}: ${f.annunci} annunci, senza comune ${f.senzaComune}, incoerenti ${f.incoerenti}`);
for (const x of incoerenti.slice(0, 40)) console.log(`  ≠ ${x.fonte} | ${x.titolo.slice(0, 45)} | ${String(x.luogo).slice(0, 40)} | ${x.pubblicato} | ${x.motivi.join('; ')}`);
