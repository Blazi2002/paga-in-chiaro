// Pagine per Google: /lavoro/<posto>/<settore>/ e /stipendi/<settore o città>/. Le scrive prepara-sito.mjs con la sezione "pagine-google" accesa.
// Niente dati strutturati JobPosting: Google li ammette solo su pagine con un solo annuncio, non sugli elenchi (guida JobPosting, letta il 24/12).
// Qui c'è solo il percorso della pagina (BreadcrumbList).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { esc, numero, dataLunga } from '../src/ui.js';
import { decodifica } from '../src/formato.js';
import { tipico } from '../src/aziende.js';
import { grafico } from '../src/quanto-paga.js';
import { pagineLavoro, pagineStipendi, perChiave, mestieriDi, quanteAziende, aCitta, inRegione, MIN_SCHEDE } from '../src/pagine.js';
import { cornice, documento, elencoRuoli, paginaVuota, STILE, cifra, parola } from './aziende.mjs';
import { caricaViste, inAttesa } from './pagine-viste.mjs';
import { togliSezioni, sezioni } from './sezione.mjs';

const REGIONI_IN = { 'Lazio': 'nel Lazio', 'Piemonte': 'in Piemonte', 'Veneto': 'in Veneto', 'Marche': 'nelle Marche', 'Molise': 'in Molise', 'Abruzzo': 'in Abruzzo' };
const VOCALE = /^A/i;
const corto = (l) => String(l).split('/')[0]; // "Bolzano/Bozen"
export const inPosto = (p) => (p.tipo === 'regione' ? REGIONI_IN[p.luogo] || `in ${p.luogo}` : `${VOCALE.test(p.luogo) ? 'ad' : 'a'} ${corto(p.luogo)}`);
const briciole = (sito, l) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: l.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${sito}${u}` })) });
const STILE_P = `.per{list-style:none;margin:0;padding:0}.per li{display:flex;justify-content:space-between;gap:14px;border-top:1px solid var(--line);padding:9px 0}.per li span{color:var(--grey);font-size:14.5px;display:block}.per b{white-space:nowrap;font-stretch:108%}.colonne{columns:3;column-gap:52px;list-style:none;margin:0;padding:0}.colonne li{break-inside:avoid;padding:7px 0}.hero h1.lungo{font-size:clamp(34px,5vw,62px);max-width:22ch}@media(max-width:900px){.colonne{columns:2}}@media(max-width:640px){.colonne{columns:1}}`;
const hero = (h1, che) => `<section class="band hero nero"><div class="wrap"><h1 class="lungo">${h1}</h1><p class="che">${che}</p></div></section>`;
const fonte = (t, agg, aziende) => `${parola(t.n, 'annuncio', 'annunci')} a tempo pieno con la RAL annua completa, di ${parola(aziende, 'azienda', 'aziende')}, aggiornati al ${dataLunga(agg)}. Fonte: i siti ufficiali delle aziende e delle agenzie.`;
const numeri = (t) => `<dl class="quattro"><div><dt>Minimo</dt><dd>${cifra(t.min)}</dd></div><div><dt>Stipendio tipico</dt><dd>${cifra(t.mediana)}</dd></div><div><dt>Media</dt><dd>${cifra(t.media)}</dd></div><div><dt>Massimo</dt><dd>${cifra(t.max)}</dd></div></dl>`;
const senzaL = (t) => (t.senzaLordo ? ` ${numero(t.senzaLordo)} su ${numero(t.n)} non ${t.senzaLordo === 1 ? 'scrive “lordo”: lo contiamo come lordo' : 'scrivono “lordo”: li contiamo come lordi'}, come si usa in Italia.` : '');
const righe = (l) => `<ul class="per">${l.map((x) => `<li><div>${x.url ? `<a href="${x.url}">${esc(x.nome)}</a>` : esc(x.nome)}<span>${parola(x.n, 'annuncio', 'annunci')}</span></div><b>${cifra(x.mediana)}</b></li>`).join('')}</ul>`;
const cercaDi = (p) => `/?${new URLSearchParams({ settore: p.area, [p.tipo]: p.luogo })}`;

export function paginaLavoro(p, { tutte, stipendi, aggiornato, lavori, c, sito }) {
  const t = tipico(p.annunci, lavori); const az = quanteAziende(t.annunci); const basta = t.basta && az >= 3; const n = p.annunci.length; const posto = inPosto(p);
  const titolo = `Lavoro ${posto}, ${p.area}: annunci con lo stipendio`; const canonico = `/lavoro/${p.slug}/`;
  const stessoPosto = tutte.filter((q) => q !== p && q.luogo === p.luogo && q.tipo === p.tipo); const stessoSettore = tutte.filter((q) => q !== p && q.area === p.area).sort((a, b) => b.annunci.length - a.annunci.length).slice(0, 12);
  const s = stipendi.find((x) => x.tipo === 'settore' && x.nome === p.area); const sc = stipendi.find((x) => x.tipo === 'citta' && x.nome === p.luogo);
  const link = (l, nome) => `<ul class="per">${l.map((q) => `<li><a href="/lavoro/${q.slug}/">${esc(nome(q))}</a><span>${numero(q.annunci.length)}</span></li>`).join('')}</ul>`;
  const corpo = `
<main class="azp">
  ${hero(`Lavoro ${esc(posto)}: ${esc(p.area)}`, `<b>${parola(n, 'posto', 'posti')}</b> di ${parola(quanteAziende(p.annunci), 'azienda', 'aziende')}, tutti con lo stipendio scritto nell’annuncio. Aggiornato al ${dataLunga(aggiornato)}.`)}
  <section class="band qp"><div class="wrap">
    ${basta ? `<p class="frase">Stipendio tipico offerto: <mark class="ev">${cifra(t.mediana)}</mark> <span>lordi l’anno.</span></p><p class="spiega">È la mediana: metà offre di più, metà di meno. ${fonte(t, aggiornato, az)}${senzaL(t)}</p>${numeri(t)}` : `<p class="spiega">Per calcolare lo stipendio tipico servono almeno 5 annunci a tempo pieno con la RAL completa, di 3 aziende: qui sono ${numero(t.n)}. Le cifre di ogni annuncio sono qui sotto.</p>`}
    <div class="due"><div><h2>Annunci aperti</h2><p class="small m0">Ogni titolo porta all’annuncio originale.</p>${elencoRuoli([...p.schede].sort((a, b) => (b.data || '').localeCompare(a.data || '')), 25, true)}</div>
    <aside class="lato"><section><p><a class="btn" href="${esc(cercaDi(p))}">Cerca con i filtri</a></p></section>
      ${s || sc ? `<section><h2>Stipendi</h2><ul class="per">${s ? `<li><a href="/stipendi/${s.slug}/">${esc(p.area)} in Italia</a><b>${cifra(s.stato.mediana)}</b></li>` : ''}${sc ? `<li><a href="/stipendi/${sc.slug}/">${esc(p.luogo)}, tutti i settori</a><b>${cifra(sc.stato.mediana)}</b></li>` : ''}</ul></section>` : ''}
      ${stessoPosto.length ? `<section><h2>Altri settori ${esc(posto)}</h2>${link(stessoPosto, (q) => q.area)}</section>` : ''}
      ${stessoSettore.length ? `<section><h2>${esc(p.area)} altrove</h2>${link(stessoSettore, (q) => q.luogo)}</section>` : ''}
      <section><p><a href="/lavoro/">Tutti i posti e i settori</a></p></section></aside></div>
  </div></section>
</main>`;
  return documento({ titolo, descrizione: `${parola(n, 'posto aperto', 'posti aperti')} ${posto} nel settore ${p.area}, tutti con lo stipendio scritto${basta ? `. RAL tipica offerta: ${cifra(t.mediana)}` : ''}. Link all’annuncio originale, senza account.`, canonico, corpo, c, sito, stile: '/lavoro/stile.css', dati: briciole(sito, [['Paga in chiaro', '/'], ['Lavoro', '/lavoro/'], [`${p.area}, ${p.luogo}`, canonico]]) });
}
export function paginaStipendi(p, { tutte, lavoro, aggiornato, lavori, c, sito }) {
  const t = p.stato; const sett = p.tipo === 'settore'; const dove = sett ? '' : inPosto({ tipo: 'citta', luogo: p.nome }); const canonico = `/stipendi/${p.slug}/`;
  const titolo = sett ? `Stipendi ${p.nome}: quanto offrono gli annunci` : `Stipendi ${dove}: quanto offrono gli annunci`;
  const altre = perChiave(p.annunci, sett ? 'citta' : 'area', lavori).map((x) => { const q = lavoro.find((y) => y.tipo === 'citta' && (sett ? y.luogo === x.nome && y.area === p.nome : y.luogo === p.nome && y.area === x.nome)); return { ...x, url: q ? `/lavoro/${q.slug}/` : '' }; });
  const mest = sett ? mestieriDi(p.annunci, lavori) : [];
  const corpo = `
<main class="azp">
  ${hero(sett ? `Stipendi: ${esc(p.nome)}` : `Stipendi ${esc(dove)}`, `Quanto offrono gli annunci aperti${sett ? ' in Italia' : ''}. Calcolato solo sulle cifre scritte dalle aziende, aggiornato al ${dataLunga(aggiornato)}.`)}
  <section class="band qp"><div class="wrap">
    <p class="frase">Stipendio tipico offerto: <mark class="ev">${cifra(t.mediana)}</mark> <span>lordi l’anno.</span></p>
    <p class="spiega">È la mediana: metà offre di più, metà di meno. ${fonte(t, aggiornato, t.aziende)} Restano fuori part-time, stage, minimi del contratto e cifre che comprendono il variabile.${senzaL(t)}</p>
    ${t.dominante ? `<p class="allarga">Più di metà degli annunci è di ${esc(t.dominante)}: la cifra dice soprattutto quanto offre lei.</p>` : ''}
    ${numeri(t)}
    <div class="due"><div><h2>Stipendi offerti, un punto per annuncio</h2><div class="g-larga">${grafico(t, true)}</div><div class="g-stretta">${grafico(t, false)}</div>
      ${mest.length ? `<div class="blocco-az"><h2>Per mestiere, in Italia</h2>${righe(mest.map((m) => ({ ...m, url: `/?mestiere=${m.id}#quanto-paga` })))}</div>` : ''}
      ${altre.length ? `<div class="blocco-az"><h2>${sett ? 'Per città' : 'Per settore'}</h2><p class="small m0">Solo dove ci sono almeno ${MIN_SCHEDE} annunci di 3 aziende.</p>${righe(altre)}</div>` : ''}</div>
    <aside class="lato"><section><h2>${sett ? 'Altri settori' : 'Altre città'}</h2><ul class="per">${tutte.filter((q) => q !== p && q.tipo === p.tipo).sort((a, b) => b.stato.n - a.stato.n).slice(0, 16).map((q) => `<li><a href="/stipendi/${q.slug}/">${esc(q.nome)}</a><b>${cifra(q.stato.mediana)}</b></li>`).join('')}</ul></section><section><p><a href="/stipendi/">Tutti gli stipendi</a></p></section></aside></div>
  </div></section>
</main>`;
  return documento({ titolo, descrizione: `RAL tipica offerta${sett ? ` nel settore ${p.nome}` : ` ${dove}`}: ${cifra(t.mediana)}, da ${cifra(t.min)} a ${cifra(t.max)}. Calcolata su ${numero(t.n)} annunci aperti con la cifra scritta.`, canonico, corpo, c, sito, stile: '/lavoro/stile.css', dati: briciole(sito, [['Paga in chiaro', '/'], ['Stipendi', '/stipendi/'], [p.nome, canonico]]) });
}
function indice({ titolo, h1, che, blocchi, canonico, descrizione, c, sito }) {
  return documento({ titolo, descrizione, canonico, c, sito, stile: '/lavoro/stile.css', corpo: `\n<main class="azp">${hero(h1, che)}<section class="band qp"><div class="wrap">${blocchi.filter((b) => b.voci.length).map((b) => `<div class="blocco-az"><h2>${esc(b.nome)}</h2><ul class="colonne">${b.voci.map(([u, t, d]) => `<li><a href="${u}">${esc(t)}</a> <span class="small">${esc(d)}</span></li>`).join('')}</ul></div>`).join('')}</div></section></main>` });
}
export function scriviPagine(dest, { sito, elenco = 'data/elenco.json', index = readFileSync('index.html', 'utf8'), accese = sezioni(), viste = caricaViste(), oggi = new Date().toISOString().slice(0, 10) } = {}) {
  const dati = decodifica(JSON.parse(readFileSync(elenco, 'utf8'))); if (dati.esempio) return []; const aggiornato = dati.aggiornato; const lavori = dati.annunci.filter((a) => !a.stage && !a.pubblico);
  const html = togliSezioni(index, { ...accese, 'pagine-google': true }); const c = cornice(html, ''); const lavoro = pagineLavoro(dati.annunci); const stipendi = pagineStipendi(dati.annunci); const pagine = []; const perNome = (a, b) => a.localeCompare(b, 'it');
  const scrivi = (u, h) => { mkdirSync(`${dest}${u}`, { recursive: true }); writeFileSync(`${dest}${u}index.html`, h); pagine.push(u); };
  const base = { aggiornato, lavori, c, sito };
  scrivi('/lavoro/', indice({ titolo: 'Lavoro per città e settore: annunci con lo stipendio', h1: 'Lavoro per città e settore', che: `Solo combinazioni con almeno ${MIN_SCHEDE} annunci e lo stipendio scritto. Aggiornato al ${dataLunga(aggiornato)}.`, canonico: '/lavoro/', descrizione: `Annunci di lavoro con lo stipendio scritto, divisi per città, regione e settore: ${numero(lavoro.length)} pagine aggiornate ogni notte.`, c, sito,
    blocchi: [...new Set(lavoro.map((p) => p.luogo + '|' + p.tipo))].sort((a, b) => (a.endsWith('regione') - b.endsWith('regione')) || perNome(a, b)).map((k) => { const [luogo, tipo] = k.split('|'); return { nome: luogo, voci: lavoro.filter((p) => p.luogo === luogo && p.tipo === tipo).sort((a, b) => perNome(a.area, b.area)).map((p) => [`/lavoro/${p.slug}/`, p.area, numero(p.annunci.length)]) }; }) }));
  scrivi('/stipendi/', indice({ titolo: 'Stipendi offerti per settore e città', h1: 'Stipendi per settore e città', che: `Quanto offrono gli annunci aperti, dalle cifre scritte dalle aziende. RAL lorda annua, aggiornata al ${dataLunga(aggiornato)}.`, canonico: '/stipendi/', descrizione: `Stipendio tipico offerto in ${numero(stipendi.filter((p) => p.tipo === 'settore').length)} settori e ${numero(stipendi.filter((p) => p.tipo === 'citta').length)} città, calcolato dagli annunci aperti con la RAL scritta.`, c, sito,
    blocchi: [['settore', 'Settori'], ['citta', 'Città']].map(([k, nome]) => ({ nome, voci: stipendi.filter((p) => p.tipo === k).sort((a, b) => perNome(a.nome, b.nome)).map((p) => [`/stipendi/${p.slug}/`, p.nome, cifra(p.stato.mediana)]) })) }));
  for (const p of lavoro) scrivi(`/lavoro/${p.slug}/`, paginaLavoro(p, { ...base, tutte: lavoro, stipendi }));
  for (const p of stipendi) scrivi(`/stipendi/${p.slug}/`, paginaStipendi(p, { ...base, tutte: stipendi, lavoro }));
  // scese sotto il minimo: 60 giorni con "nessun annuncio al momento" e noindex, fuori da indici e sitemap (Christian, 24/12, 13:42)
  const vuota = (u, x) => { mkdirSync(`${dest}${u}`, { recursive: true }); writeFileSync(`${dest}${u}index.html`, paginaVuota({ ...x, canonico: u, stile: '/lavoro/stile.css', c, sito })); };
  for (const v of inAttesa(viste, 'lavoro', new Set(lavoro.map((p) => p.slug)), oggi)) {
    const n = lavori.filter((a) => a.area === v.area && (v.tipo === 'citta' ? aCitta(a, v.luogo) : inRegione(a, v.luogo))).length;
    vuota(`/lavoro/${v.slug}/`, { titolo: `Lavoro ${inPosto(v)}, ${v.area}: annunci con lo stipendio`, h1: `Lavoro ${inPosto(v)}: ${v.area}`, cerca: cercaDi(v), n, ...(n >= MIN_SCHEDE ? { che: `Al momento ${numero(n)} annunci, da vedere con la ricerca.` } : {}), altre: ['/lavoro/', 'Tutti i posti e i settori'] });
  }
  for (const v of inAttesa(viste, 'stipendi', new Set(stipendi.map((p) => p.slug)), oggi)) {
    const sett = v.tipo === 'settore'; const dove = sett ? '' : inPosto({ tipo: 'citta', luogo: v.nome }); const n = lavori.filter((a) => (sett ? a.area : a.citta) === v.nome).length;
    vuota(`/stipendi/${v.slug}/`, { titolo: sett ? `Stipendi ${v.nome}: quanto offrono gli annunci` : `Stipendi ${dove}: quanto offrono gli annunci`, h1: sett ? `Stipendi: ${v.nome}` : `Stipendi ${dove}`, cerca: `/?${new URLSearchParams({ [sett ? 'settore' : 'citta']: v.nome })}`, n,
      ...(n ? { che: n === 1 ? 'Al momento c’è un solo annuncio: non basta per calcolare lo stipendio tipico.' : `Al momento gli annunci sono ${numero(n)}: quelli con la RAL annua completa sono troppo pochi per calcolare lo stipendio tipico.` } : {}), altre: ['/stipendi/', 'Tutti gli stipendi'] });
  }
  writeFileSync(`${dest}/lavoro/stile.css`, c.css + STILE + STILE_P);
  return pagine;
}
