// Annunci che scrivono due cifre per lo stesso posto: si mostra la fascia, non la prima cifra come se fosse l'unica (BDO e CRIF, 23/12/2026).
const num = (x) => Number(String(x).replace(/[.,\s](?=\d{3}\b)/g, '').replace(',', '.'));
const CIFRA = '(?:€\\s?)?(\\d{1,3}(?:[.,]\\d{3})+|\\d{3,6})\\s?(?:€|euro)?';
// "contratto di 36 mesi RAL 26.200€ - contratto 24 mesi RAL 29.150€": dipende dalla durata dell'apprendistato
const DURATE = new RegExp(`contratto (?:di )?\\d{2} mesi\\s*:?\\s*RAL\\s*${CIFRA}\\s*[-–;,e]+\\s*contratto (?:di )?\\d{2} mesi\\s*:?\\s*RAL\\s*${CIFRA}`, 'gi');
// "rimborso spese mensile di €800 per i primi tre mesi e €1.000 per gli ultimi tre", "€800 for the first 3 months and €1,000 for the last 3 months"
const FASI = new RegExp(`${CIFRA}\\s*(?:per |for )?(?:i |the )?(?:primi|first)\\s+(?:tre|due|three|two|\\d)(?:\\s+(?:mesi|months))?\\s*(?:,|e|ed|and|poi)?\\s*(?:di )?${CIFRA}\\s*(?:per |for )?(?:gli |i |the )?(?:(?:tre|due|\\d) )?(?:ultimi|successivi|restanti|last|following|remaining)(?:\\s+(?:tre|due|three|two|\\d))?(?:\\s+(?:mesi|months))?`, 'gi');
export function unisciCifre(testo) {
  let t = String(testo || '');
  const fascia = (prima, a, b, coda) => { const [x, y] = [num(a), num(b)].sort((p, q) => p - q); return `${prima}da ${x.toLocaleString('it-IT')} € a ${y.toLocaleString('it-IT')} €${coda}`; };
  t = t.replace(DURATE, (m, a, b) => fascia('RAL ', a, b, ' (secondo la durata del contratto)'));
  t = t.replace(FASI, (m, a, b) => fascia('', a, b, ''));
  // la pagina ha anche il campo "Salario lordo mensile: EUR 2000 - 2800", ma il testo scrive la RAL: vale la RAL (BDO, "Senior e Manager")
  if (/\bRAL\b[^\n]{0,40}\d{2}[.,]\d{3}/.test(t)) t = t.replace(/Salario lordo mensile\s*:\s*EUR\s*[\d.,]+\s*(?:-\s*[\d.,]+)?/gi, ' ');
  return t;
}
