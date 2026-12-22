// Piccoli aiuti condivisi dall'interfaccia.

export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// numeri all'italiana, col punto anche a quattro cifre: 2.590, non 2590 (Christian, 22/12, 21:37)
export const numero = (v) => new Intl.NumberFormat('it-IT', { useGrouping: 'always', maximumFractionDigits: 0 }).format(v);

const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

export function euro(v) {
  const dec = v < 100 && v % 1 !== 0 ? 2 : 0;
  return new Intl.NumberFormat('it-IT', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: 'always' }).format(v) + ' €';
}

// 42000 -> "42K", 42500 -> "42,5K"
export function kappa(v) {
  const k = Math.round(v / 100) / 10;
  return `${String(k).replace('.', ',')}K`;
}

export function dataLunga(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return `${d} ${MESI[m - 1]} ${y}`;
}

export function quanto(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const oggi = new Date();
  const a = Date.UTC(oggi.getFullYear(), oggi.getMonth(), oggi.getDate());
  const giorni = Math.round((a - Date.UTC(y, m - 1, d)) / 86400000);
  if (giorni <= 0) return 'oggi';
  if (giorni === 1) return 'ieri';
  if (giorni < 30) return `${giorni} giorni fa`;
  return `${d} ${MESI[m - 1].slice(0, 3)} ${y}`; // corta: sta sulla stessa riga dei pulsanti
}

export function salva(chiave, valore) {
  try {
    localStorage.setItem(`pic:${chiave}`, JSON.stringify(valore));
  } catch {
    // archivio del browser non disponibile: pazienza
  }
}

export function carica(chiave, predefinito) {
  try {
    const v = localStorage.getItem(`pic:${chiave}`);
    return v ? JSON.parse(v) : predefinito;
  } catch {
    return predefinito;
  }
}
