// Verifica indipendente di Christian del 20/12 (30 annunci a caso): ogni errore è un test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { trovaLuogo, scegliLuogo, luogoDaUrl } from '../src/geo.js';
import { trovaSettore } from '../src/settori.js';
import { trovaModalita, tempoParziale, RIFERITA_TEMPO_PIENO } from '../src/extract.js';
import { scaduto } from '../src/scadenze.js';
import { analizza } from '../src/analyzer.js';
import { normalizza } from '../src/normalizza.js';

test('1. "Friuli Venezia Giulia" non è Venezia; con la sigla UD è la provincia di Udine', () => {
  assert.deepEqual(trovaLuogo('Friuli-Venezia Giulia | Italy'), { comune: null, sigla: null, provincia: null, regione: 'Friuli-Venezia Giulia' });
  assert.equal(trovaLuogo('Friuli-Venezia Giulia, UD, IT').sigla, 'UD');
  assert.equal(trovaLuogo('Brand Expert - Friuli Venezia Giulia').regione, 'Friuli-Venezia Giulia');
  assert.equal(trovaLuogo('Valle d\'Aosta, Italy').comune, null);
  assert.equal(trovaLuogo('Provincia di Forlì-Cesena').comune, null);
  assert.equal(trovaLuogo('Monza e Brianza, Lombardia').sigla, 'MB');
  assert.equal(trovaLuogo('Venezia, Veneto').comune, 'Venezia');
  assert.equal(trovaLuogo('Aosta, Valle d\'Aosta').comune, 'Aosta');
});

test('2. azienda con una sola sede (Centro Cardiologico Monzino): il comune è la sede', () => {
  assert.equal(scegliLuogo({ luogo: 'Italia', titolo: 'DIRIGENTE MEDICO ANESTESISTA', url: 'https://www.cardiologicomonzino.it/it/annunci-lavoro/2026/11/24/dirigente-medico-anestesista/509/', sede: 'Milano' }).comune, 'Milano');
});

test('3. il luogo si legge anche dall\'indirizzo (ITA Airways …/job/Roma-…-RM/)', () => {
  assert.equal(scegliLuogo({ luogo: 'Italia', titolo: 'Phase In/Out Specialist', url: 'https://career.ita-airways.com/job/Roma-Phase-InOut-Specialist-RM/1330451155/' }).comune, 'Roma');
  assert.equal(luogoDaUrl('https://www.randstad.it/offerte-lavoro/autista-patente-cecqc-mfnb_civitavecchia_fcc03365-b111-4a2b-9c1f-1234567890ab/').comune, 'Civitavecchia');
  assert.equal(luogoDaUrl('https://careers.capgemini.com/job/Pomigliano-DArco-DFMEA-Engineer/1461114633/').comune, "Pomigliano d'Arco");
  assert.equal(luogoDaUrl('https://careers.ey.com/ey/job/Sales-Manager/123/'), null);
  // un comune dall'indirizzo che contraddice la regione del campo non vale
  assert.equal(scegliLuogo({ luogo: 'Sicilia, Italia', url: 'https://career.ita-airways.com/job/Roma-Phase-InOut-Specialist-RM/1/' }).regione, 'Sicilia');
});

test('luoghi: comuni bilingui, nomi senza apostrofo, frazioni note, "Città di Castello"', () => {
  assert.equal(trovaLuogo('Bolzano BZ, IT').comune, 'Bolzano/Bozen');
  assert.equal(trovaLuogo('Brunico BZ, IT').comune, 'Brunico/Bruneck');
  assert.equal(trovaLuogo('Bolzano (Bozen), Italia').comune, 'Bolzano/Bozen');
  assert.equal(trovaLuogo('Città di Castello, Umbria, IT').comune, 'Città di Castello');
  assert.equal(trovaLuogo('Casirate Dadda | IT, BG, Casirate Dadda | Italia').comune, "Casirate d'Adda");
  assert.equal(trovaLuogo('Mestre VE, IT').comune, 'Venezia');
  assert.equal(trovaLuogo('Passo Corese | IT, RI, Passo Corese | Italia').comune, 'Fara in Sabina');
  assert.equal(trovaLuogo('Agrate, MB, IT').comune, 'Agrate Brianza');
});

test('4. un ruolo con sede fisica non è "Da remoto" per una parola nel testo', () => {
  const testo = 'Night Auditor at Mama Shelter Lake Como. Our booking system allows remote check-in for guests. Part time 20 h.';
  assert.equal(trovaModalita(testo, {}, { sedeFisica: true }), 'In sede');
  assert.equal(trovaModalita('We offer remote access to training videos.'), 'In sede');
  assert.equal(trovaModalita('This is a remote position, open to candidates in Italy.'), 'Da remoto');
  assert.equal(trovaModalita('Lavoro da remoto con 2 giorni in remoto a settimana'), 'Ibrido');
  assert.equal(trovaModalita('Full remote, ovunque in Italia', {}, { sedeFisica: true }), 'Da remoto');
  assert.equal(trovaModalita('Remote', { remoto: true }, { sedeFisica: true }), 'In sede');
  const a = normalizza({ fonte: 'diretto', idEsterno: 'n1', azienda: 'Accor Italia', titolo: 'Night Auditor (M/F/NB) PART TIME', luogo: 'MAMA SHELTER LAKE COMO, Como, Italy', url: 'https://careers.accor.com/global/en/job/night-auditor-m-f-nb-part-time-in-mama-shelter-lake-como-como-italy-jid-120472', testo: 'Gross annual salary: €27,000 – €28,500,(AL 100%) depending on experience. Contract: Part time 20 h permanent. Remote check-in for guests.' }).annuncio;
  assert.equal(a.modalita, 'In sede');
  assert.equal(a.area, 'Ristorazione e turismo');
  assert.equal(a.partTime, true);
  assert.equal(a.ral.tempoPieno, true); // 13. la cifra è riferita al tempo pieno
});

test('5-11. settori: la causa di ciascun errore', () => {
  const casi = {
    'Controlling & Reporting Specialist (f/m/d)': 'Finanza e amministrazione', // "reporting" conteneva "portin" (portinaio)
    'Senior Manager - Public Sector - Assurance Area Nord Italia': 'Finanza e amministrazione', // "assurance" contava solo a inizio titolo
    'Phase In/Out Specialist': 'Ingegneria e R&D', // nessuna regola per l'aviazione
    "Consulente d'arredo": 'Negozi e supermercati', // "consulente" → Consulenza
    'Brand Expert - Friuli Venezia Giulia': 'Negozi e supermercati', // "brand" → Marketing prima della regola promoter
    'Night Auditor (M/F/NB) PART TIME': 'Ristorazione e turismo', // "audit" → Finanza
    'CONSULENTE DEL LAVORO': 'HR, legale e uffici',
    'Consulente Applicativo WMS Senior': 'Tech e IT',
    'CONSULENTE IMMOBILIARE': 'Vendite e business',
    'Amministratore di sistema Linux': 'Tech e IT',
    'Quality Assurance Specialist': 'Ingegneria e R&D',
  };
  for (const [t, s] of Object.entries(casi)) assert.equal(trovaSettore(t), s, t);
});

test('settori: niente parole trovate dentro altre parole', () => {
  assert.notEqual(trovaSettore('Reporting Analyst'), 'Pulizie e servizi');
  assert.notEqual(trovaSettore('Accreditation Specialist'), 'Finanza e amministrazione');
  assert.notEqual(trovaSettore('Service Provider Manager'), 'Logistica e magazzino'); // "rider"
  assert.notEqual(trovaSettore('Implant Specialist'), 'Produzione e operai'); // "plant"
  assert.notEqual(trovaSettore('Spesa online'), 'Logistica e magazzino'); // "pesa"
  assert.notEqual(trovaSettore('Laureato Politecnico'), 'Tecnici ed edilizia'); // "tecnico"
});

test('12. data già passata nel titolo o accanto a una scadenza → scaduto', () => {
  const oggi = '2026-12-20';
  assert.match(scaduto({ titolo: 'Recruiting Day Manpower per Biofarma Group - 20 NOVEMBRE', oggi }), /20 NOVEMBRE/);
  assert.match(scaduto({ titolo: 'Operaio', testo: 'Candidature entro il 30/11/2026', oggi }), /30\/11\/2026/);
  assert.match(scaduto({ titolo: 'Operaio', testo: 'I colloqui si terranno il 12 dicembre presso la sede', pubblicato: '2026-12-01', oggi }), /12 dicembre/);
  assert.equal(scaduto({ titolo: 'Open Day 15 gennaio', pubblicato: '2026-12-10', oggi }), null);
  assert.equal(scaduto({ titolo: 'Operaio', testo: 'Annuncio valido fino a: 31-Dec-2026', oggi }), null);
  assert.equal(scaduto({ titolo: 'Addetto (L. 68/99)', testo: 'Data di pubblicazione: 07 dicembre 2026', oggi }), null);
  assert.equal(scaduto({ titolo: 'Turno 2/3', oggi }), null);
});

test('13. "(AL 100%)" accanto alla cifra: riferita al tempo pieno', () => {
  assert.ok(RIFERITA_TEMPO_PIENO.test('Gross annual salary: €27,000 – €28,500,(AL 100%) depending on experience'));
  assert.ok(!RIFERITA_TEMPO_PIENO.test('RAL 27.000 € più il 100% di welfare'));
});

test('14. part-time riconosciuto (ore, titolo) e non quando l\'annuncio offre anche il full-time', () => {
  assert.equal(tempoParziale('Addetto Pulizie (m/f/x) - Milano', 'Retribuzione 7° Livello CCNL Commercio: € 751,56 lordi mensili (su 21h, 14 mensilità).'), true);
  assert.equal(tempoParziale('Night Auditor PART TIME', ''), true);
  assert.equal(tempoParziale('Commesso', 'Contratto part-time 24 ore settimanali'), true);
  assert.equal(tempoParziale('Commesso', 'Possibilità di full-time o part-time'), false);
  assert.equal(tempoParziale('Addetto Full Time', 'anche part-time'), false);
  assert.equal(tempoParziale('Operaio', 'Contratto a tempo pieno, 40 ore settimanali'), false);
});

test('Target Italia: "circa 900€ a trimestre" è il bonus, non lo stipendio', () => {
  assert.equal(analizza('CCNL Commercio, 5° livello, con 14 mensilità; - Bonus al raggiungimento di KPI trimestrali (circa 900€ a trimestre); - Buoni pasto da 5,20€ al giorno').cifra, null);
  assert.equal(analizza('RAL di 23.800€ in 14 mensilità; - Bonus al raggiungimento di KPI trimestrali (circa 900€ netti a trimestre)').cifra.da, 23800);
});

test('14. la scheda mostra "Part-time" e, se serve, che la cifra è riferita al tempo pieno', async () => {
  const { scheda } = await import('../src/cerca.js');
  const base = { id: 'x', titolo: 'Addetto Pulizie', azienda: 'Aldi Italia', citta: 'Milano', provincia: 'MI', modalita: 'In sede', benefit: [], url: 'https://example.com/1' };
  const pt = scheda({ ...base, partTime: true, ral: { da: 751.56, a: 751.56, periodo: 'mese', tipo: 'lordo', mensilita: 14 } });
  assert.match(pt, /<span class="pt">Part-time<\/span>/);
  assert.match(pt, /lordi al mese, 14 mensilità, part-time/);
  const pieno = scheda({ ...base, partTime: true, ral: { da: 27000, a: 28500, periodo: 'anno', tipo: 'lordo', tempoPieno: true } });
  assert.match(pieno, /riferita al tempo pieno \(il posto è part-time\)/);
  assert.doesNotMatch(scheda({ ...base, partTime: false, ral: { da: 30000, a: 30000, periodo: 'anno', tipo: 'lordo' } }), /Part-time/);
});

test('14. part-time: campo strutturato, ore, contratto, e la cifra riferita al tempo pieno non conta come full-time', () => {
  assert.equal(tempoParziale('ADDETTI/E MENSA', 'In presenza / Da remoto: In presenza - Part time / Tempo pieno: Part time - Disponibilità'), true);
  assert.equal(tempoParziale('ADDETTO/A PULIZIE', 'Part time / Tempo pieno: Tempo pieno - Orario di lavoro Part-time 12,5 ore settimanali'), true);
  assert.equal(tempoParziale('Receptionist', 'contratto part time a tempo determinato. Retribuzione su base full-time, pari a € 35.650 annui.'), true);
  assert.equal(tempoParziale('Addetti/e Vendita Bolzano', 'Offriamo contratto Part-Time, Tempo Determinato. La RAL indicata è riferita a un impiego full time e sarà riparametrata'), true);
  assert.equal(tempoParziale('Area Manager', 'The base salary listed corresponds to working on a full-time basis. For part-time hours, the salary will be prorated.'), false);
  assert.equal(tempoParziale('Addetto centrale operativa', 'in orario full-time o part-time dal lunedì al venerdì di 30 ore settimanali'), false);
  assert.equal(tempoParziale('Sales Assistant UPIM (Bolzano)', 'Luogo di lavoro: Bolzano Part time e Full time Tipologia contratto'), false);
  assert.equal(tempoParziale('Responsabile di sala', 'Tipologia oraria: 30 ore Inquadramento: 4° livello'), true);
  assert.equal(tempoParziale('Thermodynamic Engineer', 'Country All Function All Full or Part Time All Position Level All'), false);
});

test('controllo a mano del 20/12 (100 annunci): il posto di lavoro dichiarato nel testo vince sul campo (sede legale o filiale)', () => {
  assert.equal(scegliLuogo({ luogo: 'ROMA, Italy | IT', testo: 'Sede di lavoro: Fiumicino Aeroporto Tipologia di offerta: contratto' }).comune, 'Fiumicino');
  assert.equal(scegliLuogo({ luogo: 'Rimini, 45, IT', testo: 'Work location: Ozzano dell’Emilia (BO) JOB SUMMARY' }).comune, "Ozzano dell'Emilia");
  const valle = scegliLuogo({ luogo: 'Torino, Piemonte, ITA', testo: '📍 Sede di lavoro Alta Valle Susa (TO) La sede non è servita dai mezzi' });
  assert.equal(valle.comune, null); assert.equal(valle.sigla, 'TO');
  assert.equal(scegliLuogo({ luogo: 'Marino frattocchie, IT, 40' }).comune, 'Marino');
  assert.equal(scegliLuogo({ luogo: 'Milano, MI, IT', testo: 'Filiale UMANA di riferimento: Alzate Brianza' }).comune, 'Milano');
  assert.equal(scegliLuogo({ luogo: 'Friuli-Venezia Giulia, TS, IT', testo: 'da inserire presso la sede di Trieste. La risorsa' }).comune, 'Trieste');
});

test('controllo a mano del 20/12: ristorante non è ibrido per la frase aziendale; "Sede di lavoro: Di persona" è in sede', () => {
  const bk = 'Sede di lavoro: Di persona. Crediamo in un modello di lavoro flessibile e ibrido, ma offriamo anche uffici moderni';
  assert.equal(trovaModalita(bk, {}, { sedeFisica: true }), 'In sede');
  assert.equal(trovaModalita('Crediamo in un modello di lavoro flessibile e ibrido', {}, { sedeFisica: true }), 'In sede');
  assert.equal(trovaModalita('Modalità di lavoro: ibrida', {}, { sedeFisica: true }), 'Ibrido');
  assert.equal(trovaModalita('Crediamo in un modello di lavoro flessibile e ibrido'), 'Ibrido');
});

test('posto dichiarato: la via non è il comune, "Roma o Milano" non toglie il campo, "Full remote" non è un posto', async () => {
  const { luogoDichiarato } = await import('../src/geo.js');
  assert.equal(luogoDichiarato('LUOGO DI LAVORO Via Vicenza 25, 39100 Bolzano BZ AMBITO DI ATTIVITÀ').comune, 'Bolzano/Bozen');
  assert.equal(luogoDichiarato('Sede di lavoro: Viale Lombardia 12, Milano').comune, 'Milano');
  assert.equal(luogoDichiarato('Sede di lavoro : Full remote, ma si prediligono profili su Roma'), null);
  assert.equal(scegliLuogo({ luogo: 'Milano, Lombardia, IT', testo: 'Sede di lavoro: Roma o Milano; - Modalità' }).comune, 'Milano');
});

test('rimisura del 21/12 (100 annunci): luoghi', () => {
  assert.equal(scegliLuogo({ luogo: 'Vigna sul Mar Family Collection | Via Capanno di G. Garibaldi, 20 | Lido di Pomposa | Italy' }).comune, 'Comacchio');
  assert.equal(scegliLuogo({ luogo: 'Spina Family Collection | Via del Campeggio, 99 | Lido di Spina | Italy' }).comune, 'Comacchio');
  assert.equal(scegliLuogo({ luogo: 'Milan | Metropolitan City of Milan | Italy', testo: '📍 Sede di lavoro: Hinterland Nord Milano (area Novate Milanese) 🏭 L’azienda' }).comune, 'Novate Milanese');
  assert.equal(scegliLuogo({ luogo: 'Lombardia, BS, IT', testo: "Sede di lavoro Zone limitrofe a Palazzolo sull'Oglio (BS) Si offre" }).comune, "Palazzolo sull'Oglio");
  const lc = scegliLuogo({ luogo: 'Lecco | Italy', testo: 'Sede di lavoro: provincia di Lecco (LC). Area funzionale' });
  assert.equal(lc.comune, null); assert.equal(lc.sigla, 'LC');
  assert.equal(scegliLuogo({ luogo: 'Milan, Italy', testo: 'Contract Type Permanent Job location: Club Med in Italy or France Contract type: Seasonal' }), null);
  assert.equal(scegliLuogo({ luogo: 'Veneto, VE, IT', testo: "da inserire all'interno del team operativo delle sedi di Venezia . La risorsa" }).comune, 'Venezia');
});

test('misura del 21/12: "Sterility Assurance" è qualità (Ingegneria), non revisione contabile', () => {
  assert.notEqual(trovaSettore('Global Sterility Assurance Lead'), 'Finanza e amministrazione');
  assert.equal(trovaSettore('Senior Manager - Public Sector - Assurance Area Nord Italia'), 'Finanza e amministrazione');
});
