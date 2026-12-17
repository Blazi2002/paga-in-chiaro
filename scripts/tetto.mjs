// Tetto alle agenzie per il lavoro: al massimo "quota" degli annunci pubblicati (toglie dalla lista quelli in più).
// Priorità: 1) agenzia che dichiara l'azienda cliente; 2) fascia stretta e contratto indicato; 3) gli altri.
// Dentro ogni gruppo alterniamo le agenzie e preferiamo gli annunci più recenti.
export const gruppoAgenzia = (a) => (a.cliente ? 0 : a.contratto && (!a.ral?.a || !a.ral?.da || a.ral.a / a.ral.da <= 1.25) ? 1 : 2);

export function applicaTetto(annunci, quota) {
  const diAgenzia = annunci.filter((a) => a.tramite);
  const max = quota >= 1 ? Infinity : Math.floor(((annunci.length - diAgenzia.length) * quota) / (1 - quota));
  const esito = { quota, agenzieLette: diAgenzia.length, agenziePubblicate: diAgenzia.length, conCliente: diAgenzia.filter((a) => a.cliente).length };
  if (diAgenzia.length <= max) return esito;
  const scelti = [];
  for (const g of [0, 1, 2]) {
    const perAgenzia = new Map();
    for (const a of diAgenzia.filter((x) => gruppoAgenzia(x) === g).sort((x, y) => String(y.pubblicato).localeCompare(String(x.pubblicato)))) {
      if (!perAgenzia.has(a.tramite)) perAgenzia.set(a.tramite, []);
      perAgenzia.get(a.tramite).push(a);
    }
    const file = [...perAgenzia.values()];
    for (let k = 0; scelti.length < max && file.some((f) => k < f.length); k++) {
      for (const f of file) if (k < f.length && scelti.length < max) scelti.push(f[k]);
    }
  }
  const tenuti = new Set(scelti);
  for (let i = annunci.length - 1; i >= 0; i--) if (annunci[i].tramite && !tenuti.has(annunci[i])) annunci.splice(i, 1);
  esito.agenziePubblicate = scelti.length;
  esito.perGruppo = [0, 1, 2].map((g) => scelti.filter((a) => gruppoAgenzia(a) === g).length);
  return esito;
}
