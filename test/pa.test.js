import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paginaInpa, tipoBando, contrattoDellEnte, areaDelBando, ruoloDelBando, luogoDelBando, giornoBando, annuncioDaBando } from '../src/pa.js';
import { pagaDaTabella } from '../src/contratti-pubblici.js';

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

test('PA: luogo solo se concorda con la regione scritta da inPA', () => {
  assert.equal(luogoDelBando('Comune di Malo', '', 'Veneto').sigla, 'VI');
  assert.deepEqual(luogoDelBando('Unione Valdera', '', 'Toscana'), { comune: null, sigla: null, regione: 'Toscana' });
  assert.equal(luogoDelBando('Comune di Paullo', '', 'Nazionale').comune, 'Paullo');
  assert.equal(luogoDelBando('Consiglio Nazionale delle Ricerche – CNR', '', 'Nazionale'), null);
});

test('PA: senza cifra, luogo o scadenza futura niente annuncio; la cifra dichiara da dove viene', () => {
  const b = (x = {}, titolo = 'CONCORSO PUBBLICO PER N. 1 POSTO DI ISTRUTTORE TECNICO A TEMPO PIENO E INDETERMINATO') => ({ url: 'https://www.inpa.gov.it/x', titolo, descrizione: '', campi: { Stato: 'Aperto', 'Data chiusura candidature': '16 Gennaio 2027 23:59', 'Area geografica': 'Veneto', 'Ente di riferimento': 'Comune di Malo', 'Numero di posti': '1', ...x } });
  assert.equal(giornoBando('16 Gennaio 2027 23:59'), '2027-01-16');
  const a = annuncioDaBando(b(), '2026-12-22').annuncio;
  assert.deepEqual([a.ral.da, a.ral.a, a.pubblico.cifra, a.pubblico.scade, a.contratto], [26255, null, 'dalla tabella del contratto pubblico', '2027-01-16', 'Indeterminato']);
  assert.equal(annuncioDaBando(b({ 'Corrispettivo minimo annuo': '26.726€' }), '2026-12-22').annuncio.pubblico.cifra, 'dal bando');
  assert.equal(annuncioDaBando(b(), '2027-01-17').annuncio, null);
  assert.equal(annuncioDaBando(b({}, 'CONCORSO PER N. 1 DIRIGENTE TECNICO'), '2026-12-22').motivo, 'senza cifra');
  assert.equal(annuncioDaBando(b({ 'Data chiusura candidature': '31 Dicembre 2040 23:59' }), '2026-12-22').annuncio.pubblico.scade, null);
});
