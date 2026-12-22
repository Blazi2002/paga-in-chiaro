// Sezione "Cerca lavoro": elenco filtrabile di annunci, tutti con la RAL.
import { $, esc, euro, kappa, quanto, dataLunga, salva, carica } from './ui.js';
import { ORDINE_SETTORI } from './settori.js';
import { passaFondo, perData, anteprimaDi, composizione } from './filtri.js';
import { lavoriPrima, senzaConcorsi, schedaConcorso, inRegione, inCitta } from './concorsi.js';
import { preparaIndice, leggiProfilo, calcolaMatch, parole } from './match.js';
import { nomeCompetenza } from './competenze.js';
import { leggiFileCv, disegnaPannello, ricordaProfilo, profiloRicordato, profiloDaSalvato, idDaNome } from './cv.js';

const REPO = 'https://github.com/Blazi2002/paga-in-chiaro';
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

let DATI = { annunci: [] };
let STATO = { tipo: 'lavoro', q: '', regione: '', citta: '', area: '', modalita: '', min: 0, benefit: [], ordine: 'recenti', nascondiVecchi: true, soloDirette: false, concorsi: 'insieme', protette: '' };
// "Solo aziende dirette": fuori gli annunci pubblicati tramite un'agenzia per il lavoro o di selezione
export { passaDirette } from './filtri.js';
const aperti = new Set();
let PROFILO = null;
let INDICE = null;
const PAGINA = 24;
let mostrati = PAGINA;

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
  if (anno) sotto = r.tipo === 'non indicato' ? 'all’anno, lordo o netto non indicato' : 'RAL lorda annua';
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

const nomeFonte = (f) => ({ agenzia: 'sito dell’agenzia per il lavoro', adzuna: 'Adzuna', jooble: 'Jooble', manuale: 'segnalazione verificata' })[f] || 'sito carriere dell’azienda';

export const SOLO_FATTI = 'Cifra letta dall’annuncio ufficiale, apri il link per il testo completo.';

export function scheda(a, conSettore = false) {
  if (a.pubblico) return schedaConcorso(a, { conSettore, aperto: aperti.has(a.id), match: PROFILO && a._match ? { ...a._match, perche: perche(a, a._match) } : null });
  const c = cifraGrande(a);
  const dove = a.citta ? `${a.citta}${a.provincia ? ` (${a.provincia})` : ''}` : a.regione || (a.modalita === 'Da remoto' ? 'Italia (remoto)' : null);
  const meta = [dove, a.modalita.toLowerCase(), a.contratto?.toLowerCase()].filter(Boolean).join(', ');
  const ben = a.benefit.slice(0, 4).map((b) => `<li>${esc(b)}</li>`).join('') + (a.benefit.length > 4 ? `<li class="piu">+${a.benefit.length - 4}</li>` : '');
  const segnali = [];
  if (a.partTime) segnali.push('<span class="pt">Part-time</span>');
  if (a.protette) segnali.push('<span class="pt">Categorie protette (L. 68/99)</span>');
  if (a.ccnl?.esito === 'ok' && !a.ral.minimoCcnl) segnali.push('<span class="ok">Sopra il minimo del contratto</span>');
  if (a.stage) segnali.unshift(`<span class="stage">Stage${a.ral.periodo === 'mese' ? ` – rimborso ${esc(cifraGrande(a).testo)}/mese` : ''}</span>`);
  if (a.fasciaLarga) segnali.push('<span class="warn">Fascia ampia</span>');
  if (a.vecchio) segnali.push('<span class="warn">Aperto da più di 3 mesi</span>');
  const aperto = aperti.has(a.id);
  const esempio = a.url === '#esempio';
  const link = esempio
    ? '<span class="btn disabled" aria-disabled="true">Annuncio di esempio</span>'
    : `<a class="btn primary" href="${esc(a.url)}" target="_blank" rel="noopener">Candidati sul sito</a>`;
  const ccnl = a.ccnl?.minimoAnnuo
    ? `<p><b>Contratto:</b> ${esc(a.ccnl.nome)}, livello ${esc(a.ccnl.livello)}. Minimo annuo ${euro(a.ccnl.minimoAnnuo)}.</p>`
    : a.ccnl?.nome ? `<p><b>Contratto:</b> ${esc(a.ccnl.nome)}.</p>` : '';
  const m = PROFILO && a._match;
  const badge = m ? `<p class="match ${m.p >= 75 ? 'alto' : m.p >= 50 ? 'medio' : 'basso'}" title="Quanto l’annuncio fa per te"><b>${m.p}%</b><span>match</span></p>` : '';
  return `<article class="job${aperto ? ' open' : ''}${m ? ' con-match' : ''}" data-id="${esc(a.id)}">
    ${badge}
    <p class="ral">${esc(c.testo)}${a.extra ? ' <span class="extra" title="Oltre alla cifra fissa l’annuncio prevede un bonus o una parte variabile">+ variabile</span>' : ''}</p>
    <p class="ral-sub">${esc(c.sotto)}</p>
    ${conSettore && a.area ? `<p class="set-tag">${esc(a.area)}</p>` : ''}
    <h3>${esc(a.titolo)}</h3>
    <p class="az">${esc(a.tramite && a.cliente ? a.cliente : a.azienda)}</p>
    <p class="via${a.tramite ? ' agenzia' : ''}">${a.tramite ? `Annuncio tramite agenzia: ${esc(a.tramite)}` : 'Annuncio dell’azienda'}</p>
    <p class="meta">${esc(meta)}</p>
    ${ben ? `<ul class="ben">${ben}</ul>` : ''}
    ${segnali.length ? `<p class="segnali">${segnali.join('')}</p>` : ''}
    <div class="det" ${aperto ? '' : 'hidden'}>
      ${m ? perche(a, m) : ''}
      ${a.soloFatti ? `<p><b>Cifra:</b> ${esc(SOLO_FATTI)}</p>` : a.dettagliDa && !a.dettagliCaricati ? '<p class="small">Carico i dettagli…</p>' : a.dove ? `<p><b>Dove l’abbiamo letta:</b> “${esc(a.dove)}”</p>` : a.ral.dichiarata ? `<p><b>Cifra:</b> indicata nel ${esc(a.ral.dichiarata)}.</p>` : ''}
      ${ccnl}
      ${a.benefit.length > 4 ? `<p><b>Tutti i benefit:</b> ${a.benefit.map(esc).join(', ')}.</p>` : ''}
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

const statoOra = () => STATO;
function filtra(conSettore = true, STATO = statoOra()) {
  const parole = norm(STATO.q).split(/\s+/).filter(Boolean);
  const lista = DATI.annunci.filter((a) => {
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
    if (parole.length) {
      const t = norm(`${a.titolo} ${a.azienda} ${a.cliente || ''} ${a.area} ${a.citta} ${a.regione} ${a.sedi?.map((l) => l.comune).join(' ') || ''} ${a.benefit.join(' ')}${a.pubblico ? ' concorso pubblico concorsi pubblici' : ''}`);
      if (!parole.every((p) => t.includes(p))) return false;
    }
    return true;
  });
  if (STATO.ordine === 'match' && PROFILO) {
    const vicino = (a) => (a.citta && a.citta === PROFILO.citta ? 2 : a.regione && a.regione === PROFILO.regione ? 1 : 0);
    lista.sort((x, y) => y._match.p - x._match.p || vicino(y) - vicino(x) || (y.ralAnnua.da + y.ralAnnua.a) - (x.ralAnnua.da + x.ralAnnua.a));
  } else if (STATO.ordine === 'ral') lista.sort((x, y) => (y.ralAnnua.da + y.ralAnnua.a) - (x.ralAnnua.da + x.ralAnnua.a));
  else lista.sort(perData);
  return lavoriPrima(lista); // i concorsi non coprono i lavori delle aziende (Christian, 22/12)
}

// mediana: mai con gli stage dentro (abbasserebbero gli stipendi dei ruoli junior) e mai con i concorsi (cifre minime da tabella)
export const mediana = (l) => {
  const v = senzaConcorsi(l).filter((a) => !a.stage || STATO.tipo === 'stage').map((a) => ((a.ralAnnua.da ?? a.ralAnnua.a) + (a.ralAnnua.a ?? a.ralAnnua.da)) / 2).sort((x, y) => x - y);
  return v.length ? v[Math.floor(v.length / 2)] : 0;
};
const medianaMese = (l) => {
  const v = l.filter((a) => a.ral.periodo === 'mese').map((a) => a.ral.da ?? a.ral.a).sort((x, y) => x - y);
  return v.length ? v[Math.floor(v.length / 2)] : 0;
};
const annunci = (n) => (n === 1 ? '1 annuncio' : `${n.toLocaleString('it-IT')} annunci`);

// Barra dei settori: i conteggi seguono gli altri filtri (regione, città, RAL…)
function disegnaSettori(base) {
  const conta = {};
  // insieme ai lavori: il numero del settore conta solo i lavori delle aziende
  const contati = STATO.concorsi === 'insieme' ? senzaConcorsi(base) : base;
  const presenti = new Set(base.map((a) => a.area));
  for (const a of contati) conta[a.area] = (conta[a.area] || 0) + 1;
  const voce = (val, nome, n) => `<button type="button" class="set" data-settore="${esc(val)}" aria-pressed="${STATO.area === val}"${n || STATO.area === val || presenti.has(val) ? '' : ' disabled'}><span>${esc(nome)}</span><b>${n.toLocaleString('it-IT')}</b></button>`;
  $('f-settore').innerHTML = voce('', 'Tutti i settori', contati.length) + ORDINE_SETTORI.filter((s) => presenti.has(s) || STATO.area === s).map((s) => voce(s, s, conta[s] || 0)).join('');
}

function gruppo(nome, lista, concorsi = false) {
  // due annunci di aziende diverse, per dare un'idea del settore
  const anteprima = anteprimaDi(lista);
  return `<section class="gruppo" aria-label="${esc(nome)}">
    <div class="g-head">
      <div><h2>${esc(nome)}</h2><p>${concorsi ? `${lista.length === 1 ? '1 concorso' : `${lista.length.toLocaleString('it-IT')} concorsi`}${nome === 'Concorsi pubblici' ? ', con la scadenza e i posti' : ''}` : `${annunci(lista.length)}, ${STATO.tipo === 'stage' ? `rimborso mediano ${euro(medianaMese(lista))} al mese` : `RAL mediana ${kappa(mediana(lista))}`}`}</p></div>
      ${lista.length > anteprima.length ? `<button type="button" class="btn" ${nome === 'Concorsi pubblici' ? 'data-concorsi="solo"' : `data-settore="${esc(nome)}"`}>Vedi tutti i ${lista.length.toLocaleString('it-IT')}</button>` : ''}
    </div>
    <div class="g-grid">${anteprima.map((a) => scheda(a)).join('')}</div>
  </section>`;
}

// Cosa resta fuori dal conteggio con i filtri di adesso, e come vederlo (Christian, 22/12, 19:09)
function disegnaNascosti() {
  const vecchi = STATO.nascondiVecchi ? senzaConcorsi(filtra(true, { ...STATO, nascondiVecchi: false })).filter((a) => a.vecchio).length : 0;
  const stage = STATO.tipo === 'stage' ? 0 : filtra(true, { ...STATO, tipo: 'stage', nascondiVecchi: false }).length;
  const voci = [];
  if (vecchi) voci.push(`<button type="button" class="link" data-mostra="vecchi">${vecchi.toLocaleString('it-IT')} apert${vecchi === 1 ? 'o' : 'i'} da più di 3 mesi</button>`);
  if (stage) voci.push(`<button type="button" class="link" data-mostra="stage">${stage.toLocaleString('it-IT')} stage</button>`);
  $('nascosti').hidden = !voci.length;
  $('nascosti').innerHTML = voci.length ? `Non contati qui: ${voci.join(' e ')}.` : '';
}

function disegna() {
  const base = filtra(false);
  disegnaSettori(base);
  const lista = STATO.area ? base.filter((a) => a.area === STATO.area) : base;
  const lavori = senzaConcorsi(lista); const concorsi = lista.length - lavori.length; const misti = Boolean(lavori.length && concorsi);
  const quanti = concorsi === 1 ? '1 concorso pubblico' : `${concorsi.toLocaleString('it-IT')} concorsi pubblici`;
  const totale = !concorsi ? annunci(lista.length) : misti ? `${annunci(lavori.length)} e ${quanti}` : quanti;
  // lavori e concorsi insieme: i concorsi stanno in fondo, e una riga in cima lo dice
  const nota = misti ? `<div class="nota-concorsi"><p>${concorsi === 1 ? 'C’è anche' : 'Ci sono anche'} <b>${quanti}</b>, dopo i lavori delle aziende.</p><button type="button" class="btn" data-concorsi="solo">Vedi solo i concorsi</button><button type="button" class="btn ghost" data-concorsi="escludi">Escludili</button></div>` : '';
  if ($('nota-inpa')) $('nota-inpa').hidden = !DATI.annunci.some((a) => a.pubblico);
  $('b-concorsi').hidden = STATO.tipo === 'stage' || !DATI.annunci.some((a) => a.pubblico);
  const raggruppa = !STATO.area && !STATO.q.trim() && !(PROFILO && STATO.ordine === 'match');
  $('tutti-settori').hidden = !STATO.area;
  disegnaNascosti();
  if (!lista.length) {
    $('conteggio').textContent = 'Nessun annuncio';
    $('risultati').innerHTML = '<div class="vuoto"><p>Nessun annuncio con questi filtri.</p><button type="button" class="btn" id="azzera2">Azzera i filtri</button></div>';
  } else if (raggruppa) {
    const daRaggruppare = misti ? lavori : lista;
    const gruppi = ORDINE_SETTORI.map((s) => [s, daRaggruppare.filter((a) => a.area === s)]).filter(([, l]) => l.length);
    $('conteggio').textContent = misti ? totale : `${totale} in ${gruppi.length} settori`;
    $('risultati').innerHTML = nota + gruppi.map(([s, l]) => gruppo(s, l, !lavori.length)).join('') + (misti ? gruppo('Concorsi pubblici', lista.filter((a) => a.pubblico), true) : '');
  } else {
    $('conteggio').textContent = (STATO.area ? `${STATO.area}: ${totale}` : totale) + (PROFILO && STATO.ordine === 'match' ? ', dal più adatto a te' : '');
    const visibili = lista.slice(0, mostrati);
    $('risultati').innerHTML = nota + visibili.map((a) => scheda(a, !STATO.area)).join('')
      + (lista.length > mostrati ? `<div class="altri"><button type="button" class="btn" id="mostra-altri">Mostra altri ${Math.min(PAGINA, lista.length - mostrati)} di ${lista.length - mostrati}</button></div>` : '');
  }
  $('mostra-altri')?.addEventListener('click', () => { mostrati += PAGINA; disegna(); });
  $('azzera2')?.addEventListener('click', azzera);
  $('min-val').textContent = STATO.min ? `almeno ${STATO.min}K` : 'qualsiasi';
  for (const b of document.querySelectorAll('#f-benefit button')) b.setAttribute('aria-pressed', STATO.benefit.includes(b.dataset.b));
  for (const b of document.querySelectorAll('#f-modalita button')) b.setAttribute('aria-pressed', b.dataset.m === STATO.modalita);
  for (const b of document.querySelectorAll('#f-concorsi button')) b.setAttribute('aria-pressed', b.dataset.c === STATO.concorsi);
  for (const b of document.querySelectorAll('#f-protette button')) b.setAttribute('aria-pressed', b.dataset.p === STATO.protette);
  for (const b of document.querySelectorAll('#f-tipo button')) b.setAttribute('aria-pressed', b.dataset.t === STATO.tipo);
  salva('filtri', STATO);
  scriviIndirizzo();
}

// Filtri principali nell'indirizzo, così una ricerca si può condividere (es. ?settore=Tech e IT&citta=Milano)
const PARAM = { settore: 'area', regione: 'regione', citta: 'citta', q: 'q', tipo: 'tipo', concorsi: 'concorsi', protette: 'protette' };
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
  if (STATO.ordine === 'match') { STATO.ordine = 'recenti'; $('f-ordine').value = 'recenti'; }
  $('cv-stato').textContent = 'Profilo cancellato da questo dispositivo.';
  nuovaRicerca();
}
async function daTesto(testo) {
  const citta = [...new Set(DATI.annunci.map((a) => a.citta).filter(Boolean))].sort((x, y) => y.length - x.length);
  const p = leggiProfilo(testo, { cittaNote: citta });
  attivaProfilo(p, true);
  $('cv-band').scrollIntoView({ block: 'start' });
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
  mostrati = PAGINA;
  disegna();
}

function azzera() {
  STATO = { tipo: STATO.tipo, q: '', regione: '', citta: '', area: '', modalita: '', min: 0, benefit: [], ordine: 'recenti', nascondiVecchi: true, soloDirette: false, concorsi: 'insieme', protette: '' };
  sincronizza();
  nuovaRicerca();
}

// I numeri accanto a regioni e città seguono gli stessi filtri di fondo dell'elenco
let REGIONI = [];
function opzioniLuoghi() {
  const conta = {};
  for (const a of DATI.annunci) if (passaFondo(a, STATO)) for (const x of a.regioni || (a.regione ? [a.regione] : [])) conta[x] = (conta[x] || 0) + 1;
  $('f-regione').innerHTML = '<option value="">Tutta Italia</option>' + REGIONI.map((x) => `<option value="${esc(x)}">${esc(x)} (${conta[x] || 0})</option>`).join('');
  $('f-regione').value = STATO.regione;
  opzioniCitta();
  $('f-citta').value = STATO.citta;
}

function opzioniCitta() {
  const conteggi = {};
  for (const a of DATI.annunci) if (passaFondo(a, STATO)) for (const c of a.sedi ? a.sedi.filter((l) => l.comune && (!STATO.regione || l.regione === STATO.regione)).map((l) => l.comune) : a.citta && (!STATO.regione || a.regione === STATO.regione) ? [a.citta] : []) conteggi[c] = (conteggi[c] || 0) + 1;
  const lista = Object.entries(conteggi).sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0], 'it'));
  $('f-citta').innerHTML = `<option value="">${STATO.regione ? `Tutta la regione` : 'Tutte le città'}</option>` + lista.map(([c, n]) => `<option value="${esc(c)}">${esc(c)} (${n})</option>`).join('');
  if (STATO.citta && !conteggi[STATO.citta]) $('f-citta').insertAdjacentHTML('beforeend', `<option value="${esc(STATO.citta)}">${esc(STATO.citta)} (0)</option>`);
}

function sincronizza() {
  $('q').value = STATO.q;
  opzioniLuoghi();
  $('f-vecchi').checked = !STATO.nascondiVecchi;
  $('f-dirette').checked = Boolean(STATO.soloDirette);
  $('f-min').value = STATO.min;
  $('f-ordine').value = STATO.ordine;
}

function intestazione(stats) {
  const k = composizione(DATI.annunci); const n = k.totale; const c = DATI.annunci.length - n; const it = (x) => x.toLocaleString('it-IT');
  const agg = DATI.aggiornato ? `Aggiornato il ${dataLunga(DATI.aggiornato)}.` : '';
  $('contatore').textContent = `${n.toLocaleString('it-IT')} annunci, tutti con la retribuzione scritta: ${it(k.visibili)} lavori${k.vecchi ? `, ${it(k.vecchi)} aperti da più di 3 mesi (nascosti in partenza)` : ''}${k.stage ? ` e ${it(k.stage)} stage` : ''}.${c ? ` Più ${it(c)} concorsi pubblici.` : ''} ${agg}`;
  if (DATI.esempio) {
    $('avviso').hidden = false;
  }
  if (stats && !stats.esempio && stats.inItalia) {
    $('osservatorio').hidden = false;
    $('oss-quota').textContent = `${stats.conRal} su ${stats.inItalia}`;
    $('oss-testo').textContent = `Sono gli annunci in Italia che abbiamo letto nell’ultimo aggiornamento dalle ${stats.fonti.filter((f) => f.letti).length} pagine carriere che seguiamo. Non è un campione del mercato: seguiamo apposta aziende che tendono a scrivere la RAL, e ne aggiungiamo di nuove ogni settimana.`;
  }
}

export function initCerca(dati, stats) {
  DATI = dati;
  const ann = DATI.annunci;

  const regioni = [...new Set(ann.flatMap((a) => a.regioni || (a.regione ? [a.regione] : [])))].sort((a, b) => a.localeCompare(b, 'it'));
  const citta = [...new Set(ann.flatMap((a) => (a.sedi ? a.sedi.map((l) => l.comune) : [a.citta])).filter(Boolean))];
  const freq = {};
  for (const a of ann) for (const b of a.benefit) freq[b] = (freq[b] || 0) + 1;
  const benefit = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([b]) => b);
  const maxK = Math.max(60, Math.ceil(Math.max(0, ...ann.map((a) => a.ralAnnua.da)) / 5000) * 5);

  REGIONI = regioni;
  $('f-min').max = maxK;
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
  }
  sincronizza();

  $('form-cerca').addEventListener('submit', (e) => e.preventDefault());
  $('q').addEventListener('input', () => { STATO.q = $('q').value; nuovaRicerca(); });
  $('f-citta').addEventListener('change', () => { STATO.citta = $('f-citta').value; nuovaRicerca(); });
  $('f-regione').addEventListener('change', () => { STATO.regione = $('f-regione').value; STATO.citta = ''; opzioniCitta(); nuovaRicerca(); });
  $('f-vecchi').addEventListener('change', () => { STATO.nascondiVecchi = !$('f-vecchi').checked; opzioniLuoghi(); nuovaRicerca(); });
  $('f-dirette').addEventListener('change', () => { STATO.soloDirette = $('f-dirette').checked; opzioniLuoghi(); nuovaRicerca(); });
  $('f-settore').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-settore]');
    if (b && !b.disabled) scegliSettore(b.dataset.settore);
  });
  $('tutti-settori').addEventListener('click', () => scegliSettore(''));
  $('f-ordine').addEventListener('change', () => { STATO.ordine = $('f-ordine').value; nuovaRicerca(); });
  $('f-min').addEventListener('input', () => { STATO.min = Number($('f-min').value); nuovaRicerca(); });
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
    nuovaRicerca();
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
    if (cosa === 'vecchi') { STATO.nascondiVecchi = false; $('f-vecchi').checked = true; } else if (cosa === 'stage') { STATO.tipo = 'stage'; STATO.nascondiVecchi = false; $('f-vecchi').checked = true; } else return;
    opzioniLuoghi(); nuovaRicerca();
  });
  $('f-concorsi').addEventListener('click', (e) => { const b = e.target.closest('button[data-c]'); if (b) scegliConcorsi(b.dataset.c); });
  $('risultati').addEventListener('click', async (e) => {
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
    const a = DATI.annunci.find((x) => x.id === id);
    if (ora && a?.dettagliDa && !a.dettagliCaricati) {
      await caricaDettagli(a);
      const nuova = document.createElement('div');
      nuova.innerHTML = scheda(a, !STATO.area);
      if (card.isConnected) card.replaceWith(nuova.firstElementChild);
    }
  });
  for (const a of document.querySelectorAll('a[data-repo]')) a.href = REPO + (a.dataset.repo || '');

  if (window.matchMedia?.('(max-width: 900px)').matches) $('altri').open = false;
  intestazione(stats);
  initCv();
  if (!PROFILO && STATO.ordine === 'match') STATO.ordine = 'recenti';
  $('f-ordine').value = STATO.ordine;
  disegna();
}
