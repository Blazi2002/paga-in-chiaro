// Testi delle pagine originali salvate dalle verifiche (data/verifica/<cartella>/NNN.txt), per id dell'annuncio.
// Servono alla ripubblicazione senza rileggere le fonti: sono pagine già scaricate per i controlli.
// Attenzione: contengono anche menu e cookie del sito, quindi non vanno usate per il settore (che guarda l'inizio del testo).
import { readFileSync, readdirSync, existsSync } from 'node:fs';

export function cartellaDi(file) {
  const giorno = file.match(/(\d{4}-\d{2}-\d{2})/)[1];
  const nome = (file.match(/campione-([a-z]+)-\d{4}/) || [])[1];
  return `data/verifica/${giorno}${nome && !['settori', 'seifonti', 'csv'].includes(nome) ? `-${nome}` : ''}`;
}

export function caricaPagine() {
  const pagine = new Map();
  for (const f of readdirSync('sources/verifica').filter((x) => x.startsWith('campione'))) {
    const dir = cartellaDi(f);
    const { campione } = JSON.parse(readFileSync(`sources/verifica/${f}`, 'utf8'));
    for (const a of campione) {
      const p = `${dir}/${String(a.n).padStart(3, '0')}.txt`;
      if (!existsSync(p)) continue;
      const testo = readFileSync(p, 'utf8');
      // la pagina va bene solo se è quella dell'annuncio (stesso indirizzo) e si è caricata
      if (!testo.startsWith(`URL: ${a.url}`) || !/HTTP: 2\d\d/.test(testo.slice(0, 300))) continue;
      pagine.set(a.id, testo.split('-'.repeat(60)).slice(1).join(' '));
    }
  }
  return pagine;
}
