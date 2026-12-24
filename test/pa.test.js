import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { sediScritte, tempoScritto, ultimoGiorno, riservaParziale, pagaDaDipendente, paginaInpa, tipoBando, contrattoDellEnte, areaDelBando, ruoloDelBando, luogoDelBando, giornoBando, annuncioDaBando, orarioDelBando, contrattoDelBando, nomeEnte, settoreDelBando, contrattoCerto } from '../src/pa.js';
import { pagaDaTabella, voceDiTabella, versionePa } from '../src/contratti-pubblici.js';
import { concorsoScaduto } from '../src/scadenza-concorsi.js';
import { gruppoConcorso, preparaConcorsi, passaConcorsi, lavoriPrima, schedaConcorso, scadenzaConcorso, cifraConcorso, inRegione, inCitta } from '../src/concorsi.js';
import { mediana, scheda } from '../src/cerca.js';
import { aggiorna, daLeggere, indirizzi, numeri } from '../scripts/pa/aggiorna-concorsi.mjs';

test('inPA: la pagina del bando dà titolo, descrizione e campi', () => {
  const h = '<h1 class="h5">CONCORSO &amp;Aacute;REA</h1><span class="concorso-label fw-bold">Descrizione: </span><div class="font-lora"><p>Un posto di istruttore.</p></div><span class="concorso-label">Stato: </span><span class="concorso-content"><b>Aperto</b></span><span class="concorso-label">Corrispettivo minimo annuo: </span><span class="concorso-content">24.670€</span><!-- .entry-content -->';
  const p = paginaInpa(h);
  assert.equal(p.titolo, 'CONCORSO ÁREA'); assert.equal(p.descrizione, 'Un posto di istruttore.');
  assert.equal(p.campi.Stato, 'Aperto'); assert.equal(p.campi['Corrispettivo minimo annuo'], '24.670€');
});

test('PA: entrano solo i concorsi aperti a tutti', () => {
  const casi = [['CONCORSO PUBBLICO, PER ESAMI, PER N. 1 POSTO DI ISTRUTTORE TECNICO', 'concorso'], ['AVVISO DI MOBILITA’ ESTERNA PER N. 1 POSTO DI ISTRUTTORE', 'mobilita'], ['BANDO DI MOBILITÁ ESTERNA VOLONTARIA', 'mobilita'], ['AVVISO PER RICERCA DI PERSONALE, MEDIANTE PASSAGGIO DIRETTO TRA AMMINISTRAZIONI DIVERSE', 'mobilita'], ['Selezione interna per la progressione verticale', 'interno'], ['Classe di concorso A050', 'scuola'], ['CONFERIMENTO DI N. 1 BORSA DI STUDIO', 'borsa'], ['Avviso di selezione per nomina OIV periodo 2027-2029', 'nomina'], ['MANIFESTAZIONE DI INTERESSE PER IDONEI IN GRADUATORIE DI ALTRI ENTI', 'idonei'], ['Indizione del concorso pubblico, … PROCEDURA ANNULLATA', 'annullato'], ['Conferimento di incarico di lavoro autonomo mesi 12', 'incarico']];
  for (const [t, v] of casi) assert.equal(tipoBando(t), v, t);
});

test('PA: contratto dell’ente, con le regioni che hanno contratti propri', () => {
  assert.equal(contrattoDellEnte('Comune di Malo', '', 'Veneto'), 'locali');
  assert.equal(contrattoDellEnte('Azienda Sanitaria Locale di Matera', '', 'Basilicata'), 'sanita');
  assert.equal(contrattoDellEnte("Universita' di Pisa", '', 'Toscana'), 'universita');
  assert.equal(contrattoDellEnte('Consiglio Nazionale delle Ricerche – CNR', '', 'Lazio'), 'ricerca');
  assert.equal(contrattoDellEnte('Comune di Trieste', '', 'Friuli Venezia Giulia'), null);
  assert.equal(contrattoDellEnte('Azienda sanitaria universitaria integrata del Trentino', '', 'Trentino Alto Adige'), null);
  assert.equal(contrattoDellEnte('Regione Siciliana', '', 'Sicilia'), null);
  assert.equal(contrattoDellEnte('Comune di Palermo', '', 'Sicilia'), 'locali');
});

test('PA: area solo se è una sola; cifra dalla tabella firmata, tredicesima compresa', () => {
  assert.deepEqual(areaDelBando('locali', 'N. 1 POSTO DI ISTRUTTORE TECNICO – AREA DEGLI ISTRUTTORI'), { contratto: 'locali', area: 'istruttori' });
  assert.equal(areaDelBando('locali', 'N. 4 UNITA’ – AREA ISTRUTTORI, ISTRUTTORE E N. 2 UNITA’ FUNZIONARI'), null);
  assert.equal(areaDelBando('locali', 'N. 1 DIRIGENTE TECNICO'), null);
  assert.deepEqual(areaDelBando('sanita', 'N. 2 DIRIGENTI MEDICI DISCIPLINA CARDIOLOGIA'), { contratto: 'dirigentiSanita', area: 'dirigente' });
  assert.equal(areaDelBando('sanita', 'N. 1 POSTO DI COLLABORATORE AMMINISTRATIVO PROFESSIONALE DI ELEVATA QUALIFICAZIONE').area, 'elevata qualificazione');
  assert.equal(pagaDaTabella('locali', 'istruttori', '2026-12-22').min, 26255);
  assert.equal(pagaDaTabella('locali', 'istruttori', '2027-01-02').min, 26726);
  assert.equal(pagaDaTabella('dirigentiSanita', 'dirigente', '2026-12-22').min, 50005);
  assert.equal(pagaDaTabella('locali', 'dirigenti', '2026-12-22'), null);
});

test('PA: il ruolo esce dal titolo del bando', () => {
  const casi = [['CONCORSO PUBBLICO PER ESAMI PER LA COPERTURA DI N. 1 POSTO DI AGENTE DI POLIZIA LOCALE A TEMPO PIENO', 'Agente di polizia locale'], ['N. 10 POSTI PER DIRIGENTE MEDICO NELLA DISCIPLINA DI OFTALMOLOGIA (AREA CHIRURGICA)', 'Dirigente medico – oftalmologia'], ['CONCORSO PER N.1 POSTO DI FUNZIONARIO TECNICO AREA DEI FUNZIONARI E DELL’ELEVATA QUALIFICAZIONE', 'Funzionario tecnico'], ['Concorso per un posto per il profilo professionale di Tecnologo di III livello professionale', 'Tecnologo']];
  for (const [t, v] of casi) assert.equal(ruoloDelBando(t), v, t);
});

test('PA: tutte le sedi scritte nel bando; se non è chiara "sede da bando", mai il capoluogo (Christian, 22/12, 15:28)', () => {
  const l = (e, t, r, d) => luogoDelBando(e, t, r, d); const n = (x) => x.sedi.map((s) => s.comune || s.sigla);
  assert.deepEqual(n(l('Comune di Malo', '', 'Veneto')), ['Malo']); assert.deepEqual(n(l('Comune di Paullo', '', 'Nazionale')), ['Paullo']);
  assert.deepEqual(l('Unione Valdera', 'ISTRUTTORE', 'Toscana'), { sedi: [], provincia: null, regioni: ['Toscana'], daBando: true });
  assert.deepEqual(n(l('Unione Valdera', 'ISTRUTTORE PER I COMUNI DI BIENTINA (N. 1) E CALCINAIA (N. 1)', 'Toscana')), ['Bientina', 'Calcinaia']);
  assert.deepEqual(n(l('Unione Reno Galliera', 'N. 1 POSTO COMUNE DI ARGELATO E N. 1 POSTO COMUNE DI CASTEL MAGGIORE', 'Emilia Romagna')), ['Argelato', 'Castel Maggiore']);
  assert.deepEqual(n(l('Comune di Castelnuovo Bozzente', 'ISTRUTTORE TECNICO DA DESTINARE AI COMUNI DI CASTELNUOVO BOZZENTE E DI RODERO', 'Lombardia')), ['Castelnuovo Bozzente', 'Rodero']);
  assert.deepEqual(n(l('Azienda Socio Sanitaria Territoriale di Pavia', 'CON DESTINAZIONE FUNZIONALE INIZIALE PRESSO LA SC OSTETRICIA E GINECOLOGIA VOGHERA E BRONI STRADELLA.', 'Lombardia')), ['Voghera', 'Broni', 'Stradella']);
  // la sede di lavoro vale più delle altre sedi nominate
  assert.deepEqual(n(l('Istituto Nazionale di Fisica Nucleare', 'TECNOLOGO', 'Campania', 'attività presso la sede operativa di Salerno. La sede di lavoro sarà la Sezione di Napoli dell’INFN.')), ['Napoli']);
  assert.deepEqual(n(l('Istituto Nazionale di Astrofisica – INAF', 'RICERCATORE', 'Sardegna', 'Sede di Servizio: O.A. Cagliari')), ['Cagliari']);
  // sedi di prova, sedi legali e indirizzi non sono sedi di lavoro
  assert.equal(l('Casa di Riposo di Legnago', 'INFERMIERE', 'Veneto', 'La sede di svolgimento delle prove: Verona. In sede di prova orale a Padova.').daBando, true);
  for (const [e, r] of [['Università di Pisa', 'Toscana'], ['Azienda Sanitaria Locale di Lecce', 'Puglia'], ['Provincia di Foggia', 'Puglia'], ['Città Metropolitana di Roma Capitale', 'Lazio']]) { const x = l(e, 'FUNZIONARIO', r); assert.deepEqual([x.sedi, x.daBando], [[], true], e); }
  assert.equal(l('Consiglio Nazionale delle Ricerche – CNR', '', 'Nazionale').daBando, true);
  assert.equal(l('Azienda Sanitaria Locale di Matera', 'Concorso unico regionale per n. 23 posti', 'Basilicata').provincia, null); assert.equal(contrattoDelBando('TEMPO PIENO E INDETERM.,PER ESIGENZE'), 'Indeterminato');
});

test('PA: senza cifra, luogo o scadenza futura niente annuncio; la cifra dichiara da dove viene', () => {
  const b = (x = {}, titolo = 'CONCORSO PUBBLICO PER N. 1 POSTO DI ISTRUTTORE TECNICO A TEMPO PIENO E INDETERMINATO') => ({ url: 'https://www.inpa.gov.it/x', titolo, descrizione: '', campi: { Stato: 'Aperto', 'Data chiusura candidature': '16 Gennaio 2027 23:59', 'Area geografica': 'Veneto', 'Ente di riferimento': 'Comune di Malo', 'Numero di posti': '1', ...x } });
  assert.equal(giornoBando('16 Gennaio 2027 23:59'), '2027-01-16');
  const a = annuncioDaBando(b(), '2026-12-22').annuncio;
  assert.deepEqual([a.ral.da, a.ral.a, a.pubblico.cifra, a.pubblico.scade, a.contratto], [26255, null, 'tabella', '2027-01-16', 'Indeterminato']);
  assert.equal(annuncioDaBando(b({ 'Corrispettivo minimo annuo': '26.726€' }), '2026-12-22').annuncio.pubblico.cifra, 'bando');
  assert.equal(annuncioDaBando(b(), '2027-01-17').annuncio, null);
  assert.equal(annuncioDaBando(b({}, 'CONCORSO PER N. 1 DIRIGENTE TECNICO'), '2026-12-22').motivo, 'senza cifra');
  assert.equal(annuncioDaBando(b({ 'Data chiusura candidature': '31 Dicembre 2040 23:59' }), '2026-12-22').annuncio.pubblico.scade, '2040-12-31'); // regola cambiata da Christian il 22/12, 15:54: "Sempre aperto" con una scadenza scritta è un errore
});

const bando = (campi = {}, titolo = 'CONCORSO PUBBLICO PER N. 1 POSTO DI ISTRUTTORE TECNICO A TEMPO PIENO E INDETERMINATO', descrizione = '') => ({ url: 'https://www.inpa.gov.it/x?concorso_id=1', titolo, descrizione, campi: { Stato: 'Aperto', 'Data chiusura candidature': '16 Gennaio 2027 12:00', 'Data apertura candidature': '10 Dicembre 2026 00:00', 'Area geografica': 'Veneto', 'Ente di riferimento': 'Comune di Malo', 'Numero di posti': '2', ...campi } });
const conc = (campi, titolo, descrizione) => ({ id: 'c1', ...annuncioDaBando(bando(campi, titolo, descrizione), '2026-12-22').annuncio });

test('PA: la cifra della tabella non supera mai la paga vera di un part-time (Christian, 22/12)', () => {
  assert.deepEqual(orarioDelBando('ISTRUTTORE A TEMPO INDETERMINATO E PARZIALE (18 ORE SETTIMANALI)'), { partTime: true, quota: 0.5 });
  assert.deepEqual(orarioDelBando('FUNZIONARIO A TEMPO PIENO E INDETERMINATO'), { partTime: false, quota: 1 });
  assert.equal(orarioDelBando('FUNZIONARIO A TEMPO PARZIALE').quota, null);
  assert.equal(orarioDelBando('2 A TEMPO PIENO E 1 PART-TIME 50%').quota, null);
  assert.equal(conc({}, 'CONCORSO PER N. 1 POSTO DI ISTRUTTORE TECNICO A TEMPO PARZIALE 18 ORE E INDETERMINATO').ral.da, 13127);
  assert.equal(annuncioDaBando(bando({}, 'CONCORSO PER N. 1 POSTO DI ISTRUTTORE TECNICO PART-TIME'), '2026-12-22').motivo, 'part-time senza ore');
  // l'ente scrive la cifra del tempo pieno per un posto al 50%: vale la tabella in proporzione
  const a = conc({ 'Corrispettivo minimo annuo': '26.726€' }, 'CONCORSO PER N. 1 POSTO DI ISTRUTTORE TECNICO A TEMPO PARZIALE 18 ORE');
  assert.deepEqual([a.ral.da, a.pubblico.cifra], [13127, 'tabella']);
});

test('PA: lo stipendio base scritto dall’ente si riconosce, anche senza tredicesima', () => {
  assert.equal(voceDiTabella(24670), 'senza tredicesima'); assert.equal(voceDiTabella(26726), 'con tredicesima'); assert.equal(voceDiTabella(37000), null);
  assert.equal(voceDiTabella(26107, 0.9), 'con tredicesima'); // Val di Bisenzio, part-time al 90%
  const a = conc({ 'Corrispettivo minimo annuo': '24.670€', 'Corrispettivo massimo annuo': '24.670€' });
  assert.deepEqual([a.ral.da, a.ral.a, a.pubblico.senzaTredicesima], [24670, null, true]);
  const b = conc({ 'Corrispettivo minimo annuo': '37.000€', 'Corrispettivo massimo annuo': '37.000€' });
  assert.deepEqual([b.ral.da, b.ral.a], [37000, 37000]);
});

test('PA: la tabella vale solo se il contratto è certo', () => {
  assert.equal(contrattoCerto('locali', 'Comune di Malo', ''), true);
  assert.equal(contrattoCerto('locali', 'Casa di riposo X', 'n. 1 cuoco'), false);
  assert.equal(contrattoCerto('locali', 'Casa di riposo X', 'n. 1 cuoco – area degli operatori esperti'), true);
  assert.equal(contrattoCerto('centrali', 'Ordine degli Ingegneri', 'un assistente'), false);
});

test('PA: contratto di lavoro, nome dell’ente e settore', () => {
  assert.equal(contrattoDelBando('A TEMPO PIENO ED INDETERMINATO'), 'Indeterminato');
  assert.equal(contrattoDelBando('INCARICO EX ART. 110'), 'Determinato');
  assert.equal(contrattoDelBando('ASSUNZIONI A TEMPO DETERMINATO E INDETERMINATO'), null);
  assert.equal(nomeEnte("UNIVERSITA' DEGLI STUDI DELL'AQUILA"), 'Università degli Studi dell’Aquila');
  assert.equal(nomeEnte("Citta' Metropolitana di Roma Capitale"), 'Città Metropolitana di Roma Capitale');
  assert.equal(nomeEnte("Universita' Ca' Foscari di Venezia"), 'Università Ca’ Foscari di Venezia');
  assert.equal(nomeEnte('Comune di Bergamo – SERVIZIO RISORSE UMANE'), 'Comune di Bergamo');
  assert.equal(settoreDelBando('Istruttore amministrativo'), 'Finanza e amministrazione'); assert.equal(settoreDelBando('Agente di polizia locale'), 'Altro'); assert.equal(settoreDelBando('Dirigente medico – pediatria'), 'Sanità e assistenza');
});

test('PA: il concorso scaduto esce da solo, all’ora scritta nel bando', () => {
  assert.equal(concorsoScaduto('2027-01-16', '12:00', '2027-01-16 11:59'), false);
  assert.equal(concorsoScaduto('2027-01-16', '12:00', '2027-01-16 12:01'), true);
  assert.equal(concorsoScaduto('2027-01-16', null, '2027-01-16 23:00'), false);
  assert.equal(concorsoScaduto(null, null, '2099-01-01 00:00'), false);
  const dati = { annunci: [conc()] };
  assert.equal(preparaConcorsi(dati, '2027-01-16 11:00').length, 1); assert.equal(preparaConcorsi(dati, '2027-01-16 12:30').length, 0);
  assert.equal(scadenzaConcorso({ scade: '2026-12-24', ora: '12:00', chiusura: '24 Dicembre 2026 12:00' }, '2026-12-22').testo, 'Chiusura candidature: 24 Dicembre 2026 12:00');
});

test('PA: la scheda dice concorso, ente, scadenza, posti, fonte e da dove viene la cifra', () => {
  const [a] = preparaConcorsi({ annunci: [conc()] }, '2026-12-22 15:00'); const h = scheda(a);
  for (const x of ['Concorso pubblico', 'Comune di Malo', 'Chiusura candidature: 16 Gennaio 2027 12:00', '2 posti', 'dalla tabella del contratto pubblico, minimo senza indennità', 'da 26.255 €', 'inPA', 'CC-BY 3.0', 'Vai al bando', 'concorso_id=1', 'Funzioni locali 2025-2027']) assert.ok(h.includes(x), x);
  assert.ok(!/RAL lorda|Candidati sul sito|in sede/.test(h));
  const [b] = preparaConcorsi({ annunci: [conc({ 'Corrispettivo minimo annuo': '26.726€' })] }, '2026-12-22 15:00');
  assert.match(cifraConcorso(b).sotto, /dal bando$/); assert.ok(!schedaConcorso(b).includes('minimo senza indennità'));
  const s = conc({ 'Ente di riferimento': 'Azienda Sanitaria Locale di Lecce', 'Area geografica': 'Puglia' }, 'CONCORSO PUBBLICO PER N. 2 POSTI DI INFERMIERE A TEMPO INDETERMINATO');
  assert.match(schedaConcorso(s), /Sanità 2022-2024.*non è ancora firmato/s);
});

test('PA: filtro dei concorsi, ordine dopo i lavori e mediane senza concorsi', () => {
  const [c] = preparaConcorsi({ annunci: [conc()] }, '2026-12-22 15:00'); const l = (id, k) => ({ id, ral: {}, ralAnnua: { da: k, a: k } });
  const lista = [c, l('a', 40000), l('b', 50000), l('d', 60000)];
  assert.deepEqual(lavoriPrima(lista).map((x) => x.id), ['a', 'b', 'd', 'c1']);
  assert.equal(lista.filter((x) => passaConcorsi(x, { concorsi: 'escludi' })).length, 3); assert.equal(lista.filter((x) => passaConcorsi(x, { concorsi: 'solo' })).length, 1); assert.equal(lista.filter((x) => passaConcorsi(x, {})).length, 4);
  assert.equal(mediana(lista), mediana(lista.slice(1)));
  // i concorsi non stanno mai nei dati da cui nascono mediane, tetto alle agenzie e pagine Stipendi
  const jobs = JSON.parse(readFileSync('data/jobs.json', 'utf8')).annunci;
  assert.equal(jobs.filter((a) => a.pubblico || a.fonte === 'inpa').length, 0);
});

test('PA: il giro legge solo www.inpa.gov.it, solo i bandi nuovi e quelli online', async () => {
  const u = (n) => `https://www.inpa.gov.it/bandi-e-avvisi/dettaglio-bando-avviso/?concorso_id=${n}`;
  const xml = `<loc>https://inpa.gov.it/bandi-e-avvisi/dettaglio-bando-avviso/?concorso_id=a1</loc><loc>${u('b2')}</loc><loc>https://portale.inpa.gov.it/x?concorso_id=c3</loc>`;
  assert.deepEqual(indirizzi(xml), [u('a1'), u('b2')]);
  assert.deepEqual(daLeggere([u('a1'), u('b2'), u('d4')], { versione: 'v', annunci: [{ id: 'a1' }], scartati: { b2: 'mobilita' } }, 'v'), [u('a1'), u('d4')]);
  assert.equal(daLeggere([u('a1'), u('b2')], { versione: 'v0', scartati: { b2: 'mobilita' } }, 'v').length, 2);
  const pagina = (t, stato = 'Aperto') => `<h1 class="h5">${t}</h1>` + Object.entries({ ...bando().campi, Stato: stato }).map(([k, v]) => `<span class="concorso-label">${k}: </span><span class="concorso-content">${v}</span>`).join('') + '<!-- .entry-content -->';
  const letture = []; const config = { sitemap: 'S' };
  const leggiPagina = async (x) => { letture.push(x); if (x === 'S') return `<loc>${u('a1')}</loc><loc>${u('b2')}</loc>`; return x === u('a1') ? pagina('CONCORSO PER N. 1 POSTO DI ISTRUTTORE TECNICO A TEMPO INDETERMINATO') : pagina('AVVISO DI MOBILITÀ VOLONTARIA'); };
  const base = { config, oggi: '2026-12-24', adesso: '2026-12-24 03:30', leggiPagina, log: () => {} };
  const r1 = await aggiorna({ ...base, stato: { annunci: [], scartati: {} } });
  assert.deepEqual([r1.annunci.map((a) => a.id), r1.scartati], [['a1'], { b2: 'mobilita' }]); assert.deepEqual(numeri(r1.annunci), { totale: 1, dalBando: 0, dallaTabella: 1, sud: 0 });
  letture.length = 0; await aggiorna({ ...base, stato: r1 }); assert.deepEqual(letture, ['S', u('a1')]);
  // scaduto: fuori anche se la pagina non si legge
  const r3 = await aggiorna({ ...base, adesso: '2027-01-16 13:00', oggi: '2027-01-16', stato: r1, leggiPagina: async (x) => { if (x === 'S') return `<loc>${u('a1')}</loc>`; throw new Error('rete'); } });
  assert.equal(r3.annunci.length, 0);
  // inPA ci blocca: si ferma e lo dice
  await assert.rejects(aggiorna({ ...base, stato: r1, leggiPagina: async (x) => { if (x === 'S') return `<loc>${u('a1')}</loc>`; throw Object.assign(new Error('403'), { bloccata: true, host: 'www.inpa.gov.it' }); } }), (e) => e.bloccata === true);
});

test('PA: si accende solo con l’ok, e le tabelle cambiano versione il 1° gennaio', () => {
  const c = JSON.parse(readFileSync('sources/pa/concorsi.json', 'utf8'));
  assert.ok(c.dal >= '2026-12-24'); assert.ok(c.attiva === true || c.perche);
  // finché è ferma, nessun concorso nei file del sito
  if (c.attiva !== true) assert.ok(!existsSync('data/concorsi-sito.json') || !JSON.parse(readFileSync('data/concorsi-sito.json', 'utf8')).annunci.length);
  assert.equal(c.host, 'www.inpa.gov.it'); assert.ok(!c.sitemap.includes('portale.'));
  assert.notEqual(versionePa('2026-12-31'), versionePa('2027-01-01'));
  if (existsSync('data/concorsi-sito.json')) for (const a of JSON.parse(readFileSync('data/concorsi-sito.json', 'utf8')).annunci) assert.ok(a.url.startsWith('https://www.inpa.gov.it/') && a.ral.da && (a.citta || a.sedi?.length || a.sedeDaBando) && ['bando', 'tabella'].includes(a.pubblico.cifra), a.id);
});

test('PA: errori del controllo alla cieca del 22/12 (60 annunci)', () => {
  // la sede scritta nel bando vale più della città dell'ente
  assert.equal(luogoDelBando('Provincia di Sondrio', 'ISTRUTTORE AMMINISTRATIVO – destinato al COMUNE DI VALDISOTTO (SO)', 'Lombardia').sedi[0].comune, 'Valdisotto');
  // un'azienda sanitaria lavora su tutta la provincia: senza la sede si dice la provincia
  assert.deepEqual(luogoDelBando('Azienda Socio Sanitaria Territoriale di Pavia', 'DIRIGENTE FARMACISTA', 'Lombardia'), { sedi: [], provincia: 'PV', regioni: ['Lombardia'], daBando: true });
  assert.equal(luogoDelBando('Azienda Socio Sanitaria Territoriale di Pavia', 'DIRIGENTE FARMACISTA, PRESSO LA SC FARMACIA OSPEDALIERA – SEDE DI VIGEVANO-.', 'Lombardia').sedi[0].comune, 'Vigevano');
  // più sedi in più regioni: tutte
  const nav = luogoDelBando('Gestione Governativa Navigazione Laghi Maggiore, di Garda e di Como', 'con sede di servizio a DIREZIONE DI ESERCIZIO LAGO DI COMO (CO), DIREZIONE DI ESERCIZIO LAGO MAGGIORE (NO), DIREZIONE DI ESERCIZIO LAGO DI GARDA (BS)', 'Lombardia, Piemonte, Trentino Alto Adige, Veneto');
  assert.deepEqual(nav.sedi.map((x) => x.sigla), ['CO', 'NO', 'BS']); assert.deepEqual(nav.regioni.sort(), ['Lombardia', 'Piemonte']);
  // ASP: azienda di servizi alla persona, non azienda sanitaria provinciale
  assert.equal(contrattoDellEnte('Asp Azalea Azienda di Servizi alla Persona del Distretto di Ponente', '', 'Emilia Romagna'), 'locali');
  assert.equal(contrattoCerto('locali', 'Asp Azalea Azienda di Servizi alla Persona del Distretto di Ponente', 'assistente sociale'), false);
  assert.equal(contrattoDellEnte('Azienda Sanitaria Provinciale di Trapani', '', 'Sicilia'), 'sanita');
  assert.equal(contrattoDellEnte('Casa per Anziani Umberto I', 'C.C.N.L. COMPARTO SANITÀ PUBBLICA', 'Friuli Venezia Giulia'), 'sanita');
  assert.equal(contrattoDelBando('INCARICO A TEMPO DETERMINATO DI N. 21 POSTI, IN ATTESA DI ASSUNZIONE A TEMPO INDETERMINATO'), 'Determinato');
  assert.equal(annuncioDaBando(bando({ 'Data chiusura candidature': '28 Dicembre 2026 23:00' }), '2026-12-22').annuncio.pubblico.ora, '23:00');
  const c0 = conc(); const zona = schedaConcorso({ ...c0, citta: null, provincia: 'PV', regione: 'Lombardia', sedeDaBando: true, pubblico: { ...c0.pubblico, areaInpa: 'Lombardia' } });
  assert.match(zona, /Sede da bando, area geografica: Lombardia/); assert.ok(!/Pavia/.test(zona));
  const due = { ...c0, pubblico: { ...c0.pubblico, sedi: ['Voghera', 'Novara (NO)'], areaInpa: 'Lombardia, Piemonte' }, citta: null, provincia: null, sedi: [{ comune: 'Voghera', sigla: 'PV', regione: 'Lombardia' }, { comune: 'Novara', sigla: 'NO', regione: 'Piemonte' }], regione: null, regioni: ['Lombardia', 'Piemonte'] };
  assert.match(schedaConcorso(due), /2 sedi: Voghera e Novara \(NO\), area geografica: Lombardia, Piemonte/); assert.ok(inRegione(due, 'Piemonte') && inCitta(due, 'Voghera') && !inRegione(due, 'Lazio'));
});

test('PA: errori del secondo controllo alla cieca del 22/12', () => {
  const nomi = (e, t, r, d) => { const x = luogoDelBando(e, t, r, d); return x.daBando ? 'sede da bando' : x.sedi.map((s) => s.comune || s.sigla).join('+'); };
  const lodi = annuncioDaBando(bando({ 'Ente di riferimento': 'Provincia di Lodi', 'Area geografica': 'Lombardia' }, 'PROV_LODI_CONCORSO PUBBLICO PER N.1 POSTO DI FUNZIONARIO_TECNICO_AREA_DEI FUNZIONARI_PER_IL_COMUNE_DI_CASALMAIOCCO'), '2026-12-22').annuncio;
  assert.deepEqual([lodi.citta, lodi.titolo], ['Casalmaiocco', 'Funzionario tecnico']);
  assert.equal(nomi('Residenza per Anziani Beata Gaetana Sterni', 'N. 4 OPERATORI SOCIO SANITARI PRESSO LA RESIDENZA PER ANZIANI BEATA GAETANA STERNI DI AURONZO DI CADORE', 'Veneto'), 'Auronzo di Cadore');
  assert.equal(nomi('Unione dei Comuni Valli del Reno, Lavino e Samoggia', 'ISTRUTTORE – SERVIZIO TRIBUTI COMUNE DI CASALECCHIO DI RENO (BO)', 'Emilia Romagna'), 'Casalecchio di Reno');
  assert.equal(nomi('Comune di Parabiago', 'ELENCHI DI IDONEI NEI COMUNI DI PARABIAGO, ARLUNO, BAREGGIO, BUSTO GAROLFO, CASOREZZO, DAIRAGO, PREGNANA MILANESE, SAN GIORGIO SU LEGNANO, VILLA CORTESE.', 'Lombardia').split('+').length, 9);
  assert.equal(nomi('Terre Regionali Toscane', 'CON SEDE DI LAVORO PRESSO LA TENUTA DI CESA – COMUNE DI MARCIANO DELLA CHIANA (AREZZO)', 'Toscana'), 'Marciano della Chiana');
  assert.equal(nomi('AZIENDA SPECIALE SERVIZI PUBBLICI', 'FARMACISTA', 'Lombardia', 'ASSP – Azienda Speciale Servizi Pubblici di Cardano al Campo (VA) indice una selezione'), 'Cardano al Campo');
  assert.equal(nomi('Casa di Riposo Guizzo Marseille I.P.A.B', 'CONCORSO PER OPERATORE', 'Veneto', 'CASA DI RIPOSO “GUIZZO MARSEILLE” IPAB – VOLPAGO DEL MONTELLO (TV) CONCORSO PUBBLICO'), 'Volpago del Montello');
  assert.equal(nomi('Consiglio Nazionale delle Ricerche', 'SELEZIONE', 'Campania', 'presso l’Istituto per i Polimeri, Compositi e Biomateriali-Pozzuoli (NA). Il bando è altresì'), 'Pozzuoli');
  assert.equal(nomi('Consiglio Nazionale delle Ricerche', 'SELEZIONE', 'Toscana', 'Istituto di Scienza e Tecnologie dell’Informazione “A. Faedo” del CNR (Pisa). Il bando'), 'Pisa');
  // il nome della provincia non è il Comune dove si lavora
  assert.equal(nomi('Agenzia per la formazione, l’orientamento e il lavoro di Monza e Brianza', 'SELEZIONE DI DIRETTORE', 'Lombardia', 'La sede di lavoro è presso AFOL Monza Brianza, Via Tre Venezie'), 'sede da bando');
  assert.equal(nomi('Provincia di Monza e Brianza', 'ISTRUTTORE', 'Lombardia', 'La sede di lavoro è presso il Comune di Monza'), 'Monza');
  // la scadenza scritta si mostra sempre; solo un anno impossibile diventa "Scadenza da bando"
  assert.equal(scadenzaConcorso({ scade: null }).testo, 'Scadenza da bando');
  assert.equal(annuncioDaBando(bando({ 'Data chiusura candidature': '31 Luglio 2029 23:59' }), '2026-12-22').annuncio.pubblico.scade, '2029-07-31');
  assert.equal(annuncioDaBando(bando({ 'Data chiusura candidature': '18 Novembre 2926 23:59' }), '2026-12-22').annuncio.pubblico.scade, null);
  assert.equal(annuncioDaBando(bando({ 'Data chiusura candidature': '31 Dicembre 2040 23:59' }), '2026-12-22').annuncio.pubblico.scade, '2040-12-31');
  assert.equal(areaDelBando('locali', '“ISTRUTTORE DIRETTIVO TECNICO” AREA DEI FUNZIONARI EQ').area, 'funzionari');
  const a = conc({}, 'CONCORSO PER N. 4 OPERATORI SOCIO SANITARI AREA DEGLI OPERATORI ESPERTI A TEMPO DETERMINATO', 'il trattamento economico a tempo pieno è di € 21.945,59 annui lordi, oltre alla tredicesima');
  assert.deepEqual([a.ral.da, a.pubblico.cifra, a.pubblico.senzaTredicesima], [21945, 'bando', true]);
  // la stessa cifra in un bando per istruttori è di un'altra area: si usa la tabella
  const i = conc({}, 'CONCORSO PER N. 1 POSTO DI ISTRUTTORE TECNICO A TEMPO PIENO E DETERMINATO', 'il trattamento economico a tempo pieno è di € 21.945,59 annui lordi, oltre alla tredicesima');
  assert.deepEqual([i.ral.da, i.pubblico.cifra], [26255, 'tabella']);
});

test('PA: si possono accendere solo i gruppi che superano il controllo (Christian, 22/12, 15:54)', async () => {
  const g = (ente, titolo) => gruppoConcorso(conc({ 'Ente di riferimento': ente }, titolo));
  assert.equal(g('Comune di Malo'), 'comune');
  assert.equal(g('Provincia di Vicenza', 'CONCORSO PER N. 1 POSTO DI ISTRUTTORE TECNICO A TEMPO INDETERMINATO PER IL COMUNE DI MALO'), 'sede-scritta');
  assert.equal(g('Provincia di Vicenza', 'CONCORSO PER N. 2 POSTI DI ISTRUTTORE TECNICO A TEMPO INDETERMINATO PER I COMUNI DI MALO E SCHIO'), 'piu-sedi');
  assert.equal(g('Provincia di Vicenza'), 'sede-da-bando');
  const u = (id) => `https://www.inpa.gov.it/bandi-e-avvisi/dettaglio-bando-avviso/?concorso_id=${id}`;
  const pagina = (ente) => '<h1 class="h5">CONCORSO PER N. 1 POSTO DI ISTRUTTORE TECNICO A TEMPO INDETERMINATO</h1>' + Object.entries({ ...bando().campi, 'Ente di riferimento': ente }).map(([k, v]) => `<span class="concorso-label">${k}: </span><span class="concorso-content">${v}</span>`).join('') + '<!-- .entry-content -->';
  const leggiPagina = async (x) => (x === 'S' ? `<loc>${u('a1')}</loc><loc>${u('b2')}</loc>` : pagina(x === u('a1') ? 'Comune di Malo' : 'Provincia di Vicenza'));
  const base = { oggi: '2026-12-24', adesso: '2026-12-24 03:30', leggiPagina, log: () => {}, stato: { annunci: [], scartati: {} } };
  const solo = await aggiorna({ ...base, config: { sitemap: 'S', gruppi: ['comune'] } });
  assert.deepEqual([solo.annunci.map((a) => a.id), solo.scartati], [['a1'], { b2: 'gruppo spento: sede-da-bando' }]);
  assert.equal((await aggiorna({ ...base, config: { sitemap: 'S' } })).annunci.length, 2);
  // un gruppo spento dopo l'accensione esce anche se la pagina quella notte non si legge
  const tutti = await aggiorna({ ...base, config: { sitemap: 'S' } });
  const poi = await aggiorna({ ...base, config: { sitemap: 'S', gruppi: ['comune'] }, stato: tutti, leggiPagina: async (x) => { if (x === 'S') return leggiPagina(x); throw new Error('rete'); } });
  assert.deepEqual(poi.annunci.map((a) => a.id), ['a1']);
});

test('PA: il "Corrispettivo" vale solo se è la paga annua di un dipendente (Christian, 22/12, 17:00)', () => {
  const t = 'CONCORSO PER N. 1 POSTO DI ISTRUTTORE TECNICO A TEMPO PIENO E DETERMINATO'; const c = (min, max, d = '', titolo = t) => conc({ 'Corrispettivo minimo annuo': min, 'Corrispettivo massimo annuo': max }, titolo, d);
  assert.deepEqual([c('24.670€', '').ral.da, c('24.670€', '').pubblico.cifra], [24670, 'bando']);
  // troppo alta o mensile: si torna al minimo di tabella
  for (const v of ['54.000€', '1.950€']) assert.deepEqual([c(v, v).ral.da, c(v, v).pubblico.cifra], [26255, 'tabella'], v);
  // più bassa dello stipendio base (totale di pochi mesi, gettone): la tabella sarebbe più alta della paga vera, l'annuncio non esce
  const no = (min, d = '') => annuncioDaBando(bando({ 'Corrispettivo minimo annuo': min }, t, d), '2026-12-22').motivo;
  for (const v of ['13.000€', '6.000€', '26€']) assert.equal(no(v), 'corrispettivo incerto', v);
  for (const d of ['compenso complessivo lordo di € 25.000', 'compenso orario lordo', 'incarico di lavoro autonomo', 'euro 25,00 all’ora']) assert.equal(no('25.000€', d), 'corrispettivo incerto', d);
  // senza tabella: contratto da dipendente scritto, di almeno un anno
  assert.equal(pagaDaDipendente(23000, 'OPERATORE DI UFFICIO a tempo determinato'), true);
  assert.equal(pagaDaDipendente(23000, 'a tempo determinato per 9 (nove) mesi'), false);
  assert.equal(pagaDaDipendente(23000, 'a tempo determinato per 6 mesi, prorogabile fino a 36 mesi'), true);
  assert.equal(pagaDaDipendente(23000, 'selezione di un esperto'), false);
});

// Terzo controllo alla cieca, 23/12: le tre cause degli errori
test('chiusura a mezzanotte in punto: l\'ultimo giorno utile è quello prima (Varazze)', () => {
  assert.equal(ultimoGiorno('01 Gennaio 2027 00:00'), '2026-12-31');
  assert.equal(ultimoGiorno('31 Dicembre 2026 00:01'), '2026-12-31');
  assert.equal(ultimoGiorno('31 Dicembre 2026 23:59'), '2026-12-31');
  assert.equal(ultimoGiorno(''), null);
});
test('una Camera di Commercio con più province nel nome non sta nella prima', () => {
  assert.equal(luogoDelBando('Camera di Commercio Industria Artigianato e Agricoltura di Catanzaro Crotone e Vibo Valentia', 'SELEZIONE PUBBLICA', 'Calabria', '').provincia, null);
  assert.equal(luogoDelBando('Camera di Commercio di Pordenone-Udine', 'SELEZIONE PUBBLICA', 'Friuli Venezia Giulia', '').provincia, null);
  assert.equal(luogoDelBando('Camera di Commercio di Cosenza', 'SELEZIONE PUBBLICA', 'Calabria', '').provincia, 'CS');
});
test('posto riservato solo in parte alle categorie protette: niente etichetta', () => {
  assert.equal(riservaParziale('2 POSTI (DI CUI N. 1 POSTO RISERVATO ALLE CATEGORIE PROTETTE ART. 18)'), true);
  assert.equal(riservaParziale('CONCORSO RISERVATO ESCLUSIVAMENTE ALLE CATEGORIE PROTETTE L. 68/99'), false);
});

test('PA: la scheda mostra solo quello che il bando scrive (23/12, 19:21)', () => {
  const f = (campi, titolo, descrizione) => annuncioDaBando({ ...bando(campi, titolo), ...(descrizione ? { descrizione } : {}) }, '2026-12-22').annuncio;
  // mezzanotte: la scheda riporta la data scritta, il bando sparisce comunque dopo il 31
  const m = f({ 'Data chiusura candidature': '01 Gennaio 2027 00:00' }); assert.match(schedaConcorso(m), /Chiusura candidature: 01 Gennaio 2027 00:00/); assert.equal(m.pubblico.scade, '2026-12-31');
  assert.match(schedaConcorso(f({ 'Data chiusura candidature': '15 Gennaio 2027 23:59' })), /15 Gennaio 2027 23:59/);
  // la sigla della provincia solo se è scritta accanto al comune
  const b = f({ 'Ente di riferimento': 'Comune di Budoni', 'Area geografica': 'Sardegna' }); assert.equal(b.provincia, 'OT'); assert.ok(!/\(OT\)|\(SS\)/.test(schedaConcorso(b))); assert.match(schedaConcorso(b), /Budoni, area geografica: Sardegna/);
  assert.deepEqual(sediScritte([{ comune: 'Cerea', sigla: 'VR' }, { comune: 'Pavia', sigla: 'PV' }], 'Via S. Zeno, 51 – Cerea (VR), uffici di PAVIA'), ['Cerea (VR)', 'Pavia']);
  // la durata solo se scritta
  assert.equal(tempoScritto('Determinato', 'contratto di formazione e lavoro della durata di 12 mesi'), 'contratto di formazione e lavoro');
  assert.equal(tempoScritto('Determinato', 'selezione ex articolo 110 comma 1 del TUEL'), null); assert.equal(tempoScritto('Indeterminato', 'A TEMPO PIENO E INDET.'), 'tempo indeterminato'); assert.equal(tempoScritto('Determinato', 'A TEMPO DETERMINATO'), 'tempo determinato');
});

test('PA, quarto controllo (24/12): part-time scritto con gli spazi, scelta della sede dei vincitori, Molise regione', () => {
  assert.deepEqual(orarioDelBando('RECLUTAMENTO DI N. 6 UNITÀ A TEMPO INDETERMINATO IN REGIME DI LAVORO PART – TIME AL 50% , 18 ORE SETTIMANALI'), { partTime: true, quota: 0.5 });
  assert.deepEqual(orarioDelBando('FUNZIONARIO CONTABILE, A TEMPO DETERMINATO E PART- TIME'), { partTime: true, quota: null });
  assert.equal(orarioDelBando('Assunzione a tempo pieno').partTime, false);
  assert.equal(tipoBando('SCELTA AMMINISTRAZIONE – Concorso RIPAM per il reclutamento di n. 1.340 unità – Scelta sede vincitori'), 'vincitori');
  assert.equal(tipoBando('CONCORSO PUBBLICO PER ESAMI, SEDE DI LAVORO A SCELTA'), 'concorso');
  const l = luogoDelBando('Agenzia Regionale per la Protezione dell’Ambiente del Molise', 'ARPA MOLISE – CONCORSO', 'Molise', 'n. 6 unità da assegnare alle sedi dell’Arpa Molise.');
  assert.deepEqual([l.sedi, l.daBando], [[], true]);
  assert.equal(luogoDelBando('Comune di Molise', 'CONCORSO', 'Molise', '').sedi[0].comune, 'Molise');
});
