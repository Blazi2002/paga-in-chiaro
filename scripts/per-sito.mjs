// Controllo dei link: ogni piattaforma (o dominio base) ha la sua fila, tutte le file vanno insieme: scripts/piattaforme.mjs. Il ritmo su ogni sito resta quello di rete.mjs
// (una richiesta al secondo): si accorcia il giro senza leggere più in fretta (Christian, 23/12/2026, 21:23). Prima si andava a gruppi
// di 8 e un gruppo con 8 link dello stesso sito teneva fermi tutti gli altri: 749 link in 27 minuti.
import { filaDi } from './piattaforme.mjs';

export async function perSito(voci, urlDi, fai, { insieme = 60, fine = Infinity } = {}) {
  const file = new Map();
  for (const v of voci) { let h = ''; try { h = filaDi(new URL(urlDi(v)).host); } catch { /* indirizzo rotto: fila a parte */ } if (!file.has(h)) file.set(h, []); file.get(h).push(v); }
  const code = [...file.values()].sort((a, b) => b.length - a.length); let k = 0; let fatti = 0;
  await Promise.all(Array.from({ length: Math.min(insieme, code.length) }, async () => {
    while (k < code.length) for (const v of code[k++]) { const intempo = Date.now() < fine; await fai(v, intempo); if (intempo) fatti++; }
  }));
  return { fatti, siti: code.length, filaPiuLunga: code[0]?.length || 0 };
}
