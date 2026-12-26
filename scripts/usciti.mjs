// Perché un annuncio pubblicato ieri non è pubblicato oggi (decisione di Christian del 21/12: riga fissa "Usciti oggi:
// N, per causa" nel report della sera). Il giro registra il motivo quando toglie un annuncio (scartato da una regola,
// sospeso dal controllo delle cifre, doppione, link chiuso, esclusione su richiesta, tetto alle agenzie); se l'annuncio
// non è stato letto per niente, conta lo stato della sua fonte: fonte non letta (bloccata, spenta, in errore) oppure
// fonte letta ma annuncio non più presente (scaduto o chiuso dall'azienda).

export function causaUscita(a, motivoUscita, perFonte = []) {
  const m = motivoUscita.get(a.id);
  const fonte = a.tramite || a.azienda;
  const f = perFonte.find((x) => x.nome === fonte);
  if (m === 'scartato: senza RAL' && f?.errore) return 'fonte in errore stanotte'; // il testo non è stato letto: non è l'azienda ad aver tolto la cifra
  if (m) return m;
  if (!f) return 'fonte non letta stanotte';
  if (f.bloccata) return 'fonte bloccata (403, verifica anti-bot o CAPTCHA)';
  if (f.saltata) return `fonte spenta nel registro (${f.saltata})`;
  if (f.rallentata) return 'fonte rallentata (429), non letta stanotte';
  if (f.errore || !f.letti) return 'fonte in errore stanotte';
  return 'non più alla fonte (scaduto o chiuso dall\'azienda)';
}

export function riepilogoUsciti(usciti, { data, prima, ora, nuovi } = {}) {
  const perCausa = {};
  const perCausaFonte = {};
  for (const u of usciti) {
    // le cause "scartato: ..." si tengono distinte per regola
    perCausa[u.causa] = (perCausa[u.causa] || 0) + 1;
    const k = `${u.causa}|${u.fonte}`;
    perCausaFonte[k] = (perCausaFonte[k] || 0) + 1;
  }
  const ordinate = Object.fromEntries(Object.entries(perCausa).sort((x, y) => y[1] - x[1]));
  const fonti = Object.entries(perCausaFonte).sort((x, y) => y[1] - x[1]).slice(0, 15).map(([k, n]) => { const [causa, fonte] = k.split('|'); return { causa, fonte, n }; });
  return { data, prima, ora, nuovi, usciti: usciti.length, perCausa: ordinate, principaliPerFonte: fonti };
}

export function rigaUsciti(u) {
  if (!u) return 'Usciti oggi: non disponibile';
  return `Usciti oggi: ${u.usciti}, per causa: ${Object.entries(u.perCausa).map(([c, n]) => `${c} ${n}`).join('; ') || 'nessuno'}.`;
}
