// Sezione Aziende, seconda versione (Christian, 24/12, 16:12). Si accende con "aziende-nuove" in sources/sezioni.json; spenta, torna quella di prima:
//   npm run sezione -- aziende-nuove spegni
// Livello A: bilancio verificato, pagina fissa. Livello B: senza bilancio; pagina fissa se ha almeno 3 annunci, altrimenti scheda dai blocchi, fuori da Google.
import { anagraficaTutta, bilanciTutti } from './bilanci/tutte.mjs';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { esc, numero, dataLunga } from '../src/ui.js';
import { decodifica } from '../src/formato.js';
import { perAzienda, riassunto, chiaveNome, slugNome, MIN_PAGINA } from '../src/aziende.js';
import { delGruppoEscluso } from '../src/gruppo-escluso.js';
import * as B from '../src/bilanci.js';
import { piano, mappa, classifiche, TAGLIE, SOTTO } from '../src/aziende-casa-browser.js';
import { cornice, documento, parola, poca, STILE } from './aziende.mjs';
import { paginaNuova, nuoviMese } from './aziende-pagina.mjs';
import { STILE2 } from './aziende-stile.mjs';
import { togliSezioni, sezioni } from './sezione.mjs';

const leggi = (f, se) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return se; } };
export const BLOCCHI_B = 64;
export const bloccoDi = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % BLOCCHI_B; };

// tutte le aziende con quello che sappiamo di ognuna
export function profili({ elenco = 'data/elenco.json', oggi = new Date(), bilanci = bilanciTutti(), anagrafica = anagraficaTutta(), contestate = leggi('sources/aziende/contestate.json', []) } = {}) {
  const dati = decodifica(JSON.parse(readFileSync(elenco, 'utf8'))); const decisi = leggi('sources/aziende-nomi.json', {}); const per = new Map(perAzienda(dati.annunci, decisi).map((x) => [x.chiave, x])); const out = []; const fermate = []; const usate = new Set();
  for (const [slug, ana] of Object.entries(anagrafica)) {
    if (delGruppoEscluso(ana.nome, ...(ana.nomi || []), ...(ana.marchi || []))) continue; const kb = ana.bilancio || slug; let b = bilanci.aziende[kb]; let anno = null; let eta = null; let verificate = null;
    if (b) { const r = B.soloVerificate(b, contestate.filter((x) => x.azienda === slug)); for (const f of r.fermate) fermate.push([slug, ...f]); b = r.bilancio; eta = B.eta(b, oggi); anno = eta?.anno; if (!anno || !b.cifre[anno]) b = null; else verificate = Object.values(b.cifre[anno]).map((c) => c.verificata).sort().at(-1); }
    const x = (ana.nomi || []).map((n) => per.get(chiaveNome(n))).find(Boolean); if (x) usate.add(x.chiave); const r = x ? riassunto(x, dati.annunci) : null;
    if (!b && !ana.prova && !r) { fermate.push([slug, '', '', 'senza bilancio e senza una prova ufficiale della dimensione: resta fuori']); continue; }
    out.push({ slug, nome: ana.nome, ana, bilancio: b || null, anno, eta, verificate, r, annunci: x?.annunci || [], livello: b ? 'A' : 'B' });
  }
  for (const x of per.values()) if (!usate.has(x.chiave) && !delGruppoEscluso(x.nome)) { const r = riassunto(x, dati.annunci); out.push({ slug: r.slug, nome: r.nome, ana: null, bilancio: null, anno: null, eta: null, r, annunci: x.annunci, livello: 'annunci' }); }
  return { tutte: out, fermate, aggiornato: dati.aggiornato };
}
const dip = (p) => (p.bilancio ? B.serie(p.bilancio, 'dipendenti').at(-1)?.v : null) ?? p.ana?.prova?.dipendenti ?? null;
export function numeri(p, oggi) {
  const b = B.soloProvate(p.bilancio); const y = p.anno; const s = b ? B.serie(b, 'ricavi') : []; const a = s.at(-1); const prima = s.at(-2); const via = p.eta?.fuori; const o = { s: p.slug, n: p.nome, f: p.ana?.famiglia, r: p.ana?.regione, d: dip(p) };
  if (b && !via) Object.assign(o, { y, p: b.perimetro, ri: b.cifre[y].ricavi?.v, cr: prima && +a.anno - +prima.anno === 1 ? B.variazione(prima.v, a.v) : null, ut: b.cifre[y].utile?.v, uc: B.ogniCento(b, y, 'utile'), co: B.costoPersona(b, y), rp: B.ricaviPersona(b, y), pn: b.cifre[y].patrimonio?.v, bk: B.banca(b) ? 1 : undefined, dn: b.soloParte ? 'solo a tempo indeterminato' : undefined }); if (o.cr > 0 && B.comprate(b, y)) o.aq = 1; if (via) o.vecchio = 1; if (b?.holding) o.h = 1;
  if (b?.breve === 'partecipate' && !(o.d >= 100)) o.pl = 1; // società pubbliche sotto i 100 dipendenti: si cercano, ma fuori da classifiche e grafico (24/12)
  if (p.r) Object.assign(o, { na: p.r.n, nu: nuoviMese(p.annunci, oggi), st: p.r.tipico.basta ? Math.round(p.r.tipico.mediana) : null, ag: p.r.agenzia ? 1 : undefined });
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v != null));
}
const pagFissa = (p) => p.livello === 'A' || (p.r && p.r.n >= MIN_PAGINA);
export const indirizzo = (p) => (pagFissa(p) ? `/aziende/${p.slug}/` : p.ana ? `/aziende/scheda/?a=${p.slug}` : `/?q=${encodeURIComponent(p.nome)}`);
const sotto = (p) => [p.ana?.settore, p.livello === 'A' ? `bilancio ${p.anno}` : '', p.r ? parola(p.r.n, 'annuncio', 'annunci') : ''].filter(Boolean).join(', ') || 'anagrafica';
// la sigla che si ricava dal nome: Monte dei Paschi di Siena -> mps, Ferrovie dello Stato -> fs, Banca Popolare di Sondrio -> bps
export function siglaDi(nome) { const w = String(nome).replace(/[.’']/g, ' ').split(/\s+/).filter((x) => /^[A-ZÀ-Ý0-9]/.test(x) && !/^(?:S|SPA|SRL|SCPA|NV|SA)$/i.test(x)); return w.length > 1 ? piano(w.map((x) => x[0]).join('')) : ''; }
// blocchi della ricerca: ogni azienda sta sotto le prime due lettere di ogni parola del nome, delle sigle, dei marchi e degli altri nomi
export function indiceRicerca(tutte) { const m = {}; for (const p of tutte) { const altri = [...new Set([...(p.ana?.sigle || []), siglaDi(p.nome), ...(p.ana?.marchi || []), ...(p.ana?.nomi || []), ...(p.r?.nomi || [])])].filter((n) => n && n !== p.nome); const v = [p.nome, indirizzo(p), sotto(p), altri, Math.round(Math.log10((dip(p) || 0) + 1) * 10 + Math.min(20, p.r?.n || 0) / 4)]; for (const w of new Set([...piano(p.nome).split(' '), piano(p.nome).replace(/ /g, ''), ...piano((v[3] || []).join(' ')).split(' ')].filter((x) => x.length > 1).map((x) => x.slice(0, 2)))) (m[w] ||= []).push(v); } return m; }
// simili: solo lo stesso ramo (24/12). Se non ce n'è nessuna il blocco sparisce; per chi ha solo annunci il ramo non si conosce
const VARI = /^altri /; // raccoglie mestieri diversi: niente confronti
export function similiDi(p, tutte) {
  if (!p.ana?.ramo || VARI.test(p.ana.ramo)) return []; const che = (x) => [x.ana.settore, dip(x) ? `${numero(Math.round(dip(x)))} persone` : x.r ? parola(x.r.n, 'annuncio', 'annunci') : ''].filter(Boolean).join(', ');
  const d = dip(p) || 1; const lontano = (x) => Math.abs(Math.log((dip(x) || 1) / d)); return tutte.filter((x) => x !== p && x.ana?.ramo === p.ana.ramo).sort((a, b) => (b.livello === 'A') - (a.livello === 'A') || lontano(a) - lontano(b)).slice(0, 3).map((x) => ({ nome: x.nome, slug: x.slug, url: indirizzo(x), che: che(x), a: x.livello === 'A' }));
}
const opzioni = (l) => l.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
function casa(tutte, num, anno, blocchi, { aggiornato, c, sito }) {
  const A = tutte.filter((p) => p.livello === 'A'); const conDati = tutte.filter((p) => p.ana); const uniche = (k) => [...new Set(conDati.map((p) => p.ana[k]))].sort((a, b) => a.localeCompare(b, 'it')).map((x) => [x, x]); const grandi = (l) => [...l].sort((a, b) => (dip(b) || 0) - (dip(a) || 0) || (b.r?.n || 0) - (a.r?.n || 0) || a.nome.localeCompare(b.nome, 'it')); /* prima le più grandi (25/12) */ const senza = num.filter((x) => x.cr != null && !x.st && x.y === anno && x.p === 'gruppo').length;
  const corpo = `
<main class="az2 casa">
  <section class="band hero nero apri"><div class="wrap"><h1>Com’è messa l’azienda?</h1>
    <form class="cercone" role="search" action="/aziende/"><label for="cerca-az">Cerca un’azienda o un marchio</label><input id="cerca-az" type="search" placeholder="Leonardo, Postepay, OVS" autocomplete="off" spellcheck="false" enterkeyhint="search" role="combobox" aria-expanded="false" aria-controls="sugg" aria-autocomplete="list" data-blocchi="${Object.keys(blocchi).sort().join(' ')}"><ul class="sugg" id="sugg" role="listbox" hidden></ul></form>
    <p class="che">Quanto incassa, quanto le resta, quante persone ha, quanto spende per loro e quanto offre a chi entra. ${parola(A.length, 'azienda ha', 'aziende hanno')} il bilancio controllato cifra per cifra, ognuna con la pagina da cui viene. Delle altre ci sono gli stipendi degli annunci.</p></div></section>
  <section class="band"><div class="wrap"><h2>Chi cresce e quanto offre</h2><p class="spiega">Un punto per azienda. A destra chi ha aumentato i ricavi nel ${anno}, in alto chi offre lo stipendio tipico più alto negli annunci di oggi.${senza ? ` Sulla riga in basso ${senza === 1 ? 'quella che ha' : senza > SOTTO ? `le ${SOTTO} più grandi tra quelle che hanno` : `le ${senza} che hanno`} meno di 5 annunci con la cifra: si vede solo la crescita.` : ''}</p>
    <div class="fil-az"><label for="fi-f">Settore<select id="fi-f"><option value="">Tutti</option>${opzioni(uniche('famiglia'))}</select></label><label for="fi-r">Regione<select id="fi-r"><option value="">Tutte</option>${opzioni(uniche('regione'))}</select></label><label for="fi-t">Persone<select id="fi-t"><option value="">Tutte</option>${opzioni(TAGLIE.map(([k, t]) => [k, t]))}</select></label></div>
    <div class="mappa" id="mappa"><div class="g-larga" id="m-larga">${mappa(num, anno, {}, true)}</div><div class="g-stretta" id="m-stretta">${mappa(num, anno, {}, false)}</div></div><p class="scelta-m" id="scelta-m" aria-live="polite">Tocca un punto per aprire l’azienda.</p></div></section>
  <section class="band"><div class="wrap"><h2>Classifiche</h2><div class="classi" id="classi">${classifiche(num, anno)}</div><p class="small">Ricavi e costi solo da bilanci del ${anno} verificati, e solo di gruppi interi: le cifre di una società sola non si mescolano. Sono numeri, non voti: un’azienda in cima non è per forza migliore. Filtri e confronto valgono per le aziende con l’anagrafica completa.</p></div></section>
  <section class="band"><div class="wrap"><h2>Metti a confronto</h2><p class="spiega">Fino a 3 aziende affiancate, con un link da mandare a chi vuoi.</p><p><a class="btn primary" href="/aziende/confronto/">Confronta le aziende</a></p><p class="prove">${[['eni', 'enel'], ['ovs', 'amplifon'], ['leonardo', 'fincantieri', 'prysmian']].map((l) => l.map((x) => A.find((p) => p.slug === x))).filter((l) => l.every(Boolean)).map((l) => `<a href="/aziende/confronto/?${l.map((p, i) => `${'abc'[i]}=${p.slug}`).join('&amp;')}">${l.map((p) => esc(p.nome)).join(l.length > 2 ? ', ' : ' e ')}</a>`).join('')}</p></div></section>
  <section class="band"><div class="wrap"><h2>Con il bilancio controllato</h2><p class="spiega">${numero(A.length)} aziende, per settore: prima quelle con più dipendenti.</p><div class="fam">${uniche('famiglia').map(([f]) => [f, grandi(A.filter((p) => p.ana.famiglia === f))]).filter(([, l]) => l.length).map(([f, l]) => `<details><summary>${esc(f)} <b>${numero(l.length)}</b></summary><ul class="tutte fitte">${l.map((p) => `<li><a href="/aziende/${p.slug}/">${esc(p.nome)}</a></li>`).join('')}</ul></details>`).join('')}</div></div></section>
  <section class="band fonti"><div class="wrap"><h2>Senza bilancio, con annunci e stipendi</h2><p class="small">Prima le più grandi, poi quelle con più annunci. Accanto al nome, gli annunci aperti con la cifra scritta.</p><ul class="tutte fitte">${grandi(tutte.filter((p) => p.livello !== 'A' && (pagFissa(p) || p.ana))).map((p) => `<li><a href="${esc(indirizzo(p))}">${esc(p.nome)}</a><span>${p.r ? `${p.r.agenzia ? 'agenzia, ' : ''}${numero(p.r.n)}` : ''}</span></li>`).join('')}</ul>
    <p class="small">Pagine non ufficiali. Annunci del ${dataLunga(aggiornato)}. Vuoi correggere un dato o togliere la tua azienda? Scrivi a <span class="email" data-u="pagainchiaro.contatti" data-d="gmail.com">pagainchiaro.contatti [chiocciola] gmail [punto] com</span>: rispondiamo entro 48 ore.</p></div></section>
</main>`;
  return documento({ titolo: 'Com’è messa l’azienda? Ricavi, utili, dipendenti e stipendi', descrizione: `Cerca un’azienda: ricavi, utile, dipendenti e costo del personale dai bilanci ufficiali, stipendi offerti dagli annunci. ${numero(tutte.filter(pagFissa).length)} aziende, ogni cifra con la fonte.`, canonico: '/aziende/', corpo, c, sito, sorgente: '/src/aziende-casa-browser.js' });
}
export function scriviNuove(dest, { sito, oggi = new Date(), index = readFileSync('index.html', 'utf8'), ...dove } = {}) {
  const { tutte, fermate, aggiornato } = profili({ oggi, ...dove }); const accese = { ...sezioni(), aziende: true }; const c = cornice(togliSezioni(index, accese)); for (const f of fermate) console.log(`Aziende, cifra o scheda non mostrata: ${f.join(' ')}`);
  const A = tutte.filter((p) => p.livello === 'A'); if (!A.length) throw new Error('nessun bilancio valido'); const scrivi = (p, t) => { mkdirSync(`${dest}${p.slice(0, p.lastIndexOf('/'))}`, { recursive: true }); writeFileSync(`${dest}${p}`, t); };
  scrivi('/aziende/stile.css', c.css + STILE + STILE2); const sitemap = ['/aziende/']; const num = tutte.filter((p) => pagFissa(p) || p.ana).map((p) => numeri(p, aggiornato)); const conta = {}; for (const x of num) if (x.y) conta[x.y] = (conta[x.y] || 0) + 1; const anno = Object.entries(conta).sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
  const blocchiB = {}; for (const p of tutte) {
    const o = { tutti: tutte, simili: similiDi(p, tutte), aggiornato, c, sito };
    if (pagFissa(p)) { const fuori = p.livello !== 'A' && (poca(p.r) || !p.ana?.prova); /* senza prova ufficiale della dimensione: visibile, ma non per Google (24/12) */ scrivi(`/aziende/${p.slug}/index.html`, paginaNuova(p, { ...o, noindex: fuori })); if (!fuori) sitemap.push(`/aziende/${p.slug}/`); }
    else if (p.ana) { const h = paginaNuova(p, { ...o, noindex: true }); (blocchiB[bloccoDi(p.slug)] ||= {})[p.slug] = { titolo: h.match(/<title>(.*?)<\/title>/)[1], corpo: h.match(/<main[\s\S]*<\/main>/)[0] }; }
  }
  for (const [k, v] of Object.entries(blocchiB)) scrivi(`/data/az/s/${k}.json`, JSON.stringify(v)); const indice = indiceRicerca(tutte); for (const [k, v] of Object.entries(indice)) scrivi(`/data/az/i/${k}.json`, JSON.stringify(v));
  scrivi('/data/az/numeri.json', JSON.stringify({ anno, l: num })); scrivi('/aziende/index.html', casa(tutte, num, anno, indice, { aggiornato, c, sito }));
  scrivi('/aziende/confronto/index.html', documento({ titolo: 'Confronta le aziende', descrizione: 'Fino a 3 aziende affiancate: ricavi, utile, dipendenti, costo a persona e stipendi offerti.', canonico: '/aziende/confronto/', noindex: true, c, sito, sorgente: '/src/aziende-confronto-browser.js', corpo: `
<main class="az2"><section class="band"><div class="wrap"><h1>A confronto</h1><div id="confronto"><noscript><p>Per il confronto serve JavaScript. Le stesse cifre sono nella pagina di ogni azienda.</p></noscript></div><div class="scegli"><label for="aggiungi">Azienda<select id="aggiungi"></select></label></div><p id="manda" hidden><button type="button" id="copia">Copia il link</button> <span id="copiato" role="status"></span></p><p><a href="/aziende/">Tutte le aziende</a></p></div></section></main>` }));
  scrivi('/aziende/scheda/index.html', documento({ titolo: 'Scheda azienda', descrizione: 'Aziende senza bilancio verificato.', canonico: '/aziende/scheda/', noindex: true, c, sito, sorgente: '/src/aziende-scheda-browser.js', corpo: `<main class="az2" id="scheda" data-blocchi="${BLOCCHI_B}"><section class="band hero nero apri"><div class="wrap"><h1 style="--l:9">…</h1><noscript><p class="che">Per questa scheda serve JavaScript.</p></noscript></div></section></main>` }));
  // nome com'è scritto negli annunci → pagina
  const f = `${dest}/data/aziende.json`; const nomi = leggi(f, {}); for (const p of tutte) if (pagFissa(p) && p.r) for (const n of p.r.nomi) nomi[n] = p.slug; writeFileSync(f, JSON.stringify(nomi));
  return { sitemap, A: A.length, B: tutte.filter((p) => p.livello !== 'A' && (pagFissa(p) || p.ana)).length, fermate };
}
if (process.argv[1]?.endsWith('aziende-nuove.mjs')) { const r = scriviNuove(process.argv[2] || '_site', { sito: 'https://pagainchiaro.it' }); console.log(`livello A ${r.A}, livello B ${r.B}, sitemap ${r.sitemap.length}, cifre fermate ${r.fermate.length}`); }
