// Esclusioni su richiesta (note legali: rimozione entro 48 ore, decisione di Christian del 21/12).
// sources/esclusioni.json = { esclusioni: [{ tipo: "azienda" | "annuncio", azienda?, id?, url?, motivo, data }] }
// Il giro notturno, la ripubblicazione e la rimozione immediata le rispettano sempre.
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const senzaParametri = (u) => String(u || '').trim().replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase();

// la voce che esclude l'annuncio, oppure null
export function esclusoDa(a, esclusioni = []) {
  for (const e of esclusioni) {
    if (e.tipo === 'annuncio') {
      if ((e.id && e.id === a.id) || (e.url && senzaParametri(e.url) === senzaParametri(a.url))) return e;
    } else if (e.tipo === 'azienda' && e.azienda) {
      // l'azienda è esclusa ovunque compaia: come datore, come cliente dichiarato di un'agenzia o come agenzia
      const k = norm(e.azienda);
      if ([a.azienda, a.cliente, a.tramite].some((x) => x && norm(x) === k)) return e;
    }
  }
  return null;
}

export function applicaEsclusioni(annunci, esclusioni = []) {
  const tenuti = [];
  const tolti = [];
  for (const a of annunci) {
    const e = esclusoDa(a, esclusioni);
    if (e) tolti.push({ id: a.id, azienda: a.azienda, titolo: a.titolo, motivo: e.motivo, data: e.data });
    else tenuti.push(a);
  }
  return { tenuti, tolti };
}

// controllo di una voce prima di scriverla nel file
export function voceValida(e) {
  if (!e || !['azienda', 'annuncio'].includes(e.tipo)) return 'tipo deve essere "azienda" o "annuncio"';
  if (e.tipo === 'azienda' && !String(e.azienda || '').trim()) return 'manca il nome dell\'azienda';
  if (e.tipo === 'annuncio' && !e.id && !e.url) return 'manca l\'id o l\'indirizzo dell\'annuncio';
  if (!String(e.motivo || '').trim()) return 'manca il motivo';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(e.data || ''))) return 'data nel formato AAAA-MM-GG';
  return null;
}
