// /quanto-paga/ e /stipendio-netto/ (Christian, 25/12, 00:39): due pagine vere, con titolo, descrizione, canonical e contenuto già nell'HTML.
// Nascono da index.html (sezioni quanto-paga e stipendio-netto): si scrive in un posto solo. I vecchi indirizzi /#quanto-paga e /#stipendio-netto,
// anche con ?ral= e ?mestiere=, portano qui. Se qualcosa va storto le sezioni restano nella home, come prima.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { decodifica } from '../src/formato.js';
import { esc, euro, numero, dataLunga } from '../src/ui.js';
import { ANNO, netto, regioneDi } from '../src/netto.js';
import { esito, tabellaRal } from '../src/stipendio-netto.js';
import { disegnaRisultato, pagati } from '../src/quanto-paga.js';
import { MESTIERI, statistica } from '../src/mestieri.js';

export const PROPRIE = {
  'quanto-paga': { titolo: 'Quanto paga un lavoro: stipendi per mestiere e città', descrizione: 'Lo stipendio tipico di ogni mestiere, dal più basso al più alto, calcolato dagli annunci aperti con la cifra scritta. Più i dati ISTAT e INPS.', modulo: 'src/pagina-paga.js' },
  'stipendio-netto': { titolo: `Stipendio netto ${ANNO}: calcolo dalla RAL e tabella da 20K a 100K`, descrizione: `Quanto resta della RAL al mese, voce per voce, con le regole ${ANNO}: contributi, IRPEF, addizionali del tuo comune. Tabella già calcolata da 20.000 a 100.000 euro.`, modulo: 'src/pagina-netto.js' },
};
// i collegamenti dentro il sito: dai vecchi indirizzi con # a quelli nuovi
export const collega = (h) => h.replace(/\/?\?ral=(\d+)#stipendio-netto/g, '/stipendio-netto/?ral=$1').replace(/\/?\?mestiere=([\w-]+)((?:&(?:amp;)?[^"#\\]*)?)#quanto-paga/g, '/quanto-paga/?mestiere=$1$2').replace(/href=(\\?")\/?#(quanto-paga|stipendio-netto)\\?"/g, 'href=$1/$2/$1');
const RINVIO = `<script>(function(){function v(){var m=/^#(quanto-paga|stipendio-netto)$/.exec(location.hash);if(m)location.replace('/'+m[1]+'/'+location.search)}v();addEventListener('hashchange',v)})()</script>`;
const sezione = (html, nome) => new RegExp(`<!-- sezione:${nome} -->\\s*(<div id="vista-${nome}"[\\s\\S]*?)<!-- /sezione:${nome} -->\\n?`).exec(html);

// ipotesi della tabella: le più comuni, scritte sotto la tabella
export const BASE = { contratto: 'normale', dipendenti: 'oltre15', settore: 'industria', partTime: 100, coniuge: false, figliSotto18: 0, figli18_20: 0, figli21_29: 0, quotaFigli: 100, ascendenti: 0, mensilita: 13 };
function pezzoNetto() {
  const comuni = JSON.parse(readFileSync('data/netto/comuni.json', 'utf8')).comuni; const c = comuni.find((x) => x[0] === 'Milano' && x[1] === 'MI'); const o = { ...BASE, regione: regioneDi('MI'), comunale: { esente: c[2], al: c[3] } };
  const r = netto(45000, o); const primo = esito(45000, 45000, 'netto', o, r, c, { nome: c[0], scritta: false });
  const sotto = `<section class="band qp"><div class="wrap"><h2>Netto già calcolato, da 20.000 a 100.000 euro</h2>${tabellaRal(o, 'residenza a Milano')}
    <p class="ipotesi"><b>Ipotesi della tabella:</b> regole ${ANNO}; residenza a Milano, con le addizionali di Lombardia e Milano; contratto a tempo indeterminato o determinato, a tempo pieno, per tutto l’anno; industria, più di 15 dipendenti; nessun familiare a carico; nessun fondo pensione, premio o buono pasto. In un altro comune cambiano solo le addizionali: tocca una RAL e scrivi il tuo.</p>
    <p class="small">È lo stesso conto della pagina, rifatto a ogni pubblicazione. È una stima: la busta paga vera può cambiare per giorni lavorati, conguagli e contratto.</p></div></section>\n`;
  return { primo, id: 'sn-esito', sotto };
}
function pezzoPaga() {
  const d = decodifica(JSON.parse(readFileSync('data/elenco.json', 'utf8'))); const fonte = `Fonte: annunci di Paga in chiaro del ${dataLunga(d.aggiornato)}, presi dai siti di aziende e agenzie.`; const l = MESTIERI.map((x) => ({ x, s: statistica(d.annunci, x).scelto })).filter(({ s }) => s);
  if (!l.length) throw new Error('nessun mestiere con abbastanza annunci');
  const primo = l.find(({ x }) => x === MESTIERI[0]) || l[0]; const h = disegnaRisultato(d.annunci, primo.x, { citta: '', regione: '' }, { larga: true, fonte }); const p = h.includes('class="due"') ? `${h}${pagati()}</div>` : `${h}${pagati()}`;
  const righe = [...l].sort((a, b) => b.s.mediana - a.s.mediana).map(({ x, s }) => `<tr><td><a href="/quanto-paga/?mestiere=${esc(x.id)}">${esc(x.nome)}</a><small>${numero(s.n)} annunci di ${numero(s.aziende)} aziende</small></td><td class="n"><mark class="ev">${euro(Math.round(s.mediana))}</mark></td><td class="n">${euro(Math.round(s.min))}</td><td class="n">${euro(Math.round(s.max))}</td></tr>`).join('');
  const sotto = `<section class="band qp"><div class="wrap"><h2>Tutti i mestieri, dal più pagato</h2><p class="spiega">Lo stipendio tipico è la mediana delle RAL scritte negli annunci a tempo pieno, in tutta Italia. Un mestiere entra con almeno 5 annunci di 3 aziende.</p><div class="scorre"><table class="ral-netto"><caption>${numero(l.length)} mestieri, annunci del ${dataLunga(d.aggiornato)}</caption><thead><tr><th>Mestiere</th><th class="n">Tipico</th><th class="n">Minimo</th><th class="n">Massimo</th></tr></thead><tbody>${righe}</tbody></table></div><p class="small">${esc(fonte)} Per settore e città: <a href="/stipendi/">stipendi offerti</a>.</p></div></section>\n`;
  return { primo: p, id: 'qp-esito', sotto };
}

export function paginaPropria(home, nome, sito, pezzo) {
  const t = PROPRIE[nome]; const vista = sezione(home, nome)[1]; let h = home.slice(0, home.indexOf('<div id="vista-cerca">')) + vista + home.slice(home.indexOf('<footer class="band">'));
  const metti = (re, x) => { if (!re.test(h)) throw new Error(`${nome}: non trovo ${re}`); h = h.replace(re, x); };
  metti(/<meta charset="utf-8">\n/, '<meta charset="utf-8">\n<base href="/">\n'); metti(/<title>[^<]*<\/title>/, `<title>${esc(t.titolo)}</title>`); metti(/<meta name="claude:search"[^>]*>\n/, '');
  for (const k of ['name="description"', 'property="og:description"']) metti(new RegExp(`<meta ${k} content="[^"]*">`), `<meta ${k} content="${esc(t.descrizione)}">`);
  metti(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(t.titolo)}">`); metti(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${sito}/${nome}/">`); metti(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${sito}/${nome}/">`);
  metti(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: t.titolo, url: `${sito}/${nome}/`, inLanguage: 'it-IT', description: t.descrizione, isPartOf: { '@type': 'WebSite', name: 'Paga in chiaro', url: `${sito}/` } })}</script>`);
  metti(new RegExp(`<div id="vista-${nome}" hidden>`), `<div id="vista-${nome}" data-pagina="1">`); metti(/<script type="module" src="src\/app\.js"><\/script>/, `<script type="module" src="${t.modulo}"></script>`);
  metti(new RegExp(`(id="${pezzo.id}"[^>]*>)<p>Caricamento</p>`), (m, a) => a + pezzo.primo); metti(/<\/div>\s*<footer class="band">/, () => `</div>\n${pezzo.sotto}\n<footer class="band">`);
  h = h.replace(/<form id="(form-paga|form-netto2?)"/g, `<form id="$1" action="/${nome}/"`); // premuto prima che il modulo sia partito: resta qui, non va alla home
  h = h.replace(/\s*<p id="nota-inpa"[\s\S]*?<\/p>/, ''); h = collega(h); return h.replace(`href="/${nome}/">`, `aria-current="page" href="/${nome}/">`);
}

const html = (d) => readdirSync(d, { withFileTypes: true }).flatMap((x) => { const p = join(d, x.name); return x.isDirectory() ? (['src', 'assets'].includes(x.name) ? [] : html(p)) : /\.html$|\/az\/s\/\d+\.json$/.test(p) ? [p] : []; });
// la home pubblicata: le due sezioni tolte, il rinvio dei vecchi indirizzi messo, i collegamenti portati alle pagine nuove. Nient'altro
export function casaSenza(home) {
  let casa = home; for (const n of Object.keys(PROPRIE)) casa = casa.replace(sezione(casa, n)[0], ''); casa = casa.replace('</title>\n', `</title>\n${RINVIO}\n`);
  if (!casa.includes(RINVIO)) throw new Error('rinvio dei vecchi indirizzi non messo');
  return collega(casa);
}
export function scriviProprie(dest, { sito, accese }) {
  const nomi = Object.keys(PROPRIE).filter((n) => accese[n] === true); if (nomi.length !== Object.keys(PROPRIE).length) return []; // una sezione spenta: resta tutto nella home
  const home = readFileSync(`${dest}/index.html`, 'utf8'); const pezzi = { 'quanto-paga': pezzoPaga(), 'stipendio-netto': pezzoNetto() }; const pagine = nomi.map((n) => [n, paginaPropria(home, n, sito, pezzi[n])]);
  const casa = casaSenza(home);
  writeFileSync(`${dest}/index.html`, casa); for (const [n, h] of pagine) { mkdirSync(`${dest}/${n}`, { recursive: true }); writeFileSync(`${dest}/${n}/index.html`, h); }
  for (const f of html(dest)) { const x = readFileSync(f, 'utf8'); const y = collega(x); if (y !== x) writeFileSync(f, y); }
  return nomi.map((n) => `/${n}/`);
}
