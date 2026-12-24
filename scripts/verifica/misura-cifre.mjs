// Misura delle cifre alla cieca (richiesta di Christian del 21/12, obiettivo sotto il 2%).
// Confronta la cifra pubblicata con l'etichetta scritta a mano leggendo la pagina originale, senza guardare il
// pubblicato (test/dati/cifre-riferimento.json). Errore = una qualsiasi di queste:
//   cifra   — minimo o massimo diversi di oltre l'1% da tutte le cifre accettabili della pagina;
//   estremo — la pagina dà un minimo o un massimo e la scheda mostra una cifra esatta, o il contrario (dal 22/12);
//   periodo — anno, mese o ora sbagliato;
//   netto_come_lordo — pubblicato lordo ma la pagina dice netto;
//   da_non_pubblicare — la pagina non ha una paga fissa pubblicabile (solo OTE, solo provvigioni, solo netto...).
//   etichetta — lordo/netto sbagliato (dal 21/12 pomeriggio conta come errore).
// --pubblicato oggi: misura sul data/jobs.json di oggi invece che sul giorno del campione (la misura "dopo").
// Tasso grezzo e pesato sugli strati (campo/testo × periodo), come per settori e luoghi.
// Uso: node scripts/verifica/misura-cifre.mjs [--rif test/dati/cifre-riferimento.json] [--parte sviluppo|prova|tutto] [--errori] [--salva]
// Limite del lancio: 2%, sul conteggio semplice e su quello pesato (Christian, 24/12, 13:42).
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const LIMITE = 0.02;

const vicino = (x, y) => x != null && y != null && Math.abs(x - y) / Math.max(x, y) <= 0.01;
// errori (contano tutti nel tasso): cifra, periodo, da_non_pubblicare, e l'etichetta lordo/netto sbagliata:
//   netto_come_lordo, lordo_non_detto (pubblicato "lordo" ma la pagina non dice RAL, lordo o gross),
//   lordo_non_mostrato (la pagina dice lordo, la scheda "lordo o netto non indicato").
export function confronta(pub, e) {
  if (!e.pubblicabile) return { errori: ['da_non_pubblicare'], secondari: [] };
  const r = pub.ral || {};
  const [pd, pa] = [r.da ?? r.a, r.a ?? r.da];
  const periodo = r.periodo || 'anno';
  const stessaCifra = (c) => vicino(pd, c.da ?? c.a) && vicino(pa, c.a ?? c.da);
  const errori = [];
  if (!e.cifre.some((c) => c.periodo === periodo && stessaCifra(c))) {
    if (e.cifre.some((c) => stessaCifra(c))) errori.push('periodo');
    else if (e.cifre.some((c) => c.periodo === periodo)) errori.push('cifra');
    else errori.push('cifra', 'periodo');
  }
  // minimo o massimo mostrato come cifra esatta, o il contrario: errore (decisione di Christian del 22/12, 09:06)
  if (!errori.length) {
    const forma = (x) => (x.da == null ? 'massimo' : x.a == null ? 'minimo' : 'esatta o fascia');
    if (!e.cifre.some((c) => c.periodo === periodo && stessaCifra(c) && forma(c) === forma(r))) errori.push('estremo');
  }
  // etichetta lordo/netto: conta come errore (decisione di Christian del 21/12, ore 16)
  // il tipo può dipendere dalla cifra: una cifra accettabile può avere il suo (es. annua senza "lordo", mensile "lorda")
  const tipo = e.cifre.find((c) => c.tipo && c.periodo === periodo && stessaCifra(c))?.tipo || e.tipo;
  if (r.tipo === 'lordo' && tipo === 'netto') errori.push('netto_come_lordo');
  if (r.tipo === 'lordo' && tipo === 'non detto') errori.push('lordo_non_detto');
  if (r.tipo !== 'lordo' && tipo === 'lordo') errori.push('lordo_non_mostrato');
  return { errori, secondari: [] };
}

if (process.argv[1]?.endsWith('misura-cifre.mjs')) {
  const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
  const rifFile = arg('--rif') || 'test/dati/cifre-riferimento.json';
  const parte = arg('--parte') || 'tutto';
  const rif = JSON.parse(readFileSync(rifFile, 'utf8'));
  const camp = JSON.parse(readFileSync(rif.campione, 'utf8'));
  // il pubblicato del giorno del campione (dal commit indicato nel riferimento), non quello di oggi
  const oggi = arg('--pubblicato') === 'oggi';
  const jobs = JSON.parse(rif.commit && !oggi ? execFileSync('git', ['show', `${rif.commit}:data/jobs.json`], { encoding: 'utf8', maxBuffer: 1 << 30 }) : readFileSync('data/jobs.json', 'utf8'));
  const perId = new Map(jobs.annunci.map((a) => [a.id, a]));
  const campN = new Map(camp.campione.map((a) => [a.n, a]));
  const righe = [];
  for (const e of rif.etichette) {
    if (e.escluso) continue; // pagina non disponibile o chiusa: fuori dalla misura, si dice quante sono
    if (parte === 'sviluppo' && e.n % 2 === 0) continue;
    if (parte === 'prova' && e.n % 2 === 1) continue;
    const c = campN.get(e.n);
    const pub = perId.get(c.id);
    if (!pub) continue;
    righe.push({ n: e.n, strato: c.strato, ...confronta(pub, e), pub: pub.ral, e });
  }
  const pesi = camp.pesi;
  const perStrato = {};
  for (const r of righe) { const s = (perStrato[r.strato] ||= { annunci: 0, errori: 0 }); s.annunci++; if (r.errori.length) s.errori++; }
  const totPeso = Object.keys(perStrato).reduce((t, s) => t + pesi[s], 0);
  const pesato = Object.entries(perStrato).reduce((t, [s, v]) => t + (pesi[s] / totPeso) * (v.errori / v.annunci), 0);
  const errati = righe.filter((r) => r.errori.length);
  const perTipo = {};
  for (const r of errati) for (const t of r.errori) perTipo[t] = (perTipo[t] || 0) + 1;
  const esclusi = rif.etichette.filter((e) => e.escluso).length;
  const secondari = righe.filter((r) => r.secondari.length).length;
  const ris = { data: oggi ? jobs.aggiornato : rif.creato, campione: rif.creato, parte, annunci: righe.length, esclusi, errori: errati.length, grezzo: +(errati.length / righe.length).toFixed(4), pesato: +pesato.toFixed(4), passa: errati.length / righe.length <= LIMITE && pesato <= LIMITE, perTipo, perStrato,
    lordoNonDetto: secondari };
  console.log(JSON.stringify(ris));
  if (process.argv.includes('--errori') && (parte !== 'prova' || rif.unaVolta)) for (const r of errati) console.log(r.n, r.strato, r.errori.join('+'), JSON.stringify(r.pub), '→ pagina:', JSON.stringify({ cifre: r.e.cifre, tipo: r.e.tipo, nota: r.e.nota }));
  if (process.argv.includes('--salva')) writeFileSync(`data/verifica/misura-cifre-${rif.creato}-${parte}${oggi ? `-pubblicato-${jobs.aggiornato}` : ''}.json`, JSON.stringify({ ...ris, errati: parte === 'prova' ? undefined : errati.map((r) => ({ n: r.n, errori: r.errori })) }, null, 1) + '\n');
}
