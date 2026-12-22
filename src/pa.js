// Bandi della pubblica amministrazione: lettura della pagina di inPA (studio del 22/12, niente è acceso)
import { htmlInTesto } from './extract.js';

// una pagina di bando di www.inpa.gov.it: titolo, descrizione e campi "Etichetta: valore"
export function paginaInpa(html) {
  const s = String(html);
  const titolo = htmlInTesto((s.match(/<h1 class="h5">([\s\S]*?)<\/h1>/) || [])[1] || '').replace(/\s+/g, ' ').trim();
  const campi = {};
  for (const m of s.matchAll(/<span class="concorso-label[^"]*">([^<]*?):?\s*<\/span>([\s\S]*?)(?=<span class="concorso-label|<a [^>]*invia-candidatura|<!-- \.entry-content)/g)) {
    const nome = htmlInTesto(m[1]).replace(/[:\s]+$/, '').trim();
    campi[nome] = nome === 'Descrizione' ? htmlInTesto(m[2].replace(/<\/?(?:span|b|i|u|strong|em|font)\b[^>]*>/gi, '')).trim() : htmlInTesto(m[2]).replace(/\s+/g, ' ').trim();
  }
  const descrizione = campi.Descrizione || ''; delete campi.Descrizione;
  return { titolo, descrizione, campi };
}
