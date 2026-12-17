// tutti i numeri scritti in una pagina, letti all'italiana e all'inglese (35.000, 35,000, 35000, 35k, 1.650,50)
export function numeriNelTesto(t) {
  const out = new Set();
  for (const m of String(t).matchAll(/(\d{1,3}(?:[.,\s\u00a0\u202f]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*([kK])?/g)) {
    let s = m[1].replace(/[\s\u00a0\u202f]/g, '');
    let v;
    if (/^\d{1,3}([.,]\d{3})+([.,]\d{1,2})?$/.test(s)) {
      const dec = s.match(/[.,](\d{1,2})$/);
      const intero = dec && !/[.,]\d{3}$/.test(s) ? s.slice(0, -dec[0].length) : s;
      v = Number(intero.replace(/[.,]/g, '')) + (dec && !/[.,]\d{3}$/.test(s) ? Number('0.' + dec[1]) : 0);
    } else v = Number(s.replace(',', '.'));
    if (m[2]) v *= 1000;
    if (Number.isFinite(v)) out.add(Math.round(v * 100) / 100);
  }
  return out;
}
export const presente = (n, insieme) => n == null || [...insieme].some((x) => Math.abs(x - n) <= Math.max(1, n * 0.001));

