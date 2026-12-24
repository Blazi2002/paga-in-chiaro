// Regola generale sui blocchi (Christian, 24/12): se 3 pagine di fila di una fonte non contengono quello che ci aspettiamo, cioè il titolo e il
// testo di un annuncio, la piattaforma si ferma per tutto il giro. Non serve conoscere la pagina di blocco: conta quello che manca.
// Riconoscere i CAPTCHA uno per uno non basta: il 24/12 Allibo ci ha fatto aprire 300 pagine così, senza un codice di errore.
export const DI_FILA = 3;
export const MINIMO_TESTO = { dati: 40, pagina: 150 }; // caratteri: dati strutturati o API, oppure testo preso dalla pagina
const piano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const riga = (s) => String(s || '').replace(/\s+/g, ' ').trim();
// lo stesso testo con un numero di richiesta, un'ora o un indirizzo IP diverso è lo stesso testo
const impronta = (titolo, testo) => piano(`${titolo}|${testo}`).replace(/[0-9a-f]*\d[0-9a-f:.-]*/g, '#').replace(/\s+/g, ' ').slice(0, 6000);
const paroleComuni = (a, b) => { const x = new Set(piano(a).match(/[a-z]{4,}/g) || []); return (piano(b).match(/[a-z]{4,}/g) || []).some((p) => x.has(p)); };

export const statoNuovo = () => ({ n: 0, prima: null, dubbi: [] });
// p = { url, titolo, testo, dati: annuncio in un formato strutturato, atteso: titolo già noto dall'elenco, pagina: tutto il testo della pagina,
//       chiuso: la pagina dice che l'annuncio non c'è più, estranea: pagina del sito che non è un annuncio }
// Risponde 'buona' (il conto riparte), 'neutra' (non conta) o 'inattesa'; stato.n >= DI_FILA: fermarsi. stato.dubbi: indirizzi da non ricordare come letti.
export function giudica(stato, p) {
  if (p.chiuso) return 'neutra';
  const titolo = riga(p.titolo); const testo = riga(p.testo); const pieno = titolo.length >= 3 && testo.length >= (p.dati ? MINIMO_TESTO.dati : MINIMO_TESTO.pagina);
  const nuova = () => { stato.n = 0; stato.dubbi = []; stato.prima = null; return p.estranea ? 'neutra' : 'buona'; };
  if (pieno && p.dati) return nuova();
  // un titolo che conosciamo già (dall'elenco, o dalle parole dell'indirizzo) e che la pagina riporta: è l'annuncio giusto
  const riconosciuta = p.atteso ? piano(riga(p.pagina ?? testo)).includes(piano(riga(p.atteso)).slice(0, 40)) : paroleComuni(titolo, decodeURI(String(p.url || '')).replace(/^https?:\/\/[^/]+/, ''));
  if (pieno && riconosciuta) return nuova();
  // la pagina parla di questo annuncio ma il testo non c'è (Baker Hughes: 147 pagine di annunci tolti): non è un blocco, e non è nemmeno una prova che va bene
  if (titolo.length >= 3 && riconosciuta) return 'neutra';
  if (pieno && !p.atteso) {
    // titolo e testo ci sono, ma non sappiamo se sono quelli giusti: una pagina di blocco si ripete uguale per annunci diversi
    const k = impronta(titolo, testo);
    if (stato.prima?.k !== k) { nuova(); stato.prima = { k, url: p.url }; return p.estranea ? 'neutra' : 'buona'; }
    if (stato.n === 0) { stato.n = 1; stato.dubbi.push(stato.prima.url); }
  }
  stato.n++; stato.dubbi.push(p.url); return 'inattesa';
}
