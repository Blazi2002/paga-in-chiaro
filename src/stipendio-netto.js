// Sezione "Stipendio netto": pagina del calcolo. Il conto è in src/netto.js. I dati scritti qui restano nel browser: non si salvano e non si mandano da nessuna parte.
import { $, esc, euro, numero } from './ui.js';
import { ANNO, FONTI, REGIONI, R, netto, lordoDaNetto, regioneDi } from './netto.js';

// dalle pagine delle aziende: /?ral=30000#stipendio-netto apre il conto con la cifra già scritta. Si legge subito: la ricerca poi pulisce l'indirizzo
const DA_LINK = typeof location === 'undefined' ? NaN : Number(new URL(location.href).searchParams.get('ral') || NaN);
let COMUNI = null; let verso = 'netto'; let pronto = false;
const piano = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const cent = (v) => `${v.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' })} €`;
const perc = (v) => `${v.toLocaleString('it-IT', { maximumFractionDigits: 2 })}%`;
// "45.000", "45k", "45000,50" → 45000.5
export function leggiCifra(s) { const t = String(s || '').toLowerCase().replace(/[€\s]|euro|eur/g, ''); const m = /^(\d[\d.]*)(?:,(\d{1,2}))?(k|mila)?$/.exec(t); if (!m) return null; const intero = /^\d{1,3}(\.\d{3})+$/.test(m[1]) || !m[1].includes('.') ? Number(m[1].replace(/\./g, '')) : Number(m[1]); const v = intero + (m[2] ? Number(m[2]) / 10 ** m[2].length : 0); return m[3] ? v * 1000 : v; }
export function cercaComuni(testo, l, quanti = 12) { const [t, pr] = [piano(testo.replace(/\(.*$/, '')), /\((\w\w)\)?/.exec(testo)?.[1]?.toUpperCase()]; if (!t) return []; const uguali = []; const inizio = []; const dentro = []; for (const c of l) { if (pr && c[1] !== pr) continue; const n = piano(c[0]); if (n === t) uguali.push(c); else if (n.startsWith(t)) inizio.push(c); else if (n.includes(` ${t}`)) dentro.push(c); } return [...uguali, ...inizio, ...dentro].slice(0, quanti); }
const nomePr = (c) => `${c[0]} (${c[1]})`;
const trova = (id) => { const l = cercaComuni($(id).value, COMUNI, 1); return l[0] || null; };
const voceComune = (c, id) => { const propria = leggiPerc(id); if (propria !== null) return { esente: 0, al: propria, scritta: true }; return c && c[3] !== null ? { esente: c[2], al: c[3] } : null; };
const leggiPerc = (id) => { const s = $(id)?.value.trim(); if (!s) return null; const v = Number(s.replace(',', '.').replace('%', '')); return Number.isFinite(v) && v >= 0 && v <= 3 ? v : null; };
const val = (id) => { const v = Number(String($(id).value).replace(',', '.')); return Number.isFinite(v) && v > 0 ? v : 0; };

const opzioni = () => ({ contratto: $('sn-contratto').value, dipendenti: $('sn-dipendenti').value, settore: $('sn-settore').value, partTime: Math.min(100, val('sn-parttime') || 100), coniuge: $('sn-coniuge').value === 'si', figliSotto18: Math.floor(val('sn-figli18')), figli18_20: Math.floor(val('sn-figli20')), figli21_29: Math.floor(val('sn-figli29')), quotaFigli: Number($('sn-quota').value), ascendenti: Math.floor(val('sn-genitori')), fondoPct: Math.min(50, val('sn-fondo')), fondoAziendaPct: Math.min(50, val('sn-fondo2')), buono: Math.min(50, val('sn-buono')), buonoCarta: $('sn-carta').value === 'si', buoniGiorni: Math.min(366, val('sn-giorni') || 220), premio: Math.min(R.premioMax, val('sn-premio')), primaDel1996: $('sn-1996').value === 'si' });
const DIP = { oltre15: 'più di 15 dipendenti', fino15: 'da 6 a 15 dipendenti', fino5: 'fino a 5 dipendenti' };
export function ipotesi(o, luogo) {
  const f = [o.coniuge ? 'coniuge' : '', o.figliSotto18 + o.figli18_20 + o.figli21_29 ? `${o.figliSotto18 + o.figli18_20 + o.figli21_29} figli${o.quotaFigli === 50 ? ' al 50%' : ''}` : '', o.ascendenti ? `${o.ascendenti} ${o.ascendenti === 1 ? 'genitore convivente' : 'genitori conviventi'}` : ''].filter(Boolean);
  return [`${o.mensilita} mensilità`, luogo, `${o.settore === 'servizi' ? 'commercio e servizi' : 'industria'}, ${DIP[o.dipendenti]}`, f.length ? `a carico: ${f.join(', ').replace(/^1 figli/, '1 figlio').replace(', 1 figli', ', 1 figlio')}` : 'nessun familiare a carico', o.partTime < 100 ? `part-time al ${numero(o.partTime)}%` : 'tempo pieno', o.contratto === 'apprendistato' ? 'apprendistato' : '', 'lavoro per tutto l’anno', 'nessun altro reddito', o.primaDel1996 ? 'contributi prima del 1996' : ''].filter(Boolean);
}
const fonte = (k, extra = '') => `<a href="${esc(FONTI[k].link + extra)}" target="_blank" rel="noopener">${esc(FONTI[k].nome)}</a>, regole ${FONTI[k].anno}`;

export function voci(r, o, c) {
  const l = []; const v = (nome, x, f, nota = '') => { if (x) l.push({ nome, x, f, nota }); };
  if (o.partTime < 100) v(`RAL al ${numero(o.partTime)}%`, r.ral, '', ''); else v('RAL, lordo dell’anno', r.ral, '');
  v(`Contributi pensione, ${perc(r.aliquote.pensione)}`, -r.pensione, fonte(o.contratto === 'apprendistato' ? 'apprendisti' : 'ivs')); v(`Contributi cassa integrazione, ${perc(r.aliquote.altre)}`, -r.altre, fonte('integrazioni')); v(`Contributo in più dell’1% sopra ${euro(R.primaFascia)}`, -r.aggiuntiva, fonte('inps'));
  v('Fondo pensione, quota tua', -r.fondo, fonte('fondo'), r.dedotto < r.fondo ? `Dedotti dalle tasse ${cent(r.dedotto)}: il limite è ${euro(R.fondoMax)} l’anno, quota dell’azienda compresa.` : 'Tutta dedotta dalle tasse.');
  const det = [['lavoro dipendente', r.dLav], ['taglio del cuneo', r.dCuneo], ['coniuge', r.dCon], ['figli dai 21 ai 29 anni', r.dFig], ['genitori conviventi', r.dAsc]].filter(([, x]) => x).map(([n, x]) => `${n} ${cent(x)}`).join(', ');
  l.push({ nome: 'IRPEF', x: -r.irpef, f: [fonte('irpef'), r.dLav ? fonte('lavoro') : '', r.dCuneo ? fonte('cuneo') : '', r.dCon + r.dFig + r.dAsc ? fonte('famiglia') : ''].filter(Boolean).join('; '), nota: `Su ${cent(r.imponibile)} imponibili: imposta ${cent(r.lorda)}${det ? `, meno le detrazioni (${det})` : ''}.` });
  const reg = REGIONI[o.regione]; l.push({ nome: `Addizionale regionale, ${o.regione}`, x: -r.regionale, f: fonte('regionale', reg.cod) });
  l.push({ nome: `Addizionale comunale, ${c.nome}`, x: -r.comunale, f: c.scritta ? '' : fonte('comunale'), nota: c.scritta ? `Aliquota scritta da te: ${perc(o.comunale.al)}.` : !r.comunale && o.comunale.esente ? `Esente fino a ${cent(o.comunale.esente)} di imponibile.` : typeof o.comunale.al === 'number' ? `${perc(o.comunale.al)}${o.comunale.esente ? `, esente fino a ${euro(o.comunale.esente)}` : ''}.` : `Aliquota a scaglioni${o.comunale.esente ? `, esente fino a ${euro(o.comunale.esente)}` : ''}.` });
  v('Taglio del cuneo, somma in più', r.cuneo, fonte('cuneo')); v('Trattamento integrativo', r.integrativo, fonte('integrativo'));
  return l;
}
function striscia(r) {
  const tot = r.annuo + r.inps + r.fondo + r.irpef + r.regionale + r.comunale; const l = [['Netto', r.annuo, 'st-n'], ['Contributi', r.inps, 'st-c'], ['Fondo pensione', r.fondo, 'st-f'], ['IRPEF', r.irpef, 'st-i'], ['Addizionali', r.regionale + r.comunale, 'st-a']].filter(([, x]) => x > 0);
  // centesimi interi che fanno sempre 100
  const q = l.map(([, x]) => (100 * x) / tot); const c = q.map(Math.floor); let resto = 100 - c.reduce((a, b) => a + b, 0); for (const i of q.map((x, i) => i).sort((a, b) => (q[b] % 1) - (q[a] % 1))) if (resto-- > 0) c[i]++;
  return `<h2>Dove va ogni euro</h2><div class="striscia" role="img" aria-label="${l.map(([n], i) => `${n} ${c[i]} centesimi`).join(', ')}">${l.map(([, x, k]) => `<i class="${k}" style="flex-grow:${((1000 * x) / tot).toFixed(1)}"></i>`).join('')}</div><ul class="leg">${l.map(([n, , k], i) => `<li><i class="${k}"></i><span>${n}</span><b>${c[i]} cent</b></li>`).join('')}</ul>`;
}
export function busta(r, o, c) {
  return `<table class="busta"><caption>Come in busta paga, voce per voce</caption><thead><tr><th>Voce</th><th class="n">All’anno</th><th class="n">Al mese, su ${o.mensilita}</th></tr></thead><tbody>${voci(r, o, c).map((v) => { const segno = v.nome.startsWith('RAL') || !v.x ? '' : v.x > 0 ? '+' : '−'; return `<tr${v.nota || v.f ? ' class="con"' : ''}><td>${esc(v.nome)}</td><td class="n">${segno}${cent(Math.abs(v.x))}</td><td class="n">${segno}${cent(Math.abs(v.x) / o.mensilita)}</td></tr>${v.nota || v.f ? `<tr class="nota"><td colspan="3">${v.nota ? `${esc(v.nota)} ` : ''}${v.f}</td></tr>` : ''}`; }).join('')}</tbody><tfoot><tr><th>Netto</th><td class="n">${cent(r.annuo)}</td><td class="n"><span class="ev">${cent(r.mese)}</span></td></tr></tfoot></table>
  ${r.premio ? `<p class="inpiu"><b>In più, una volta l’anno:</b> premio di risultato di ${euro(r.premio)}, netto ${cent(r.premioNetto)}. Contributi ${cent(r.premioInps)}, imposta dell’1% ${cent(r.premioImposta)}. Vale nel settore privato, con un accordo aziendale o territoriale e fino a ${euro(R.premioRedditoMax)} di reddito l’anno prima. ${fonte('premio')}.</p>` : ''}
  ${r.buoni ? `<p class="inpiu"><b>In più:</b> buoni pasto per ${euro(r.buoni)} l’anno (${o.buoniGiorni} giorni)${r.buoniTassati ? `, di cui ${cent(r.buoniTassati)} tassati perché sopra ${o.buonoCarta ? R.buonoCarta : R.buonoElettronico} € al giorno` : ', senza tasse'}. ${fonte('buoni')}.</p>` : ''}`;
}
function errore(m) { $('sn-esito').innerHTML = `<div class="qp-no"><h2>${m[0]}</h2><p>${m[1]}</p></div>`; }

// il risultato intero, uguale nel browser e nella pagina già scritta (scripts/pagine-proprie.mjs)
export function esito(ral, cifra, verso, o, r, c, luogo) {
  const mensilita = o.mensilita; const ip = ipotesi(o, `residenza a ${c[0]}`);
  return `${verso === 'netto' ? `<p class="frase">${euro(ral)} lordi a ${esc(c[0])}: <mark class="ev">${euro(Math.round(r.mese))}</mark> <span>netti al mese.</span></p>` : `<p class="frase">Per ${euro(cifra)} netti al mese a ${esc(c[0])} servono <mark class="ev">${euro(ral)}</mark> <span>lordi l’anno.</span></p>`}
    <p class="spiega"><b>Regole ${ANNO}.</b> ${verso === 'netto' ? '' : `Con questa RAL il netto è ${cent(r.mese)} al mese. `}In un anno sono ${euro(Math.round(r.annuo))}, divisi in ${mensilita} mensilità uguali. ${mensilita > 12 ? `In busta, di solito, la ${mensilita === 13 ? 'tredicesima è' : 'tredicesima e la quattordicesima sono'} un po’ più ${mensilita === 13 ? 'bassa' : 'basse'} dei mesi normali: l’anno non cambia.` : ''}</p>
    <p class="ipotesi"><b>Ipotesi:</b> ${esc(ip.join('; '))}. Cambia qualcosa? Correggilo in “Più precisione”.</p>
    <div class="due sn"><div>${busta(r, o, luogo)}</div><div>${striscia(r)}<p class="small">Addizionali: contiamo quelle dell’anno intero, anche se in busta arrivano a rate e in parte l’anno dopo.</p><p class="small">Non contiamo: detrazioni per disabilità, per il genitore solo, per spese e mutui, bonus delle lavoratrici madri, agevolazioni per chi rientra dall’estero, trattenute sindacali o del contratto. È un conto indicativo, non sostituisce la busta paga.</p></div></div>`;
}
// il netto già calcolato, una riga per RAL: stesso conto della pagina
export function tabellaRal(o, dove, da = 20000, a = 100000, passo = 5000) {
  const righe = []; for (let ral = da; ral <= a; ral += passo) { const r = netto(ral, o); righe.push(`<tr><td><a href="/stipendio-netto/?ral=${ral}">${euro(ral)}</a></td><td class="n"><mark class="ev">${euro(Math.round(r.mese))}</mark></td><td class="n">${euro(Math.round(netto(ral, { ...o, mensilita: 14 }).mese))}</td><td class="n">${euro(Math.round(r.annuo))}</td><td class="n">${Math.round((100 * r.annuo) / ral)}%</td></tr>`); }
  return `<div class="scorre"><table class="ral-netto"><caption>Netto per RAL, da ${da / 1000}K a ${a / 1000}K, ${dove}</caption><thead><tr><th>RAL</th><th class="n">Al mese, 13 mensilità</th><th class="n">Al mese, 14 mensilità</th><th class="n">All’anno</th><th class="n">Quanto resta</th></tr></thead><tbody>${righe.join('')}</tbody></table></div>`;
}

function calcola(porta = false) {
  if (!COMUNI) return; const cifra = leggiCifra($('sn-cifra').value); const mensilita = Number($('sn-mensilita').value); const c = trova('sn-comune');
  if (!c) return errore(['Quale comune?', 'Scrivi il comune dove abiti: serve per le addizionali. Se ti trasferisci, conta quello dove risiedi il 1° gennaio.']);
  const com = voceComune(c, 'sn-aliquota'); $('sn-aliquota-riga').hidden = false; const regione = regioneDi(c[1]);
  if (!com) { $('sn-più').open = true; $('sn-aliquota').focus({ preventScroll: true }); return errore([`Per ${esc(nomePr(c))} l’aliquota va scritta a mano`, `Nell’elenco ufficiale le regole di questo comune non si leggono con certezza. Cerca l’aliquota ${ANNO} nel <a href="${esc(FONTI.comunale.link)}" target="_blank" rel="noopener">sito del Dipartimento delle Finanze</a> e scrivila in “Più precisione”.`]); }
  $('sn-comune').value = nomePr(c); const o = { ...opzioni(), mensilita, regione, comunale: com }; const luogo = { nome: c[0], scritta: com.scritta };
  const max = verso === 'netto' ? 1000000 : 40000; const min = verso === 'netto' ? 1000 : 100; if (cifra === null || cifra < min || cifra > max) return errore(verso === 'netto' ? ['Scrivi la RAL', 'La cifra lorda di un anno, per esempio 32.000.'] : ['Scrivi il netto al mese', 'Quanto vuoi ricevere ogni mese, per esempio 1.800.']);
  const ral = verso === 'netto' ? cifra : lordoDaNetto(cifra, o); if (!ral) return errore(['Con questi dati il conto non torna', 'Controlla la cifra: è fuori da quello che possiamo calcolare.']);
  const r = netto(ral, o); $('sn-esito').innerHTML = esito(ral, cifra, verso, o, r, c, luogo);
  confronta(o, r, ral, c); $('sn-confronto').hidden = false; if (porta && window.matchMedia('(max-width: 820px)').matches) $('sn-esito').scrollIntoView({ block: 'start' });
}
function confronta(o = null, r = null, ral = null, c = null) {
  if (o) Object.assign(confronta, { o, r, ral, c }); else ({ o, r, ral, c } = confronta); if (!o) return; const out = $('sn-due'); const cifra = leggiCifra($('sn-cifra2').value); const c2 = trova('sn-comune2'); const com = c2 && c2[3] !== null ? { esente: c2[2], al: c2[3] } : null;
  if (cifra === null || cifra < 1000 || cifra > 1000000 || !c2) { out.innerHTML = '<p>Scrivi la RAL e il comune della seconda offerta.</p>'; return; } if (!com) { out.innerHTML = `<p>Per ${esc(nomePr(c2))} l’aliquota comunale non si legge con certezza nell’elenco ufficiale: scegli un comune vicino.</p>`; return; }
  $('sn-comune2').value = nomePr(c2); const m2 = Number($('sn-mensilita2').value); const r2 = netto(cifra, { ...o, mensilita: m2, regione: regioneDi(c2[1]), comunale: com }); const d = Math.round(r.annuo - r2.annuo);
  const riga = (n, a, b, f = euro) => `<tr><td>${n}</td><td class="n">${f(a)}</td><td class="n">${f(b)}</td></tr>`; const x = (v) => euro(Math.round(v));
  out.innerHTML = `<p class="frase piccola">${d === 0 ? 'Le due offerte danno lo stesso netto.' : `La ${d > 0 ? 'prima' : 'seconda'} dà <mark class="ev">${euro(Math.abs(d))}</mark> <span>netti in più all’anno.</span>`}</p><table class="conf"><thead><tr><th></th><th class="n">Offerta 1<small>${esc(c[0])}</small></th><th class="n">Offerta 2<small>${esc(c2[0])}</small></th></tr></thead><tbody>${riga('RAL', ral, cifra)}${riga('Netto all’anno', r.annuo, r2.annuo, x)}<tr><td>Netto al mese</td><td class="n">${x(r.mese)}<small>su ${o.mensilita}</small></td><td class="n">${x(r2.mese)}<small>su ${m2}</small></td></tr>${riga('Tasse e contributi', r.ral - r.annuo - r.fondo, r2.ral - r2.annuo - r2.fondo, x)}</tbody></table><p class="small">Tutte le altre ipotesi sono uguali per le due offerte. Il costo della vita non è nel conto.</p>`;
}

export function initStipendioNetto() {
  if (!$('vista-stipendio-netto')) return;
  const apri = async () => {
    if (pronto) return; pronto = true;
    try { COMUNI = (await (await fetch('data/netto/comuni.json')).json()).comuni; } catch { pronto = false; errore(['L’elenco dei comuni non si è caricato', 'Controlla la connessione e ricarica la pagina.']); return; }
    calcola();
  };
  const suggerisci = (id, lista) => { let t; $(id).addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { if (COMUNI) $(lista).innerHTML = cercaComuni($(id).value, COMUNI, 20).map((c) => `<option value="${esc(nomePr(c))}"></option>`).join(''); }, 60); }); $(id).addEventListener('focus', () => $(id).select()); };
  suggerisci('sn-comune', 'sn-comuni'); suggerisci('sn-comune2', 'sn-comuni2');
  $('form-netto').addEventListener('submit', (e) => { e.preventDefault(); document.activeElement?.blur?.(); calcola(true); });
  $('form-netto').addEventListener('change', (e) => { if (e.target.name !== 'sn-verso') { if (e.target.id === 'sn-comune') $('sn-aliquota').value = ''; calcola(); } });
  for (const b of document.querySelectorAll('[data-verso]')) b.addEventListener('click', () => { if (verso === b.dataset.verso) return; const prima = leggiCifra($('sn-cifra').value); const o = confronta.o; const fatto = o && prima ? (verso === 'netto' ? netto(prima, o).mese : lordoDaNetto(prima, o)) : null; verso = b.dataset.verso; for (const x of document.querySelectorAll('[data-verso]')) x.setAttribute('aria-pressed', String(x === b)); $('sn-cifra-et').textContent = verso === 'netto' ? 'RAL, lordo dell’anno' : 'Netto al mese'; if (fatto) $('sn-cifra').value = numero(Math.round(fatto)); calcola(); });
  $('form-netto2').addEventListener('submit', (e) => { e.preventDefault(); document.activeElement?.blur?.(); confronta(); }); $('form-netto2').addEventListener('change', () => confronta());
  if (Number.isInteger(DA_LINK) && DA_LINK >= 5000 && DA_LINK <= 500000) $('sn-cifra').value = numero(DA_LINK);
  document.addEventListener('vista', (e) => { if (e.detail === 'stipendio-netto') apri(); }); if (location.hash === '#stipendio-netto' || $('vista-stipendio-netto').dataset.pagina) apri();
}
