// Concorsi pubblici sul sito: caricati a parte (data/concorsi-sito.json), sempre riconoscibili e mai mescolati alle mediane.
import { esc, euro, quanto, dataLunga, numero } from './ui.js';
import { PROVINCE } from './province.js';
import { concorsoScaduto, adessoRoma } from './scadenza-concorsi.js';

// dal file del sito agli oggetti usati dalla ricerca; quelli scaduti escono da soli, anche se il giro della notte non è passato
export function preparaConcorsi(dati, adesso = adessoRoma()) {
  return (dati?.annunci || []).filter((a) => a.pubblico && !concorsoScaduto(a.pubblico.scade, a.pubblico.ora, adesso)).map((a) => ({
    ...a, ral: { da: null, a: null, ...a.ral }, ralAnnua: { da: a.ral.da, a: a.ral.a ?? a.ral.da }, modalita: null, benefit: [], comp: [], vecchio: false, stage: false, tramite: null, cliente: null, soloFatti: true,
  }));
}
export const passaConcorsi = (a, stato) => (stato.concorsi === 'escludi' ? !a.pubblico : stato.concorsi === 'solo' ? Boolean(a.pubblico) : true);
export const senzaConcorsi = (l) => l.filter((a) => !a.pubblico);
// prima i lavori delle aziende, poi i concorsi, ognuno nel suo ordine
export const lavoriPrima = (l) => [...senzaConcorsi(l), ...l.filter((a) => a.pubblico)];

export function cifraConcorso(a) {
  const r = a.ral; const p = a.pubblico;
  const testo = r.a == null ? `da ${euro(r.da)}` : r.a === r.da ? euro(r.da) : `${euro(r.da).replace(' €', '')}–${euro(r.a)}`;
  const da = p.cifra === 'bando' ? `dal bando${p.senzaTredicesima ? ', tredicesima esclusa' : ''}` : 'dalla tabella del contratto pubblico, minimo senza indennità';
  return { testo, sotto: `Lordi all’anno, ${da}${a.partTime ? ' (part-time, in proporzione alle ore)' : ''}` };
}

export function scadenzaConcorso(p, oggi = adessoRoma().slice(0, 10)) {
  if (!p.scade) return { testo: 'Scadenza da bando', vicina: false };
  const giorni = Math.round((Date.parse(p.scade) - Date.parse(oggi)) / 86400000); const ora = p.ora ? ` alle ${p.ora}` : '';
  if (giorni <= 0) return { testo: `Scade oggi${ora}`, vicina: true };
  if (giorni === 1) return { testo: `Scade domani${ora}`, vicina: true };
  return { testo: `Scade il ${dataLunga(p.scade)}${ora}${giorni <= 7 ? `, tra ${giorni} giorni` : ''}`, vicina: giorni <= 7 };
}

// Tutte le sedi scritte nel bando; se la sede di lavoro non è chiara lo diciamo, con la zona indicata da inPA. Mai il capoluogo al suo posto.
const sede = (l) => (l.comune ? `${l.comune} (${l.sigla})` : `provincia di ${PROVINCE[l.sigla][0]}`);
const elenco = (v) => (v.length > 1 ? `${v.slice(0, -1).join(', ')} e ${v.at(-1)}` : v[0]);
// Gruppi per l'accensione a pezzi, uno solo per annuncio, fissati prima del terzo controllo (22/12, 15:54):
// un Comune che assume per sé (la sede viene dal campo "Ente di riferimento"), una sede scritta nel testo, più sedi, sede da bando
export const GRUPPI = { comune: 'Comune che assume per sé, una sola sede', 'sede-scritta': 'altro ente, una sede scritta nel bando', 'piu-sedi': 'più sedi', 'sede-da-bando': 'sede da bando' };
export const gruppoConcorso = (a) => (a.sedi?.length ? 'piu-sedi' : a.sedeDaBando ? 'sede-da-bando' : /^comune di /i.test(a.azienda) ? 'comune' : 'sede-scritta');
export function dove(a) {
  if (a.sedi?.length) return `${a.sedi.length} sedi: ${elenco(a.sedi.map(sede))}`;
  if (!a.sedeDaBando) return sede({ comune: a.citta, sigla: a.provincia });
  const zona = a.regioni?.length ? elenco(a.regioni) : a.provincia ? `provincia di ${PROVINCE[a.provincia][0]}` : a.regione;
  return `Sede da bando${zona ? ` (${zona})` : ''}`;
}
// filtri per regione e città: un concorso con più sedi si trova da ognuna
export const inRegione = (a, regione) => a.regione === regione || Boolean(a.regioni?.includes(regione)) || Boolean(a.sedi?.some((l) => l.regione === regione));
export const inCitta = (a, citta) => a.citta === citta || Boolean(a.sedi?.some((l) => l.comune === citta));

export function schedaConcorso(a, { conSettore = false, aperto = false, match = null } = {}) {
  const p = a.pubblico; const c = cifraConcorso(a); const s = scadenzaConcorso(p);
  const luogo = dove(a);
  const segnali = [a.partTime ? '<span class="pt">Part-time</span>' : '', a.protette ? '<span class="pt">Categorie protette (L. 68/99)</span>' : ''].join('');
  const tabella = p.contratto ? `<p><b>Contratto:</b> ${esc(p.contratto)}${p.area ? `, ${esc(/livello|dirigente|ricercatore/.test(p.area) ? p.area : `area ${p.area}`)}` : ''}.${p.cifra === 'tabella' ? ' La cifra è lo stipendio base con la tredicesima: le indennità si aggiungono.' : ''}${/^Sanità 2022-2024/.test(p.contratto) ? ' Il rinnovo 2025-2027 non è ancora firmato.' : ''}</p>` : '';
  return `<article class="job concorso${aperto ? ' open' : ''}${match ? ' con-match' : ''}" data-id="${esc(a.id)}">
    ${match ? `<p class="match ${match.p >= 75 ? 'alto' : match.p >= 50 ? 'medio' : 'basso'}" title="Quanto l’annuncio fa per te"><b>${match.p}%</b><span>match</span></p>` : ''}
    <p class="tipo-concorso">Concorso pubblico</p>
    <p class="ral lunga"><mark class="ev">${esc(c.testo)}</mark></p>
    <p class="ral-sub">${esc(c.sotto)}</p>
    ${conSettore && a.area ? `<p class="set-tag">${esc(a.area)}</p>` : ''}
    <h3>${esc(a.titolo)}</h3>
    <p class="az">${esc(a.azienda)}</p>
    <p class="meta">${esc([luogo, a.contratto ? `tempo ${a.contratto.toLowerCase()}` : null, p.posti ? (p.posti === 1 ? '1 posto' : `${numero(p.posti)} posti`) : null].filter(Boolean).join(', '))}</p>
    <p class="scade${s.vicina ? ' vicina' : ''}">${esc(s.testo)}</p>
    ${segnali ? `<p class="segnali">${segnali}</p>` : ''}
    <div class="det" ${aperto ? '' : 'hidden'}>
      ${match?.perche || ''}
      ${tabella}
      <p class="small">Fonte: <a href="${esc(a.url)}" target="_blank" rel="noopener">inPA, Portale del reclutamento</a> (CC-BY 3.0), dati rielaborati${a.pubblicato ? `. Pubblicato il ${dataLunga(a.pubblicato)}` : ''}. Vale sempre il testo del bando.</p>
    </div>
    <div class="job-foot">
      <span class="quando">${esc(quanto(a.pubblicato))}, da inPA</span>
      <button type="button" class="btn ghost toggle" aria-expanded="${aperto}">${aperto ? 'Chiudi' : 'Dettagli'}</button>
      <a class="btn primary" href="${esc(a.url)}" target="_blank" rel="noopener">Vai al bando</a>
    </div>
  </article>`;
}
