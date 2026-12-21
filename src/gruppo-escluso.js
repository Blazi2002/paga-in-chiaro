// Gruppo escluso per conflitto di interessi (scelta del progetto): fuori da tutte le fonti e da tutti gli elenchi pubblici.
// Il repository è pubblico, quindi i nomi del gruppo non si scrivono qui: ci sono solo le impronte dei nomi normalizzati
// (minuscolo, senza accenti, solo lettere e cifre). Si confrontano parole singole e coppie di parole vicine, così valgono
// anche "Nome Cognome", "nome-cognome" e "nomecognome". Per aggiungere un nome: node scripts/impronta.mjs "<nome>".
const IMPRONTE = new Set(['1ar4n20w6k2', 'swvae3xqw2', 'px9a5v13yp', '10x23vrnexr', 'c4k69ng1ph', '1oniwq00n6s', '2fc0i89r8eb', '2cz8s6oxvzq']);

// impronta a 53 bit (cyrb53): sincrona, uguale in Node e nel browser
export function impronta(s) {
  let h1 = 0xdeadbeef; let h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
export const parole = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

// true se il testo (nome, titolo, indirizzo, slug, descrizione) nomina il gruppo
export function delGruppoEscluso(...testi) {
  for (const t of testi) {
    const p = parole(t);
    const viste = new Set();
    for (let i = 0; i < p.length; i++) {
      for (const x of [p[i], i + 1 < p.length ? p[i] + p[i + 1] : null]) {
        if (!x || x.length < 4 || x.length > 24 || viste.has(x)) continue;
        viste.add(x);
        if (IMPRONTE.has(impronta(x))) return true;
      }
    }
  }
  return false;
}
