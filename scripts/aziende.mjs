// Pagine delle aziende: /aziende/ (ricerca per nome) e /aziende/<nome>/ (24/12, 01:47). Solo dai dati già pubblicati (data/elenco.json).
// Le scrive prepara-sito.mjs quando la sezione "aziende" è accesa (sources/sezioni.json). Stile, testata e piè di pagina vengono da index.html:
// se cambia il sito, cambiano anche queste pagine.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { esc, euro, numero, dataLunga } from '../src/ui.js';
import { decodifica } from '../src/formato.js';
import { perAzienda, riassunto, nomiVicini, MIN_PAGINA } from '../src/aziende.js';
import { MIN_ANNUNCI } from '../src/mestieri.js';
import { cifraGrande } from '../src/cerca.js';
import { nomiPosti, quanteCitta } from '../src/gruppi.js';
import { grafico } from '../src/quanto-paga.js';
import { delGruppoEscluso } from '../src/gruppo-escluso.js';
import { togliSezioni, sezioni } from './sezione.mjs';
import { caricaViste, inAttesa, puoRestare } from './pagine-viste.mjs';

const leggi = (f, se) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return se; } };
export const parola = (n, uno, tanti) => `${numero(n)} ${n === 1 ? uno : tanti}`;
export const cifra = (v) => euro(Math.round(v));
export const titoloPagina = (nome) => `Lavorare in ${nome}: stipendi e annunci aperti`;
const cercaDi = (nome) => `/?q=${encodeURIComponent(nome)}`;

// --- cornice: da index.html, con gli indirizzi che partono dalla radice
export function cornice(index, attuale = '/aziende/') {
  const css = index.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/url\(assets\//g, 'url(/assets/');
  const prendi = (re) => index.match(re)[0];
  const radice = (h) => h.replace(/href="#"/g, 'href="/"').replace(/href="#([\w-]+)"/g, 'href="/#$1"').replace(/href="(?!https?:|\/|#)([^"]+)"/g, 'href="/$1"');
  const testata = radice(prendi(/<header class="band top nero">[\s\S]*?<\/header>/)).replace(`<a href="${attuale}"`, `<a aria-current="page" href="${attuale}"`);
  const piede = radice(prendi(/<footer class="band">[\s\S]*?<\/footer>/)).replace(/\s*<p id="nota-inpa"[\s\S]*?<\/p>/, '');
  return { css, testata, piede };
}
export const STILE = `
.azp h2{font-size:27px;margin:0 0 6px}.azp .blocco-az{padding-top:30px}.azp h3{font-size:20px;padding:22px 0 8px;display:flex;justify-content:space-between;gap:12px;align-items:baseline}.azp h3 span{font:400 14.5px/1.3 var(--sans);letter-spacing:0;color:var(--grey);white-space:nowrap}
.hero h1.az-nome{font-size:clamp(40px,7vw,88px);overflow-wrap:anywhere}.hero .che{margin-top:14px;font-size:19px;color:var(--grey);max-width:60ch}.hero .che b{color:var(--ink);font-weight:640}
.ruoli{list-style:none;margin:0;padding:0;border-bottom:1px solid var(--line)}.ruoli>li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:1px 18px;padding:11px 0;border-top:1px solid var(--line)}.ruoli>li>a{font-weight:600;overflow-wrap:anywhere}.ruoli b{grid-column:2;grid-row:1;font-stretch:108%;white-space:nowrap;text-align:right}.ruoli .sotto{color:var(--grey);font-size:14.5px;grid-column:1}.ruoli .sotto.d{grid-column:2;text-align:right}
.ruoli details{grid-column:1/-1;font-size:14.5px}.ruoli summary,.azp .altri-r>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;text-decoration:underline;text-underline-offset:3px;list-style:none}.ruoli summary::-webkit-details-marker,.azp .altri-r>summary::-webkit-details-marker{display:none}.ruoli .link-posti{list-style:none;margin:0;padding:0;columns:3;column-gap:24px}.ruoli .link-posti li{break-inside:avoid;padding:7px 0}.altri-r .ruoli{border-top:0}
.lato{border-left:1px solid var(--line);padding-left:40px}.lato h2{font-size:23px}.lato section+section{margin-top:28px}.voci{list-style:none;margin:0;padding:0}.voci li{display:flex;justify-content:space-between;gap:14px;padding:8px 0;border-top:1px solid var(--line)}.voci li span{color:var(--grey);white-space:nowrap}.lato p{margin:0 0 8px;font-size:15.5px}
.g-stretta{display:none}
.avv{border-top:1px solid var(--ink);margin-top:36px;padding-top:14px}.avv p{max-width:72ch;margin:0 0 8px}
.cerca-az{display:block;background:#fff;color:#0b0c0e;margin-top:24px;padding:5px;color-scheme:light}.cerca-az label{display:block;padding:8px 14px 0;font-size:14px;color:#43484f}.cerca-az input{width:100%;border:0;background:none;color:#0b0c0e;font-size:22px;font-weight:500;padding:2px 14px 12px}.cerca-az input::placeholder{color:#43484f}.cerca-az input:focus-visible{outline:2px solid #0b0c0e;outline-offset:-3px}
.el-az{list-style:none;margin:0;padding:0;columns:3;column-gap:52px;column-rule:1px solid var(--line)}.el-az li{break-inside:avoid;border-bottom:1px solid var(--line);padding:11px 0;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 12px}.el-az a{font-weight:640;overflow-wrap:anywhere}.el-az span{grid-column:1;color:var(--grey);font-size:14.5px}.el-az b{grid-column:2;grid-row:1;font-stretch:108%;white-space:nowrap}.poche{line-height:2.1;max-width:none}
@media(max-width:1020px){.el-az{columns:2}.ruoli .link-posti{columns:2}}
@media(max-width:900px){.lato{border-left:0;padding:34px 0 0}.azp h2{font-size:25px}}
@media(max-width:640px){.g-larga{display:none}.g-stretta{display:block}.el-az{columns:1}.ruoli .link-posti{columns:1}.hero .che{font-size:17px}.quattro{grid-template-columns:1fr 1fr}.quattro>div:nth-child(3){border-left:0;padding-left:0}.quattro>div:nth-child(n+3){border-top:1px solid var(--line)}}
`;
const EMAIL = '<span class="email" data-u="pagainchiaro.contatti" data-d="gmail.com">pagainchiaro.contatti [chiocciola] gmail [punto] com</span>';
const COMPONI = "for(const e of document.querySelectorAll('.email')){const a=document.createElement('a');const i=e.dataset.u+'\\u0040'+e.dataset.d;a.href='mail'+'to:'+i;a.textContent=i;e.replaceChildren(a)}";

export function documento({ titolo, descrizione, canonico, corpo, c, sito, script = '', stile = '/aziende/stile.css', dati = null, noindex = false, sorgente = null }) {
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(titolo)}</title>
<meta name="description" content="${esc(descrizione)}">
<link rel="canonical" href="${sito}${canonico}">${noindex ? '\n<meta name="robots" content="noindex">' : ''}
<meta property="og:title" content="${esc(titolo)}"><meta property="og:description" content="${esc(descrizione)}"><meta property="og:type" content="website"><meta property="og:url" content="${sito}${canonico}"><meta property="og:image" content="${sito}/assets/condivisione.png">
<link rel="preload" href="/assets/font/archivo-latin-wdth-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/assets/icona.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/icona-180.png">
<link rel="stylesheet" href="${stile}">${dati ? `\n<script type="application/ld+json">${JSON.stringify(dati).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
${c.testata}
${corpo}
${c.piede}
<script>${COMPONI}${script}</script>${sorgente ? `\n<script type="module" src="${sorgente}"></script>` : ''}
</body>
</html>
`;
}

// --- pagina di un'azienda
const luogo = (a) => (a.posti ? `${numero(a.posti.length)} posti${quanteCitta(a.posti) > 1 ? ` in ${numero(quanteCitta(a.posti))} città` : a.citta ? `, ${a.citta}` : ''}` : a.sedi?.length > 1 ? `${numero(a.sedi.length)} città: ${a.sedi.slice(0, 3).map((s) => s.comune).join(', ')}${a.sedi.length > 3 ? ' e altre' : ''}` : a.citta ? `${a.citta}${a.provincia ? ` (${a.provincia})` : ''}` : a.regione || (a.modalita === 'Da remoto' ? 'Italia, da remoto' : 'sede nell’annuncio'));
function voceRuolo(a, chi) {
  const c = cifraGrande(a); const nomi = a.posti ? nomiPosti(a.posti) : null; const link = (url, testo) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(testo)}</a>`;
  const piu = [chi ? `${a.tramite && a.cliente ? a.cliente : a.azienda}${a.tramite ? ', tramite agenzia' : ''}` : '', luogo(a), a.partTime ? 'part-time' : '', a.contratto && !/^(?:Indeterminato|Stage)$/i.test(a.contratto) ? a.contratto.toLowerCase() : '', a.protette ? 'categorie protette' : ''].filter(Boolean).join(', ');
  return `<li>${link(a.posti ? a.posti[0].url : a.url, a.titolo)}<b>${esc(c.testo)}</b><span class="sotto">${esc(piu)}</span><span class="sotto d">${esc(a.ral.minimoCcnl ? 'minimo del contratto' : a.ral.periodo === 'anno' ? (a.ral.tipo === 'non indicato' ? 'lordo non scritto' : a.compreso ? 'variabile compreso' : a.extra ? 'più variabile' : '') : a.stage ? 'al mese' : { mese: 'al mese', giorno: 'al giorno', ora: 'all’ora' }[a.ral.periodo] || '')}</span>${a.posti ? `<details><summary>Un link per ogni posto</summary><ul class="link-posti">${a.posti.map((p, i) => `<li>${link(p.url, nomi[i])}</li>`).join('')}</ul></details>` : ''}</li>`;
}
export const elencoRuoli = (l, primi = 6, chi = false) => `<ul class="ruoli">${l.slice(0, primi).map((a) => voceRuolo(a, chi)).join('')}</ul>${l.length > primi ? `<details class="altri-r"><summary>${l.length - primi === 1 ? 'Un’altra scheda' : `Altre ${numero(l.length - primi)} schede`}</summary><ul class="ruoli">${l.slice(primi).map((a) => voceRuolo(a, chi)).join('')}</ul></details>` : ''}`;
const voci = (l, primi, unita = '') => `<ul class="voci">${l.slice(0, primi).map((x) => `<li>${esc(x.nome)}<span>${numero(x.n)}${unita}</span></li>`).join('')}</ul>${l.length > primi ? `<details class="altri-r"><summary>Altre ${numero(l.length - primi)}</summary><ul class="voci">${l.slice(primi).map((x) => `<li>${esc(x.nome)}<span>${numero(x.n)}${unita}</span></li>`).join('')}</ul></details>` : ''}`;

export function paginaAzienda(r, { aggiornato, dal, c, sito }) {
  const t = r.tipico; const chi = r.agenzia ? 'negli annunci di questa agenzia' : `in ${r.nome}`;
  const nonContati = r.lavori - t.n;
  const paga = t.basta ? `
      <p class="frase">Stipendio tipico offerto: <mark class="ev">${cifra(t.mediana)}</mark> <span>lordi l’anno.</span></p>
      <p class="spiega">È la mediana di ${parola(t.n, 'annuncio', 'annunci')} a tempo pieno con la RAL annua completa: metà offre di più, metà di meno.${r.agenzia ? ' Sono quasi sempre stipendi offerti dalle aziende clienti.' : ''} ${nonContati > 0 ? `${nonContati === 1 ? 'Un annuncio non entra' : `${numero(nonContati)} annunci non entrano`} nel conto: part-time, paghe al mese o all’ora, cifre non complete, minimi del contratto, o lo stesso annuncio in più città, che vale una volta sola.` : ''}</p>
      ${t.senzaLordo ? `<p class="spiega">${numero(t.senzaLordo)} ${t.senzaLordo === 1 ? 'annuncio' : 'annunci'} su ${numero(t.n)} non ${t.senzaLordo === 1 ? 'scrive “lordo”: lo contiamo come lordo' : 'scrivono “lordo”: li contiamo come lordi'}, come si usa in Italia.</p>` : ''}
      <dl class="quattro"><div><dt>Minimo</dt><dd>${cifra(t.min)}</dd></div><div><dt>Stipendio tipico</dt><dd>${cifra(t.mediana)}</dd></div><div><dt>Media</dt><dd>${cifra(t.media)}</dd></div><div><dt>Massimo</dt><dd>${cifra(t.max)}</dd></div></dl>`
    : `
      <p class="frase">Stipendio tipico: dati insufficienti.</p>
      <p class="spiega">${t.n === 0 ? 'Nessun annuncio è' : t.n === 1 ? 'Un solo annuncio è' : `Solo ${numero(t.n)} annunci sono`} a tempo pieno con la RAL annua completa: per calcolarlo ne servono almeno ${MIN_ANNUNCI}. ${r.minimi * 2 > r.lavori ? `${r.minimi === r.lavori ? 'Tutti gli' : 'Quasi tutti gli'} annunci scrivono il minimo del contratto collettivo, non la paga offerta. `.replace('Quasi tutti gli', `${numero(r.minimi)}`) : ''}Le cifre scritte in ogni annuncio sono qui sotto.</p>`;
  const corpo = `
<main class="azp">
  <section class="band hero nero"><div class="wrap">
    <h1 class="az-nome">${esc(r.nome)}</h1>
    <p class="che">${r.agenzia ? `<b>Agenzia.</b> ${r.perSe ? `Tranne ${numero(r.perSe)}, gli` : 'Gli'} annunci sono per aziende clienti. ` : ''}<b>${parola(r.n, 'annuncio aperto', 'annunci aperti')}</b> con lo stipendio scritto${r.nStage ? `, di cui ${numero(r.nStage)} stage` : ''}. Pagina non ufficiale, dati dagli annunci pubblici del ${dataLunga(aggiornato)}.</p>
  </div></section>
  <section class="band qp"><div class="wrap">${paga}
    <div class="due"><div>
      ${t.basta ? `<h2>Stipendi offerti, un punto per annuncio</h2><div class="g-larga">${grafico(t, true)}</div><div class="g-stretta">${grafico(t, false)}</div><p class="small">Per le fasce contiamo il punto a metà; minimo e massimo sono gli estremi scritti negli annunci.</p>` : ''}
      ${r.ruoli.length ? `<div class="${t.basta ? 'blocco-az' : ''}"><h2>Ruoli aperti</h2><p class="small m0">${r.schede < r.lavori ? `${parola(r.lavori, 'posto', 'posti')} in ${parola(r.schede, 'scheda', 'schede')}: lo stesso annuncio in più città sta in una scheda sola. ` : ''}Ogni titolo porta all’annuncio originale.</p>
      ${r.ruoli.map((g) => `<h3>${esc(g.area)} <span>${parola(g.posti, 'posto', 'posti')}</span></h3>${elencoRuoli(g.schede, r.ruoli.length > 3 ? 4 : 8)}`).join('')}</div>` : ''}
      ${r.stage.length ? `<div class="blocco-az"><h2>Stage</h2><p class="small m0">Il rimborso è quello scritto nell’annuncio. Non entra nello stipendio tipico.</p>${elencoRuoli(r.stage, 8)}</div>` : ''}
    </div><aside class="lato">
      <section><h2>Città</h2>${r.citta.length ? voci(r.citta, 10) : '<p>Gli annunci non scrivono la città.</p>'}${r.senzaCitta && r.citta.length ? `<p class="small">${r.senzaCitta === 1 ? 'Un annuncio non scrive la città.' : `${numero(r.senzaCitta)} annunci non scrivono la città.`}</p>` : ''}</section>
      <section><h2>Benefit citati</h2>${r.benefit.length ? `<p class="small">In quanti annunci su ${numero(r.n)} compaiono.</p>${voci(r.benefit, 14)}` : '<p>Nessun benefit scritto negli annunci aperti oggi.</p>'}</section>
      ${dal ? `<section><h2>La seguiamo dal</h2><p>${dataLunga(dal)}. ${r.agenzia ? 'L’agenzia' : 'L’azienda'} potrebbe avere altri annunci senza stipendio scritto: qui non ci sono.</p></section>` : ''}
      <section><p><a class="btn" href="${cercaDi(r.nome)}">Cerca tra i suoi annunci</a></p><p><a href="/aziende/">Tutte le aziende</a></p></section>
    </aside></div>
    <div class="avv"><p><b>Pagina non ufficiale, dati dagli annunci pubblici.</b> Non è collegata a ${esc(r.nome)} e non contiene giudizi. Le cifre sono quelle offerte negli annunci aperti, non quelle pagate a chi ci lavora già.</p><p>Hai visto un errore o rappresenti ${r.agenzia ? 'l’agenzia' : 'l’azienda'}? Scrivi a ${EMAIL}: correggiamo o togliamo entro 48 ore.</p></div>
  </div></section>
</main>`;
  const descrizione = `${parola(r.n, 'annuncio aperto', 'annunci aperti')} ${chi} con lo stipendio scritto${t.basta ? `: RAL tipica offerta ${cifra(t.mediana)}` : ''}. Ruoli, città${r.nStage ? ', stage' : ''} e benefit. Pagina non ufficiale, dati dagli annunci pubblici.`;
  return documento({ titolo: titoloPagina(r.nome), descrizione, canonico: `/aziende/${r.slug}/`, corpo, c, sito, noindex: poca(r) });
}
// Con meno di 5 annunci e senza lo stipendio tipico la pagina dice poco: si vede sul sito, ma resta fuori da Google e dalla sitemap (Christian, 24/12)
export const MIN_GOOGLE = 5;
export const poca = (r) => r.n < MIN_GOOGLE && !r.tipico.basta;

// --- pagina scesa sotto il minimo: per 60 giorni resta, senza Google (scripts/pagine-viste.mjs)
export function paginaVuota({ titolo, h1, canonico, cerca, n = 0, che = null, altre, avviso = '', stile, c, sito }) {
  che ??= n ? `Al momento ${n === 1 ? 'c’è solo un annuncio' : `ci sono solo ${numero(n)} annunci`} con lo stipendio scritto: troppo pochi per questa pagina.` : 'Nessun annuncio al momento.';
  const corpo = `
<main class="azp">
  <section class="band hero nero"><div class="wrap"><h1 class="az-nome">${esc(h1)}</h1><p class="che">${che}</p></div></section>
  <section class="band qp"><div class="wrap">
    <p class="spiega">La pagina si riempie da sola quando tornano abbastanza annunci con lo stipendio scritto.</p>
    <p>${n ? `<a class="btn" href="${esc(cerca)}">${n === 1 ? 'Vedi l’annuncio' : 'Vedi gli annunci'}</a>` : '<a class="btn" href="/">Cerca tra tutti gli annunci</a>'}</p><p><a href="${altre[0]}">${esc(altre[1])}</a></p>${avviso}
  </div></section>
</main>`;
  return documento({ titolo, descrizione: che, canonico, corpo, c, sito, noindex: true, ...(stile ? { stile } : {}) });
}

// --- elenco con la ricerca per nome (senza JavaScript resta l'elenco completo)
const CERCA_NOME = "{const q=document.getElementById('cerca-nome'),p=s=>s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/[^a-z0-9]+/g,'');const l=[...document.querySelectorAll('[data-n]')],v=document.getElementById('nessuna'),t=document.getElementById('poche-tit');const f=()=>{const k=p(q.value);let n=0,m=0;for(const e of l){const si=!k||e.dataset.n.includes(k);e.hidden=!si;if(si){n++;if(e.tagName!=='LI')m++}}v.hidden=n>0;t.hidden=!m};q.addEventListener('input',f);q.form.addEventListener('submit',e=>{e.preventDefault();const x=l.filter(e=>!e.hidden&&e.tagName==='LI');if(x.length===1)location.href=x[0].querySelector('a').href});if(q.value)f()}";
const attaccato = (r) => [r.nome, ...r.nomi].map((n) => n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '')).join('|');
export function paginaElenco(grandi, piccole, { aggiornato, c, sito }) {
  const ord = (l) => [...l].sort((a, b) => a.nome.localeCompare(b.nome, 'it', { sensitivity: 'base' }));
  const corpo = `
<main class="azp">
  <section class="band hero nero"><div class="wrap"><h1>Aziende</h1><p class="che">${parola(grandi.length, 'azienda', 'aziende')} con almeno ${MIN_PAGINA} annunci aperti e lo stipendio scritto. Per ognuna: stipendio tipico offerto, ruoli, città e benefit.</p>
    <form class="cerca-az" role="search"><label for="cerca-nome">Nome dell’azienda</label><input id="cerca-nome" type="search" placeholder="scrivi un nome" autocomplete="off" enterkeyhint="search"></form></div></section>
  <section class="band qp"><div class="wrap">
    <p class="small">La cifra è lo stipendio tipico offerto negli annunci a tempo pieno, lordo l’anno. Manca quando i dati sono insufficienti. Pagine non ufficiali, dati dagli annunci pubblici del ${dataLunga(aggiornato)}.</p>
    <ul class="el-az">${ord(grandi).map((r) => `<li data-n="${esc(attaccato(r))}"><a href="/aziende/${r.slug}/">${esc(r.nome)}</a>${r.tipico.basta ? `<b>${cifra(r.tipico.mediana)}</b>` : ''}<span>${r.agenzia ? 'agenzia, ' : ''}${parola(r.n, 'annuncio', 'annunci')}</span></li>`).join('')}</ul>
    <div id="nessuna" class="vuoto" hidden><p>Nessuna azienda con questo nome ha oggi annunci con lo stipendio scritto.</p><a href="/">Cerca tra tutti gli annunci</a></div>
    ${piccole.length ? `<div class="blocco-az" id="poche-tit"><h2>Con uno o due annunci</h2><p class="poche">${ord(piccole).map((r) => `<span data-n="${esc(attaccato(r))}"><a href="${cercaDi(r.nome)}">${esc(r.nome)}</a> &nbsp; </span>`).join('')}</p></div>` : ''}
    <div class="avv"><p>Vuoi correggere un dato o togliere la tua azienda? Scrivi a ${EMAIL}: correggiamo o togliamo entro 48 ore.</p></div>
  </div></section>
</main>`;
  return documento({ titolo: 'Aziende: stipendi offerti e annunci aperti', descrizione: `Stipendio tipico offerto, ruoli, città e benefit di ${numero(grandi.length)} aziende, calcolati dagli annunci aperti con la cifra scritta.`, canonico: '/aziende/', corpo, c, sito, script: CERCA_NOME });
}

// Aziende nuove: il primo giorno è quello di oggi. Un giorno già scritto non cambia mai.
export function aggiornaDal(dal, nomi, oggi) { const out = { ...dal }; for (const n of nomi) if (n && !out[n] && !delGruppoEscluso(n)) out[n] = oggi; return out; }
// chiamata dal giro della notte: il file sta in data/, quindi lo salva il giro
export function segnaDal(annunci, oggi, f = 'data/aziende-dal.json') { const x = leggi(f, null); if (!x) return; writeFileSync(f, `${JSON.stringify({ ...x, dal: aggiornaDal(x.dal, new Set(annunci.map((a) => a.azienda)), oggi) }, null, 1)}\n`); }

export function scriviAziende(dest, { sito, elenco = 'data/elenco.json', index = readFileSync('index.html', 'utf8'), viste = caricaViste(), oggi = new Date().toISOString().slice(0, 10) } = {}) {
  const dati = decodifica(JSON.parse(readFileSync(elenco, 'utf8'))); if (dati.esempio) return [];
  const decisi = leggi('sources/aziende-nomi.json', {}); const dal = leggi('data/aziende-dal.json', { dal: {} }).dal; const accese = { ...sezioni(), aziende: true };
  const c = cornice(togliSezioni(index, accese)); const tutte = perAzienda(dati.annunci, decisi).map((x) => riassunto(x, dati.annunci));
  for (const [a, b] of nomiVicini(tutte.flatMap((r) => r.nomi), decisi)) console.log(`::warning::Aziende con nomi simili, da decidere in sources/aziende-nomi.json: "${a}" e "${b}"`);
  const grandi = tutte.filter((r) => r.n >= MIN_PAGINA); const piccole = tutte.filter((r) => r.n < MIN_PAGINA);
  mkdirSync(`${dest}/aziende`, { recursive: true }); mkdirSync(`${dest}/data`, { recursive: true }); writeFileSync(`${dest}/aziende/stile.css`, c.css + STILE);
  for (const r of grandi) {
    const primo = r.nomi.map((n) => dal[n]).filter(Boolean).sort()[0] || dati.aggiornato;
    mkdirSync(`${dest}/aziende/${r.slug}`, { recursive: true }); writeFileSync(`${dest}/aziende/${r.slug}/index.html`, paginaAzienda(r, { aggiornato: dati.aggiornato, dal: primo, c, sito }));
  }
  for (const v of inAttesa(viste, 'aziende', new Set(grandi.map((r) => r.slug)), oggi)) {
    if (!puoRestare(v.nome)) continue; const n = piccole.find((r) => r.slug === v.slug)?.n || 0;
    const avviso = `<div class="avv"><p><b>Pagina non ufficiale, dati dagli annunci pubblici.</b> Rappresenti l’azienda o hai visto un errore? Scrivi a ${EMAIL}: correggiamo o togliamo entro 48 ore.</p></div>`;
    mkdirSync(`${dest}/aziende/${v.slug}`, { recursive: true }); writeFileSync(`${dest}/aziende/${v.slug}/index.html`, paginaVuota({ titolo: titoloPagina(v.nome), h1: v.nome, canonico: `/aziende/${v.slug}/`, cerca: cercaDi(v.nome), n, altre: ['/aziende/', 'Tutte le aziende'], avviso, c, sito }));
  }
  writeFileSync(`${dest}/aziende/index.html`, paginaElenco(grandi, piccole, { aggiornato: dati.aggiornato, c, sito }));
  // per i link dal nome dell'azienda nelle schede: nome com'è scritto nell'annuncio → indirizzo della pagina
  writeFileSync(`${dest}/data/aziende.json`, JSON.stringify(Object.fromEntries(grandi.flatMap((r) => r.nomi.map((n) => [n, r.slug])))));
  return ['/aziende/', ...grandi.filter((r) => !poca(r)).map((r) => `/aziende/${r.slug}/`)]; // quelle per la sitemap
}
if (process.argv[1]?.endsWith('aziende.mjs') && existsSync('data/elenco.json')) {
  const p = scriviAziende(process.argv[2] || '_site', { sito: 'https://pagainchiaro.it' }); console.log(`${p.length} pagine nella sitemap`);
}
