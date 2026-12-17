// Tetto alle agenzie per il lavoro: al massimo "quota" degli annunci pubblicati (toglie dalla lista quelli in più).
// modo "totale": la quota vale sul totale; modo "settore": vale dentro ogni settore
// (così le agenzie non schiacciano le aziende neanche nei settori qualificati).
// Priorità: 1) agenzia che dichiara l'azienda cliente; 2) fascia stretta e contratto indicato; 3) gli altri.
// Dentro ogni gruppo alterniamo le agenzie e preferiamo gli annunci più recenti.
export const gruppoAgenzia = (a) => (a.cliente ? 0 : a.contratto && (!a.ral?.a || !a.ral?.da || a.ral.a / a.ral.da <= 1.25) ? 1 : 2);

function scegli(diAgenzia, max) {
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
  return scelti;
}

// conteggi per settore: aziende, agenzie lette, agenzie che entrerebbero con ciascun modo
export function quotePerSettore(annunci, quota) {
  const out = {};
  for (const a of annunci) {
    const s = (out[a.area || 'Altro'] ??= { aziende: 0, agenzie: 0 });
    if (a.tramite) s.agenzie++;
    else s.aziende++;
  }
  for (const s of Object.values(out)) s.maxAgenzie = quota >= 1 ? s.agenzie : Math.min(s.agenzie, Math.floor((s.aziende * quota) / (1 - quota)));
  return out;
}

export function applicaTetto(annunci, quota, modo = 'totale') {
  const diAgenzia = annunci.filter((a) => a.tramite);
  const esito = { quota, modo, agenzieLette: diAgenzia.length, agenziePubblicate: diAgenzia.length, conCliente: diAgenzia.filter((a) => a.cliente).length, perSettorePrima: quotePerSettore(annunci, quota) };
  if (quota >= 1) return esito;
  let scelti;
  if (modo === 'settore') {
    scelti = [];
    for (const [settore, q] of Object.entries(esito.perSettorePrima)) scelti.push(...scegli(diAgenzia.filter((a) => (a.area || 'Altro') === settore), q.maxAgenzie));
  } else {
    const max = Math.floor(((annunci.length - diAgenzia.length) * quota) / (1 - quota));
    if (diAgenzia.length <= max) return esito;
    scelti = scegli(diAgenzia, max);
  }
  const tenuti = new Set(scelti);
  for (let i = annunci.length - 1; i >= 0; i--) if (annunci[i].tramite && !tenuti.has(annunci[i])) annunci.splice(i, 1);
  esito.agenziePubblicate = scelti.length;
  esito.perGruppo = [0, 1, 2].map((g) => scelti.filter((a) => gruppoAgenzia(a) === g).length);
  return esito;
}
