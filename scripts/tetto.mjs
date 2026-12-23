// Tetto alle agenzie per il lavoro: al massimo "quota" degli annunci pubblicati (toglie dalla lista quelli in più).
// modo "totale": la quota vale sul totale; modo "settore": vale dentro ogni settore
// (così le agenzie non schiacciano le aziende neanche nei settori qualificati).
// Priorità (21/12): 1) agenzia che dichiara l'azienda cliente; 2) solo il settore del cliente; 3) fascia stretta e contratto indicato; 4) gli altri.
// Dentro ogni gruppo alterniamo le agenzie e preferiamo gli annunci più recenti.
export const gruppoAgenzia = (a) => (a.cliente ? 0 : a.settoreCliente ? 1 : a.contratto && (!a.ral?.a || !a.ral?.da || a.ral.a / a.ral.da <= 1.25) ? 2 : 3);

function scegli(diAgenzia, max) {
  const scelti = [];
  for (const g of [0, 1, 2, 3]) {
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
// quota: un numero (uguale per tutti) o una funzione settore -> quota (15% nei qualificati, 25% negli altri)
export function quotePerSettore(annunci, quota) {
  const q = (settore) => (typeof quota === 'function' ? quota(settore) : quota);
  const out = {};
  for (const a of annunci) {
    const s = (out[a.area || 'Altro'] ??= { aziende: 0, agenzie: 0 });
    if (a.tramite) s.agenzie++;
    else s.aziende++;
  }
  for (const [nome, s] of Object.entries(out)) { const qq = q(nome); s.quota = qq; s.maxAgenzie = qq >= 1 ? s.agenzie : Math.min(s.agenzie, Math.floor((s.aziende * qq) / (1 - qq))); }
  return out;
}

export function applicaTetto(annunci, quota, modo = 'totale') {
  const diAgenzia = annunci.filter((a) => a.tramite);
  const esito = { quota: typeof quota === 'function' ? 'per settore' : quota, modo, agenzieLette: diAgenzia.length, agenziePubblicate: diAgenzia.length, conCliente: diAgenzia.filter((a) => a.cliente).length, perSettorePrima: quotePerSettore(annunci, quota) };
  if (typeof quota !== 'function' && quota >= 1) return esito;
  let scelti;
  if (modo === 'settore' || typeof quota === 'function') {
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
  esito.perGruppo = [0, 1, 2, 3].map((g) => scelti.filter((a) => gruppoAgenzia(a) === g).length);
  esito.conSettoreCliente = scelti.filter((a) => !a.cliente && a.settoreCliente).length;
  return esito;
}

// Tetto deciso il 21/12 (docs/decisioni-operative.md, punto 3), attivo dal giro del 22/12 (ok di Christian del 21/12, 18:00). Quota per settore (5% qualificati, 15% altri) e in più un massimo sul
// totale (10%): se la somma dei settori lo supera, si tolgono prima gli annunci senza cliente dichiarato (gruppo 3,
// poi 2, 1, 0), partendo dai settori non qualificati e dagli annunci meno recenti.
export function applicaTettoConTotale(annunci, quota, massimoTotale, qualificati = new Set()) {
  const esito = applicaTetto(annunci, quota, 'settore');
  const ag = annunci.filter((a) => a.tramite);
  const max = Math.floor(((annunci.length - ag.length) * massimoTotale) / (1 - massimoTotale));
  if (ag.length > max) {
    const ordine = [...ag].sort((x, y) => gruppoAgenzia(y) - gruppoAgenzia(x)
      || Number(qualificati.has(x.area)) - Number(qualificati.has(y.area))
      || String(x.pubblicato).localeCompare(String(y.pubblicato)));
    const via = new Set(ordine.slice(0, ag.length - max));
    for (let i = annunci.length - 1; i >= 0; i--) if (via.has(annunci[i])) annunci.splice(i, 1);
  }
  const tenuti = annunci.filter((a) => a.tramite);
  esito.agenziePubblicate = tenuti.length;
  esito.perGruppo = [0, 1, 2, 3].map((g) => tenuti.filter((a) => gruppoAgenzia(a) === g).length);
  esito.massimoTotale = max;
  return esito;
}


// Quota di ogni settore da sources/regole.json: prima quella scritta per il settore (HR e Legale 20%, 23/12), poi 5% nei qualificati, 15% negli altri
export function quotaDi(regole) {
  const q = new Set(regole.settoriQualificati || []); const base = regole.quotaAgenzie ?? 1;
  if (regole.quotaQualificati == null && !regole.quotaPerSettore) return base;
  return (s) => regole.quotaPerSettore?.[s] ?? (q.has(s) ? regole.quotaQualificati ?? base : base);
}
