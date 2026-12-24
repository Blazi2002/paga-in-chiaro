// Pagina iniziale delle aziende: ricerca, mappa, classifiche e filtri. Le funzioni che scrivono HTML servono anche a chi prepara le pagine.
import { pc, inParole } from './bilanci.js';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const N = (v) => new Intl.NumberFormat('it-IT', { useGrouping: 'always', maximumFractionDigits: 0 }).format(v);
export const piano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' e ').replace(/[^a-z0-9]+/g, ' ').trim();

// --- ricerca: nomi parziali, marchi, piccoli errori. Le parole stanno in blocchi per prime due lettere: se ne scarica uno, non tutto l'elenco
export function distanza(a, b, max) { // lettere sbagliate, mancanti, in più o scambiate
  if (Math.abs(a.length - b.length) > max) return max + 1; let pp = []; let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const r = [i]; for (let j = 1; j <= b.length; j++) { r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], pp[j - 2] + 1); } pp = p; p = r; }
  return p[b.length];
}
function parola(q, l) { // quanto una parola cercata somiglia a una delle parole del nome: 0 uguale, più alto peggio, null niente
  let m = null; const metti = (v) => { if (m === null || v < m) m = v; };
  for (const w of l) {
    if (w === q) metti(0); else if (w.startsWith(q)) metti(1); else if (q.length >= 3 && w.includes(q)) metti(4);
    if (q.length >= 4) { const max = q.length >= 7 ? 2 : 1; const d = Math.min(distanza(q, w, max), distanza(q, w.slice(0, q.length), max)); if (d <= max) metti(5 + d); }
  }
  return m;
}
// voce: [nome, indirizzo, sotto, marchi, peso]
export function cercaNomi(testo, voci, quanti = 7) {
  const t = piano(testo); if (t.length < 2) return []; const q = t.split(' '); const attaccato = t.replace(/ /g, ''); const out = [];
  for (const v of voci) {
    const nome = piano(v[0]); const wn = nome.split(' '); const wm = piano((v[3] || []).join(' ')).split(' ').filter(Boolean); let p = 0;
    for (const x of q) { const a = parola(x, wn); const b = parola(x, wm); const m = a === null ? (b === null ? null : b + 3) : b === null ? a : Math.min(a, b + 3); if (m === null) { p = null; break; } p += m; }
    if (p === null) { const u = nome.replace(/ /g, ''); if (u.startsWith(attaccato)) p = 2; else if (attaccato.length >= 5 && distanza(attaccato, u.slice(0, attaccato.length), 1) <= 1) p = 7; }
    if (p !== null) out.push([p, v]);
  }
  return out.sort((a, b) => a[0] - b[0] || (b[1][4] || 0) - (a[1][4] || 0) || a[1][0].localeCompare(b[1][0], 'it')).slice(0, quanti).map((x) => x[1]);
}
// se non c'è: le più vicine per lettere in comune (coppie di lettere), mai nomi a caso
const coppie = (t) => { const o = []; for (const w of t.split(' ')) for (let i = 0; i < w.length - 1; i++) o.push(w.slice(i, i + 2)); return o; };
export function vicine(testo, voci, quante = 3) {
  const a = coppie(piano(testo)); if (!a.length) return []; const quanto = (n) => { const b = coppie(piano(n)); const r = [...b]; let k = 0; for (const x of a) { const i = r.indexOf(x); if (i >= 0) { k++; r.splice(i, 1); } } return b.length ? (2 * k) / (a.length + b.length) : 0; };
  return voci.map((v) => [Math.max(quanto(v[0]), ...piano(v[0]).split(' ').filter((w) => w.length > 3).map((w) => quanto(w) * 0.95), ...(v[3] || []).map((x) => quanto(x) * 0.95)), v]).filter((x) => x[0] >= 0.3).sort((x, y) => y[0] - x[0] || (y[1][4] || 0) - (x[1][4] || 0)).slice(0, quante).map((x) => x[1]);
}
// quali blocchi leggere: quello giusto e, se non trova niente, quelli di un errore nelle prime due lettere
export function blocchi(testo, esistono) { const w = piano(testo).split(' ')[0]; const si = (l) => [...new Set(l)].filter((x) => x.length === 2 && esistono.includes(x)); return { primo: si([w.slice(0, 2)]), dopo: w.length < 3 ? si(esistono.filter((x) => x[0] === w[0])).slice(0, 8) : si([w[1] + w[0], w[0] + w[2], w[1] + w[2], ...esistono.filter((x) => x[0] === w[0])]).filter((x) => x !== w.slice(0, 2)).slice(0, 8) }; }

// --- filtri
export const TAGLIE = [['g', 'oltre 50.000 persone', 50000, Infinity], ['m', 'da 10.000 a 50.000', 10000, 50000], ['p', 'da 1.000 a 10.000', 1000, 10000], ['s', 'da 250 a 1.000', 250, 1000]];
export const passa = (x, f) => (!f.f || x.f === f.f) && (!f.r || x.r === f.r) && (!f.t || (x.d && TAGLIE.some(([k, , da, a]) => k === f.t && x.d >= da && x.d < a)));

// --- classifiche: solo cifre verificate e dello stesso anno
const K = (v) => `${N(Math.round(v / 100) * 100)} €`;
export const CLASSI = [
  { id: 'cr', t: 'Chi cresce', s: (y) => `Ricavi del ${y} rispetto al ${y - 1}, dai bilanci dei gruppi.`, v: (x) => x.cr, come: pc, bilancio: true },
  { id: 'nu', t: 'Chi assume', s: () => 'Annunci con lo stipendio scritto pubblicati negli ultimi 30 giorni. Agenzie escluse.', v: (x) => (x.ag ? null : x.nu || null), come: N },
  { id: 'st', t: 'Chi offre di più', s: () => 'Stipendio tipico negli annunci a tempo pieno, lordo l’anno. Servono almeno 5 annunci.', v: (x) => (x.ag ? null : x.st), come: (v) => `<mark class="ev">${N(v)} €</mark>` },
  { id: 'co', t: 'Chi spende di più per le persone', s: (y) => `Costo medio a persona nel ${y}, contributi e TFR compresi. Non è lo stipendio.`, v: (x) => x.co, come: K, bilancio: true },
];
export function classifiche(l, anno, filtro = {}, quanti = 8) {
  return CLASSI.map((c) => { const r = l.filter((x) => !x.h && !x.pl && c.v(x) != null && passa(x, filtro) && (!c.bilancio || (x.y === anno && x.p === 'gruppo'))).sort((a, b) => c.v(b) - c.v(a) || a.n.localeCompare(b.n, 'it')).slice(0, quanti); return r.length ? `<div><h3>${c.t}</h3><p class="small">${c.s(+anno)}</p><ol>${r.map((x) => `<li><a href="/aziende/${x.s}/">${esc(x.n)}</a>${c.id === 'cr' && x.aq ? '<small>anche per acquisizioni</small>' : ''}<b>${c.come(c.v(x))}</b></li>`).join('')}</ol></div>` : ''; }).join('') || '<p>Nessuna azienda con questi filtri ha ancora dati verificati.</p>';
}

// --- mappa: crescita dei ricavi in orizzontale, stipendio tipico offerto in verticale
export const SOTTO = 24;
export function mappa(l, anno, filtro = {}, larga = true) {
  const tutti = l.filter((x) => !x.h && !x.pl && x.cr != null && x.y === anno && x.p === 'gruppo' && passa(x, filtro)); if (!tutti.length) return '<p>Nessuna azienda con questi filtri ha ancora i ricavi di due anni verificati.</p>';
  const su = tutti.filter((x) => x.st); const giu = tutti.filter((x) => !x.st).sort((a, b) => (b.d || 0) - (a.d || 0)).slice(0, SOTTO); /* con centinaia di aziende la riga in basso tiene le più grandi */ const W = larga ? 1180 : 380; const H = larga ? 600 : 560; const M = { l: larga ? 78 : 44, r: larga ? 30 : 14, t: 34, b: giu.length ? (larga ? 128 : 170) : 58 };
  const xs = [...su, ...giu].map((x) => x.cr); const passo = larga ? 0.05 : 0.1; const x0 = Math.min(0, Math.floor((Math.min(...xs) - 0.015) / passo) * passo); const x1 = Math.max(passo, Math.ceil((Math.max(...xs) + 0.015) / passo) * passo);
  const ys = su.map((x) => x.st); const y0 = su.length ? Math.floor((Math.min(...ys) - 1500) / 5000) * 5000 : 20000; const y1 = su.length ? Math.ceil((Math.max(...ys) + 1500) / 5000) * 5000 : 40000; const X = (v) => M.l + ((v - x0) / (x1 - x0)) * (W - M.l - M.r); const Y = (v) => H - M.b - ((v - y0) / (y1 - y0)) * (H - M.t - M.b);
  const g = []; for (let v = x0; v <= x1 + 1e-9; v += passo) { const z = Math.abs(v) < 1e-9; g.push(`<line x1="${X(v).toFixed(1)}" x2="${X(v).toFixed(1)}" y1="${M.t}" y2="${H - M.b}"${z ? ' class="asse0"' : ''}/><text x="${X(v).toFixed(1)}" y="${H - M.b + 20}" text-anchor="middle">${z ? '0%' : pc(v)}</text>`); }
  if (su.length) for (let v = y0; v <= y1; v += y1 - y0 > 30000 ? 10000 : 5000) g.push(`<line x1="${M.l}" x2="${W - M.r}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="${M.l - 8}" y="${(Y(v) + 5).toFixed(1)}" text-anchor="end">${v / 1000}K</text>`);
  const messi = []; const c = larga ? 8.6 : 7.4; const F = larga ? 16 : 13.5; const libero = (b) => b[0] >= 2 && b[2] <= W - 2 && !messi.some((m) => b[0] < m[2] && b[2] > m[0] && b[1] < m[3] && b[3] > m[1]);
  const R = larga ? 9 : 7.5; for (const x of su) messi.push([X(x.cr) - R, Y(x.st) - R, X(x.cr) + R, Y(x.st) + R]);
  const punto = (x, px, py, r, posti) => { const w = x.n.length * c; let e = null; for (const [dx, dy, an] of posti) { const tx = px + dx; const ty = py + dy; const b = an === 'start' ? [tx, ty - F, tx + w, ty + 4] : an === 'end' ? [tx - w, ty - F, tx, ty + 4] : [tx - w / 2, ty - F, tx + w / 2, ty + 4]; if (libero(b)) { messi.push(b); e = `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${an}" style="font-size:${F}px">${esc(x.n)}</text>`; if (Math.abs(dy) > 30) e += `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${(py + r).toFixed(1)}" y2="${(ty - F).toFixed(1)}"/>`; break; } }
    return `<a class="pt" href="/aziende/${x.s}/" data-s="${x.s}" aria-label="${esc(x.n)}: ricavi ${pc(x.cr)}${x.st ? `, stipendio tipico ${N(x.st)} euro` : ''}"><circle class="ripiego" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="22"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${r}"/>${e || ''}</a>`; };
  const D = R + 5; const lato = [[D, 5, 'start'], [-D, 5, 'end'], [0, -D - 2, 'middle'], [0, D + F, 'middle'], [D, -D, 'start'], [-D, -D, 'end'], [D, D + F - 6, 'start'], [-D, D + F - 6, 'end']];
  const p1 = su.map((x) => punto(x, X(x.cr), Y(x.st), R, lato)).join(''); const yb = H - M.b + (larga ? 50 : 52); const righe = larga ? 3 : 6; const sotto = Array.from({ length: righe }, (_, i) => 24 + i * (F + 3)).flatMap((dy) => [[0, dy, 'middle'], [4, dy, 'start'], [-4, dy, 'end']]);
  const p2 = giu.sort((a, b) => a.cr - b.cr).map((x) => punto(x, X(x.cr), yb, larga ? 5 : 4.5, sotto)).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Crescita dei ricavi e stipendio offerto">${g.join('')}${giu.length ? `<line x1="${M.l}" x2="${W - M.r}" y1="${yb}" y2="${yb}"/>` : ''}${p1}${p2}</svg>`;
}
export const rigaMappa = (x) => `<b>${esc(x.n)}</b>: ricavi ${inParole(x.ri)} nel ${x.y}, ${pc(x.cr)} in un anno${x.aq ? ', anche per acquisizioni' : ''}${x.st ? `; stipendio tipico <mark class="ev">${N(x.st)} €</mark>` : '; meno di 5 annunci con lo stipendio, qui non c’è la seconda cifra'}. <a href="/aziende/${x.s}/">Apri</a>`;

if (typeof document !== 'undefined' && document.getElementById('cerca-az')) {
  const $ = (id) => document.getElementById(id); const q = $('cerca-az'); const s = $('sugg'); const esistono = q.dataset.blocchi.split(' '); const letti = new Map(); let ora = -1; let ultimo = 0;
  const leggi = (b) => { if (!letti.has(b)) letti.set(b, fetch(`/data/az/i/${b}.json`).then((r) => (r.ok ? r.json() : [])).catch(() => { letti.delete(b); return []; })); return letti.get(b); };
  const unisci = async (l) => { const m = new Map(); for (const v of (await Promise.all(l.map(leggi))).flat()) m.set(v[1], v); return [...m.values()]; };
  const mostra = (l, testo, quasi = []) => { const righe = (r) => r.map((v, i) => `<li role="option" id="s${i}" aria-selected="false"><a href="${esc(v[1])}" tabindex="-1"><b>${esc(v[0])}</b><span>${esc(v[2])}</span></a></li>`).join(''); s.innerHTML = l.length ? righe(l) : `<li class="no">“${esc(testo)}” non c’è${quasi.length ? '. Le più vicine:' : ' ancora.'}</li>${righe(quasi)}`; s.hidden = false; q.setAttribute('aria-expanded', 'true'); ora = -1; };
  const chiudi = () => { s.hidden = true; q.setAttribute('aria-expanded', 'false'); };
  const cerca = async () => { const n = ++ultimo; const t = q.value.trim(); if (piano(t).length < 2) return chiudi(); const b = blocchi(t, esistono); let v = await unisci(b.primo); let r = cercaNomi(t, v); if (!r.length && b.dopo.length) { v = await unisci([...b.primo, ...b.dopo]); r = cercaNomi(t, v); } if (n === ultimo) mostra(r, t, r.length ? [] : vicine(t, v)); };
  const vai = (i) => { const l = [...s.querySelectorAll('[role=option]')]; if (!l.length) return; ora = (i + l.length) % l.length; l.forEach((x, k) => x.setAttribute('aria-selected', k === ora)); q.setAttribute('aria-activedescendant', `s${ora}`); };
  q.addEventListener('input', cerca); q.addEventListener('focus', () => { if (q.value) cerca(); });
  q.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); vai(ora + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); vai(ora - 1); } else if (e.key === 'Escape') chiudi(); });
  q.form.addEventListener('submit', async (e) => { e.preventDefault(); await cerca(); const a = s.querySelectorAll('a')[Math.max(ora, 0)]; if (a) location.href = a.href; }); document.addEventListener('click', (e) => { if (!e.target.closest('.cercone')) chiudi(); });
  // filtri: i numeri si leggono solo quando servono
  let dati = null; const prendi = async () => (dati ||= await fetch('/data/az/numeri.json').then((r) => r.json())); const f = { f: $('fi-f'), r: $('fi-r'), t: $('fi-t') };
  const ridisegna = async () => { const d = await prendi(); const x = { f: f.f.value, r: f.r.value, t: f.t.value }; $('m-larga').innerHTML = mappa(d.l, d.anno, x, true); $('m-stretta').innerHTML = mappa(d.l, d.anno, x, false); $('classi').innerHTML = classifiche(d.l, d.anno, x); const u = new URL(location.href); for (const [k, v] of Object.entries({ settore: x.f, regione: x.r, persone: x.t })) v ? u.searchParams.set(k, v) : u.searchParams.delete(k); history.replaceState(null, '', u); };
  for (const x of Object.values(f)) x.addEventListener('change', ridisegna); { const p = new URL(location.href).searchParams; let c = false; for (const [k, v] of [['settore', f.f], ['regione', f.r], ['persone', f.t]]) if (p.get(k) && [...v.options].some((o) => o.value === p.get(k))) { v.value = p.get(k); c = true; } if (c) ridisegna(); }
  const nota = async (e) => { const a = e.target.closest?.('.pt'); if (!a) return; const x = (await prendi()).l.find((y) => y.s === a.dataset.s); if (x) $('scelta-m').innerHTML = rigaMappa(x); }; for (const ev of ['pointerover', 'focusin']) $('mappa').addEventListener(ev, nota);
}
