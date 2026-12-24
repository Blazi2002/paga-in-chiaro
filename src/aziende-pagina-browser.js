// Pagina di un'azienda: pulsanti del grafico, colonne da toccare, segnalazione. Senza JavaScript la pagina si legge lo stesso.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export function colonne(l) {
  const su = Math.max(0, ...l.map((x) => x.v)); const giu = Math.min(0, ...l.map((x) => x.v)); const tot = su - giu || 1;
  return l.map((x, i) => `<button type="button" class="col${x.v < 0 ? ' neg' : ''}${i === l.length - 1 ? ' ora' : ''}" data-i="${i}" aria-pressed="${i === l.length - 1}"><span class="area"><span class="val" style="bottom:${(((Math.max(x.v, 0) - giu) / tot) * 100).toFixed(2)}%">${x.s}${x.u ? `<small>${x.u}</small>` : ''}</span><span class="bar" style="bottom:${(((Math.min(x.v, 0) - giu) / tot) * 100).toFixed(2)}%;height:${((Math.abs(x.v) / tot) * 100).toFixed(2)}%"></span></span><span class="a">${x.a}</span></button>`).join('');
}
export const nota = (x) => `<b>${x.a}</b> ${esc(x.d.come)}${x.d.var ? `, ${x.d.var}` : ''}. <a href="${esc(x.d.url)}" target="_blank" rel="noopener">${esc(x.d.titolo)}</a>.${x.d.rivisto ? ` ${esc(x.d.rivisto)}` : ''}`;
if (typeof document !== 'undefined') {
  const fonte = document.getElementById('dati-anni');
  if (fonte) {
    const dati = JSON.parse(fonte.textContent); const box = document.getElementById('colonne'); const n = document.getElementById('nota-anno'); let q = Object.keys(dati)[0];
    document.querySelector('.scelte').addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (!b) return; q = b.dataset.q; for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b); box.innerHTML = colonne(dati[q]); n.innerHTML = nota(dati[q].at(-1)); });
    box.addEventListener('click', (e) => { const b = e.target.closest('.col'); if (!b) return; for (const x of box.children) x.setAttribute('aria-pressed', x === b); n.innerHTML = nota(dati[q][b.dataset.i]); });
  }
  // i disegni partono una volta sola, quando si vedono; fermi per chi ha chiesto meno animazioni
  const fermo = matchMedia('(prefers-reduced-motion: reduce)').matches; const l = document.querySelectorAll('.righe,.colonne,.fasce,.barre');
  if (!fermo && 'IntersectionObserver' in window) { const o = new IntersectionObserver((v) => { for (const x of v) if (x.isIntersecting) { x.target.classList.add('via'); o.unobserve(x.target); setTimeout(() => x.target.classList.remove('attesa', 'via'), 1400); } }, { threshold: 0.2 }); for (const x of l) if (x.getBoundingClientRect().top > innerHeight * 0.8) { x.classList.add('attesa'); o.observe(x); } else x.classList.add('subito'); }
  for (const a of document.querySelectorAll('[data-segnala]')) a.href = `mail${'to:'}pagainchiaro.contatti${'\u0040'}gmail.com?subject=${encodeURIComponent(`Errore nella pagina di ${a.dataset.segnala}`)}&body=${encodeURIComponent(`Pagina: ${location.href}\nQuale cifra e quale anno:\nQual è quella giusta, e dove si legge:\n`)}`;
}
