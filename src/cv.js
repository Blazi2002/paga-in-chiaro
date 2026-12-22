// Il CV nel browser: lettura di PDF, Word (.docx) e testo, e pannello del profilo.
// Il file non viene mai inviato: lo leggiamo qui e teniamo solo il profilo che ne ricaviamo.
import { $, esc, salva, carica, numero } from './ui.js';
import { COMPETENZE, nomeCompetenza } from './competenze.js';

// pdf.js 3.11.174 (Apache 2.0) servito dal sito: caricare un CV non fa partire nessuna richiesta verso altri server
const PDFJS = new URL('../assets/pdfjs/', import.meta.url).href;

function caricaScript(src) {
  return new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = ok;
    s.onerror = () => no(new Error('script'));
    document.head.appendChild(s);
  });
}

async function testoPdf(buf) {
  if (!window.pdfjsLib) await caricaScript(`${PDFJS}pdf.min.js`);
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = `${PDFJS}pdf.worker.min.js`;
  const pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const righe = [];
  for (let n = 1; n <= Math.min(pdf.numPages, 8); n++) {
    const pagina = await pdf.getPage(n);
    const { items } = await pagina.getTextContent();
    let y = null;
    let riga = '';
    for (const it of items) {
      const yy = Math.round(it.transform[5]);
      if (y !== null && Math.abs(yy - y) > 2) { righe.push(riga); riga = ''; }
      riga += (riga && !riga.endsWith(' ') ? ' ' : '') + it.str;
      y = yy;
      if (it.hasEOL) { righe.push(riga); riga = ''; y = null; }
    }
    if (riga) righe.push(riga);
  }
  return righe.map((r) => r.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
}

// .docx è uno zip: cerchiamo word/document.xml e lo decomprimiamo con le funzioni del browser
async function testoDocx(buf) {
  const dv = new DataView(buf);
  let fine = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { fine = i; break; }
  }
  if (fine < 0) throw new Error('docx');
  const voci = dv.getUint16(fine + 10, true);
  let p = dv.getUint32(fine + 16, true);
  for (let k = 0; k < voci; k++) {
    const metodo = dv.getUint16(p + 10, true);
    const dimensione = dv.getUint32(p + 20, true);
    const ln = dv.getUint16(p + 28, true);
    const le = dv.getUint16(p + 30, true);
    const lc = dv.getUint16(p + 32, true);
    const off = dv.getUint32(p + 42, true);
    const nome = new TextDecoder().decode(new Uint8Array(buf, p + 46, ln));
    if (nome === 'word/document.xml') {
      const inizio = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
      const dati = new Uint8Array(buf, inizio, dimensione);
      const xml = metodo === 0 ? new TextDecoder().decode(dati) : await new Response(new Blob([dati]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
      return xml.replace(/<w:tab\/>/g, ' ').replace(/<w:br\/>/g, '\n').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
    }
    p += 46 + ln + le + lc;
  }
  throw new Error('docx');
}

export async function leggiFileCv(file) {
  const nome = file.name.toLowerCase();
  if (file.size > 15 * 1024 * 1024) throw new Error('Il file è troppo grande (oltre 15 MB).');
  if (nome.endsWith('.doc')) throw new Error('I file .doc vecchi non si leggono qui: salva il CV come PDF o .docx, oppure incolla il testo.');
  const buf = await file.arrayBuffer();
  let testo;
  if (nome.endsWith('.pdf') || file.type === 'application/pdf') {
    try { testo = await testoPdf(buf); } catch { throw new Error('Non riesco ad aprire il PDF. Prova a incollare il testo del CV.'); }
  } else if (nome.endsWith('.docx')) {
    try { testo = await testoDocx(buf); } catch { throw new Error('Non riesco ad aprire il file Word. Salvalo come PDF o incolla il testo.'); }
  } else {
    testo = new TextDecoder().decode(buf);
  }
  if (testo.replace(/\s/g, '').length < 150) throw new Error('Dal file esce pochissimo testo: forse è un PDF fatto di immagini (una scansione). Incolla il testo del CV.');
  return testo;
}

// --- profilo salvato sul dispositivo (solo i dati ricavati, mai il file)
export function profiloPerSalvare(p) {
  return { comp: [...p.comp], anni: p.anni, studio: p.studio, citta: p.citta, regione: p.regione, ruolo: p.ruolo, ruoliCv: p.ruoliCv, token: [...p.token], ruoliTok: [...p.ruoliTok], soloZona: p.soloZona, minimo: p.minimo };
}
export function profiloDaSalvato(s, parole) {
  if (!s || !Array.isArray(s.comp)) return null;
  return { ...s, comp: new Set(s.comp), token: new Set(s.token || []), ruoliTok: new Set(s.ruoliTok || []), ruoloTok: parole(s.ruolo || '') };
}
export const ricordaProfilo = (p) => salva('profilo-cv', p ? profiloPerSalvare(p) : null);
export const profiloRicordato = () => carica('profilo-cv', null);

const tutteLeCompetenze = () => COMPETENZE.map((c) => c.nome).sort((a, b) => a.localeCompare(b, 'it'));

// Suggerimento per "che lavoro cerchi": il primo ruolo del CV che non sia il nome o un titolo di sezione
function suggerimentoRuolo(p) {
  const r = (p.ruoliCv || []).slice(1).find((x) => x.length > 3 && x.length < 50 && !/\d|@/.test(x)
    && !/^(esperienz|experience|istruzione|formazione|education|competenze|skills|profilo|curriculum|lingue|contatti)/i.test(x)
    && !/^[A-ZÀ-Ù][a-zà-ù]+\s+[A-ZÀ-Ù][a-zà-ù]+$/.test(x) && x !== x.toUpperCase());
  return r ? `es. ${r.replace(/\s+(presso|at|c\/o)\s.*$/i, '').replace(/,.*$/, '')}` : 'es. magazziniere, data analyst';
}

// Una riga sotto la ricerca: senza CV invita a caricarlo, con il CV dice che il match è attivo; il profilo si apre da lì
export function disegnaPannello(p, stat) {
  $('cv-vuoto').hidden = Boolean(p);
  $('cv-profilo').hidden = !p;
  if (!p) return;
  const chip = [...p.comp].map((id) => `<li><span>${esc(nomeCompetenza(id))}</span><button type="button" class="x" data-togli="${esc(id)}" aria-label="Togli ${esc(nomeCompetenza(id))}">×</button></li>`).join('');
  $('cv-profilo').innerHTML = `
    <summary>${stat ? `Match attivo: ${numero(stat.sopra70)} ${stat.sopra70 === 1 ? 'annuncio' : 'annunci'} sopra il 70%. ${p.ruolo ? 'Vedi il profilo' : 'Controlla il profilo'}` : 'Il tuo profilo'}</summary>
    <div class="cv-dentro">
    <div class="cv-testa">
      <p>${stat ? `<b>${numero(stat.sopra70)}</b> annunci${stat.dove ? ` in ${esc(stat.dove)} e da remoto` : ''} con match sopra il 70%, <b>${numero(stat.sopra50)}</b> sopra il 50%.` : ''} Correggi qui sotto se abbiamo letto male: il match si aggiorna subito.</p>
      <div class="cv-bottoni"><label class="btn" for="cv-file2">Cambia CV</label><input type="file" id="cv-file2" accept=".pdf,.docx,.txt,.md" hidden><button type="button" class="btn ghost" id="cv-dimentica">Dimentica il CV</button></div>
    </div>
    <div class="cv-campi">
      <div><label for="cv-ruolo">Che lavoro cerchi</label><input id="cv-ruolo" type="text" value="${esc(p.ruolo || '')}" placeholder="${esc(suggerimentoRuolo(p))}" autocomplete="off"></div>
      <div><label for="cv-anni">Anni di esperienza</label><input id="cv-anni" type="number" min="0" max="50" step="1" inputmode="numeric" value="${p.anni == null ? '' : Math.round(p.anni)}" placeholder="non trovati"></div>
      <div><label for="cv-studio">Titolo di studio</label><select id="cv-studio"><option value="">Altro</option><option value="diploma"${p.studio === 'diploma' ? ' selected' : ''}>Diploma</option><option value="laurea"${p.studio === 'laurea' ? ' selected' : ''}>Laurea</option></select></div>
      <div><label for="cv-minimo">Mostra</label><select id="cv-minimo"><option value="0">Tutti gli annunci</option><option value="50"${p.minimo === 50 ? ' selected' : ''}>Match sopra il 50%</option><option value="70"${p.minimo === 70 ? ' selected' : ''}>Match sopra il 70%</option></select></div>
    </div>
    ${p.regione ? `<label class="check" for="cv-zona"><input type="checkbox" id="cv-zona"${p.soloZona ? ' checked' : ''}> Solo annunci in ${esc(p.regione)} (dal CV: ${esc(p.citta)})</label>` : ''}
    <div class="cv-comp">
      <span class="lbl">Competenze trovate nel CV</span>
      <ul class="tags">${chip || '<li class="vuota">Nessuna: aggiungile tu</li>'}</ul>
      <div class="cv-aggiungi"><label class="sr" for="cv-nuova">Aggiungi una competenza</label><input id="cv-nuova" list="cv-elenco" placeholder="Aggiungi una competenza" autocomplete="off"><datalist id="cv-elenco">${tutteLeCompetenze().map((n) => `<option value="${esc(n)}"></option>`).join('')}</datalist></div>
    </div>
    </div>`;
}

export function idDaNome(nome) {
  const n = String(nome || '').trim().toLowerCase();
  return COMPETENZE.find((c) => c.nome.toLowerCase() === n)?.id || null;
}
