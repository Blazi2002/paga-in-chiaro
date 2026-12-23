// Formato compatto degli annunci per il sito: una riga per annuncio, i testi ripetuti
// (aziende, città, settori…) scritti una volta sola in un dizionario.
// I dettagli lunghi (dove abbiamo letto la cifra, contratto) stanno in file a parte,
// caricati solo quando si apre la scheda.

const DIZ = ['azienda', 'citta', 'provincia', 'regione', 'modalita', 'area', 'contratto', 'fonte', 'periodo', 'tipo', 'livello', 'studio', 'tramite', 'cliente'];
// colonne di ogni riga, nell'ordine
const COL = ['id', 'titolo', ...DIZ, 'url', 'pubblicato', 'da', 'a', 'mensilita', 'annuaDa', 'annuaA', 'benefit', 'flag', 'comp', 'anniMin'];
// soloFatti: fonte per cui mostriamo solo dati di fatto, senza frasi citate dall'annuncio
const F = { partTime: 1, fasciaLarga: 2, vecchio: 4, ccnlOk: 8, stage: 16, soloFatti: 32, extra: 64, tempoPieno: 128, protette: 256, minimoCcnl: 512, citaNetto: 1024, compreso: 2048 };
export const PEZZI_DETTAGLI = 64;

export function pezzoDi(id) {
  let h = 0;
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (h % PEZZI_DETTAGLI).toString(16).padStart(2, '0');
}

export function codifica(annunci, extra = {}) {
  const diz = Object.fromEntries([...DIZ, 'benefit', 'comp'].map((k) => [k, []]));
  const idx = Object.fromEntries([...DIZ, 'benefit', 'comp'].map((k) => [k, new Map()]));
  const voce = (k, v) => {
    if (v == null || v === '') return -1;
    if (!idx[k].has(v)) { idx[k].set(v, diz[k].length); diz[k].push(v); }
    return idx[k].get(v);
  };
  const righe = annunci.map((a) => {
    const val = {
      ...a, periodo: a.ral?.periodo, tipo: a.ral?.tipo, da: a.ral?.da ?? null, a: a.ral?.a ?? null, mensilita: a.ral?.mensilita ?? null,
      annuaDa: a.ralAnnua?.da ?? null, annuaA: a.ralAnnua?.a ?? null,
    };
    const flag = (a.partTime ? F.partTime : 0) | (a.fasciaLarga ? F.fasciaLarga : 0) | (a.vecchio ? F.vecchio : 0) | (a.ccnl?.esito === 'ok' ? F.ccnlOk : 0) | (a.stage ? F.stage : 0) | (a.soloFatti ? F.soloFatti : 0) | (a.extra ? F.extra : 0) | (a.ral?.tempoPieno ? F.tempoPieno : 0) | (a.protette ? F.protette : 0) | (a.ral?.minimoCcnl ? F.minimoCcnl : 0) | (a.ral?.citaNetto ? F.citaNetto : 0) | (a.compreso ? F.compreso : 0);
    return COL.map((c) => {
      if (DIZ.includes(c)) return voce(c, val[c]);
      if (c === 'benefit') return (a.benefit || []).map((b) => voce('benefit', b));
      if (c === 'comp') return (a.comp || []).map((b) => voce('comp', b));
      if (c === 'flag') return flag;
      return val[c] ?? null;
    });
  });
  // le poche schede con più città (agenzie, 23/12): fuori dalle righe, che restano corte
  const sedi = Object.fromEntries(annunci.filter((a) => a.sedi?.length > 1 && !a.pubblico).map((a) => [a.id, a.sedi.map((l) => [l.comune, l.sigla, l.regione, l.url])]));
  return { formato: 2, ...extra, ...(Object.keys(sedi).length ? { sedi } : {}), colonne: COL, diz, righe };
}

export function decodifica(dati) {
  if (!dati || dati.formato !== 2) return dati; // formato vecchio: già oggetti
  const pos = Object.fromEntries(dati.colonne.map((c, i) => [c, i]));
  const d = (k, r) => (r[pos[k]] >= 0 ? dati.diz[k][r[pos[k]]] : null);
  const gr = new Map(); (dati.gruppi || []).forEach((x, g) => x.annunci.forEach((i) => gr.set(i, [g, x.titolo]))); // annunci uguali in una scheda sola
  const annunci = dati.righe.map((r, i) => {
    const flag = r[pos.flag] || 0;
    return {
      id: r[pos.id], titolo: r[pos.titolo], azienda: d('azienda', r), citta: d('citta', r), provincia: d('provincia', r), regione: d('regione', r),
      modalita: d('modalita', r) || 'In sede', area: d('area', r), contratto: d('contratto', r), fonte: d('fonte', r), url: r[pos.url], pubblicato: r[pos.pubblicato],
      ral: { da: r[pos.da], a: r[pos.a], periodo: d('periodo', r), tipo: d('tipo', r), mensilita: r[pos.mensilita], tempoPieno: Boolean(flag & F.tempoPieno), minimoCcnl: Boolean(flag & F.minimoCcnl), ...(flag & F.citaNetto ? { citaNetto: true } : {}) },
      ralAnnua: { da: r[pos.annuaDa], a: r[pos.annuaA] },
      benefit: (r[pos.benefit] || []).map((i) => dati.diz.benefit[i]),
      comp: pos.comp != null ? (r[pos.comp] || []).map((i) => dati.diz.comp[i]) : [],
      livello: pos.livello != null ? d('livello', r) : null, studio: pos.studio != null ? d('studio', r) : null,
      anniMin: pos.anniMin != null ? r[pos.anniMin] : null,
      tramite: pos.tramite != null ? d('tramite', r) : (d('fonte', r) === 'agenzia' ? d('azienda', r) : null),
      cliente: pos.cliente != null ? d('cliente', r) : null,
      partTime: Boolean(flag & F.partTime), fasciaLarga: Boolean(flag & F.fasciaLarga), vecchio: Boolean(flag & F.vecchio), stage: Boolean(flag & F.stage), soloFatti: Boolean(flag & F.soloFatti), extra: Boolean(flag & F.extra), ...(flag & F.compreso ? { compreso: true } : {}), protette: Boolean(flag & F.protette),
      ccnl: flag & F.ccnlOk ? { esito: 'ok' } : null,
      ...(dati.sedi?.[r[pos.id]] ? { sedi: dati.sedi[r[pos.id]].map(([comune, sigla, regione, url]) => ({ comune, sigla, regione, url })) } : {}),
      ...(gr.has(i) ? { g: gr.get(i)[0], gt: gr.get(i)[1] } : {}),
      dettagliDa: pezzoDi(r[pos.id]),
    };
  });
  return { aggiornato: dati.aggiornato, esempio: dati.esempio, annunci };
}

// Dettagli lunghi, divisi in PEZZI_DETTAGLI file per id
export function dettagli(annunci) {
  const pezzi = {};
  for (const a of annunci) {
    const k = pezzoDi(a.id);
    (pezzi[k] ??= {})[a.id] = { dove: a.soloFatti ? null : a.dove ?? null, dichiarata: a.ral?.dichiarata ?? null, ccnl: a.ccnl ?? null, vistoDal: a.vistoDal ?? null };
  }
  return pezzi;
}
