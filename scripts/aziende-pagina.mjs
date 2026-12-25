// Pagina di un'azienda, seconda versione (Christian, 24/12, 16:12): bilanci verificati, stipendi offerti, annunci. Un blocco senza dati sparisce.
import { esc, euro, numero, dataLunga } from '../src/ui.js';
import * as B from '../src/bilanci.js';
import { grafico } from '../src/quanto-paga.js';
import { centro } from '../src/mestieri.js';
import { colonne, nota, misure } from '../src/aziende-pagina-browser.js';
import { documento, elencoRuoli, parola, cifra } from './aziende.mjs';

const N1 = (v, d = 1) => new Intl.NumberFormat('it-IT', { maximumFractionDigits: d, useGrouping: 'always' }).format(v);
export const NOMI = { ricavi: 'Ricavi', utile: 'Utile', dipendenti: 'Dipendenti', costo: 'Costo a persona', patrimonio: 'Patrimonio netto' };
const EMAIL = '<span class="email" data-u="pagainchiaro.contatti" data-d="gmail.com">pagainchiaro.contatti [chiocciola] gmail [punto] com</span>';
const fine = (b, y) => dataLunga(B.chiusura(b, y).toISOString().slice(0, 10));
const doc = (b, c, y) => b.documenti[c.doc] || b.documenti[y];
const pagina = (d, p) => `${d.pdf}${p && /\.pdf/i.test(d.pdf) ? `#page=${p}` : ''}`;
const rosso = (v) => (v < 0 ? ' neg' : '');

// --- la striscia dei 100 euro: 100 righe, quante vanno alle persone, quante restano di utile
export function striscia(b, y) {
  const p = B.ogniCento(b, y, 'personale'); const u = B.ogniCento(b, y, 'utile'); if (p == null || u == null || b.capitalizzato || p + Math.max(u, 0) > 100) return '';
  const np = Math.round(p); const nu = Math.max(0, Math.round(u)); const banca = B.banca(b);
  const riga = (i) => `<i class="${i < np ? 'p' : i < np + nu ? 'u' : ''}" style="--i:${i}"></i>`;
  return `<section class="band nero cento"><div class="wrap"><h2>Ogni 100 € ${banca ? 'di proventi operativi' : 'incassati'} nel ${y}</h2>
    <div class="righe" role="img" aria-label="${N1(p)} euro alle persone, ${N1(u)} euro di utile">${Array.from({ length: 100 }, (_, i) => riga(i)).join('')}</div>
    <dl class="chiave" style="--p:${Math.max(np, 1)};--u:${Math.max(nu, 1)}"><div class="p"><dd>${N1(p)} €</dd><dt>alle persone che ci lavorano, contributi compresi</dt></div><div class="u${rosso(u)}"><dd>${u < 0 ? '−' : ''}${N1(Math.abs(u))} €</dd><dt>${u < 0 ? 'di perdita: ha speso più di quanto ha incassato' : 'di utile, quello che resta alla fine'}</dt></div><div class="r"><dd>${N1(B.resto(p, u))} €</dd><dt>${banca ? 'per tutto il resto: altre spese, rischi sui crediti, tasse' : 'per tutto il resto: materiali, fornitori, interessi, tasse'}</dt></div></dl></div></section>`;
}

function var1(b, quale, y, nome = 'sul') { const s = B.serie(b, quale); const a = s.at(-1); const p = s.at(-2); if (!a || a.anno !== y || !p || +a.anno - +p.anno !== 1) return ''; if (quale === 'utile' && (p.v <= 0 || a.v <= 0)) return `<p class="var">Nel ${p.anno}: ${esc(B.inParole(p.v))}</p>`; const x = B.variazione(p.v, a.v); return x == null ? '' : `<p class="var"><b>${B.pc(x)}</b> ${nome} ${p.anno}</p>`; }
// larghezza della cifra e dell'unità in em (Archivo 800 espanso): sul telefono la cifra si stringe quanto basta per stare nella riga, mai tagliata
const larga = (g, dopo) => `--l:${[...String(g.n)].reduce((t, c) => t + ('.,'.includes(c) ? 0.4 : 0.8), 0).toFixed(2)};--u:${((g.u + dopo).trim().length * 0.6 + ((g.u + dopo).trim() ? 0.5 : 0)).toFixed(2)}`;
const num = (g, dopo = '') => `<p class="num" style="${larga(g, dopo)}"><span>${g.n}</span>${g.u || dopo ? `<small>${g.u}${g.u ? dopo : dopo.trim()}</small>` : ''}</p>`;
export function sei(b, y, prova = null) {
  const c = b.cifre[y]; const blocchi = []; const persone = B.serie(b, 'dipendenti').at(-1); const costo = B.costoPersona(b, y); const rp = B.ricaviPersona(b, y); const media = B.mediaPersone(b, y);
  const nt = B.note(b, y); const nota = (v) => (nt[v] ? ` ${esc(nt[v].testo)} (<a href="${esc(pagina(doc(b, c[v], y), nt[v].p))}" target="_blank" rel="noopener">pagina ${nt[v].p}</a>).` : '');
  const bl = (classe, t, corpo, spiega, v = '') => blocchi.push(`<div class="${classe}"><h3>${t}</h3>${corpo}${v}<p class="che-e">${spiega}</p></div>`);
  if (c.ricavi) bl('primo', `${B.nomeRicavi(b)} <span>${y}</span>`, num(B.grande(c.ricavi.v), ' di €'), `${B.banca(b) ? 'Per una banca è la voce che somma interessi, commissioni e assicurazioni: il posto che nelle altre aziende hanno i ricavi.' : B.contributi(b) ? 'Quanto ha incassato: vendite, e contributi pubblici.' : B.assicurazione(b) ? 'Per un’assicurazione è la parte dei premi che copre l’anno: il posto che nelle altre aziende hanno i ricavi.' : b.holding ? `${esc(b.ente)} è la holding delle attività italiane: le vendite dei prodotti sono nei conti di un’altra società.` : 'Quanto ha incassato vendendo prodotti e servizi.'}${nota('ricavi')}`, var1(b, 'ricavi', y));
  if (c.utile) { const x = B.ogniCento(b, y, 'utile'); const g = B.grande(c.utile.v); bl('mezzo', c.utile.v < 0 ? 'Perdita' : 'Utile', num(g, ' di €'), `${x == null ? 'Quello che resta dopo tutte le spese e le tasse.' : c.utile.v < 0 ? `Ha speso ${N1(Math.abs(x), 2)} € in più ogni 100 ${B.banca(b) ? 'di proventi' : 'incassati'}.` : `${N1(x, 2)} € ogni 100 ${B.banca(b) ? 'di proventi' : 'incassati'}.`}${nota('utile')}`, var1(b, 'utile', y)); }
  if (persone && persone.anno === y) bl('mezzo', 'Dipendenti', num({ n: numero(Math.round(persone.v)), u: '' }), `${esc(b.voci[B.anniDi(b, 'dipendenti').length ? 'dipendenti' : 'medi'])}${b.perimetro === 'gruppo' && !b.soloParte ? ', in tutto il gruppo, anche all’estero' : ''}.`, var1(b, 'dipendenti', y));
  else if (prova?.dipendenti) bl('mezzo', 'Dipendenti', num({ n: numero(prova.dipendenti), u: '' }), `${esc(prova.testo[0].toUpperCase() + prova.testo.slice(1))}: un insieme diverso da quello dei ricavi (<a href="${esc(prova.url)}" target="_blank" rel="noopener">fonte</a>).`);
  if (costo) bl('terzo', 'Costo medio a persona', num({ n: numero(Math.round(costo / 100) * 100), u: '' }, '€'), 'Contributi e TFR compresi: non è lo stipendio.', var1(b, 'costo', y));
  if (rp) bl('terzo', `${B.banca(b) ? 'Proventi' : 'Ricavi'} per dipendente`, num({ n: numero(Math.round(rp / 1000) * 1000), u: '' }, '€'), `${B.nomeRicavi(b)} divisi per ${numero(Math.round(media.v))} persone, ${media.come === 'media' ? 'la media dell’anno' : 'la media tra inizio e fine anno'}.`);
  if (c.patrimonio) bl('terzo', 'Patrimonio netto', num(B.grande(c.patrimonio.v), ' di €'), 'Quanto resta tolti i debiti.');
  return `<section class="band sei-b"><div class="wrap"><div class="sei">${blocchi.join('')}</div></div></section>`;
}

// --- grafico grande: 5 anni, 4 pulsanti. Le colonne sono pulsanti: si toccano, e sotto si legge da quale pagina viene la cifra
export function dettaglio(b, quale, x, prima) {
  const c = quale === 'costo' ? b.cifre[x.anno].personale : quale === 'dipendenti' ? b.cifre[x.anno].dipendenti || b.cifre[x.anno].medi : b.cifre[x.anno][quale]; const d = doc(b, c, x.anno);
  const v = prima && +x.anno - +prima.anno === 1 ? B.variazione(prima.v, x.v) : null; const come = quale === 'dipendenti' || quale === 'costo' ? `${numero(Math.round(x.v))}${quale === 'costo' ? ' €' : ''}` : B.inParole(x.v);
  return { come, var: v == null ? '' : `${B.pc(v)} sul ${prima.anno}`, titolo: `${d.titolo}${c.p ? `, pagina ${c.p}` : ''}`, url: pagina(d, c.p), rivisto: c.incrocio === 'rivisto' ? `Dato rivisto dall’azienda: prima era ${quale === 'dipendenti' ? numero(c.prima) : B.inParole(c.prima)}.` : '' };
}
export function graficoGrande(b) {
  const dati = {}; for (const q of ['ricavi', 'utile', 'dipendenti', 'costo']) { const s = B.serie(b, q); if (s.length < 2) continue; dati[q] = s.map((x, i) => ({ a: x.anno, v: x.v, s: q === 'dipendenti' ? numero(Math.round(x.v)) : q === 'costo' ? `${N1(x.v / 1000)}K` : B.grande(x.v).n, u: q === 'dipendenti' ? '' : q === 'costo' ? '' : B.grande(x.v).u, d: dettaglio(b, q, x, s[i - 1]) })); }
  const chiavi = Object.keys(dati); if (!chiavi.length) return ''; const q = chiavi[0]; const n = Math.max(...chiavi.map((k) => dati[k].length));
  return `<section class="band anni-b"><div class="wrap"><h2>${n === 2 ? 'Due anni a confronto' : `Gli ultimi ${n} anni`}</h2>
    <div class="scelte" role="group" aria-label="Cosa mostrare">${chiavi.map((k) => `<button type="button" data-q="${k}" aria-pressed="${k === q}">${k === 'ricavi' ? B.nomeRicavi(b) : NOMI[k]}</button>`).join('')}</div>
    <div class="colonne" id="colonne" style="${misure(dati[q])}">${colonne(dati[q])}</div>
    <p class="nota-anno" id="nota-anno" aria-live="polite">${nota(dati[q].at(-1))}</p>${(b.cambi || []).map((x) => `<p class="cambio">${esc(x.testo)} <a href="${esc(b.documenti[x.doc].pdf)}#page=${x.p}" target="_blank" rel="noopener">${esc(b.documenti[x.doc].titolo)}, pagina ${x.p}</a>.</p>`).join('')}
    <script type="application/json" id="dati-anni">${JSON.stringify(dati).replace(/</g, '\\u003c')}</script></div></section>`;
}
// --- quanto offre: una riga per area, dal più basso al più alto
function perArea(t) {
  const per = new Map(); for (const a of t.annunci) { const k = a.area || 'Altro'; if (!per.has(k)) per.set(k, []); per.get(k).push(a); }
  const l = [...per].map(([area, x]) => ({ area, n: x.length, da: Math.min(...x.map((a) => a.ral.da)), a: Math.max(...x.map((a) => a.ral.a)), m: x.length >= 5 ? B.mediana(x.map(centro)) : null })).sort((p, q) => q.n - p.n); if (!l.length) return '';
  const giu = Math.floor(Math.min(...l.map((x) => x.da)) / 5000) * 5000; const su = Math.ceil(Math.max(...l.map((x) => x.a)) / 5000) * 5000; const X = (v) => (((v - giu) / (su - giu || 1)) * 100).toFixed(2);
  const K = (v) => `${N1(v / 1000)}`; const riga = (x) => `<li><span class="ar">${esc(x.area)}<small>${parola(x.n, 'annuncio', 'annunci')}</small></span><span class="asse"><i style="left:${X(x.da)}%;right:${(100 - X(x.a)).toFixed(2)}%"></i>${x.m ? `<b style="left:${X(x.m)}%"></b>` : ''}</span><span class="fa">${x.da === x.a ? `${K(x.da)}K` : `${K(x.da)}–${K(x.a)}K`}</span></li>`;
  return `<h3>Per ruolo</h3><ul class="fasce">${l.slice(0, 8).map(riga).join('')}</ul>${l.length > 8 ? `<details class="altri-r"><summary>Altri ${l.length - 8} ruoli</summary><ul class="fasce">${l.slice(8).map(riga).join('')}</ul></details>` : ''}<p class="small">La riga va dalla cifra più bassa alla più alta scritta negli annunci. Il punto è lo stipendio tipico, dove ci sono almeno 5 annunci.</p>`;
}
function offre(r) {
  const t = r?.tipico; if (!r?.lavori) return '';
  if (!t.basta) return `<section class="band offre"><div class="wrap"><h2>Quanto offre</h2><p class="spiega">Per lo stipendio tipico servono almeno 5 annunci a tempo pieno con la cifra annua completa: oggi ${t.n === 0 ? 'non ce n’è nessuno' : t.n === 1 ? 'ce n’è uno' : `ce ne sono ${t.n}`}. Le cifre di ogni annuncio sono qui sotto.</p></div></section>`;
  const m = Math.round(t.mediana / 100) * 100;
  return `<section class="band offre"><div class="wrap"><h2>Quanto offre</h2><p class="gigante"><mark class="ev">${cifra(t.mediana)}</mark></p><p class="spiega">Lordi l’anno: è lo stipendio tipico di ${parola(t.n, 'annuncio', 'annunci')} a tempo pieno. Metà offre di più, metà di meno.${r.agenzia ? ' Sono quasi sempre stipendi delle aziende clienti.' : ''}${t.senzaLordo ? ` ${numero(t.senzaLordo)} ${t.senzaLordo === 1 ? 'annuncio non scrive' : 'annunci non scrivono'} “lordo”: ${t.senzaLordo === 1 ? 'lo contiamo' : 'li contiamo'} come lordi.` : ''} <a href="/?ral=${m}#stipendio-netto">Quanto fa netto al mese?</a></p>
    <div class="uno-o"><div><h3>Un punto per annuncio</h3><div class="g-larga">${grafico(t, true)}</div><div class="g-stretta">${grafico(t, false)}</div></div><div>${perArea(t)}</div></div></div></section>`;
}

// --- sta assumendo? quando sono stati pubblicati gli annunci aperti oggi, settimana per settimana
export function settimane(annunci, oggi, quante = 8) { const t = Date.parse(oggi); const l = Array(quante).fill(0); for (const a of annunci) { const g = Math.floor((t - Date.parse(a.pubblicato || NaN)) / 864e5); const k = Math.floor(g / 7); if (g >= 0 && k < quante) l[quante - 1 - k]++; } return l; }
export const nuoviMese = (annunci, oggi) => annunci.filter((a) => { const g = (Date.parse(oggi) - Date.parse(a.pubblicato || NaN)) / 864e5; return g >= 0 && g <= 30; }).length;
function assume(r, annunci, oggi) {
  if (!r?.n) return ''; const con = annunci.filter((a) => a.pubblicato).length; const s = settimane(annunci, oggi); const mx = Math.max(...s, 1); const nuovi = nuoviMese(annunci, oggi); const basta = con * 2 >= annunci.length && con >= 5;
  return `<section class="band assume"><div class="wrap"><h2>Sta assumendo?</h2><div class="tre"><div><p class="num"><span>${numero(r.n)}</span></p><p class="che-e">${r.n === 1 ? 'annuncio aperto' : 'annunci aperti'} oggi con lo stipendio scritto${r.nStage ? `, di cui ${numero(r.nStage)} stage` : ''}.</p></div>
    ${con ? `<div><p class="num"><span>${numero(nuovi)}</span></p><p class="che-e">${nuovi === 1 ? 'pubblicato' : 'pubblicati'} negli ultimi 30 giorni${con < annunci.length ? `, su ${numero(con)} che scrivono la data` : ''}.</p></div>` : ''}
    ${basta ? `<div class="sett"><div class="barre" role="img" aria-label="Annunci aperti pubblicati ogni settimana, dalla più vecchia: ${s.join(', ')}">${s.map((x) => `<span><em>${x || ''}</em><i style="height:${((x / mx) * 100).toFixed(1)}%"></i></span>`).join('')}</div><p class="che-e">Annunci aperti oggi, per settimana di pubblicazione. A destra questa settimana.</p></div>` : ''}</div>
    ${r.citta.length ? `<p class="citta">${r.citta.slice(0, 14).map((x) => `<span>${esc(x.nome)} <b>${numero(x.n)}</b></span>`).join(' ')} ${r.citta.length > 14 ? `<span>e altre ${numero(r.citta.length - 14)} città</span>` : ''}</p>` : ''}</div></section>`;
}

// --- come si lavora: solo fatti, ognuno con quanti annunci lo scrivono
const quota = (n, su) => `<div class="q" role="img" aria-label="${numero(n)} su ${numero(su)}">${Array.from({ length: 50 }, (_, i) => `<i${i < Math.round((n / su) * 50) ? ' class="s"' : ''}></i>`).join('')}</div>`;
function lavora(r, annunci, fatti = []) {
  const l = annunci.filter((a) => !a.stage); const righe = []; const con = l.filter((a) => a.contratto); const mod = l.filter((a) => a.modalita);
  if (con.length >= 5) { const n = con.filter((a) => /^indeterminato/i.test(a.contratto)).length; righe.push(`<li><p class="qn">${N1((n / con.length) * 100, 0)}%</p><p>a tempo indeterminato: ${numero(n)} annunci su ${numero(con.length)} che scrivono il contratto</p>${quota(n, con.length)}</li>`); }
  if (mod.length >= 5) { const n = mod.filter((a) => /ibrido|remoto/i.test(a.modalita)).length; righe.push(`<li><p class="qn">${N1((n / mod.length) * 100, 0)}%</p><p>${n ? 'in parte o del tutto da casa' : 'da casa: tutti gli annunci sono in sede'}: ${numero(n)} su ${numero(mod.length)} che dicono dove si lavora</p>${quota(n, mod.length)}</li>`); }
  const ccnl = Object.entries(l.reduce((o, a) => { if (a.ccnl?.nome) o[a.ccnl.nome] = (o[a.ccnl.nome] || 0) + 1; return o; }, {})).sort((p, q) => q[1] - p[1])[0]; const b = (r?.benefit || []).filter((x) => x.n >= 2).slice(0, 8);
  const altri = [...fatti.map((f) => `<li>${f}</li>`), ccnl ? `<li><b>Contratto collettivo:</b> ${esc(ccnl[0].replace(/^CCNL /, ''))}, scritto in ${parola(ccnl[1], 'annuncio', 'annunci')}</li>` : '', b.length ? `<li><b>Benefit negli annunci:</b> ${b.map((x) => `${esc(x.nome.toLowerCase())} (${numero(x.n)})`).join(', ')}</li>` : ''].filter(Boolean);
  if (!righe.length && !altri.length) return '';
  return `<section class="band lavora"><div class="wrap"><h2>Come si lavora, solo fatti</h2>${righe.length ? `<ul class="quote">${righe.join('')}</ul>` : ''}${altri.length ? `<ul class="fatti">${altri.join('')}</ul>` : ''}</div></section>`;
}

// --- rispetto al settore: solo con almeno 8 aziende confrontabili, stesso anno e stesso perimetro
export function settore(p, tutti) {
  if (!p.bilancio || p.bilancio.holding || /^altri /.test(p.ana.ramo)) return ''; const y = p.anno; const altri = tutti.filter((x) => x !== p && x.bilancio && x.ana.ramo === p.ana.ramo && !x.bilancio.holding && x.anno === y && x.bilancio.perimetro === p.bilancio.perimetro && !x.eta.fuori); if (altri.length + 1 < B.MIN_SETTORE) return '';
  const tutte = [p, ...altri]; const righe = [['Ricavi', (x) => x.bilancio.cifre[y].ricavi?.v, B.inParole], ['Crescita dei ricavi in un anno', (x) => { const s = B.serie(x.bilancio, 'ricavi'); return s.length > 1 ? B.variazione(s.at(-2).v, s.at(-1).v) : null; }, B.pc], ['Stipendio tipico offerto', (x) => (x.r?.tipico.basta ? x.r.tipico.mediana : null), cifra]].map(([t, f, come]) => { const v = tutte.map(f).filter((n) => n != null); const mia = f(p); return v.length >= B.MIN_SETTORE && mia != null ? `<li><span>${t}</span><b>${come(mia)}</b><span>metà delle ${v.length} aziende sta sotto ${come(B.mediana(v))}</span></li>` : ''; }).filter(Boolean);
  return righe.length ? `<section class="band settore"><div class="wrap"><h2>Rispetto alle altre: ${esc(p.ana.ramo)}</h2><ul class="fatti">${righe.join('')}</ul></div></section>` : '';
}

// --- fonti: ogni cifra con anno, documento, pagina. È la parte che permette di controllarci
function fonti(b) {
  const anni = Object.keys(b.cifre).sort().reverse(); const voci = B.VOCI.filter((v) => b.voci[v] && anni.some((y) => b.cifre[y][v]));
  const v = (voce, c) => (['dipendenti', 'medi'].includes(voce) ? (Number.isInteger(c.v) ? numero(c.v) : N1(c.v, 1)) : c.v % 1e6 === 0 || Math.abs(c.v) >= 1e11 ? `${numero(c.v / 1e6)} mln` : `${N1(c.v / 1e6, 3)} mln`);
  return `<div class="tab-f"><table><caption class="sr">Cifre e pagine dei bilanci</caption><thead><tr><th scope="col">Voce del bilancio</th>${anni.map((y) => `<th scope="col">${y}</th>`).join('')}</tr></thead><tbody>${voci.map((x) => `<tr><th scope="row">${esc(b.voci[x])}</th>${anni.map((y) => { const c = b.cifre[y][x]; if (!c) return '<td>non disponibile</td>'; const d = doc(b, c, y); return `<td><a href="${esc(pagina(d, c.p))}" target="_blank" rel="noopener">${v(x, c)}</a><small>${c.p ? `pag. ${c.p}` : 'prospetti'}${c.doc !== y ? `, bilancio ${c.doc}` : ''}${c.incrocio === 'rivisto' ? ', rivisto' : ''}</small></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
}

// quanto è larga una parola in Stix 700, in decimi di carattere: serve a far riempire la riga al nome senza farlo uscire
const LARGHE = (w) => [...w].reduce((t, c) => t + (/[MWm]/.test(c) ? 9.2 : /[A-Z&]/.test(c) ? 7.4 : /[ijlI.,'’]/.test(c) ? 3.1 : /[ftr]/.test(c) ? 4 : 5.5), 0);
export function paginaNuova(p, { tutti = [], simili = [], aggiornato, c, sito, noindex = false }) {
  const { ana, bilancio: b, r, annunci = [] } = p; const y = p.anno; const nome = p.nome; const parole = nome.split(/\s+/); const lung = (Math.max(...parole.map(LARGHE), nome.length <= 11 ? LARGHE(nome) : 0) / 5).toFixed(1);
  const chi = [ana?.settore, ana?.citta ? `${ana.citta}${ana.estero ? '' : ''}` : ''].filter(Boolean); const f = b ? B.frase(b) : [];
  const gruppo = ana?.gruppoCon ? `<p class="che">Fa parte del gruppo <a href="${ana.gruppoCon.slug ? `/aziende/${ana.gruppoCon.slug}/` : esc(ana.gruppoCon.url)}">${esc(ana.gruppoCon.nome)}</a>${ana.gruppoCon.testo ? `: ${esc(ana.gruppoCon.testo)} (<a href="${esc(ana.gruppoCon.url)}${ana.gruppoCon.p ? `#page=${ana.gruppoCon.p}` : ''}" target="_blank" rel="noopener">fonte</a>)` : ''}.</p>` : '';
  const conN = (s) => esc(s).replace(/[+−]?\d(?:[\d.,]*\d)?%?/g, (m) => (/^(?:19|20)\d\d$/.test(m) ? m : `<b>${m}</b>`));
  const senza = !b ? `<section class="band senza"><div class="wrap"><h2>Bilancio non ancora disponibile</h2><p class="spiega">${ana?.prova ? `Non abbiamo trovato un bilancio pubblicato da ${esc(nome)}. ${ana.prova.dipendenti ? `La dimensione viene da un documento ufficiale: <b>${numero(ana.prova.dipendenti)}</b> ` : ''}${esc(ana.prova.testo)} (<a href="${esc(ana.prova.url)}${ana.prova.p ? `#page=${ana.prova.p}` : ''}" target="_blank" rel="noopener">${esc(ana.prova.titolo)}${ana.prova.p ? `, pagina ${ana.prova.p}` : ''}</a>).` : `Per ora qui ci sono solo i dati ${r ? 'dei suoi annunci' : 'dell’anagrafica'}. Ricavi, utile e dipendenti arrivano quando li abbiamo letti e ricontrollati su un documento ufficiale.`}</p></div></section>` : '';
  const vecchio = b && p.eta.vecchio ? `<p class="che"><b>Ultimo bilancio disponibile: ${y}.</b></p>` : '';
  const descr = [f.join(' '), r?.tipico.basta ? `Stipendio tipico offerto ${cifra(r.tipico.mediana)}.` : '', r ? `${parola(r.n, 'annuncio aperto', 'annunci aperti')} con lo stipendio scritto.` : ''].filter(Boolean).join(' ');
  const corpo = `
<main class="az2">
  <section class="band hero nero apri"><div class="wrap">
    <h1 style="--l:${lung}${parole.length > 1 && nome.length > 11 ? ';--m:150px' : ''}">${esc(nome)}</h1>
    ${chi.length ? `<p class="chi">${chi.map(esc).join('. ')}.</p>` : ''}${gruppo}
    ${f.length ? `<p class="detto">${f.map((s) => `<span>${conN(s)}</span>`).join(' ')}</p>` : r ? `<p class="detto"><span>${conN(`${parola(r.n, 'annuncio aperto', 'annunci aperti')} con lo stipendio scritto.`)}</span></p>` : ''}
    ${b?.holding ? `<p class="avviso"><b>È una holding.</b> ${esc(b.ente)} è la società che sta sopra alle attività italiane: le vendite dei prodotti sono nei conti di altre società. Per questo non sta in classifiche e grafico.</p>` : ''}${b ? `<p class="che">${b.perimetro === 'gruppo' ? `Cifre di tutto il gruppo: ${esc(b.ente)} e le società che controlla, anche all’estero.` : `Cifre della sola società ${esc(b.ente)}, non del gruppo.`} Bilancio ${y}, chiuso il ${fine(b, y)}.</p>` : ''}${vecchio}${r?.agenzia ? `<p class="che"><b>È un’agenzia per il lavoro.</b> ${r.perSe ? `Tranne ${numero(r.perSe)}, gli` : 'Gli'} annunci sono per aziende clienti.</p>` : ''}
  </div></section>
  ${b ? striscia(b, y) : ''}${senza}${b ? sei(b, y, ana.prova) : ''}${b ? graficoGrande(b) : ''}${settore(p, tutti)}${offre(r)}${assume(r, annunci, aggiornato)}${lavora(r, annunci, ana?.fatti)}
  ${r ? `<section class="band aperti"><div class="wrap"><h2>${r.lavori ? 'Annunci aperti' : 'Stage aperti'}</h2><p class="small">Ogni titolo porta all’annuncio originale.</p>${r.ruoli.map((g) => `<h3>${esc(g.area)} <span>${parola(g.posti, 'posto', 'posti')}</span></h3>${elencoRuoli(g.schede, r.ruoli.length > 3 ? 3 : 6)}`).join('')}${r.stage.length ? `<h3>Stage <span>${parola(r.nStage, 'posto', 'posti')}</span></h3>${elencoRuoli(r.stage, 3)}` : ''}<p><a class="btn" href="/?q=${encodeURIComponent(nome)}">Cerca tra i suoi annunci</a></p></div></section>` : ''}
  ${simili.length ? `<section class="band simili"><div class="wrap"><h2>Aziende simili</h2><ul>${simili.map((x) => `<li><a href="${x.url}">${esc(x.nome)}</a><span>${esc(x.che)}</span>${b && x.a ? `<a class="cf" href="/aziende/confronto/?a=${p.slug}&amp;b=${x.slug}">Confronta</a>` : ''}</li>`).join('')}</ul></div></section>` : ''}
  <section class="band fonti"><div class="wrap">
    ${b ? `<h2>Da dove vengono le cifre</h2>${fonti(b)}<p class="verificate">Cifre verificate il ${dataLunga(p.verificate)} sul bilancio ${y}: <a href="${esc(doc(b, b.cifre[y].ricavi, y).pdf)}" target="_blank" rel="noopener">${esc(doc(b, b.cifre[y].ricavi, y).titolo)}</a>.</p>` : ''}
    <p>Pagina non ufficiale: non è collegata a ${esc(nome)} e non dà giudizi. ${r ? `Gli annunci sono quelli pubblici del ${dataLunga(aggiornato)}. ` : ''}${ana?.lei || ana?.cf ? 'Sede e codice fiscale dal registro GLEIF. ' : ''}</p>
    <p class="segnala"><a class="btn" data-segnala="${esc(nome)}" href="/note-legali.html">Segnala un errore</a> <span>Oppure scrivi a ${EMAIL}. La cifra contestata si toglie e torna solo dopo un nuovo controllo.</span></p>
    <p><a href="/aziende/">Tutte le aziende</a></p>
  </div></section>
</main>`;
  return documento({ titolo: b ? `${nome}: ricavi, dipendenti e stipendi offerti` : `Lavorare in ${nome}: stipendi e annunci aperti`, descrizione: descr ? `${nome}: ${descr.charAt(0).toLowerCase()}${descr.slice(1)}` : `${nome}: bilancio, stipendi offerti e annunci aperti.`, canonico: `/aziende/${p.slug}/`, corpo, c, sito, noindex, sorgente: '/src/aziende-pagina-browser.js' });
}
