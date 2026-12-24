// Sezione "Quanto paga": stipendi offerti (i nostri annunci) e, a parte, stipendi pagati (ISTAT e INPS). Tutto calcolato nel browser sugli annunci di oggi.
import { $, esc, euro, numero, dataLunga } from './ui.js';
import { MESTIERI, statistica, traLuoghi, vicino, senzaLordo, perEsperienza, centro, MIN_ANNUNCI, MIN_AZIENDE } from './mestieri.js';
import { interpreta, preparaRicerca, leggiLuogo } from './ricerca.js';
import { PAGATI } from './pagati.js';

let DATI = null; let R = null; let pronto = false;
const indice = () => (R ??= preparaRicerca(DATI.annunci));
const cifra = (v) => euro(Math.round(v));
const quanti = (p) => `${numero(p.n)} ${p.n === 1 ? 'annuncio' : 'annunci'} di ${numero(p.aziende)} ${p.aziende === 1 ? 'azienda' : 'aziende'}`;
const inLuogo = (p) => (p.tipo === 'italia' ? 'in tutta Italia' : p.tipo === 'citta' ? `a ${p.dove}` : `in ${p.dove}`);
const manca = (p) => (p.n < MIN_ANNUNCI ? `${p.n === 1 ? 'c’è 1 annuncio' : p.n ? `ci sono ${p.n} annunci` : 'non ci sono annunci'}, ne servono ${MIN_ANNUNCI}` : `gli annunci sono di ${p.aziende === 1 ? 'una sola azienda' : `sole ${p.aziende} aziende`}, ne servono ${MIN_AZIENDE}`);

// dal testo scritto al mestiere: prima il nome dell'elenco, poi i sinonimi della ricerca ("developer" → Sviluppatore software)
const piano = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
export function trovaMestiere(testo, R2 = null) {
  const t = piano(testo); if (!t) return null;
  const diretto = MESTIERI.find((x) => piano(x.nome) === t) || MESTIERI.find((x) => x.si.test(testo) && !(x.no && x.no.test(testo))); if (diretto) return diretto;
  const o = interpreta(testo, R2 || indice());
  for (const r of o.ruoli) for (const f of [r.nome, ...r.cerca]) { const x = MESTIERI.find((y) => piano(y.nome) === piano(f)) || MESTIERI.find((y) => y.si.test(f) && !(y.no && y.no.test(f))); if (x) return x; }
  return MESTIERI.find((x) => piano(x.nome).split(' ').includes(t)) || null;
}

// un punto per ogni annuncio, a colonne: si vede dove stanno le offerte senza inventare curve
export function grafico(p, larga) {
  const w = larga ? 640 : 340; let r = larga ? 5.5 : 4.2; const v = p.valori; const giu = Math.floor(Math.min(p.min, ...v) / 5000) * 5000; const su = Math.max(giu + 20000, Math.ceil(Math.max(...v) / 5000) * 5000); const X = (x) => 8 + ((x - giu) / (su - giu)) * (w - 16);
  const passo = Math.max(1000, Math.round(((su - giu) * (2 * r + 1.5)) / (w - 16) / 500) * 500); const pile = {}; for (const x of v) { const k = Math.round(x / passo) * passo; pile[k] = (pile[k] || 0) + 1; }
  const alto = Math.max(...Object.values(pile)); if (alto > 14) r = larga ? 3.2 : 2.2; const dy = 2 * r + (alto > 14 ? 1 : 1.5); const perFila = alto > 14 ? Math.max(1, Math.floor((X(giu + passo) - X(giu)) / dy)) : 1; const h = Math.max(90, Math.ceil(alto / perFila) * dy + 34) + 30; const base = h - 26;
  const punti = Object.entries(pile).flatMap(([k, n]) => Array.from({ length: n }, (_, i) => `<circle cx="${(X(Number(k)) + ((i % perFila) - (Math.min(perFila, n) - 1) / 2) * dy).toFixed(1)}" cy="${(base - 3 - r - Math.floor(i / perFila) * dy).toFixed(1)}" r="${r}" fill="currentColor"/>`)).join('');
  const tacche = []; const salto = (su - giu) / 1000 > 60 ? 20000 : 10000; for (let k = Math.ceil(giu / salto) * salto; k <= su; k += salto) tacche.push(`<text x="${X(k).toFixed(1)}" y="${h - 6}" text-anchor="${X(k) < 22 ? 'start' : X(k) > w - 22 ? 'end' : 'middle'}">${k / 1000}K</text>`);
  const m = X(p.mediana); const destra = m < w * 0.6;
  return `<svg class="punti" viewBox="0 0 ${w} ${h.toFixed(0)}" role="img" aria-label="${p.n} annunci, da ${cifra(p.min)} a ${cifra(p.max)}, stipendio tipico ${cifra(p.mediana)}">${punti}<path d="M0 ${base}H${w}" stroke="currentColor" stroke-width="1.5"/><path d="M${m.toFixed(1)} 8V${base}" stroke="currentColor" stroke-width="2.5"/><text class="tip" x="${(m + (destra ? 8 : -8)).toFixed(1)}" y="19" text-anchor="${destra ? 'start' : 'end'}">tipico ${cifra(p.mediana)}</text>${tacche.join('')}</svg>`;
}
const riga = (nome, sotto, v, avviso = '') => `<tr><td>${esc(nome)}${sotto ? `<small>${esc(sotto)}</small>` : ''}${avviso ? `<small class="av">${esc(avviso)}</small>` : ''}</td><td class="n">${v == null ? '' : cifra(v)}</td></tr>`;
const tabella = (titolo, righe) => (righe.length ? `<table><tr><th>${titolo}</th><th class="n">Tipico</th></tr>${righe.map((r) => riga(r.dove || r.nome, quanti(r), r.mediana)).join('')}</table>` : '');
export const linkAnnunci = (x) => `./?q=${encodeURIComponent(x.nome.split(/,| e /)[0])}`;
const FONTE_OFFERTI = () => `Fonte: annunci di Paga in chiaro del ${dataLunga(DATI.aggiornato)}, presi dai siti di aziende e agenzie.`;

export function disegnaRisultato(annunci, x, luogo, { larga = true, fonte = '' } = {}) {
  const s = statistica(annunci, x, luogo); const p = s.scelto;
  const allargo = s.scartati.length ? `<p class="allarga">${s.scartati.map((q) => `Dati insufficienti ${esc(inLuogo(q))}: ${esc(manca(q))}.`).join(' ')}${p ? ` Allarghiamo ${p.tipo === 'italia' ? 'a tutta Italia' : `a ${esc(p.dove)}`}.` : ''}</p>` : '';
  if (!p) { const v = vicino(annunci, x); const it = s.passi.at(-1); return `<div class="qp-no"><h2>${esc(x.nome)}: dati insufficienti</h2><p>In tutta Italia ${esc(manca(it))}. Contiamo solo gli annunci a tempo pieno con la RAL annua completa.</p><p class="proposte">${v ? `<button type="button" class="btn" data-m="${esc(v.id)}">Guarda il ruolo più vicino: ${esc(v.nome)}</button>` : '<span>Nessun ruolo simile ha ancora abbastanza dati.</span>'} <a href="${esc(linkAnnunci(x))}">Vedi gli annunci aperti per ${esc(x.nome)}</a></p></div>`; }
  const esp = perEsperienza(s.tutti).filter((e) => e.basta); const luoghi = traLuoghi(annunci, x); const nd = p.annunci.filter(senzaLordo).length; const ordinati = [...p.annunci].sort((a, b) => centro(b) - centro(a));
  return `${allargo}
    <p class="frase">${esc(x.nome)}, ${esc(inLuogo(p))}: ${`<mark class="ev">${cifra(p.mediana)}</mark>`} <span>lordi l’anno.</span></p>
    <p class="spiega">È lo stipendio tipico, cioè la mediana di ${quanti(p)}: metà offre di più, metà di meno. È meglio della media, che pochi stipendi molto alti o molto bassi spostano.</p>
    ${p.dominante ? `<p class="spiega">Attenzione: ${numero(p.dominante.n)} annunci su ${numero(p.n)} sono di ${esc(p.dominante.nome)}.</p>` : ''}
    ${nd ? `<p class="spiega">${numero(nd)} ${nd === 1 ? 'annuncio' : 'annunci'} su ${numero(p.n)} non ${nd === 1 ? 'scrive “lordo”: lo contiamo come lordo' : 'scrivono “lordo”: li contiamo come lordi'}, come si usa in Italia.</p>` : ''}
    <dl class="quattro"><div><dt>Minimo</dt><dd>${cifra(p.min)}</dd></div><div><dt>Stipendio tipico</dt><dd>${cifra(p.mediana)}</dd></div><div><dt>Media</dt><dd>${cifra(p.media)}</dd></div><div><dt>Massimo</dt><dd>${cifra(p.max)}</dd></div></dl>
    <div class="due"><div>
      <h2>Stipendi offerti, un punto per annuncio</h2>${grafico(p, larga)}
      <p class="small">Per le fasce contiamo il punto a metà; minimo e massimo sono gli estremi scritti negli annunci. ${esc(fonte || FONTE_OFFERTI())}</p>
      ${luoghi.length || esp.length ? `<div class="coppia">${tabella('Città o regione', luoghi)}${tabella('Esperienza scritta nel titolo, tutta Italia', esp)}</div>` : ''}
      <details class="qp-ann"><summary>Vedi ${p.n === 1 ? 'l’annuncio' : `i ${numero(p.n)} annunci`}</summary><ul>${ordinati.map((a) => `<li><a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.g != null ? a.gt : a.titolo)}</a><span>${esc([a.cliente || a.azienda, a.g != null ? `${numero(annunci.filter((y) => y.g === a.g).length)} posti uguali, contati una volta` : a.citta || a.regione, senzaLordo(a) ? 'lordo o netto non indicato' : ''].filter(Boolean).join(', '))}</span><b>${a.ral.da === a.ral.a ? cifra(a.ral.da) : `${numero(a.ral.da)}–${cifra(a.ral.a)}`}</b></li>`).join('')}</ul></details>
    </div>`;
}
export const pagati = () => `<div class="pagati"><h2>Stipendi pagati</h2><p>Statistiche ufficiali su chi lavora già. Misurano un’altra cosa: non vanno sommate né confrontate riga per riga con gli annunci. Per il singolo mestiere non abbiamo trovato un dato ufficiale.</p><ul>${PAGATI.map((x) => `<li><span>${esc(x.cosa)}</span><b>${x.cifra ? esc(x.cifra) : 'dato non disponibile'}</b>${x.nota ? `<small>${esc(x.nota)}</small>` : ''}<small><a href="${esc(x.fonte.link)}" target="_blank" rel="noopener">${esc(x.fonte.nome)}</a>, ${esc(x.fonte.anno)}</small></li>`).join('')}</ul></div>`;

function mostra(porta = false) {
  const testo = $('qp-lavoro').value; const x = trovaMestiere(testo); const dove = $('qp-dove').value.trim(); const l = dove ? leggiLuogo(dove, indice()) : {};
  const larga = window.matchMedia('(min-width: 700px)').matches; const out = $('qp-esito');
  if (!x) { out.innerHTML = `<div class="qp-no"><h2>Non abbiamo ancora i dati per “${esc(testo)}”</h2><p>Prova uno di questi mestieri:</p><div class="seg">${conDati().slice(0, 12).map((y) => `<button type="button" class="chip" data-m="${esc(y.id)}">${esc(y.nome)}</button>`).join('')}</div><p><a href="./?q=${encodeURIComponent(testo)}">Cerca “${esc(testo)}” tra gli annunci aperti</a></p></div>`; return; }
  $('qp-lavoro').value = x.nome;
  const avviso = l.sconosciuto ? `<p class="allarga">Non conosciamo il posto “${esc(l.sconosciuto)}”: guardiamo tutta Italia.</p>` : l.corretto || (l.citta && piano(l.citta) !== piano(dove)) ? `<p class="allarga">Abbiamo letto “${esc(dove)}” come ${esc(l.citta || l.regione)}.</p>` : '';
  const h = disegnaRisultato(DATI.annunci, x, { citta: l.citta || '', regione: l.regione || '' }, { larga });
  out.innerHTML = avviso + (h.includes('class="due"') ? `${h}${pagati()}</div>` : `${h}${pagati()}`);
  try { const u = new URL(location.href); u.searchParams.set('mestiere', x.id); if (l.citta || l.regione) u.searchParams.set('luogo', l.citta || l.regione); else u.searchParams.delete('luogo'); history.replaceState(null, '', u); } catch {}
  if (porta && !larga) out.scrollIntoView({ block: 'start' });
}
let CON_DATI = null; const conDati = () => (CON_DATI ??= MESTIERI.filter((x) => statistica(DATI.annunci, x).scelto));

export function initQuantoPaga(dati) {
  DATI = dati; if (!$('vista-quanto-paga')) return;
  const apri = () => {
    if (pronto) return; pronto = true;
    $('qp-mestieri').innerHTML = conDati().map((x) => `<option value="${esc(x.nome)}"></option>`).join('');
    const luoghi = [...new Set([...DATI.annunci.map((a) => a.regione), ...DATI.annunci.map((a) => a.citta)].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'it')); $('qp-luoghi').innerHTML = luoghi.map((x) => `<option value="${esc(x)}"></option>`).join('');
    const sp = new URL(location.href).searchParams; const x = MESTIERI.find((y) => y.id === sp.get('mestiere')) || MESTIERI[0]; $('qp-lavoro').value = x.nome; $('qp-dove').value = sp.get('luogo') || '';
    mostra();
  };
  $('form-paga').addEventListener('submit', (e) => { e.preventDefault(); document.activeElement?.blur?.(); mostra(true); });
  for (const id of ['qp-lavoro', 'qp-dove']) $(id).addEventListener('change', () => mostra());
  $('qp-esito').addEventListener('click', (e) => { const b = e.target.closest('button[data-m]'); if (b) { $('qp-lavoro').value = MESTIERI.find((y) => y.id === b.dataset.m).nome; mostra(true); } });
  document.addEventListener('vista', (e) => { if (e.detail === 'quanto-paga') apri(); });
  if (location.hash === '#quanto-paga' || $('vista-quanto-paga').dataset.pagina) apri();
}
