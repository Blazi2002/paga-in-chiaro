// Verifica indipendente: salva la pagina originale di ogni annuncio del campione, come testo, in privato/verifica/<data>/
// (repository privato: le copie integrali di pagine di terzi non vanno mai nel repository pubblico).
// Stesse regole del giro notturno (robots.txt, User-Agent dichiarato, 1 richiesta al secondo per dominio, 403 = stop,
// 429 = rallenta e non riprovare). Per le pagine che si costruiscono in JavaScript (testo quasi vuoto) si usa la
// fonte ufficiale dell'ATS: API di Greenhouse e Ashby, oppure il lettore della fonte per l'azienda.
// Uso: node scripts/verifica/scarica.mjs sources/verifica/campione-AAAA-MM-GG.json
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { richiesta } from '../rete.mjs';
import { htmlInTesto } from '../../src/extract.js';
import { LETTORI } from '../fonti.mjs';
import { cartellaDelCampione } from '../privato.mjs';

const file = process.argv[2];
const { campione } = JSON.parse(readFileSync(file, 'utf8'));
const giorno = file.match(/(\d{4}-\d{2}-\d{2})/)[1];
// cartella: privato/verifica/<data>, oppure <data>-<nome> per i campioni con un nome nuovo (dal 20/12 pomeriggio)
const dir = cartellaDelCampione(file);
mkdirSync(dir, { recursive: true });
const aziende = JSON.parse(readFileSync('sources/aziende.json', 'utf8')).aziende;
const CHIUSA = /no longer (?:available|accepting|open)|position (?:has been )?(?:filled|closed)|job (?:is )?(?:closed|expired)|annuncio (?:non è più|scadut)|posizione (?:chiusa|non più disponibile)|offerta (?:scaduta|non più disponibile)|this job has expired|page not found|pagina non trovata|404/i;

function testoDaHtml(html) {
  const ld = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join('\n');
  const titolo = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '';
  const corpo = htmlInTesto(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, ' '));
  let daLd = '';
  try { daLd = htmlInTesto(ld.replace(/\\u003c/g, '<').replace(/\\"/g, '"')); } catch { daLd = ld; }
  return { titolo: htmlInTesto(titolo).trim(), corpo: corpo.replace(/\s+/g, ' ').trim(), ld: daLd.replace(/\s+/g, ' ').trim() };
}

const cacheAshby = new Map();
const cacheLettori = new Map();
async function daApi(a) {
  const u = new URL(a.url);
  const gh = a.url.match(/greenhouse\.io\/([^/]+)\/jobs\/(\d+)/) || (u.searchParams.get('gh_jid') && [null, null, u.searchParams.get('gh_jid')]);
  if (a.fonte === 'greenhouse' && gh) {
    const az = aziende.find((x) => x.ats === 'greenhouse' && x.nome === a.azienda);
    const board = gh[1] || az?.slug;
    if (board) {
      const j = await (await richiesta(`https://boards-api.greenhouse.io/v1/boards/${board}/jobs/${gh[2]}?pay_transparency=true`, { accetta: 'application/json' })).json();
      return { origine: 'API Greenhouse', testo: `${j.title}\n${j.location?.name}\n${htmlInTesto(j.content || '')}\n${(j.pay_input_ranges || []).map((p) => `[campo ufficiale] ${p.title || ''} ${p.min_cents / 100}-${p.max_cents / 100} ${p.currency_type} ${htmlInTesto(p.blurb || '')}`).join('\n')}` };
    }
  }
  const ash = a.url.match(/jobs\.ashbyhq\.com\/([^/]+)\/([0-9a-f-]{36})/);
  if (ash) {
    if (!cacheAshby.has(ash[1])) cacheAshby.set(ash[1], (await (await richiesta(`https://api.ashbyhq.com/posting-api/job-board/${ash[1]}?includeCompensation=true`, { accetta: 'application/json' })).json()).jobs || []);
    const j = cacheAshby.get(ash[1]).find((x) => x.id === ash[2]);
    if (!j) return { origine: 'API Ashby', testo: '', chiusa: true };
    return { origine: 'API Ashby', testo: `${j.title}\n${[j.location, ...(j.secondaryLocations || []).map((l) => l.location)].join(' | ')}\n${j.descriptionPlain || htmlInTesto(j.descriptionHtml || '')}\n[campo ufficiale] ${j.compensation?.compensationTierSummary || ''}` };
  }
  // altrimenti: il lettore della fonte rilegge l'azienda e si cerca lo stesso annuncio
  const az = aziende.find((x) => x.nome === a.azienda && LETTORI[x.ats]);
  if (!az) return null;
  const k = `${az.ats}:${az.slug || az.nome}`;
  if (!cacheLettori.has(k)) cacheLettori.set(k, await LETTORI[az.ats](az, { maxDettagli: 400 }).catch((e) => ({ errore: e.message })));
  const lista = cacheLettori.get(k);
  if (lista.errore) return { origine: `lettore ${az.ats}`, testo: '', errore: lista.errore };
  const g = lista.find((x) => x.url === a.url) || lista.find((x) => x.idEsterno && a.url.includes(String(x.idEsterno)));
  if (!g) return { origine: `lettore ${az.ats}`, testo: '', chiusa: true };
  return { origine: `lettore ${az.ats} (fonte ufficiale)`, testo: `${g.titolo}\n${g.luogo}\n${g.testo || ''}\n${g.retribuzione ? `[campo ufficiale] ${JSON.stringify(g.retribuzione)}` : ''}` };
}

const indice = existsSync(`${dir}/indice.json`) ? JSON.parse(readFileSync(`${dir}/indice.json`, 'utf8')) : {};
const t0 = Date.now();
for (const a of campione) {
  if (indice[a.n]?.ok && indice[a.n].url === a.url) continue; // stessa posizione ma altro annuncio: la cartella è di un altro campione
  if (Date.now() - t0 > Number(process.env.MINUTI || 150) * 60000) break;
  const r = { n: a.n, url: a.url, quando: new Date().toISOString() };
  try {
    if (a.fonte !== 'greenhouse') {
      const res = await richiesta(a.url);
      r.http = res.status; r.finale = res.url;
      const t = testoDaHtml(await res.text());
      r.titoloPagina = t.titolo;
      r.testo = `${t.titolo}\n${t.corpo}\n${t.ld ? `[dati strutturati] ${t.ld}` : ''}`;
      r.origine = 'pagina originale';
    }
    if (!r.testo || r.testo.length < 700) {
      const api = await daApi(a);
      if (api) { r.origine = r.testo ? `pagina originale (quasi vuota) + ${api.origine}` : api.origine; r.testo = `${r.testo || ''}\n${api.testo}`; if (api.chiusa) r.nonTrovata = true; if (api.errore) r.errore = api.errore; }
    }
    r.chiusa = Boolean(r.nonTrovata) || (r.http >= 400) || CHIUSA.test((r.testo || '').slice(0, 3000));
    r.ok = true;
  } catch (e) {
    r.errore = String(e.message).slice(0, 200); r.rallentata = Boolean(e.rallentata); r.bloccata = Boolean(e.bloccata); r.ok = Boolean(e.bloccata || e.robots);
  }
  writeFileSync(`${dir}/${String(a.n).padStart(3, '0')}.txt`, `URL: ${a.url}\nHTTP: ${r.http ?? '-'}\nOrigine: ${r.origine || '-'}\nScaricata: ${r.quando}\n${'-'.repeat(60)}\n${(r.testo || r.errore || '').slice(0, 60000)}\n`);
  delete r.testo;
  indice[a.n] = r;
  writeFileSync(`${dir}/indice.json`, JSON.stringify(indice, null, 1) + '\n');
  // i log dei workflow sono pubblici: dei campioni interni si scrive solo il numero, senza nomi né indirizzi
  if (a.azienda === 'campione') console.log(`${a.n}: ${r.http ?? '-'} ${r.errore ? 'errore' : 'letta'}`);
  else console.log(`${a.n} ${a.fonte} ${a.azienda}: ${r.origine || r.errore} ${r.chiusa ? 'CHIUSA' : ''}`);
}
console.log('fatte', Object.values(indice).filter((x) => x.ok).length, 'su', campione.length);
