// Casi chiesti da Christian il 21/12/2026 per le grandi aziende (Ferrari, Banco BPM, Leonardo, TIM, JYSK, BIP) e
// quelli trovati leggendo le pagine vere (Enel, Bauli, Avio, S2E, Schnell, Sintesia, Croce Rossa). I testi sono frasi brevi ricostruite.
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizza } from '../src/normalizza.js';
import { periodoAmbiguo } from '../src/coerenza.js';
import { retribuzione, retribuzioneIntervieweb, paginaIntervieweb, vociAvature, daPaginaAnnuncio, urlItaliano, inrecruiting } from '../scripts/fonti.mjs';
import { delGruppoEscluso, impronta } from '../src/gruppo-escluso.js';
import { trovaContratto, trovaModalita, tempoParziale } from '../src/extract.js';
import { scaduto } from '../src/scadenze.js';
import { trovaLuogo, scegliLuogo } from '../src/geo.js';
import { codifica, decodifica } from '../src/formato.js';
import { cifraGrande, scheda } from '../src/cerca.js';

const leggi = (testo, x = {}) => normalizza({ fonte: 'diretto', idEsterno: '1', titolo: 'Impiegato', azienda: 'Azienda', url: 'https://azienda.it/job/impiegato/1', luogo: 'Milano', testo, ...x });

test('Ferrari: il pacchetto totale con la parte variabile esce come "variabile compreso", non come RAL', () => {
  for (const t of [
    'Compensation Package: The total compensation package, including gross annual salary, company and/or individual variable components, will be in a range between € 56.000 and € 60.000 with 13 monthly payments.',
    'Il pacchetto retributivo complessivo, comprensivo di retribuzione annua lorda e componenti variabili aziendali e individuali, sarà compreso tra 53.000 € e 56.000 € su 13 mensilità.',
  ]) { assert.equal(leggi(t).annuncio.compreso, true, t); assert.equal(leggi(t).annuncio.sospeso, undefined, t); }
  // la RAL dichiarata a parte si pubblica, con l'etichetta del variabile
  const ok = leggi('Pacchetto retributivo: RAL 35.000 € - 45.000 € lordi annui, più bonus variabile annuale.').annuncio;
  assert.equal(ok.sospeso, undefined);
  assert.equal(ok.ral.da, 35000);
});

test('Banco BPM: 32.233 € "al mese" si sospende, a meno che la pagina dica che è la RAL', () => {
  assert.match(leggi('Retribuzione: 32.233 € al mese. CCNL Credito.').annuncio.sospeso, /al mese/);
  assert.match(leggi('Ottimo ambiente.', { retribuzione: retribuzioneIntervieweb('32.233,00 EUR al mese') }).annuncio.sospeso, /al mese/);
  const a = leggi('Retribuzione annua lorda (RAL): €32.233; apprendistato.').annuncio;
  assert.equal(a.sospeso, undefined);
  assert.deepEqual([a.ral.da, a.ral.periodo, a.ral.tipo], [32233, 'anno', 'lordo']);
  // S2E: campo "38.000-45.000 EUR al mese", testo "RAL indicativa 38.000 – 45.000 €" → annua, dichiarata
  const s = leggi('Contratto a tempo indeterminato. RAL indicativa: 38.000 – 45.000 €', { retribuzione: retribuzioneIntervieweb('Intervallo 38.000,00-45.000,00 EUR al mese') }).annuncio;
  assert.equal(s.sospeso, undefined);
  assert.deepEqual([s.ral.da, s.ral.a, s.ral.periodo], [38000, 45000, 'anno']);
  // "erogata su quattordici mensilità" non è "al mese"
  assert.equal(leggi('La retribuzione annua lorda, erogata su quattordici mensilità, è compresa tra € 17.634,71 ed € 22.724,57.').annuncio.sospeso, undefined);
  assert.equal(periodoAmbiguo('RAL 30.000 €', { da: 30000, a: 30000, periodo: 'anno' }), null);
  // campo arrotondato (32.300) e testo preciso (32.233): vale il testo
  assert.equal(leggi('Retribuzione annua lorda (RAL): €32.233;', { retribuzione: retribuzioneIntervieweb("32.300,00 EUR all'anno") }).annuncio.ral.da, 32233);
});

test('Leonardo: campo stipendio a 0 con la fascia vera nel testo', () => {
  assert.equal(retribuzione(0, 0, 'anno', 'EUR'), null);
  assert.equal(retribuzione(0, 30000, 'anno', 'EUR'), null);
  const jp = (min, max) => `<script type="application/ld+json">${JSON.stringify({ '@type': 'JobPosting', title: 'Systems Engineer', description: 'Retribuzione annua lorda compresa tra 38.000 € e 48.000 €.', jobLocation: { address: { addressLocality: 'Roma', addressCountry: 'IT' } }, baseSalary: { currency: 'EUR', value: { minValue: min, maxValue: max, unitText: 'YEAR' } } })}</script>`;
  const g = daPaginaAnnuncio(jp(0, 0), 'https://azienda.it/job/systems-engineer/2', { nome: 'Azienda', fonte: 'diretto' });
  assert.equal(g.retribuzione, null);
  const a = normalizza(g).annuncio;
  assert.deepEqual([a.ral.da, a.ral.a, a.ral.periodo, a.sospeso], [38000, 48000, 'anno', undefined]);
});

test('TIM e JYSK: cifre legate alle ore part-time', () => {
  const tim = leggi('Contratto: part-time, tempo determinato. Turni: 24 ore/settimana, 6 giorni su 7. Retribuzione: Da €13 700 a €25 200 lordi/anno, con incentivi legati alle vendite.').annuncio;
  assert.equal(tim.partTime, true);
  assert.deepEqual([tim.ral.da, tim.ral.a], [13700, 25200]);
  assert.ok(!tim.ral.tempoPieno);
  const t = 'Inquadramento e RAL IV livello del CCNL Commercio e Servizi pari 25.047,40 euro lordi annui (da riproporzionare in caso di part-time)';
  const jysk = leggi(t, { titolo: 'Sales Assistant 24h - Appiano Gentile', tempoParziale: true }).annuncio;
  assert.equal(jysk.partTime, true);
  assert.equal(jysk.ral.tempoPieno, true); // in scheda: "riferita al tempo pieno (il posto è part-time)"
  assert.equal(leggi(t, { titolo: 'Sales Assistant 40h - Olbia', tempoParziale: true }).annuncio.partTime, false);
  assert.equal(leggi(t, { titolo: 'Vice Store Manager - Bolzano', tempoParziale: false }).annuncio.partTime, false);
  // una cifra già ridotta alle ore non diventa "riferita al tempo pieno"
  assert.ok(!leggi('Part time 24 ore settimanali, RAL 14.500 € già proporzionata alle ore').annuncio.ral.tempoPieno);
});

test('JYSK: stipendio nel campo della pagina e orario dai dati della fonte', () => {
  const az = { nome: 'JYSK', fonte: 'diretto', orarioDaDati: true, salarioRe: 'Salary\\s*:\\s*EUR\\s*(?<da>[\\d.,]+)(?:\\s*-\\s*EUR\\s*(?<a>[\\d.,]+))?\\s*-\\s*(?<periodo>yearly|monthly|hourly)' };
  const h = `<script type="application/ld+json">${JSON.stringify({ '@type': 'JobPosting', title: 'HR Business Partner', description: 'Lavoro in ufficio.', employmentType: 'FULL_TIME', jobLocation: { address: { addressLocality: 'Milano', addressCountry: 'Italy' } } })}</script><div>Salary : EUR 50.000 - EUR 55.000 - yearly</div>`;
  const g = daPaginaAnnuncio(h, 'https://lavoro.jysk.it/offerte-di-lavoro/x', az);
  assert.deepEqual([g.retribuzione.da, g.retribuzione.a, g.retribuzione.periodo, g.tempoParziale], [50000, 55000, 'anno', false]);
});

const pagina = ({ titolo = 'Tecnico', voci = {}, corpo = '', jp = null }) => `${jp ? `<script type="application/ld+json">${JSON.stringify({ '@type': 'JobPosting', ...jp })}</script>` : ''}
<h2 id="description__vacancy-title">${titolo}</h2><div id="description__subtitle">${Object.entries(voci).map(([k, v]) => `<span class="subtitle__informations" title="${k}"> <i class="mi"></i> <span class="sr-only">${k}</span> ${v} </span>`).join(' ')}</div>
<div id="description__info"><div id="description__body"><h3>Posizione</h3><div>${corpo}</div></div></div><div id="description__apply-button">Candidati</div><div id="vacancy__form">Nome Cognome</div>`;

test('Intervieweb: annunci senza dati strutturati, campo Retribuzione, testo completo, modalità dal campo', () => {
  const g = paginaIntervieweb(pagina({ titolo: 'Project Planner', voci: { Azienda: 'Azienda Spa', Sede: 'Colleferro, Italia', 'Tipo di sede di lavoro': 'Ibrido', Retribuzione: "Intervallo 36.000,00-42.000,00 EUR all'anno" }, corpo: 'Pianificazione dei progetti.' }));
  assert.equal(g.titolo, 'Project Planner');
  assert.equal(g.luogo, 'Colleferro, Italia');
  assert.equal(g.modalitaCampo, 'Ibrido');
  assert.deepEqual([g.retribuzione.da, g.retribuzione.a, g.retribuzione.periodo], [36000, 42000, 'anno']);
  assert.ok(!/Nome Cognome/.test(g.testo));
  // con i dati strutturati il testo è comunque quello completo della pagina (la RAL sta in "Altre informazioni")
  const j = paginaIntervieweb(pagina({ corpo: 'Descrizione. Altre informazioni RAL compresa tra 30.000 € e 39.000 €', jp: { title: 'Progettista', description: 'Descrizione.', jobLocation: { address: { addressLocality: 'Pesaro', addressRegion: 'PU', addressCountry: 'IT' } } } }));
  assert.match(j.testo, /39\.000/);
  assert.equal(j.titolo, 'Progettista');
  assert.equal(paginaIntervieweb('<html><h1>Accedi</h1></html>'), null);
  assert.deepEqual(retribuzioneIntervieweb('800,00-1.000,00 EUR al mese'), { da: 800, a: 1000, periodo: 'mese', valuta: 'EUR', origine: 'campo pagina' });
  assert.equal(retribuzioneIntervieweb('Fino a 40.000,00 EUR all\'anno'), null);
  assert.equal(retribuzioneIntervieweb('30.000 CHF all\'anno'), null);
  assert.equal(trovaModalita('smart working e flessibilità. Sede di lavoro: Milano, onsite', { campo: 'In sede' }), 'In sede');
});

test('Enel: elenco "JobOpenings" con titolo, indirizzo e luogo', () => {
  const h = '<div class="article article--result"><h3><a href="https://jobs.enel.com/it_IT/careers/JobDetail/1?team=ICT"> Cyber Analyst </a></h3><span class="article__header__text__subtitle--location"> Lazio, Italy </span></div><div class="article article--result"><a href="https://jobs.enel.com/it_IT/careers/JobDetail/2"> Beca </a><span class="article__header__text__subtitle--location">Canary Islands, Spain</span></div>';
  assert.deepEqual(vociAvature(h), [{ titolo: 'Cyber Analyst', url: 'https://jobs.enel.com/it_IT/careers/JobDetail/1', luogo: 'Lazio, Italy' }, { titolo: 'Beca', url: 'https://jobs.enel.com/it_IT/careers/JobDetail/2', luogo: 'Canary Islands, Spain' }]);
  // più sedi nel testo che comprendono quella del campo: vale il campo, anche oltre i primi 60 caratteri
  assert.equal(scegliLuogo({ luogo: 'Firenze, Toscana, Italy', testo: 'Sede: Torino, Milano, Brescia, Mestre, Udine, Verona, Bologna, Firenze, Bari, Palermo\nAltro' }).comune, 'Firenze');
});

test('gruppo escluso per conflitto di interessi: coperto anche su Intervieweb, senza scriverne il nome', async () => {
  const nomi = ['ZW5hdg==', 'dGVjaG5vIHNreQ==', 'dGVjaG5vc2t5', 'aWRzIGFpcm5hdg==', 'ZC1mbGlnaHQ='].map((b) => Buffer.from(b, 'base64').toString());
  for (const n of nomi) {
    const slug = n.replace(/\W+/g, '');
    assert.ok(delGruppoEscluso(n) && delGruppoEscluso(n.toUpperCase() + ' S.p.A.'), 'nome');
    assert.ok(delGruppoEscluso(`https://${slug}.intervieweb.it/it/career`) && delGruppoEscluso(`https://zinrec.intervieweb.it/${slug}/jobs/tecnico-1/it/`), 'indirizzo');
    // annuncio ospitato sul loro indirizzo ma con un altro nome in scheda, e nome citato in fondo a un testo lungo
    assert.equal(leggi('RAL 40.000 €', { azienda: 'Altro', url: `https://${slug}.intervieweb.it/jobs/tecnico-1/it/` }).scarto, 'azienda esclusa');
    assert.equal(leggi(`RAL 40.000 €. ${'Testo dell\'annuncio. '.repeat(200)} Società del gruppo ${n}.`).scarto, 'azienda esclusa');
    assert.equal(leggi('RAL 40.000 €', { datore: n }).scarto, 'azienda esclusa');
    // il lettore non apre nemmeno l'elenco (nessuna richiesta di rete)
    assert.deepEqual(await inrecruiting({ nome: 'X', slug }), []);
    assert.deepEqual(await inrecruiting({ nome: 'X', elenco: `https://${slug}.intervieweb.it/it/career` }), []);
  }
  for (const n of ['Enel', 'Eni', 'Navigazione', 'Technogym', 'Sky Italia', 'Flight attendant', 'Air Dolomiti', 'Avio']) assert.ok(!delGruppoEscluso(n), n);
  assert.equal(impronta('abc'), impronta('abc'));
});

test('correzioni trovate leggendo le pagine del 21/12', () => {
  // scadenze: "entro 3 settimane" non è il 3 settembre
  assert.equal(scaduto({ titolo: 'Consulente', testo: 'Ti contatteremo entro 3 settimane.', oggi: '2026-12-21', pubblicato: '2026-06-10' }), null);
  assert.ok(scaduto({ titolo: 'Consulente', testo: 'Candidature entro il 3 settembre.', oggi: '2026-12-21', pubblicato: '2026-08-10' }));
  // contratto: esperienza in stage, freelance rifiutati, partita IVA dell'azienda in fondo alla pagina
  assert.equal(trovaContratto('Breve esperienza in Stage in contesti similari.'), null);
  assert.equal(trovaContratto('Contratto a tempo indeterminato. Non consideriamo proposte di collaborazione con freelance.'), 'Indeterminato');
  assert.equal(trovaContratto('Contratto a tempo determinato. P.IVA 02895590962'), 'Determinato');
  assert.equal(trovaContratto('Collaborazione in partita IVA'), 'Partita IVA');
  assert.equal(trovaContratto('Offriamo uno stage di 6 mesi'), 'Stage');
  // turni da 8 ore al giorno: non è un part-time
  assert.equal(tempoParziale('Operatore', 'Turni a rotazione da 8 ore, 5 giorni a settimana'), false);
  assert.equal(tempoParziale('Operatore', 'Contratto da 24 ore'), true);
  assert.equal(trovaModalita('Lavoro da remoto. Non consideriamo proposte 100% remote.'), 'Ibrido');
  // luoghi
  assert.equal(trovaLuogo('S. Giuliano Milanese, Italy').comune, 'San Giuliano Milanese');
  assert.equal(scegliLuogo({ luogo: 'Verona, VR, IT', testo: "La sede di lavoro è Castel d’Azzano (Verona) , ma farai parte di una realtà internazionale" }).comune, "Castel d'Azzano");
  assert.ok(urlItaliano('https://jobs.ferrari.com/job/Maranello-Cost-Engineering-Analyst/1374092355/'));
  assert.ok(!urlItaliano('https://jobs.ferrari.com/job/New-York-Client-Advisor/1379103855/'));
  // fascia "da un valore minimo di euro … ad un valore massimo di euro …" (Avio)
  const a = leggi('Fascia retributiva compresa tra un valore minimo di euro 40.000 ad un valore massimo di euro 45.000 lordi.').annuncio;
  assert.deepEqual([a.ral.da, a.ral.a], [40000, 45000]);
  // apprendista: la cifra a regime non è la paga di partenza (Croce Rossa)
  assert.match(leggi('Apprendistato 36 mesi. RAL euro lordi 22.523,93 come da CCNL: dal 1° al 12° mese: 80% della posizione economica').annuncio.sospeso, /regime/);
  // rimborso spese mensile nel campo: è uno stage anche senza la parola nel titolo (S2E)
  assert.equal(leggi('Inserimento in Stage. Rimborso spese mensile: 600 – 1000 €', { titolo: 'Neodiplomati IT', retribuzione: retribuzioneIntervieweb('Intervallo 600,00-1.000,00 EUR al mese') }).annuncio.stage, true);
});

test('Apleona Italy: titolo e posto dalla prima riga del testo, non dal modello in tedesco', () => {
  const h = (titolo, citta, testo) => `<script type="application/ld+json">${JSON.stringify({ '@type': 'JobPosting', title: titolo, description: testo, jobLocation: { address: { addressLocality: citta, addressCountry: 'IT' } } })}</script>`;
  const az = { nome: 'Apleona Italy', fonte: 'diretto', titoloPrimaRiga: true };
  const a = normalizza(daPaginaAnnuncio(h('Technische/r Leiter/in', 'Mailand', '<p>Caposquadra elettricista - Isola della Scala</p><p>RAL da 30.000 € a 35.000 €.</p>'), 'https://azienda.it/job/1/a', az)).annuncio;
  assert.equal(a.titolo, 'Caposquadra elettricista - Isola della Scala');
  assert.equal(a.citta, 'Isola della Scala');
  const b = normalizza(daPaginaAnnuncio(h('Electrician', 'Mailand', '<p>Manutentore Frigorista Itinerante</p><p>RAL 40K-45K.</p>'), 'https://azienda.it/job/1/b', az)).annuncio;
  assert.equal(b.citta, 'Milano');
});

// ---- Casi del gruppo 3 (Christian, 21/12 ore 22:21)
test('"da X €" è un minimo: in scheda si legge "da", mai come cifra fissa', () => {
  const casi = [
    ['Gross Annual Salary starting from: 45.000€ Please note', 45000], ['Retribuzione Annua Lorda (RAL) a partire da: €44.000', 44000],
    ['RAL a partire da - 32.000 €', 32000], ['The annual base salary for this role is at least EUR 87.000.', 87000],
    ['Gross annual base salary from € 35.117,32 - Variable compensation', 35117.32], ['RAL (Retribuzione Annua Lorda) di partenza: € 29.685', 29685],
    ['Retribuzione annua lorda (RAL) minima di ingresso: 23.700 euro lordi annui', 23700], ['RAL da 38.000 €', 38000], ['RAL 40K+ in base all\'esperienza', 40000],
    ['Remuneration will start from €32.000 gross, depending on the experience', 32000],
  ];
  for (const [t, da] of casi) {
    const a = leggi(t).annuncio;
    assert.deepEqual([a.ral.da, a.ral.a], [da, null], t);
    assert.match(cifraGrande(a).testo, /^da /, t);
  }
  // la cifra viene dal campo della pagina, il testo dice che è un minimo
  assert.equal(leggi('RAL a partire da: 39.000€', { retribuzione: { da: 39000, a: 39000, periodo: 'anno', valuta: 'EUR' } }).annuncio.ral.a, null);
  // non sono minimi: cifra fissa, fascia, cifra con bonus
  for (const [t, da, a_] of [['RAL 35.000 €', 35000, 35000], ['RAL da 35.000 € a 40.000 €', 35000, 40000], ['RAL: 35.000 € + bonus annuale', 35000, 35000]]) {
    const a = leggi(t).annuncio;
    assert.deepEqual([a.ral.da, a.ral.a], [da, a_], t);
    assert.ok(!/^da /.test(cifraGrande(a).testo), t);
  }
});

test('Bracco: minimo del contratto collettivo, indicato come tale', () => {
  for (const [t, da] of [
    ['The guaranteed minimum base annual gross salary established by the CCNL for the applicable level is € 41.575,24. The overall compensation will be determined based on the experience.', 41575.24],
    ['La retribuzione annua lorda base minima garantita prevista dal CCNL per il livello indicato è pari a € 26.946,00.', 26946],
    ['RAL a partire da € 31.879,38 (minimo previsto da CCNL per il livello B1), in funzione di seniority', 31879.38],
    ['Indicazione economica minima (base): a partire da €35.650 RAL (minimo contrattuale per Terza Area Professionale).', 35650],
  ]) {
    const a = leggi(t).annuncio;
    assert.equal(a.ral.da, da, t);
    assert.equal(a.ral.a, null, t);
    assert.equal(a.ral.minimoCcnl, true, t);
    assert.match(cifraGrande(a).sotto, /minimo del contratto collettivo/, t);
    // resta anche nel formato compatto del sito
    assert.equal(decodifica(codifica([{ ...a, stage: false }])).annunci[0].ral.minimoCcnl, true);
  }
  // un minimo dell'azienda, non del contratto
  assert.ok(!leggi('CCNL Industria Alimentare - Initial annual gross salary of minimum € 53.000').annuncio.ral.minimoCcnl);
  assert.ok(!leggi('RAL 30.000 €, CCNL Commercio, minimo 2 anni di esperienza').annuncio.ral.minimoCcnl);
});

test('SimCorp: annuncio Milano o Varsavia, vale solo la fascia per l\'Italia', () => {
  const luogo = 'Milan, Italy | Warsaw, Poland';
  const it = 'For Italy only:\nThe salary range for this position is between 34 880,00 and 52 320,00 EUR RAL in base compensation, under the CCNL Commercio framework.';
  for (const t of [it, `For Poland only:\nThe salary range for this position is between 28 000,00 and 41 000,00 EUR gross per year.\n${it}`, `${it}\nFor Poland only:\nThe salary range for this position is between 60 000,00 and 90 000,00 EUR gross RAL per year.`]) {
    const a = leggi(t, { luogo }).annuncio;
    assert.deepEqual([a.ral.da, a.ral.a, a.citta], [34880, 52320, 'Milano'], t);
  }
  // solo la fascia per la Polonia, o in zloty: niente cifra per l'Italia
  assert.equal(leggi('For Poland only:\nThe salary range for this position is between 28 000,00 and 41 000,00 EUR gross per year.', { luogo }).scarto, 'senza RAL');
  assert.equal(leggi('Salary range: 180 000 - 260 000 PLN gross per year', { luogo }).scarto, 'senza RAL');
});

test('categorie protette: si dice sulla scheda, solo quando l\'annuncio è riservato', () => {
  const t = 'RAL 30.000 €.';
  for (const titolo of ['PMO - Categorie Protette (L. 68/99)', 'OSS - Legge 68/99', 'Sales Assistant - Appartenente Categorie protette Art. 1 L. 68-99', 'Impiegato categoria protetta']) assert.equal(leggi(t, { titolo }).annuncio.protette, true, titolo);
  for (const x of ['Selezione riservata alle categorie protette (L. 68/99).', 'Requisito necessario: appartenenza alle categorie protette ai sensi della legge 68/99.', 'Stiamo ricercando un impiegato appartenente alle categorie protette (L. 68/99 Art. 1).']) assert.equal(leggi(`${t} ${x}`).annuncio.protette, true, x);
  for (const x of ['La ricerca è rivolta anche a candidati appartenenti alle categorie protette (L. 68/99).', 'Costituisce titolo preferenziale l\'appartenenza alle categorie protette.', 'We strongly encourage applications from candidates belonging to protected categories (L. 68/99).', 'Offerta di lavoro tutelata dalla L. 68/99 – Categorie protette.']) assert.equal(leggi(`${t} ${x}`).annuncio.protette, undefined, x);
  const a = leggi(t, { titolo: 'PMO - Categorie Protette (L. 68/99)' }).annuncio;
  const sito = decodifica(codifica([a])).annunci[0];
  assert.equal(sito.protette, true);
  assert.match(scheda(sito), /Categorie protette \(L\. 68\/99\)/);
});

test('difesa (22/12): OHB Italia scrive il luogo come parola sola, D-Orbit i link con apostrofi e "not a fully remote position"', async () => {
  const { daPaginaAnnuncio, luogoJsonLd } = await import('../scripts/fonti.mjs');
  const { trovaModalita } = await import('../src/extract.js');
  const { normalizza } = await import('../src/normalizza.js');
  assert.equal(luogoJsonLd({ jobLocation: { '@type': 'Place', address: 'Milano' } }), 'Milano');
  assert.equal(trovaModalita('Hybrid. The role requires a regular on-site presence and is not a fully remote position.'), 'Ibrido');
  assert.equal(trovaModalita('This is a fully remote position.'), 'Da remoto');
  const P = '(?:Milano?|Rom[ae]|Torino|Turin)';
  const az = { nome: 'OHB Italia', fonte: 'diretto', luogoRe: `(?:\\bin|preferably in|location:?) (${P}(?:(?:\\s*[,/]\\s*|\\s+(?:or|and|o|e)\\s+)+${P})*)` };
  const html = '<h1>System Engineer</h1><script type="application/ld+json">{"@type":"JobPosting","title":"System Engineer","datePosted":"2026-10-05","description":"<p>OHB Italia is seeking for its unit in Rome, Milan or Turin a System Engineer.</p><p>The salary range is therefore as follows: €30,000–€60,000</p>"}</script><p>OHB Italia is seeking for its unit in Rome, Milan or Turin a System Engineer.</p>';
  const g = daPaginaAnnuncio(html, 'https://www.ohb-italia.it/jobs/x/', az);
  assert.equal(g.luogo, 'Rome, Milan or Turin');
  const a = normalizza(g).annuncio;
  assert.equal(a.citta, 'Roma');
  assert.deepEqual([a.ral.da, a.ral.a], [30000, 60000]);
});
