// Sezione "Cerca lavoro": elenco filtrabile di annunci, tutti con la RAL.
import { $, esc, euro, kappa, quanto, dataLunga, salva, carica, numero } from './ui.js';
import { preparaRicerca, interpreta, cerca, ruoliSimili, senzaIgnote, leggiLuogo, pertinenza, FUORI_TITOLO } from './ricerca.js';
import { ORDINE_SETTORI } from './settori.js';
import { passaFondo, perData, anteprimaDi, composizione, vecchiInFondo } from './filtri.js';
import { inSchede, quantiPosti, nomiPosti, quanteCitta } from './gruppi.js';
import { lavoriPrima, senzaConcorsi, schedaConcorso, inRegione, inCitta } from './concorsi.js';
import { preparaIndice, leggiProfilo, calcolaMatch, parole } from './match.js';
import { nomeCompetenza } from './competenze.js';
import { leggiFileCv, disegnaPannello, ricordaProfilo, profiloRicordato, profiloDaSalvato, idDaNome } from './cv.js';


let DATI = { annunci: [] };
let STATO = { tipo: 'lavoro', q: '', regione: '', citta: '', area: '', modalita: '', min: 0, benefit: [], ordine: '', escludiVecchi: false, soloDirette: false, concorsi: 'insieme', protette: '' };
// "Solo aziende dirette": fuori gli annunci pubblicati tramite un'agenzia per il lavoro o di selezione
export { passaDirette } from './filtri.js';
const aperti = new Set();
let CARTE = new Map(); // id → scheda disegnata (un gruppo sta sotto l'id del suo primo posto)
const schede = (lista) => { const l = inSchede(lista, DATI.annunci, (a) => passaFondo(a, conLuogo(STATO, capito(STATO.q)))); for (const a of l) CARTE.set(a.id, a); return l; };
let PROFILO = null;
let INDICE = null;
// si disegnano solo i primi risultati; gli altri arrivano scorrendo, a pezzi. Ogni 100 circa si chiede con un pulsante, così il piede (privacy, note legali) si raggiunge
const PRIMI = 8;
const PEZZO = 12;
const FINO_A = 100;

export function cifraGrande(a) {
  const r = a.ral;
  // stage: rimborso mensile, mai chiamato RAL
  if (a.stage && r.periodo === 'mese') {
    const v = r.da == null ? `fino a ${euro(r.a)}` : r.a == null || r.a === r.da ? euro(r.da) : `${euro(r.da).replace(' €', '')}–${euro(r.a)}`;
    return { testo: v, sotto: 'rimborso al mese (stage)' };
  }
  const anno = r.periodo === 'anno';
  const f = (v) => (anno ? kappa(v) : euro(v));
  let testo;
  if (r.da == null) testo = `fino a ${f(r.a)}`;
  else if (r.a == null) testo = `da ${f(r.da)}`;
  else if (r.da === r.a) testo = f(r.da);
  else testo = anno ? `${kappa(r.da).replace('K', '')}–${kappa(r.a)}` : `${euro(r.da).replace(' €', '')}–${euro(r.a)}`;
  let sotto;
  if (anno && a.compreso) sotto = 'lordi l’anno, bonus o parte variabile compresi';
  else if (anno) sotto = r.tipo === 'non indicato' ? 'all’anno, lordo o netto non indicato' : 'RAL lorda annua';
  else if (r.periodo === 'mese') sotto = `${r.tipo === 'non indicato' ? 'al mese, lordo o netto non indicato' : 'lordi al mese'}${r.mensilita ? `, ${r.mensilita} mensilità` : ''}`;
  else if (r.periodo === 'giorno') sotto = r.tipo === 'non indicato' ? 'al giorno, lordo o netto non indicato' : 'lordi al giorno';
  else sotto = r.tipo === 'non indicato' ? 'all’ora, lordo o netto non indicato' : 'lordi all’ora';
  // part-time: la riga sotto la cifra lo dice sempre, così una paga part-time non sembra uno stipendio pieno (20/12)
  if (a.partTime) sotto += r.tempoPieno ? ', riferita al tempo pieno (il posto è part-time)' : ', part-time';
  if (r.minimoCcnl) sotto += ', minimo del contratto collettivo';
  return { testo, sotto };
}

function perche(a, m) {
  const righe = [];
  righe.push(m.T >= 0.75 ? 'il ruolo corrisponde al tuo' : m.T >= 0.4 ? 'il ruolo somiglia al tuo' : 'il ruolo è diverso dal tuo');
  if (m.hai.length || m.mancano.length) {
    righe.push(`competenze chieste: ${m.hai.length ? `hai ${m.hai.map(nomeCompetenza).join(', ')}` : 'nessuna di quelle che abbiamo trovato nel tuo CV'}${m.mancano.length ? `; ${m.hai.length ? 'mancano' : 'chiede'} ${m.mancano.slice(0, 5).map(nomeCompetenza).join(', ')}` : ''}`);
  }
  for (const n of m.note) righe.push(n);
  return `<p class="perche"><b>Perché ${m.p}%:</b> ${esc(righe.join('; '))}.</p>`;
}

// nome dell'azienda → sua pagina (data/aziende.json), quando la sezione Aziende è accesa
let PAGINE_AZIENDE = {};
export const impostaAziende = (x) => { PAGINE_AZIENDE = x || {}; };
const nomeAzienda = (n) => (Object.hasOwn(PAGINE_AZIENDE, n) ? `<a href="/aziende/${esc(PAGINE_AZIENDE[n])}/">${esc(n)}</a>` : esc(n));
const nomeFonte = (f) => ({ agenzia: 'sito dell’agenzia per il lavoro', adzuna: 'Adzuna', jooble: 'Jooble', manuale: 'segnalazione verificata' })[f] || 'sito carriere dell’azienda';

export const SOLO_FATTI = 'Cifra letta dall’annuncio ufficiale, apri il link per il testo completo.';

export function scheda(a, conSettore = false) {
  if (a.pubblico) return schedaConcorso(a, { aperto: aperti.has(a.id), match: PROFILO && a._match ? { ...a._match, perche: perche(a, a._match) } : null });
  const c = cifraGrande(a);
  const luogo = (l) => `${l.comune}${l.sigla ? ` (${l.sigla})` : ''}`;
  const qui = a.sedi?.find((l) => l.comune === STATO.citta) || a.sedi?.find((l) => STATO.regione && l.regione === STATO.regione);
  const nomi = a.posti ? nomiPosti(a.posti) : null; const primoPosto = nomi && (a.posti[0].citta || nomi[0]);
  const dove = a.posti ? `${numero(a.posti.length)} posti${quanteCitta(a.posti) > 1 ? ` in ${numero(quanteCitta(a.posti))} città` : ''}` : a.sedi ? `${a.sedi.length} città: ${a.sedi.slice(0, 4).map(luogo).join(', ')}${a.sedi.length > 4 ? ` e altre ${a.sedi.length - 4}` : ''}` : a.citta ? `${a.citta}${a.provincia ? ` (${a.provincia})` : ''}` : a.regione || (a.modalita === 'Da remoto' ? 'Italia (remoto)' : null);
  const meta = [dove, a.modalita.toLowerCase(), a.contratto?.toLowerCase()].filter(Boolean).join(', ');
  const ben = a.benefit.slice(0, 3).map((b) => `<li>${esc(b)}</li>`).join('') + (a.benefit.length > 3 ? `<li class="piu">+${a.benefit.length - 3}</li>` : '');
  const segnali = [];
  if (a.partTime) segnali.push('<span class="pt">Part-time</span>');
  if (a.protette) segnali.push('<span class="pt">Categorie protette (L. 68/99)</span>');
  if (a.ccnl?.esito === 'ok' && !a.ral.minimoCcnl) segnali.push('<span class="ok">Sopra il minimo del contratto</span>');
  // il rimborso al mese e la parola stage sono già in alto (23/12): qui solo se la cifra non è mensile
  if (a.stage && a.ral.periodo !== 'mese') segnali.unshift('<span class="stage">Stage</span>');
  if (a.fasciaLarga) segnali.push('<span class="warn">Fascia ampia</span>');
  if (a.vecchio) segnali.push('<span class="warn">Aperto da più di 3 mesi</span>');
  const aperto = aperti.has(a.id);
  const esempio = a.url === '#esempio';
  const link = esempio
    ? '<span class="btn disabled" aria-disabled="true">Annuncio di esempio</span>'
    : `<a class="btn primary" href="${esc(qui?.url || a.url)}" target="_blank" rel="noopener">${a.posti ? `Candidati: ${esc(primoPosto)}` : 'Candidati sul sito'}</a>`;
  const linkPosto = (i) => `<a href="${esc(a.posti[i].url)}" target="_blank" rel="noopener">${esc(nomi[i])}</a>${a.posti[i].vecchio && !a.vecchio ? ' <small>da più di 3 mesi</small>' : ''}`;
  const elencoPosti = a.posti ? `<div class="posti"><p>${a.posti.slice(0, 3).map((_, i) => linkPosto(i)).join(', ')}</p>${a.posti.length > 3 ? `<details><summary>${a.posti.length === 4 ? 'Un altro posto' : `Altri ${numero(a.posti.length - 3)} posti`}, ognuno col suo link</summary><ul>${a.posti.slice(3).map((_, i) => `<li>${linkPosto(i + 3)}</li>`).join('')}</ul></details>` : ''}</div>` : '';
  const ccnl = a.ccnl?.minimoAnnuo
    ? `<p><b>Contratto:</b> ${esc(a.ccnl.nome)}, livello ${esc(a.ccnl.livello)}. Minimo annuo ${euro(a.ccnl.minimoAnnuo)}.</p>`
    : a.ccnl?.nome ? `<p><b>Contratto:</b> ${esc(a.ccnl.nome)}.</p>` : '';
  const m = PROFILO && a._match;
  const badge = m ? `<p class="match ${m.p >= 75 ? 'alto' : m.p >= 50 ? 'medio' : 'basso'}" title="Quanto l’annuncio fa per te"><b>${m.p}%</b><span>match</span></p>` : '';
  return `<article class="job${aperto ? ' open' : ''}${m ? ' con-match' : ''}" data-id="${esc(a.id)}">
    ${badge}
    <p class="ral${c.testo.length > 10 ? ' lunga' : ''}"><mark class="ev">${esc(c.testo)}</mark>${a.compreso ? ' <span class="extra dentro">variabile compreso</span>' : a.extra ? ' <span class="extra" title="Oltre alla cifra fissa l’annuncio prevede un bonus o una parte variabile">+ variabile</span>' : ''}</p>
    <p class="ral-sub">${esc(c.sotto)}</p>
    ${conSettore && a.area ? `<p class="set-tag">${esc(a.area)}</p>` : ''}
    <h3>${esc(a.titolo)}</h3>
    <p class="az">${nomeAzienda(a.tramite && a.cliente ? a.cliente : a.azienda)}</p>
    ${a.tramite ? `<p class="via agenzia">Annuncio tramite agenzia: ${nomeAzienda(a.tramite)}</p>` : ''}
    <p class="meta">${esc(meta)}</p>
    ${elencoPosti}
    ${ben ? `<ul class="ben">${ben}</ul>` : ''}
    ${segnali.length ? `<p class="segnali">${segnali.join('')}</p>` : ''}
    <div class="det" ${aperto ? '' : 'hidden'}>
      ${m ? perche(a, m) : ''}
      ${a.soloFatti ? `<p><b>Cifra:</b> ${esc(SOLO_FATTI)}</p>` : a.dettagliDa && !a.dettagliCaricati ? '<p class="small">Carico i dettagli…</p>' : a.dove ? `<p><b>Dove l’abbiamo letta:</b> “${esc(a.dove)}”</p>` : a.ral.dichiarata ? `<p><b>Cifra:</b> indicata nel ${esc(a.ral.dichiarata)}.</p>` : ''}
      ${ccnl}
      ${a.sedi?.length > 4 ? `<p><b>Tutte le città:</b> ${esc(a.sedi.map(luogo).join(', '))}.</p>` : ''}
      ${a.sedi?.[0].url && a.sedi.some((l) => l.url !== a.sedi[0].url) ? `<p><b>Un annuncio per ogni città:</b> ${a.sedi.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(luogo(l))}</a>`).join(', ')}.</p>` : ''}
      ${a.benefit.length > 3 ? `<p><b>Tutti i benefit:</b> ${a.benefit.map(esc).join(', ')}.</p>` : ''}
      <p class="small">Fonte: ${esc(nomeFonte(a.fonte))}${a.pubblicato ? `, pubblicato il ${dataLunga(a.pubblicato)}` : ''}.</p>
    </div>
    <div class="job-foot">
      <span class="quando">${esc(quanto(a.pubblicato))}${a.fonte === 'adzuna' ? ' · <a href="https://www.adzuna.it" target="_blank" rel="noopener">Jobs by Adzuna</a>' : ''}</span>
      <button type="button" class="btn ghost toggle" aria-expanded="${aperto}">${aperto ? 'Chiudi' : 'Dettagli'}</button>
      ${link}
    </div>
  </article>`;
}

// I dettagli lunghi arrivano da data/dettagli/NN.json solo quando servono
const pezziCaricati = {};
async function caricaDettagli(a) {
  try {
    const k = a.dettagliDa;
    pezziCaricati[k] ??= window.__DETTAGLI__ ? Promise.resolve(window.__DETTAGLI__) : fetch(`data/dettagli/${k}.json`).then((r) => r.json());
    const d = (await pezziCaricati[k])[a.id];
    if (d) {
      a.dove = a.soloFatti ? null : d.dove;
      a.ral.dichiarata = d.dichiarata;
      if (d.ccnl) a.ccnl = { ...d.ccnl, esito: d.ccnl.esito ?? a.ccnl?.esito };
    }
  } catch {
    delete pezziCaricati[a.dettagliDa];
  }
  a.dettagliCaricati = true;
}

// L'indice della ricerca si prepara una volta sola, appena il browser è libero
let RICERCA = null;
const ricerca = () => (RICERCA ??= preparaRicerca(DATI.annunci));
let CAPITO = { q: null, o: null };
const capito = (q) => { if (!q.trim()) return null; if (CAPITO.q !== q) CAPITO = { q, o: interpreta(q, ricerca()) }; return CAPITO.o; };
// Filtri che valgono davvero: quelli scelti più quelli scritti nella ricerca ("devops roma", "java remoto")
export function conLuogo(stato, o) {
  if (!o) return stato;
  const s = { ...stato };
  if (o.citta) { s.citta = o.citta; s.regione = ''; } else if (o.regione) { s.regione = o.regione; s.citta = ''; }
  if (o.modalita) s.modalita = o.modalita;
  if (o.stage) s.tipo = 'stage';
  if (o.min) s.min = o.min;
  return s;
}
const statoOra = () => STATO;
// Ordine: quello scelto; se non si è scelto niente, "Più adatti" quando si cerca un ruolo o una parola, altrimenti "Più recenti"
export const ordineOra = (s, o) => (['match', 'ral', 'recenti'].includes(s.ordine) ? s.ordine : o?.condizioni.length ? 'adatti' : 'recenti');
const cercaStage = () => conLuogo(STATO, capito(STATO.q)).tipo === 'stage'; // scelto nei filtri o scritto nella ricerca ("stage marketing")
let LIVELLI = null; // annuncio → quanto risponde alla ricerca; null senza parole da cercare
function filtra(conSettore = true, scelto = statoOra(), o = capito(scelto.q)) {
  const STATO = conLuogo(scelto, o);
  let lista = DATI.annunci.filter((a) => {
    if (!passaFondo(a, STATO)) return false;
    if (STATO.regione && !inRegione(a, STATO.regione)) return false;
    if (STATO.citta && !inCitta(a, STATO.citta)) return false;
    if (conSettore && STATO.area && a.area !== STATO.area) return false;
    if (STATO.modalita && a.modalita !== STATO.modalita) return false;
    if (STATO.min && (a.ralAnnua.da ?? 0) < STATO.min * 1000) return false;
    if (STATO.benefit.some((b) => !a.benefit.includes(b))) return false;
    if (PROFILO) {
      if (PROFILO.minimo && (a._match?.p ?? 0) < PROFILO.minimo) return false;
      if (PROFILO.soloZona && PROFILO.regione && !inRegione(a, PROFILO.regione) && a.modalita !== 'Da remoto') return false;
    }
    return true;
  });
  LIVELLI = o?.condizioni.length ? cerca(lista, o, ricerca()) : null;
  if (LIVELLI) lista = lista.filter((a) => LIVELLI.has(a));
  if (STATO.ordine === 'match' && PROFILO) {
    const vicino = (a) => (a.citta && a.citta === PROFILO.citta ? 2 : a.regione && a.regione === PROFILO.regione ? 1 : 0);
    lista.sort((x, y) => y._match.p - x._match.p || vicino(y) - vicino(x) || (y.ralAnnua.da + y.ralAnnua.a) - (x.ralAnnua.da + x.ralAnnua.a));
  } else if (STATO.ordine === 'ral') lista.sort((x, y) => (y.ralAnnua.da + y.ralAnnua.a) - (x.ralAnnua.da + x.ralAnnua.a));
  else if (LIVELLI && ordineOra(scelto, o) === 'adatti') {
    // "Più adatti", l'ordine di partenza quando si cerca un ruolo: prima il titolo uguale a quello cercato. Quelli aperti da più di 3 mesi in fondo al loro gruppo, ma sempre prima degli altri nomi del ruolo
    const R = ricerca(); const punti = new Map(lista.map((a) => [a, pertinenza(R.indice.get(a), o, LIVELLI.get(a)) + (a.vecchio ? 3.5 : 0)]));
    return lavoriPrima(lista.sort((x, y) => punti.get(x) - punti.get(y)));
  }
  // "più recenti": gli annunci sono già in quest'ordine da initCerca, e i filtri non lo cambiano
  // prima chi ha il ruolo nel titolo, poi i ruoli vicini, poi chi lo cita soltanto; dentro ogni blocco gli annunci aperti da più di 3 mesi in fondo.
  // I concorsi non coprono i lavori delle aziende (22/12)
  return lavoriPrima(LIVELLI ? inBlocchi(lista, (a) => bloccoDi(LIVELLI.get(a))) : vecchiInFondo(lista));
}
export const bloccoDi = (livello) => (livello >= FUORI_TITOLO ? 2 : livello === FUORI_TITOLO - 1 ? 1 : 0);
export const inBlocchi = (lista, blocco) => [0, 1, 2].flatMap((b) => vecchiInFondo(lista.filter((a) => blocco(a) === b)));

// mediana: mai con gli stage dentro (abbasserebbero gli stipendi dei ruoli junior) e mai con i concorsi (cifre minime da tabella)
export const mediana = (l) => {
  const v = senzaConcorsi(l).filter((a) => !a.compreso && (!a.stage || cercaStage())).map((a) => ((a.ralAnnua.da ?? a.ralAnnua.a) + (a.ralAnnua.a ?? a.ralAnnua.da)) / 2).sort((x, y) => x - y);
  return v.length ? v[Math.floor(v.length / 2)] : 0;
};
const medianaMese = (l) => {
  const v = l.filter((a) => a.ral.periodo === 'mese').map((a) => a.ral.da ?? a.ral.a).sort((x, y) => x - y);
  return v.length ? v[Math.floor(v.length / 2)] : 0;
};
const annunci = (n) => (n === 1 ? '1 annuncio' : `${numero(n)} annunci`);
const telefono = () => Boolean(window.matchMedia?.('(max-width: 900px)').matches);

// Barra dei settori: i conteggi seguono gli altri filtri (regione, città, RAL…)
function disegnaSettori(base) {
  const conta = {};
  // insieme ai lavori: il numero del settore conta solo i lavori delle aziende
  const contati = STATO.concorsi === 'insieme' ? senzaConcorsi(base) : base;
  const presenti = new Set(base.map((a) => a.area));
  for (const a of contati) conta[a.area] = (conta[a.area] || 0) + 1;
  const voce = (val, nome, n) => `<button type="button" class="set" data-settore="${esc(val)}" aria-pressed="${STATO.area === val}"${n || STATO.area === val || presenti.has(val) ? '' : ' disabled'}><span>${esc(nome)}</span><b>${numero(n)}</b></button>`;
  $('settori').hidden = presenti.size < 2 && !STATO.area; // un settore solo: niente da scegliere
  $('f-settore').innerHTML = voce('', 'Tutti', contati.length) + ORDINE_SETTORI.filter((s) => presenti.has(s) || STATO.area === s).sort((x, y) => Number(y === STATO.area) - Number(x === STATO.area)).map((s) => voce(s, s, conta[s] || 0)).join('');
}

function gruppo(nome, lista, concorsi = false) {
  // due o tre annunci (quante sono le colonne) di aziende diverse, per dare un'idea del settore
  const l = concorsi ? lista : schede(lista); const anteprima = anteprimaDi(l, window.matchMedia?.('(min-width: 1021px)').matches ? 3 : 2);
  return `<section class="gruppo" aria-label="${esc(nome)}">
    <div class="g-head">
      <div><h2>${esc(nome)}</h2><p>${concorsi ? `${lista.length === 1 ? '1 concorso' : `${numero(lista.length)} concorsi`}${nome === 'Concorsi pubblici' ? ', con la scadenza e i posti' : ''}` : `${annunci(lista.length)}, ${cercaStage() ? `rimborso mediano ${euro(medianaMese(lista))} al mese` : `RAL mediana ${kappa(mediana(l))}`}`}</p></div>
      ${lista.length > anteprima.length ? `<button type="button" class="btn" ${nome === 'Concorsi pubblici' ? 'data-concorsi="solo"' : `data-settore="${esc(nome)}"`}>${telefono() ? 'Tutti' : 'Vedi tutti i'} ${numero(lista.length)}</button>` : ''}
    </div>
    <div class="g-grid">${anteprima.map((a) => scheda(a)).join('')}</div>
  </section>`;
}

// Cosa c'è dentro e fuori dal conteggio con i filtri di adesso (22/12: 19:09 e 19:33). In apertura no: lì c'è un numero solo, quello dei lavori (21:37)
function disegnaNascosti(lista) {
  const vecchi = senzaConcorsi(lista).filter((a) => a.vecchio).length;
  const stage = cercaStage() ? 0 : filtra(true, { ...STATO, tipo: 'stage' }).length;
  const voci = [];
  if (vecchi) voci.push(`${numero(vecchi)} ${vecchi === 1 ? 'è aperto' : 'sono aperti'} da più di 3 mesi${ordineOra(STATO, capito(STATO.q)) === 'adatti' ? '' : ', in fondo'}: <button type="button" class="link" data-mostra="recenti">${vecchi === 1 ? 'escludilo' : 'escludili'}</button>.`);
  if (stage) voci.push(`Non contati qui: <button type="button" class="link" data-mostra="stage">${numero(stage)} stage</button>.`);
  $('nascosti').hidden = !voci.length || inApertura();
  $('nascosti').innerHTML = voci.join(' ');
}
const inApertura = () => !PROFILO && !STATO.q.trim() && !STATO.area && !STATO.citta && !STATO.regione && !STATO.min && !filtriAttivi();
// Il numero sul pulsante "Filtri" del telefono: solo quello che sta lì dentro
export const contaFiltri = (s) => s.benefit.length + [s.tipo === 'stage', s.modalita && dove(s) !== s.modalita, s.concorsi !== 'insieme', s.protette, s.soloDirette, s.escludiVecchi].filter(Boolean).length;
const filtriAttivi = () => contaFiltri(STATO);
// quello che si legge nel campo "Dove"
const dove = (s) => s.citta || s.regione || (s.modalita === 'Da remoto' ? 'Da remoto' : '');
const nelLuogo = (s) => [s.citta ? `a ${s.citta}` : s.regione ? `in ${s.regione}` : '', s.modalita ? s.modalita.toLowerCase() : ''].filter(Boolean).join(', ');

// Come abbiamo letto la ricerca: correzioni, luoghi, parole tolte. Una riga, solo se c'è qualcosa da dire
let LUOGO_IGNOTO = '';
function disegnaCapito(o, tolte = []) {
  const voci = [];
  for (const [da, a] of o?.correzioni || []) voci.push(`Abbiamo letto “${esc(da)}” come <b>${esc(a)}</b>.`);
  const l = o ? nelLuogo({ citta: o.citta, regione: o.regione, modalita: o.modalita }) : '';
  if (l) voci.push(`Cerchiamo <b>${esc(l)}</b>.`);
  if (o?.min) voci.push(`RAL minima <b>${euro(o.min * 1000)}</b>.`);
  if (tolte.length) voci.push(`Nessun annuncio dice “${esc(tolte.join(' '))}”: ecco i risultati senza.`);
  if (LUOGO_IGNOTO) voci.push(`Non conosciamo il posto “${esc(LUOGO_IGNOTO)}”: cerchiamo in tutta Italia.`);
  $('capito').hidden = !voci.length;
  $('capito').innerHTML = voci.join(' ');
}

// Pochi risultati o nessuno: la stessa ricerca in tutta Italia, senza gli altri filtri, o ruoli simili. Ogni pulsante dice quanti annunci apre
function altrove(o) {
  const ora = conLuogo(STATO, o); const bottoni = [];
  const senzaLuogo = o && { ...o, citta: undefined, regione: undefined, modalita: undefined };
  const quanti = (s, x) => senzaConcorsi(filtra(true, s, x)).length;
  if (ora.citta || ora.regione || ora.modalita) {
    const n = quanti({ ...STATO, citta: '', regione: '', modalita: '' }, senzaLuogo);
    if (n) bottoni.push(`<button type="button" class="btn" data-altrove="italia">${ora.citta || ora.regione ? 'In tutta Italia' : 'Anche non da remoto'}: ${annunci(n)}</button>`);
  }
  if (STATO.area) { const n = quanti({ ...STATO, area: '' }, o); if (n) bottoni.push(`<button type="button" class="btn" data-altrove="settori">In tutti i settori: ${annunci(n)}</button>`); }
  if (o?.min) { const senza = { ...o, min: undefined }; const n = quanti(STATO, senza); if (n) bottoni.push(`<button type="button" class="btn" data-altrove="ralq">Con qualsiasi RAL: ${annunci(n)}</button>`); }
  if (STATO.min) { const n = quanti({ ...STATO, min: 0 }, o); if (n) bottoni.push(`<button type="button" class="btn" data-altrove="ral">Con qualsiasi RAL: ${annunci(n)}</button>`); }
  if (filtriAttivi()) { const n = quanti({ ...STATO, ...SENZA_FILTRI, modalita: dove(STATO) === STATO.modalita ? STATO.modalita : '' }, o); if (n) bottoni.push(`<button type="button" class="btn" data-altrove="filtri">Senza filtri: ${annunci(n)}</button>`); }
  return bottoni;
}
function simili(o) {
  if (!o?.ruoli.length) return [];
  const o2 = { ...o, condizioni: [] }; // stesso luogo e stessi filtri, altri ruoli; se lì non c'è niente, in tutta Italia
  let l = ruoliSimili(filtra(true, STATO, o2), o, ricerca()); let italia = false;
  if (!l.length) { italia = true; l = ruoliSimili(filtra(true, { ...STATO, citta: '', regione: '', modalita: '' }, { ...o2, citta: undefined, regione: undefined, modalita: undefined }), o, ricerca()); }
  return l.map((r) => `<button type="button" class="chip" data-ruolo="${esc(r.nome)}"${italia ? ' data-italia' : ''}>${esc(r.nome)} (${numero(r.n)})</button>`);
}
const SENZA_FILTRI = { tipo: 'lavoro', benefit: [], modalita: '', concorsi: 'insieme', protette: '', soloDirette: false, escludiVecchi: false };

// Gli altri risultati, a pezzi, quando chi scorre si avvicina alla fine dell'elenco
let osserva = null;
function continuaScorrendo(lista, disegnaUno) {
  let fatti = PRIMI; let tetto = FINO_A;
  const fine = document.createElement('div'); fine.className = 'altri';
  fine.innerHTML = '<button type="button" class="btn" id="mostra-altri"></button>'; const b = fine.firstElementChild;
  const scrivi = () => { b.textContent = `Mostra altri annunci (ne restano ${numero(quantiPosti(lista.slice(fatti)))})`; };
  const ancora = () => {
    fine.insertAdjacentHTML('beforebegin', lista.slice(fatti, fatti + PEZZO).map(disegnaUno).join('')); fatti += PEZZO;
    if (fatti >= lista.length) { osserva?.disconnect(); fine.remove(); } else scrivi();
  };
  scrivi(); $('risultati').append(fine);
  b.addEventListener('click', () => { tetto = fatti + FINO_A; ancora(); riprendi(); });
  // osservare di nuovo fa ripartire il controllo anche se il pulsante è ancora in vista
  const riprendi = () => { osserva?.unobserve(fine); if (fine.isConnected) osserva?.observe(fine); };
  if ('IntersectionObserver' in window) { osserva = new IntersectionObserver((v) => { if (v.at(-1).isIntersecting && fatti < tetto) { ancora(); riprendi(); } }, { rootMargin: '700px' }); osserva.observe(fine); }
}
function disegna() {
  CARTE = new Map();
  osserva?.disconnect(); osserva = null;
  let o = capito(STATO.q); let base = filtra(false, STATO, o); let tolte = [];
  if (!base.length && o && senzaIgnote(o)) { tolte = o.ignote; o = senzaIgnote(o); base = filtra(false, STATO, o); }
  const livelli = LIVELLI;
  disegnaCapito(o, tolte);
  disegnaSettori(base);
  const lista = STATO.area ? base.filter((a) => a.area === STATO.area) : base;
  const lavori = senzaConcorsi(lista); const concorsi = lista.length - lavori.length; const misti = Boolean(lavori.length && concorsi);
  const quanti = concorsi === 1 ? '1 concorso pubblico' : `${numero(concorsi)} concorsi pubblici`;
  const totale = !concorsi ? annunci(lista.length) : misti ? `${annunci(lavori.length)} e ${quanti}` : quanti;
  // lavori e concorsi insieme: i concorsi stanno in fondo, e una riga in cima lo dice
  const nota = misti ? `<div class="nota-concorsi"><p>${concorsi === 1 ? 'C’è anche' : 'Ci sono anche'} <b>${quanti}</b>, dopo i lavori delle aziende.</p><button type="button" class="btn" data-concorsi="solo">Vedi solo i concorsi</button><button type="button" class="btn ghost" data-concorsi="escludi">Escludili</button></div>` : '';
  if ($('nota-inpa')) $('nota-inpa').hidden = !DATI.annunci.some((a) => a.pubblico);
  $('b-concorsi').hidden = STATO.tipo === 'stage' || !DATI.annunci.some((a) => a.pubblico);
  const raggruppa = !STATO.area && !o?.condizioni.length && !(PROFILO && STATO.ordine === 'match');
  $('tutti-settori').hidden = !STATO.area;
  disegnaNascosti(lista);
  if (!lista.length) {
    $('conteggio').textContent = 'Nessun annuncio';
    const ora = conLuogo(STATO, o); const l = nelLuogo(ora); const vie = altrove(o); const s = simili(o); const cosa = o?.condizioni.length ? ` per “${esc(STATO.q.trim())}”` : '';
    $('risultati').innerHTML = `<div class="vuoto"><p>Oggi non c’è nessun annuncio${cosa}${l && !o?.citta && !o?.regione ? ` ${esc(l)}` : ''}${filtriAttivi() || STATO.min || STATO.area ? ' con questi filtri' : ''}.</p>
      ${vie.length ? `<div class="seg">${vie.join('')}</div>` : ''}${s.length ? `<p class="blocco">Ruoli simili</p><div class="seg">${s.join('')}</div>` : ''}
      <div class="seg"><button type="button" class="btn ghost" id="azzera2">Azzera tutto</button></div></div>`;
  } else if (raggruppa) {
    const daRaggruppare = misti ? lavori : lista;
    const gruppi = ORDINE_SETTORI.map((s) => [s, daRaggruppare.filter((a) => a.area === s)]).filter(([, l]) => l.length);
    $('conteggio').textContent = inApertura() ? 'Tutti i lavori, per settore' : totale;
    $('risultati').innerHTML = nota + gruppi.map(([s, l]) => gruppo(s, l, !lavori.length)).join('') + (misti ? gruppo('Concorsi pubblici', lista.filter((a) => a.pubblico), true) : '');
  } else {
    $('conteggio').textContent = (STATO.area ? `${STATO.area}: ${totale}` : totale) + (PROFILO && STATO.ordine === 'match' ? ', dal più adatto a te' : '');
    const nBlocco = (b) => (livelli ? lavori.filter((a) => bloccoDi(livelli.get(a)) === b).length : 0);
    const nomi = livelli && STATO.ordine !== 'match' ? [null, `Ruoli vicini (${numero(nBlocco(1))})`, `Citano “${esc(STATO.q.trim())}” ma non nel titolo (${numero(nBlocco(2))})`] : [];
    let prima = null; const pochi = livelli && nBlocco(0) + nBlocco(1) < 5 && lista.length <= PRIMI ? altrove(o) : [];
    const conTitoli = (a) => { const b = livelli && !a.pubblico ? bloccoDi(livelli.get(a.posti ? a.posti[0] : a)) : null; const t = b !== null && b !== prima && nomi[b] ? `<h2 class="blocco">${nomi[b]}</h2>` : ''; prima = b ?? prima; return t + scheda(a, !STATO.area); };
    const carte = schede(lista);
    $('risultati').innerHTML = nota + carte.slice(0, PRIMI).map(conTitoli).join('')
      + (pochi.length ? `<div class="altrove"><p>Vuoi vederne altri?</p><div class="seg">${pochi.join('')}</div></div>` : '');
    if (carte.length > PRIMI) continuaScorrendo(carte, conTitoli);
  }
  $('azzera2')?.addEventListener('click', azzera);
  const nf = filtriAttivi();
  document.body.classList.toggle('inizio', inApertura());
  $('o-adatti').hidden = !o?.condizioni.length; $('f-ordine').value = ordineOra(STATO, o);
  $('apri-filtri').textContent = nf ? `Filtri (${nf})` : 'Filtri';
  $('mostra-annunci').textContent = lista.length ? `Mostra ${totale}` : 'Nessun annuncio';
  for (const b of document.querySelectorAll('#f-benefit button')) b.setAttribute('aria-pressed', STATO.benefit.includes(b.dataset.b));
  for (const b of document.querySelectorAll('#f-modalita button')) b.setAttribute('aria-pressed', b.dataset.m === STATO.modalita);
  for (const b of document.querySelectorAll('#f-concorsi button')) b.setAttribute('aria-pressed', b.dataset.c === STATO.concorsi);
  for (const b of document.querySelectorAll('#f-protette button')) b.setAttribute('aria-pressed', b.dataset.p === STATO.protette);
  for (const b of document.querySelectorAll('#f-tipo button')) b.setAttribute('aria-pressed', b.dataset.t === STATO.tipo);
  salva('filtri', STATO);
  scriviIndirizzo();
}

// Filtri principali nell'indirizzo, così una ricerca si può condividere (es. ?settore=Tech e IT&citta=Milano)
const PARAM = { settore: 'area', regione: 'regione', citta: 'citta', q: 'q', tipo: 'tipo', concorsi: 'concorsi', protette: 'protette', ral: 'min', lavoro: 'modalita' };
function scriviIndirizzo() {
  try {
    const u = new URL(location.href);
    for (const [p, k] of Object.entries(PARAM)) {
      if (STATO[k] && !(k === 'tipo' && STATO[k] === 'lavoro') && !(k === 'concorsi' && STATO[k] === 'insieme')) u.searchParams.set(p, STATO[k]);
      else u.searchParams.delete(p);
    }
    if (u.href !== location.href) history.replaceState(null, '', u);
  } catch {}
}
function leggiIndirizzo() {
  try {
    const sp = new URL(location.href).searchParams;
    if (![...Object.keys(PARAM)].some((p) => sp.has(p))) return null;
    const o = Object.fromEntries(Object.entries(PARAM).map(([p, k]) => [k, sp.get(p) || '']));
    o.tipo = o.tipo === 'stage' ? 'stage' : 'lavoro';
    o.min = Number(o.min) || 0;
    if (!['Da remoto', 'Ibrido', 'In sede'].includes(o.modalita)) o.modalita = '';
    o.concorsi = ['solo', 'escludi'].includes(o.concorsi) ? o.concorsi : 'insieme';
    o.protette = ['solo', 'escludi'].includes(o.protette) ? o.protette : '';
    return o;
  } catch {
    return null;
  }
}

// --- CV e match
function regioneDi(citta) {
  return DATI.annunci.find((a) => a.citta === citta)?.regione || null;
}
function attivaProfilo(p, nuovo = false) {
  INDICE ??= preparaIndice(DATI.annunci);
  if (nuovo) {
    p.regione = p.citta ? regioneDi(p.citta) : null;
    p.soloZona = Boolean(p.regione);
    p.minimo = 50;
  }
  PROFILO = p;
  calcolaMatch(DATI.annunci, p, INDICE);
  const attivi = DATI.annunci.filter((a) => !a.vecchio && (!p.soloZona || !p.regione || a.regione === p.regione || a.modalita === 'Da remoto'));
  const stat = { dove: p.soloZona ? p.regione : null, sopra70: attivi.filter((a) => a._match.p >= 70).length, sopra50: attivi.filter((a) => a._match.p >= 50).length };
  try { ricordaProfilo(p); } catch {}
  disegnaPannello(p, stat);
  $('o-match').hidden = false;
  if (nuovo) { STATO.ordine = 'match'; $('f-ordine').value = 'match'; }
  nuovaRicerca();
}
function togliProfilo() {
  PROFILO = null;
  ricordaProfilo(null);
  for (const a of DATI.annunci) delete a._match;
  disegnaPannello(null);
  $('o-match').hidden = true;
  if (STATO.ordine === 'match') STATO.ordine = '';
  $('cv-stato').textContent = 'Profilo cancellato da questo dispositivo.';
  nuovaRicerca();
}
async function daTesto(testo) {
  const citta = [...new Set(DATI.annunci.map((a) => a.citta).filter(Boolean))].sort((x, y) => y.length - x.length);
  const p = leggiProfilo(testo, { cittaNote: citta });
  attivaProfilo(p, true);
  aiRisultati(); // il profilo resta in una riga sotto la ricerca e si apre per correggerlo
}
async function daFile(file) {
  if (!file) return;
  $('cv-stato').textContent = `Leggo ${file.name}…`;
  try {
    const testo = await leggiFileCv(file);
    $('cv-stato').textContent = '';
    await daTesto(testo);
  } catch (e) {
    disegnaPannello(null);
    $('cv-stato').textContent = e.message || 'Non riesco a leggere il file.';
  }
}
let attesa;
function initCv() {
  $('cv-file').addEventListener('change', (e) => daFile(e.target.files[0]));
  $('cv-incolla-apri').addEventListener('click', () => { $('cv-incolla').hidden = false; $('cv-testo').focus(); });
  $('cv-analizza').addEventListener('click', () => {
    const t = $('cv-testo').value;
    if (t.replace(/\s/g, '').length < 150) { $('cv-stato').textContent = 'Incolla tutto il testo del CV: così è troppo corto per capire il tuo profilo.'; return; }
    $('cv-stato').textContent = '';
    daTesto(t);
  });
  const pannello = $('cv-profilo');
  pannello.addEventListener('change', (e) => {
    const t = e.target;
    if (!PROFILO) return;
    if (t.id === 'cv-file2') return daFile(t.files[0]);
    if (t.id === 'cv-anni') PROFILO.anni = t.value === '' ? null : Number(t.value);
    else if (t.id === 'cv-studio') PROFILO.studio = t.value || null;
    else if (t.id === 'cv-minimo') PROFILO.minimo = Number(t.value);
    else if (t.id === 'cv-zona') PROFILO.soloZona = t.checked;
    else if (t.id === 'cv-nuova') {
      const id = idDaNome(t.value);
      if (!id) return;
      PROFILO.comp.add(id);
    } else return;
    attivaProfilo(PROFILO);
    if (t.id === 'cv-nuova') $('cv-nuova')?.focus();
  });
  pannello.addEventListener('input', (e) => {
    if (e.target.id !== 'cv-ruolo' || !PROFILO) return;
    clearTimeout(attesa);
    attesa = setTimeout(() => {
      PROFILO.ruolo = e.target.value;
      PROFILO.ruoloTok = parole(PROFILO.ruolo);
      const pos = e.target.selectionStart;
      attivaProfilo(PROFILO);
      const campo = $('cv-ruolo');
      campo.focus();
      campo.setSelectionRange(pos, pos);
    }, 350);
  });
  pannello.addEventListener('click', (e) => {
    const x = e.target.closest('button[data-togli]');
    if (x && PROFILO) { PROFILO.comp.delete(x.dataset.togli); attivaProfilo(PROFILO); return; }
    if (e.target.id === 'cv-dimentica') togliProfilo();
  });
  const salvato = profiloDaSalvato(profiloRicordato(), parole);
  if (salvato) attivaProfilo(salvato);
}

// su telefono, dopo una ricerca, la pagina porta ai risultati (22/12, 21:37)
function aiRisultati() {
  if (telefono()) document.querySelector('.res-head').scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
function scegliConcorsi(v) {
  STATO.concorsi = v;
  opzioniLuoghi();
  nuovaRicerca();
  const testa = document.querySelector('.res-head');
  if (testa && testa.getBoundingClientRect().top < 0) testa.scrollIntoView({ block: 'start' });
}
function scegliSettore(nome) {
  STATO.area = nome;
  nuovaRicerca();
  const testa = document.querySelector('.res-head');
  if (testa && testa.getBoundingClientRect().top < 0) testa.scrollIntoView({ block: 'start' });
}

function nuovaRicerca() {
  disegna();
}

function azzera() {
  STATO = { ...STATO, ...SENZA_FILTRI, q: '', regione: '', citta: '', area: '', min: 0, ordine: '' };
  LUOGO_IGNOTO = '';
  sincronizza();
  nuovaRicerca();
}

// Suggerimenti del campo "Dove": prima "Da remoto", poi le città e le regioni con più annunci. I numeri seguono i filtri di fondo dell'elenco
let LUOGHI_PER = null;
function opzioniLuoghi() {
  // l'elenco è lungo e dipende solo dai filtri di fondo: si rifà quando cambiano quelli, non a ogni ricerca
  const chiave = JSON.stringify([STATO.tipo, STATO.escludiVecchi, STATO.soloDirette, STATO.concorsi, STATO.protette]);
  if (chiave === LUOGHI_PER) return; LUOGHI_PER = chiave;
  const citta = {}; const regioni = {}; let remoti = 0;
  for (const a of DATI.annunci) {
    if (!passaFondo(a, STATO)) continue;
    if (a.modalita === 'Da remoto') remoti++;
    for (const c of new Set(a.sedi ? a.sedi.map((l) => l.comune).filter(Boolean) : a.citta ? [a.citta] : [])) citta[c] = (citta[c] || 0) + 1;
    for (const x of a.regioni || (a.regione ? [a.regione] : [])) regioni[x] = (regioni[x] || 0) + 1;
  }
  const voci = (o) => Object.entries(o).sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0], 'it')).map(([c, n]) => `<option value="${esc(c)}">${annunci(n)}</option>`).join('');
  $('luoghi').innerHTML = `${remoti ? `<option value="Da remoto">${annunci(remoti)}</option>` : ''}${voci(citta)}${voci(Object.fromEntries(Object.entries(regioni).filter(([x]) => !citta[x])))}`;
}
// quello che si scrive in "Dove": una città, una regione, "da remoto", anche con un errore di battitura
function scegliDove(testo, { errori = true } = {}) {
  const l = testo.trim() ? leggiLuogo(testo, ricerca(), { errori }) : {};
  if (l.sconosciuto && !errori) return false; // sta ancora scrivendo
  const eraRemoto = dove(STATO) === 'Da remoto';
  STATO.citta = l.citta || ''; STATO.regione = l.regione || '';
  if (l.modalita) STATO.modalita = l.modalita; else if (eraRemoto) STATO.modalita = '';
  LUOGO_IGNOTO = l.sconosciuto || '';
  return true;
}
const SOGLIE = [20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 100];

function sincronizza() {
  $('q').value = STATO.q;
  opzioniLuoghi();
  $('f-dove').value = LUOGO_IGNOTO || dove(STATO);
  $('f-vecchi').checked = Boolean(STATO.escludiVecchi);
  $('f-dirette').checked = Boolean(STATO.soloDirette);
  STATO.min = SOGLIE.filter((x) => x <= STATO.min).at(-1) || 0;
  $('f-min').value = STATO.min;
  $('f-ordine').value = STATO.ordine;
}

function intestazione(stats) {
  // in apertura un numero solo, quello dei lavori
  $('contatore').innerHTML = `<b>${numero(composizione(DATI.annunci).lavori)}</b> lavori dai siti delle aziende, tutti con la cifra${telefono() ? '' : ' scritta'}.`;
  $('aggiornato').textContent = DATI.aggiornato ? `Aggiornato il ${dataLunga(DATI.aggiornato)}.` : '';
  if (DATI.esempio) {
    $('avviso').hidden = false;
  }
  if (stats && !stats.esempio && stats.inItalia) {
    $('osservatorio').hidden = false;
    $('oss-quota').textContent = `${numero(stats.conRal)} su ${numero(stats.inItalia)}`;
    $('oss-testo').textContent = `Sono gli annunci in Italia che abbiamo letto nell’ultimo aggiornamento dalle ${stats.fonti.filter((f) => f.letti).length} pagine carriere che seguiamo. Non è un campione del mercato: seguiamo apposta aziende che tendono a scrivere la RAL, e ne aggiungiamo di nuove ogni settimana.`;
  }
}

export function initCerca(dati, stats) {
  DATI = dati;
  DATI.annunci = [...DATI.annunci].sort(perData); // una volta sola: "più recenti" è l'ordine di partenza
  const ann = DATI.annunci;

  const regioni = [...new Set(ann.flatMap((a) => a.regioni || (a.regione ? [a.regione] : [])))].sort((a, b) => a.localeCompare(b, 'it'));
  const citta = [...new Set(ann.flatMap((a) => (a.sedi ? a.sedi.map((l) => l.comune) : [a.citta])).filter(Boolean))];
  const freq = {};
  for (const a of ann) for (const b of a.benefit) freq[b] = (freq[b] || 0) + 1;
  const benefit = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([b]) => b);

  $('f-min').innerHTML = `<option value="0">Qualsiasi</option>` + SOGLIE.map((k) => `<option value="${k}">${euro(k * 1000)}</option>`).join('');
  $('f-benefit').innerHTML = benefit.map((b) => `<button type="button" class="chip" data-b="${esc(b)}" aria-pressed="false">${esc(b)}</button>`).join('');

  const daLink = leggiIndirizzo();
  const salvato = daLink || carica('filtri', null);
  if (salvato && typeof salvato === 'object') {
    STATO = { ...STATO, ...salvato, benefit: Array.isArray(salvato.benefit) ? salvato.benefit.filter((b) => benefit.includes(b)) : [] };
    if (STATO.citta && !citta.includes(STATO.citta)) STATO.citta = '';
    if (STATO.regione && !regioni.includes(STATO.regione)) STATO.regione = '';
    if (STATO.area && !ORDINE_SETTORI.includes(STATO.area)) STATO.area = '';
    if (!['insieme', 'solo', 'escludi'].includes(STATO.concorsi) || !ann.some((a) => a.pubblico)) STATO.concorsi = 'insieme';
    if (!['solo', 'escludi'].includes(STATO.protette)) STATO.protette = '';
    if (STATO.ordine !== 'ral') STATO.ordine = STATO.ordine === 'match' ? 'match' : ''; // prima "recenti" era solo il valore di partenza
  }
  sincronizza();

  let attesaQ; const scrivi = () => { clearTimeout(attesaQ); if (STATO.q !== $('q').value) { STATO.q = $('q').value; nuovaRicerca(); } };
  $('form-cerca').addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(attesaQ); STATO.q = $('q').value; scegliDove($('f-dove').value); sincronizza(); nuovaRicerca();
    document.activeElement?.blur?.();
    aiRisultati();
  });
  $('q').addEventListener('input', () => { clearTimeout(attesaQ); attesaQ = setTimeout(scrivi, 250); }); // si cerca quando si smette di scrivere
  $('f-dove').addEventListener('input', () => { scrivi(); if (scegliDove($('f-dove').value, { errori: false })) nuovaRicerca(); });
  $('f-dove').addEventListener('change', () => { if (LUOGO_IGNOTO || $('f-dove').value !== dove(STATO)) { clearTimeout(attesaQ); STATO.q = $('q').value; scegliDove($('f-dove').value); sincronizza(); nuovaRicerca(); } });
  $('f-min').addEventListener('change', () => { STATO.min = Number($('f-min').value); nuovaRicerca(); });
  // filtri a tutto schermo sul telefono
  const mostraFiltri = (si) => { $('filtri').classList.toggle('aperti', si); document.body.classList.toggle('fermo', si && telefono()); $('apri-filtri').setAttribute('aria-expanded', si); if (telefono()) $(si ? 'chiudi-filtri' : 'apri-filtri').focus({ preventScroll: true }); };
  // il tasto "indietro" del telefono chiude i filtri, non il sito
  let dopo = null; const chiudiFiltri = (poi = null) => { dopo = poi; history.back(); };
  // su computer il pulsante apre e chiude un pannello nella pagina; su telefono i filtri sono a tutto schermo
  $('apri-filtri').addEventListener('click', () => { if (!telefono()) { mostraFiltri(!$('filtri').classList.contains('aperti')); return; } history.pushState({ filtri: true }, ''); mostraFiltri(true); });
  $('apri-settori').addEventListener('click', () => { const riga = $('apri-settori').parentElement; const si = riga.classList.toggle('aperti'); $('apri-settori').setAttribute('aria-expanded', si); $('apri-settori').textContent = si ? 'Chiudi' : 'Tutti i settori'; });
  window.addEventListener('popstate', () => { if (!$('filtri').classList.contains('aperti')) return; mostraFiltri(false); scriviIndirizzo(); if (dopo) setTimeout(dopo, 60); dopo = null; });
  $('chiudi-filtri').addEventListener('click', () => chiudiFiltri());
  $('mostra-annunci').addEventListener('click', () => chiudiFiltri(aiRisultati));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('filtri').classList.contains('aperti')) { if (telefono()) chiudiFiltri(); else mostraFiltri(false); } });
  $('f-vecchi').addEventListener('change', () => { STATO.escludiVecchi = $('f-vecchi').checked; opzioniLuoghi(); nuovaRicerca(); });
  $('f-dirette').addEventListener('change', () => { STATO.soloDirette = $('f-dirette').checked; opzioniLuoghi(); nuovaRicerca(); });
  $('f-settore').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-settore]');
    if (b && !b.disabled) scegliSettore(b.dataset.settore);
  });
  $('tutti-settori').addEventListener('click', () => scegliSettore(''));
  $('f-ordine').addEventListener('change', () => { STATO.ordine = $('f-ordine').value === 'adatti' ? '' : $('f-ordine').value; nuovaRicerca(); });
  $('f-tipo').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-t]');
    if (!b) return;
    STATO.tipo = b.dataset.t;
    opzioniLuoghi();
    nuovaRicerca();
  });
  $('f-modalita').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-m]');
    if (!b) return;
    STATO.modalita = b.dataset.m;
    sincronizza(); nuovaRicerca();
  });
  $('f-benefit').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-b]');
    if (!b) return;
    const v = b.dataset.b;
    STATO.benefit = STATO.benefit.includes(v) ? STATO.benefit.filter((x) => x !== v) : [...STATO.benefit, v];
    nuovaRicerca();
  });
  $('azzera').addEventListener('click', azzera);
  $('f-protette').addEventListener('click', (e) => { const b = e.target.closest('button[data-p]'); if (b) { STATO.protette = b.dataset.p; opzioniLuoghi(); nuovaRicerca(); } });
  $('nascosti').addEventListener('click', (e) => {
    const cosa = e.target.closest('button[data-mostra]')?.dataset.mostra;
    if (cosa === 'recenti') { STATO.escludiVecchi = true; $('f-vecchi').checked = true; } else if (cosa === 'stage') STATO.tipo = 'stage'; else return;
    opzioniLuoghi(); nuovaRicerca();
  });
  $('f-concorsi').addEventListener('click', (e) => { const b = e.target.closest('button[data-c]'); if (b) scegliConcorsi(b.dataset.c); });
  $('risultati').addEventListener('click', async (e) => {
    const via = e.target.closest('button[data-altrove]')?.dataset.altrove; const ruolo = e.target.closest('button[data-ruolo]');
    if (via || ruolo) {
      const o = capito(STATO.q);
      if (via === 'italia' || (ruolo && 'italia' in ruolo.dataset)) { STATO.citta = ''; STATO.regione = ''; STATO.modalita = ''; if (via && o && (o.citta || o.regione || o.modalita)) STATO.q = o.senzaLuogo; } else if (ruolo && o) { const s = conLuogo(STATO, o); STATO.citta = s.citta; STATO.regione = s.regione; STATO.modalita = s.modalita; }
      if (ruolo && o?.stage) STATO.tipo = 'stage';
      if (via === 'ralq') STATO.q = STATO.q.replace(/\b(?:da |almeno |ral )*\d{2,3}(?:\s?k\b|\s?mila\b|[.\s]?000\b)(?:\s*(?:€|euro))?/i, '').replace(/\s+/g, ' ').trim();
      if (via === 'settori') STATO.area = ''; else if (via === 'ral') STATO.min = 0; else if (via === 'filtri') { const m = dove(STATO) === STATO.modalita ? STATO.modalita : ''; Object.assign(STATO, SENZA_FILTRI, { modalita: m }); }
      if (ruolo) { STATO.q = ruolo.dataset.ruolo; STATO.area = ''; }
      sincronizza(); nuovaRicerca(); aiRisultati(); return;
    }
    const con = e.target.closest('button[data-concorsi]');
    if (con) { scegliConcorsi(con.dataset.concorsi); return; }
    const vai = e.target.closest('button[data-settore]');
    if (vai) { scegliSettore(vai.dataset.settore); return; }
    const t = e.target.closest('button.toggle');
    if (!t) return;
    const card = t.closest('.job');
    const id = card.dataset.id;
    const ora = !aperti.has(id);
    if (ora) aperti.add(id);
    else aperti.delete(id);
    card.classList.toggle('open', ora);
    card.querySelector('.det').hidden = !ora;
    t.setAttribute('aria-expanded', ora);
    t.textContent = ora ? 'Chiudi' : 'Dettagli';
    const a = CARTE.get(id) || DATI.annunci.find((x) => x.id === id);
    if (ora && a?.dettagliDa && !a.dettagliCaricati) {
      await caricaDettagli(a);
      const nuova = document.createElement('div');
      nuova.innerHTML = scheda(a, !STATO.area);
      if (card.isConnected) card.replaceWith(nuova.firstElementChild);
    }
  });
  // l'indirizzo di posta si compone qui, così i programmi che raccolgono indirizzi non lo trovano nella pagina
  for (const e of document.querySelectorAll('.email')) { const m = `${e.dataset.u}@${e.dataset.d}`; const a = document.createElement('a'); a.href = `mailto:${m}`; a.textContent = m; e.replaceWith(a); }

  intestazione(stats);
  initCv();
  if (!PROFILO && STATO.ordine === 'match') STATO.ordine = '';
  disegna();
  // l'indice della ricerca è pronto prima che si cominci a scrivere
  (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(() => ricerca());
}
