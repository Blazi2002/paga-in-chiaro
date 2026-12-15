import { analizza, emailRichiestaRal } from './analyzer.js';

const ESEMPI = [
  {
    nome: 'Sotto il minimo',
    testo: `Addetto/a magazzino
Azienda di distribuzione cerca addetto/a al magazzino per la sede di Bologna.
Si offre: contratto a tempo indeterminato, CCNL Commercio Confcommercio, IV livello, full time 40 ore settimanali.
RAL 23.500 €.
Requisiti: patentino del muletto, disponibilità su due turni.`,
  },
  {
    nome: 'Fascia chiara',
    testo: `Impiegato/a amministrativo/a
Studio in zona Torino cerca impiegato/a contabile.
Si offre: tempo indeterminato, CCNL Commercio, III livello, RAL 29.000 - 32.000 € lordi annui, buoni pasto.
Orario: full time dal lunedì al venerdì.`,
  },
  {
    nome: 'Senza stipendio',
    testo: `Sales Account Junior
Realtà giovane e dinamica in forte crescita cerca Sales Account.
Offriamo: retribuzione commisurata all’esperienza, possibilità di crescita, ambiente stimolante.
Inviaci il tuo CV!`,
  },
  {
    nome: 'Solo il contratto',
    testo: `Operaio/a CNC
Azienda metalmeccanica di Brescia cerca operatore macchine CNC.
Inquadramento: CCNL Metalmeccanico industria, livello C2.
Retribuzione in linea con il CCNL, possibilità di straordinari.`,
  },
];

const TITOLI = { verde: 'Dice quanto paga', giallo: 'Lo dice a metà', rosso: 'Non dice quanto paga' };
const PERIODI = { anno: 'all’anno', mese: 'al mese', ora: 'all’ora' };
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function euro(v) {
  const dec = v < 100 && v % 1 !== 0 ? 2 : 0;
  return new Intl.NumberFormat('it-IT', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: 'always' }).format(v) + ' €';
}

function data(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MESI[m - 1]} ${y}`;
}

function cifraTesto(c) {
  if (c.da === null) return `fino a ${euro(c.a)}`;
  if (c.a === null) return `da ${euro(c.da)}`;
  if (c.da === c.a) return euro(c.da);
  return `${euro(c.da).replace(' €', '')}–${euro(c.a)}`;
}

function estratto(testo, c) {
  const s = Math.max(0, c.start - 70);
  const e = Math.min(testo.length, c.end + 50);
  return `${s > 0 ? '…' : ''}${esc(testo.slice(s, c.start))}<mark>${esc(testo.slice(c.start, c.end))}</mark>${esc(testo.slice(c.end, e))}${e < testo.length ? '…' : ''}`;
}

function blocco(titolo, corpo) {
  return `<section class="blk"><h3>${titolo}</h3><div>${corpo}</div></section>`;
}

function bloccoCifra(r, testo) {
  const c = r.cifra;
  if (!c) {
    const vaghe = r.vaghe.length ? `<p class="excerpt">Al posto della cifra c’è scritto: “${esc(r.vaghe[0])}”.</p>` : '';
    return blocco('La cifra', `<span class="num">Nessuna</span><span class="sub">Non abbiamo trovato importi nel testo.</span>${vaghe}`);
  }
  const tipo = c.tipo === 'non indicato' ? 'non dice se lordo o netto' : c.tipo;
  const mens = c.mensilita ? `, su ${c.mensilita} mensilità` : '';
  return blocco('La cifra', `<span class="num">${cifraTesto(c)}</span><span class="sub">${PERIODI[c.periodo]}, ${tipo}${mens}</span><p class="excerpt">${estratto(testo, c)}</p>`);
}

function barre(offerta, minimo, sotto) {
  const max = Math.max(offerta, minimo) * 1.06;
  const w = (v) => `${Math.max(4, (v / max) * 100).toFixed(1)}%`;
  return `<div class="bars">
    <div class="bar"><b>Offerta: ${euro(offerta)}</b><div class="track"><div class="fill${sotto ? ' sotto' : ''}" style="width:${w(offerta)}"></div></div></div>
    <div class="bar"><b>Minimo del contratto: ${euro(minimo)}</b><div class="track"><div class="fill min" style="width:${w(minimo)}"></div></div></div>
  </div>`;
}

function bloccoContratto(r) {
  const k = r.confronto;
  if (!k) {
    if (!r.ccnl) return blocco('Il minimo del contratto', '<p style="margin:0">L’annuncio non indica il contratto collettivo, quindi non possiamo calcolare il minimo.</p>');
    if (!r.ccnl.conTabella) return blocco('Il minimo del contratto', `<p style="margin:0">${r.ccnl.nome ? `Contratto indicato: ${esc(r.ccnl.nome)}.` : 'L’annuncio cita un contratto collettivo senza dire quale.'} Non è ancora nel nostro archivio.</p>`);
    if (!r.ccnl.livello) return blocco('Il minimo del contratto', `<p style="margin:0">Contratto: ${esc(r.ccnl.nome)}. Manca il livello, quindi il minimo non si può ricavare.</p>`);
    return '';
  }
  const chi = `${esc(k.ccnl)}, livello ${esc(k.livello)}${k.partTime ? `, part-time ${k.partTime} ore` : ''}`;
  const fonte = `<p class="small">Tabella in vigore dal ${data(k.validoDal)}, tempo pieno senza scatti, ${k.mensilita} mensilità. Fonti: ${k.fonti.map((f, i) => `<a href="${esc(f)}" target="_blank" rel="noopener">${i + 1}</a>`).join(', ')}. Da verificare sul testo ufficiale.</p>`;

  if (k.esito === 'stima') {
    return blocco('Il minimo del contratto', `<span class="num">${euro(k.minimi.anno)}</span><span class="sub">all’anno lordi, cioè ${euro(k.minimi.mese)} al mese. È il minimo per ${chi}: l’offerta non può essere più bassa.</span>${fonte}`);
  }
  if (k.esito === 'netto') {
    return blocco('Il minimo del contratto', `<p style="margin:0">${chi}: il minimo è ${euro(k.minimi.mese)} lordi al mese. L’annuncio dà una cifra netta, che non si può confrontare.</p>${fonte}`);
  }
  if (k.esito === 'part-time') {
    return blocco('Il minimo del contratto', `<p style="margin:0">${chi}: il minimo a tempo pieno è ${euro(k.minimi.mese)} lordi al mese, ma senza le ore del part-time non possiamo riproporzionarlo.</p>${fonte}`);
  }
  const sotto = k.esito === 'sotto';
  const per = PERIODI[k.periodo];
  let frase;
  if (sotto) frase = `<p class="esito sotto">È sotto il minimo di ${euro(Math.abs(k.differenza))} ${per}.</p>`;
  else if (k.esito === 'non-verificabile') frase = '<p class="esito">Il tetto massimo è sopra il minimo, ma non sappiamo da quanto parte l’offerta.</p>';
  else if (k.differenza < k.minimo * 0.02) frase = '<p class="esito">È in linea con il minimo del contratto.</p>';
  else frase = `<p class="esito">È sopra il minimo di ${euro(k.differenza)} ${per}.</p>`;
  const valore = k.offerta;
  return blocco('Il minimo del contratto', `<p class="sub" style="margin:0 0 10px">${chi}, cifre ${per} lorde</p>${barre(valore, k.minimo, sotto)}${frase}${fonte}`);
}

function bloccoNote(r) {
  if (!r.note.length) return '';
  return blocco('Da sapere', `<ul class="notes">${r.note.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>`);
}

function bloccoMail(r, testo) {
  if (r.cifra && r.cifra.tipo !== 'netto') return '';
  return blocco('Chiedi la cifra', `<pre class="mail" id="mail">${esc(emailRichiestaRal(testo))}</pre><button type="button" id="copia">Copia il testo</button> <span class="small" id="copiato" role="status"></span>`);
}

function mostra() {
  const testo = $('annuncio').value;
  const r = analizza(testo);
  const out = $('out');
  if (!r.bollino) {
    out.innerHTML = `<div class="verdict"><div class="disc vuoto">Vuoto</div><div><h2>Incolla un annuncio</h2><p style="margin:0">${esc(r.motivi[0])}</p></div></div>`;
    return;
  }
  out.innerHTML = `
    <div class="verdict">
      <div class="disc ${r.bollino}">${r.bollino[0].toUpperCase() + r.bollino.slice(1)}</div>
      <div><h2>${r.sottoMinimo ? 'Paga sotto il minimo' : TITOLI[r.bollino]}</h2><ul>${r.motivi.map((m) => `<li>${esc(m)}</li>`).join('')}</ul></div>
    </div>
    ${bloccoCifra(r, testo)}
    ${bloccoContratto(r)}
    ${bloccoNote(r)}
    ${bloccoMail(r, testo)}`;
  out.classList.remove('fresh');
  void out.offsetWidth;
  out.classList.add('fresh');

  const btn = $('copia');
  if (btn) {
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText($('mail').textContent);
        $('copiato').textContent = 'Copiato.';
      } catch {
        $('copiato').textContent = 'Non riesco a copiare: seleziona il testo a mano.';
      }
    });
  }
}

function avvia() {
  const chips = $('esempi');
  chips.insertAdjacentHTML('beforeend', ESEMPI.map((e, i) => `<button type="button" data-i="${i}">${esc(e.nome)}</button>`).join(''));
  chips.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-i]');
    if (!b) return;
    $('annuncio').value = ESEMPI[Number(b.dataset.i)].testo;
    mostra();
  });
  $('form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    mostra();
  });
  $('svuota').addEventListener('click', () => {
    $('annuncio').value = '';
    mostra();
    $('annuncio').focus();
  });
  $('annuncio').value = ESEMPI[0].testo;
  mostra();
}

avvia();
