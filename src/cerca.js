// Sezione "Cerca lavoro": elenco filtrabile di annunci, tutti con la RAL.
import { $, esc, euro, kappa, quanto, dataLunga, salva, carica } from './ui.js';

const REPO = 'https://github.com/Blazi2002/paga-in-chiaro';
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

let DATI = { annunci: [] };
let STATO = { q: '', citta: '', area: '', modalita: '', min: 0, benefit: [], ordine: 'recenti' };
const aperti = new Set();

function cifraGrande(a) {
  const r = a.ral;
  if (r.periodo === 'anno') {
    const da = r.da ?? r.a;
    const fino = r.a ?? r.da;
    const testo = da === fino ? kappa(da) : `${kappa(da).replace('K', '')}–${kappa(fino)}`;
    const sotto = r.tipo === 'non indicato' ? 'all’anno, lordo o netto non indicato' : 'RAL lorda annua';
    return { testo, sotto };
  }
  const val = r.da === r.a || r.a == null ? euro(r.da ?? r.a) : `${euro(r.da).replace(' €', '')}–${euro(r.a)}`;
  if (r.periodo === 'mese') return { testo: val, sotto: `lordi al mese${r.mensilita ? `, ${r.mensilita} mensilità` : ''}` };
  return { testo: val, sotto: 'lordi all’ora' };
}

function scheda(a) {
  const c = cifraGrande(a);
  const meta = [a.citta || (a.modalita === 'Da remoto' ? 'Italia' : null), a.modalita.toLowerCase(), a.contratto?.toLowerCase(), a.partTime ? 'part-time' : null].filter(Boolean).join(', ');
  const ben = a.benefit.slice(0, 4).map((b) => `<li>${esc(b)}</li>`).join('') + (a.benefit.length > 4 ? `<li class="piu">+${a.benefit.length - 4}</li>` : '');
  const segnali = [];
  if (a.ccnl?.esito === 'ok') segnali.push('<span class="ok">Sopra il minimo del contratto</span>');
  if (a.fasciaLarga) segnali.push('<span class="warn">Fascia ampia</span>');
  const aperto = aperti.has(a.id);
  const esempio = a.url === '#esempio';
  const link = esempio
    ? '<span class="btn disabled" aria-disabled="true">Annuncio di esempio</span>'
    : `<a class="btn primary" href="${esc(a.url)}" target="_blank" rel="noopener">Candidati sul sito</a>`;
  const ccnl = a.ccnl?.minimoAnnuo
    ? `<p><b>Contratto:</b> ${esc(a.ccnl.nome)}, livello ${esc(a.ccnl.livello)}. Minimo annuo ${euro(a.ccnl.minimoAnnuo)}.</p>`
    : a.ccnl?.nome ? `<p><b>Contratto:</b> ${esc(a.ccnl.nome)}.</p>` : '';
  return `<article class="job${aperto ? ' open' : ''}" data-id="${esc(a.id)}">
    <p class="ral">${esc(c.testo)}</p>
    <p class="ral-sub">${esc(c.sotto)}</p>
    <h3>${esc(a.titolo)}</h3>
    <p class="az">${esc(a.azienda)}</p>
    <p class="meta">${esc(meta)}</p>
    ${ben ? `<ul class="ben">${ben}</ul>` : ''}
    ${segnali.length ? `<p class="segnali">${segnali.join('')}</p>` : ''}
    <div class="det" ${aperto ? '' : 'hidden'}>
      ${a.dove ? `<p><b>Dove l’abbiamo letta:</b> “${esc(a.dove)}”</p>` : `<p><b>Cifra:</b> indicata nel ${esc(a.ral.dichiarata)}.</p>`}
      ${ccnl}
      ${a.benefit.length > 4 ? `<p><b>Tutti i benefit:</b> ${a.benefit.map(esc).join(', ')}.</p>` : ''}
      <p class="small">Fonte: ${esc(a.fonte)}${a.pubblicato ? `, pubblicato il ${dataLunga(a.pubblicato)}` : ''}.</p>
    </div>
    <div class="job-foot">
      <span class="quando">${esc(quanto(a.pubblicato))}</span>
      <button type="button" class="btn ghost toggle" aria-expanded="${aperto}">${aperto ? 'Chiudi' : 'Dettagli'}</button>
      ${link}
    </div>
  </article>`;
}

function filtra() {
  const parole = norm(STATO.q).split(/\s+/).filter(Boolean);
  const lista = DATI.annunci.filter((a) => {
    if (STATO.citta && a.citta !== STATO.citta) return false;
    if (STATO.area && a.area !== STATO.area) return false;
    if (STATO.modalita && a.modalita !== STATO.modalita) return false;
    if (STATO.min && (a.ralAnnua.da ?? 0) < STATO.min * 1000) return false;
    if (STATO.benefit.some((b) => !a.benefit.includes(b))) return false;
    if (parole.length) {
      const t = norm(`${a.titolo} ${a.azienda} ${a.area} ${a.citta} ${a.benefit.join(' ')}`);
      if (!parole.every((p) => t.includes(p))) return false;
    }
    return true;
  });
  if (STATO.ordine === 'ral') lista.sort((x, y) => (y.ralAnnua.da + y.ralAnnua.a) - (x.ralAnnua.da + x.ralAnnua.a));
  else lista.sort((x, y) => String(y.pubblicato).localeCompare(String(x.pubblicato)));
  return lista;
}

function disegna() {
  const lista = filtra();
  $('conteggio').textContent = lista.length === 1 ? '1 annuncio' : `${lista.length} annunci`;
  $('risultati').innerHTML = lista.length
    ? lista.map(scheda).join('')
    : '<div class="vuoto"><p>Nessun annuncio con questi filtri.</p><button type="button" class="btn" id="azzera2">Azzera i filtri</button></div>';
  $('azzera2')?.addEventListener('click', azzera);
  $('min-val').textContent = STATO.min ? `almeno ${STATO.min}K` : 'qualsiasi';
  for (const b of document.querySelectorAll('#f-benefit button')) b.setAttribute('aria-pressed', STATO.benefit.includes(b.dataset.b));
  for (const b of document.querySelectorAll('#f-modalita button')) b.setAttribute('aria-pressed', b.dataset.m === STATO.modalita);
  salva('filtri', STATO);
}

function azzera() {
  STATO = { q: '', citta: '', area: '', modalita: '', min: 0, benefit: [], ordine: 'recenti' };
  sincronizza();
  disegna();
}

function sincronizza() {
  $('q').value = STATO.q;
  $('f-citta').value = STATO.citta;
  $('f-area').value = STATO.area;
  $('f-min').value = STATO.min;
  $('f-ordine').value = STATO.ordine;
}

function opzioni(valori, tutti) {
  return `<option value="">${tutti}</option>` + valori.map((v) => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
}

function intestazione(stats) {
  const n = DATI.annunci.length;
  const agg = DATI.aggiornato ? `Aggiornato il ${dataLunga(DATI.aggiornato)}.` : '';
  $('contatore').textContent = `${n} annunci, tutti con la retribuzione scritta. ${agg}`;
  if (DATI.esempio) {
    $('avviso').hidden = false;
  }
  if (stats && !stats.esempio && stats.inItalia) {
    $('osservatorio').hidden = false;
    $('oss-quota').textContent = `${stats.quotaConRal}%`;
    $('oss-testo').textContent = `Nell’ultimo aggiornamento abbiamo letto ${stats.inItalia} annunci in Italia dalle pagine carriere delle aziende che seguiamo. Solo ${stats.conRal} dicevano quanto pagano: sono quelli che trovi qui.`;
  }
}

export function initCerca(dati, stats) {
  DATI = dati;
  const ann = DATI.annunci;
  const citta = [...new Set(ann.map((a) => a.citta).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'it'));
  const aree = [...new Set(ann.map((a) => a.area))].sort((a, b) => a.localeCompare(b, 'it'));
  const freq = {};
  for (const a of ann) for (const b of a.benefit) freq[b] = (freq[b] || 0) + 1;
  const benefit = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([b]) => b);
  const maxK = Math.max(60, Math.ceil(Math.max(0, ...ann.map((a) => a.ralAnnua.da)) / 5000) * 5);

  $('f-citta').innerHTML = opzioni(citta, 'Tutte le città');
  $('f-area').innerHTML = opzioni(aree, 'Tutte le aree');
  $('f-min').max = maxK;
  $('f-benefit').innerHTML = benefit.map((b) => `<button type="button" class="chip" data-b="${esc(b)}" aria-pressed="false">${esc(b)}</button>`).join('');

  const salvato = carica('filtri', null);
  if (salvato && typeof salvato === 'object') {
    STATO = { ...STATO, ...salvato, benefit: Array.isArray(salvato.benefit) ? salvato.benefit.filter((b) => benefit.includes(b)) : [] };
    if (STATO.citta && !citta.includes(STATO.citta)) STATO.citta = '';
    if (STATO.area && !aree.includes(STATO.area)) STATO.area = '';
  }
  sincronizza();

  $('form-cerca').addEventListener('submit', (e) => e.preventDefault());
  $('q').addEventListener('input', () => { STATO.q = $('q').value; disegna(); });
  $('f-citta').addEventListener('change', () => { STATO.citta = $('f-citta').value; disegna(); });
  $('f-area').addEventListener('change', () => { STATO.area = $('f-area').value; disegna(); });
  $('f-ordine').addEventListener('change', () => { STATO.ordine = $('f-ordine').value; disegna(); });
  $('f-min').addEventListener('input', () => { STATO.min = Number($('f-min').value); disegna(); });
  $('f-modalita').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-m]');
    if (!b) return;
    STATO.modalita = b.dataset.m;
    disegna();
  });
  $('f-benefit').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-b]');
    if (!b) return;
    const v = b.dataset.b;
    STATO.benefit = STATO.benefit.includes(v) ? STATO.benefit.filter((x) => x !== v) : [...STATO.benefit, v];
    disegna();
  });
  $('azzera').addEventListener('click', azzera);
  $('risultati').addEventListener('click', (e) => {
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
  });
  for (const a of document.querySelectorAll('a[data-repo]')) a.href = REPO + (a.dataset.repo || '');

  if (window.matchMedia?.('(max-width: 900px)').matches) $('altri').open = false;
  intestazione(stats);
  disegna();
}
