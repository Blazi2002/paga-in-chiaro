import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analizza, parseNumero, emailRichiestaRal } from '../src/analyzer.js';

const close = (a, b) => Math.abs(a - b) < 0.01;

test('numeri all’italiana', () => {
  assert.equal(parseNumero('30.000'), 30000);
  assert.equal(parseNumero('1.646,17'), 1646.17);
  assert.equal(parseNumero('23.500'), 23500);
  assert.equal(parseNumero('35', true), 35000);
  assert.equal(parseNumero('10,50'), 10.5);
});

test('RAL secca con CCNL senza livello', () => {
  const r = analizza('Inserimento diretto a tempo indeterminato (CCNL Metalmeccanico) con RAL di € 35.000.');
  assert.equal(r.bollino, 'verde');
  assert.equal(r.cifra.da, 35000);
  assert.equal(r.cifra.periodo, 'anno');
  assert.equal(r.ccnl.id, 'metalmeccanico');
  assert.equal(r.ccnl.livello, null);
});

test('retribuzione mensile per 13 mensilità', () => {
  const r = analizza('Si offre: Contratto con inquadramento secondo il CCNL Panificazione, con una retribuzione lorda mensile di 1.646,17 € per 13 mensilità.');
  assert.equal(r.bollino, 'verde');
  assert.ok(close(r.cifra.da, 1646.17));
  assert.equal(r.cifra.periodo, 'mese');
  assert.equal(r.cifra.tipo, 'lordo');
  assert.equal(r.cifra.mensilita, 13);
  assert.equal(r.ccnl.conTabella, false);
  assert.ok(r.note.some((n) => n.includes('Panificazione')));
});

test('fascia RAL normale', () => {
  const r = analizza('Inquadramento: Contratto di assunzione tempo indeterminato CCNL Commercio RAL 40.000 - 50.000 Orario di Lavoro: Full Time');
  assert.equal(r.bollino, 'verde');
  assert.equal(r.cifra.da, 40000);
  assert.equal(r.cifra.a, 50000);
});

test('fascia troppo larga', () => {
  const r = analizza('Progetto enterprise con lunga visibilità. RAL indicativa: € 30.000 – €48.000. Modalità di lavoro ibrida.');
  assert.equal(r.bollino, 'giallo');
  assert.equal(r.cifra.a, 48000);
});

test('solo tetto massimo', () => {
  const r = analizza('Contratto a tempo indeterminato, pacchetto economico con RAL indicativamente fino a 55.000€ e auto aziendale.');
  assert.equal(r.bollino, 'giallo');
  assert.equal(r.cifra.da, null);
  assert.equal(r.cifra.a, 55000);
});

test('formati con la k', () => {
  assert.deepEqual([analizza('Offriamo RAL 30/35k e buoni pasto, sede Milano.').cifra.da, analizza('Offriamo RAL 30/35k e buoni pasto, sede Milano.').cifra.a], [30000, 35000]);
  assert.equal(analizza('Contratto diretto in azienda. RAL: 22 K. Full time.').cifra.da, 22000);
  assert.equal(analizza('Assunzione a tempo determinato di un anno; RAL 28-35K. Orario full time.').cifra.da, 28000);
});

test('sotto il minimo del CCNL Commercio', () => {
  const r = analizza('Magazziniere\nCCNL Commercio, IV livello, full time 40 ore settimanali. RAL 23.500 €.');
  assert.equal(r.ccnl.livello, 'IV');
  assert.equal(r.confronto.esito, 'sotto');
  assert.equal(r.bollino, 'rosso');
  assert.equal(r.sottoMinimo, true);
  assert.ok(close(r.confronto.minimo, 1816.68 * 14));
  assert.ok(r.confronto.differenza < -1900);
});

test('Confesercenti riconosciuto ma senza tabella', () => {
  const r = analizza('Tempo determinato con scopo assuntivo CCNL COMMERCIO - CONFESERCENTI - CNEL HO12, livello IV, RAL indicativa per full time 23.500. Sede di lavoro: Genova.');
  assert.equal(r.ccnl.conTabella, false);
  assert.equal(r.cifra.da, 23500);
  assert.equal(r.confronto, null);
});

test('nessuna cifra e formule vaghe: rosso', () => {
  const r = analizza('Cerchiamo addetto vendite. Retribuzione commisurata all’esperienza. Ambiente giovane e dinamico. Pubblicato il 15/12/2026 ai sensi del D.Lgs. 96/2026.');
  assert.equal(r.bollino, 'rosso');
  assert.equal(r.cifra, null);
  assert.ok(r.vaghe.length > 0);
  assert.match(r.vaghe[0], /esperienza/);
});

test('contratto e livello senza cifra: giallo con stima', () => {
  const r = analizza('Operaio specializzato. CCNL Metalmeccanico industria, livello C2, retribuzione in linea con il CCNL.');
  assert.equal(r.bollino, 'giallo');
  assert.equal(r.confronto.esito, 'stima');
  assert.ok(close(r.confronto.minimi.anno, 2064.88 * 13));
});

test('part-time con ore: minimo riproporzionato', () => {
  const r = analizza('Commessa part time 20 ore settimanali, CCNL Commercio V livello, 900 € lordi al mese.');
  assert.equal(r.cifra.periodo, 'mese');
  assert.equal(r.confronto.partTime, 20);
  assert.ok(close(r.confronto.minimo, 1689.63 / 2));
  assert.equal(r.confronto.esito, 'ok');
});

test('cifra netta: giallo', () => {
  const r = analizza('Cameriere per ristorante in centro. Stipendio 1.500 € netti al mese, vitto incluso.');
  assert.equal(r.bollino, 'giallo');
  assert.equal(r.cifra.tipo, 'netto');
});

test('paga oraria', () => {
  const r = analizza('Addetto pulizie, 10 €/ora lordi, turni mattutini.');
  assert.equal(r.cifra.periodo, 'ora');
  assert.equal(r.cifra.da, 10);
});

test('fascia mensile', () => {
  const r = analizza('Operatore call center, compenso 800 - 1.200 €/mese più incentivi.');
  assert.equal(r.cifra.periodo, 'mese');
  assert.equal(r.bollino, 'verde');
});

test('tirocinio: niente confronto', () => {
  const r = analizza('Stage di 6 mesi in ufficio marketing, rimborso spese 800 € al mese. CCNL Commercio III livello per eventuale assunzione.');
  assert.equal(r.confronto, null);
  assert.ok(r.note.some((n) => n.includes('tirocinio')));
});

test('altro contratto riconosciuto', () => {
  const r = analizza('Addetto vendita, inserimento in somministrazione con stipendio fisso, 5 Livello Ccnl telecomunicazioni. Orario full time.');
  assert.ok(r.note.some((n) => n.includes('Telecomunicazioni')));
});

test('email per chiedere la RAL', () => {
  const t = emailRichiestaRal('Addetto vendite\nRetribuzione commisurata all’esperienza.');
  assert.ok(t.includes('“Addetto vendite”'));
  assert.ok(t.includes('D.Lgs. 96/2026'));
});

test('casi reali: quote, buoni pasto, formati misti', () => {
  assert.equal(analizza('Percorso formativo. La partecipazione prevede una quota di iscrizione di circa 8.900 €. Alloggio incluso.').cifra, null);
  assert.equal(analizza('Apprendistato retribuito. - Buoni pasto: 6 € di buoni pasto per ogni giornata di attività formativa.').cifra, null);
  assert.equal(analizza('Stage di 6 mesi, Indennità di tirocinio + buoni pasto da 8,00 euro. Orario full time.').cifra, null);
  assert.equal(analizza('Lunch voucher valued at 8€ per day worked. Great team in Milan.').cifra, null);
  const eng = analizza('Annual gross salary (RAL) starting at €53,000-€56,000 + MBO. Company car.');
  assert.deepEqual([eng.cifra.da, eng.cifra.a, eng.cifra.tipo], [53000, 56000, 'lordo']);
  const r = analizza('Capacità di lavorare in team. Range di RAL : 38-45000€');
  assert.deepEqual([r.cifra.da, r.cifra.a], [38000, 45000]);
  const t = analizza('Docker e CI/CD. - RAL in un range tra i 35.000€ e i 45.000€ - Modalità ibrida');
  assert.deepEqual([t.cifra.da, t.cifra.a], [35000, 45000]);
  const n = analizza('IV Livello CCNL Turismo. - Retribuzione: netto mensile indicativo compreso tra € 1.800 e € 1.900, commisurato all’esperienza.');
  assert.equal(n.cifra.tipo, 'netto');
  const m = analizza('Retribuzione commisurata all’esperienza, con RAL minima garantita di 19.000 € . Sistema premiante.');
  assert.equal(m.cifra.a, null);
  const f = analizza('Retribuzione Annua Lorda (RAL) commisurata all’esperienza, indicativamente compresa tra € 55.000 e € 60.000.');
  assert.equal(f.cifra.tipo, 'lordo');
});

test('casi reali in inglese', () => {
  assert.equal(analizza('Qonto has grown to 1,700 Qontoers serving over 750,000 customers across 8 European countries.').cifra, null);
  const u = analizza('Salary: up to €88,000 gross per annum. This range is set using objective criteria.');
  assert.deepEqual([u.cifra.da, u.cifra.a], [null, 88000]);
  const v = analizza('estimated base salary (RAL) for this role ranging from €40.000 to € 50.000 gross per year');
  assert.deepEqual([v.cifra.da, v.cifra.a], [40000, 50000]);
});

test('compensi a seduta e fasce senza valuta sul primo numero', () => {
  assert.equal(analizza('Per le sedute di assessment ricevi 40 € ciascuna, per quelle di mantenimento 30 €.').cifra, null);
  const r = analizza('Potrai guadagnare 3000-3500 € al mese con un impegno part-time.');
  assert.deepEqual([r.cifra.da, r.cifra.a, r.cifra.periodo], [3000, 3500, 'mese']);
});

test('euro con il punto: "da €. 38.000 a €. 43.000"', () => {
  const r = analizza('Condizioni: - Retribuzione Annua Lorda: da €. 38.000 a €. 43.000 e Premio Aziendale Variabile');
  assert.deepEqual([r.cifra.da, r.cifra.a, r.cifra.tipo], [38000, 43000, 'lordo']);
});

test('401K è un piano pensione, non uno stipendio', () => {
  assert.equal(analizza('We offer a comprehensive Health Benefits package and 401K retirement plan so you can take care of yourself.').cifra, null);
  assert.equal(analizza('Benefits include a 401(k) with company match and paid time off.').cifra, null);
  assert.equal(analizza('Skills: 10k users served, 5k requests per second. Great team.').cifra, null);
  assert.equal(analizza('Offriamo RAL 30/35k e buoni pasto.').cifra.da, 30000);
});

test('dollari ignorati e paga giornaliera', () => {
  const e = analizza('💰 €80,000–120,000 (Italy) / $150,000–200,000 (US) gross per year, commensurate with experience.');
  assert.deepEqual([e.cifra.da, e.cifra.a], [80000, 120000]);
  const g = analizza('Part-time, Somministrazione Retribuzione: €50,00 - €90,00 al giorno Benefit: pasti');
  assert.deepEqual([g.cifra.da, g.cifra.a, g.cifra.periodo], [50, 90, 'giorno']);
});

test('entità HTML e indennità aggiuntive', async () => {
  const { htmlInTesto } = await import('../src/extract.js');
  assert.equal(htmlInTesto('RAL 55.000 € &#8211; 60.000 €'), 'RAL 55.000 € – 60.000 €');
  assert.equal(htmlInTesto('dell&amp;#8217;azienda'), 'dell’azienda');
  const c = analizza(htmlInTesto('Benefit &#8211; RAL 55.000 € &#8211; 60.000 € + welfare')).cifra;
  assert.equal(c.da, 55000); assert.equal(c.a, 60000);
  assert.equal(analizza('Contratto a tempo indeterminato. Indennità aggiuntiva di €500 mensili per le trasferte.').cifra, null);
});

test('"7, 72 euro all\'ora" è 7,72 €/ora', () => {
  const c = analizza("CCNL pulizie industriali 1^ livello Retribuzione 7, 72 euro lordi all'ora").cifra;
  assert.equal(c.da, 7.72); assert.equal(c.periodo, 'ora');
});

test('"14 monthly installments" vale come 14 mensilità', () => {
  const c = analizza('the starting gross monthly full-time salary (14 monthly installments) is expected, ranging approximately between € 1491 and € 1600').cifra;
  assert.equal(c.mensilita, 14);
});

test('verifica Tetra Pak e Brembo: refuso nei decimali e bonus non scambiato per stipendio', () => {
  const t = analizza('Gross annual base salary range: Eur 34.000,200 - 48.855,00 Variable pay');
  assert.deepEqual([Math.round(t.cifra.da), Math.round(t.cifra.a), t.cifra.periodo], [34000, 48855, 'anno']);
  const b = analizza('Level B2 of the CCNL, depending on seniority and skills. - Performance Bonus €6,000 (average gross amount)');
  assert.equal(b.cifra, null);
  const c = analizza('RAL a partire da € 27.768,52 (minimo previsto dal CCNL). Premio di risultato fino a 3.000 €');
  assert.equal(Math.round(c.cifra.da), 27769);
});

test('fascia scritta con EUR davanti a entrambe le cifre (BCG)', () => {
  const t = analizza('The base salary range for this role is EUR 84.000,00 - EUR 90.000,00. Employees may');
  assert.deepEqual([t.cifra.da, t.cifra.a], [84000, 90000]);
});

test('leva 1: formati recuperati dagli annunci scartati', () => {
  const c = (t) => { const x = analizza('Cerchiamo una persona per il nostro team. ' + t).cifra; return x ? [x.da, x.a, x.periodo] : null; };
  assert.deepEqual(c('Ticket Restaurant RAL 28/30K Annuncio valido'), [28000, 30000, 'anno']);
  assert.deepEqual(c('RAL: da 22 000 a 50 000 in base alla seniority'), [22000, 50000, 'anno']);
  assert.deepEqual(c('RAL base Full-Time 20 - 23.5K + bonus'), [20000, 23500, 'anno']);
  assert.deepEqual(c('RAL 28.0000 - 32.0000 € - Ticket € 8,00'), [28000, 32000, 'anno']);
  assert.deepEqual(c('Salary range : 25 000€ - 35 000€ Who we are'), [25000, 35000, 'anno']);
  assert.deepEqual(c("Inquadramento e retribuzione commisurati all'esperienza maturata (23-26K); Ambiente"), [23000, 26000, 'anno']);
  assert.deepEqual(c('Contratto a tempo indeterminato RAL di € 40.000 anno - Provvigioni (fino a € 20.000,00)'), [40000, 40000, 'anno']);
  assert.deepEqual(c('Offriamo 45K + variabile'), [45000, 45000, 'anno']);
  assert.deepEqual(c('package 50K'), [50000, 50000, 'anno']);
  assert.deepEqual(c('budget RAL 40k più welfare'), [40000, 40000, 'anno']);
  assert.deepEqual(c('Retribuzione annua lorda tra 30 e 35 mila euro'), [30000, 35000, 'anno']);
  assert.deepEqual(c('RAL 35-45k'), [35000, 45000, 'anno']);
  assert.deepEqual(c('Salary: €45k–55k'), [45000, 55000, 'anno']);
  assert.deepEqual(c('salary 40,000–50,000 EUR'), [40000, 50000, 'anno']);
  assert.deepEqual(c('retribuzione: 2.800 € lordi mensili x 14'), [2800, 2800, 'mese']);
  // stage: il rimborso spese mensile è il compenso
  assert.deepEqual(c('Stage di 6 mesi. Cosa offriamo: rimborso spese di 800 € lordi/mese + mensa'), [800, 800, 'mese']);
  // restano fuori: netto, budget di progetto, dollari, rimborsi per trasferte, ticket
  assert.equal(analizza('Cerchiamo una persona. Stage di 6 mesi. Rimborso spese di 800 € netti/mese.').cifra.tipo, 'netto');
  assert.equal(c('Gestirai un budget 40k per il progetto annuale'), null);
  assert.equal(c('salary up to $120,000'), null);
  assert.equal(c('Consulente commerciale, rimborso spese di 300 € mensili per trasferte'), null);
  assert.equal(c('Buoni pasto: ticket restaurant da 8 € al giorno'), null);
});

test('"compreso tra i 40 e i 50K" è una fascia 40-50K', () => {
  const x = analizza("Inquadramento e retribuzione commisurati all'esperienza maturata. compreso tra i 40 e i 50K Annuncio valido").cifra;
  assert.deepEqual([x.da, x.a], [40000, 50000]);
});

test('leva 1: formati della lista già riconosciuti', () => {
  const c = (t) => { const x = analizza('Cerchiamo una persona per il nostro team. ' + t).cifra; return x ? [x.da, x.a, x.periodo] : null; };
  assert.deepEqual(c('Ral 35/45K'), [35000, 45000, 'anno']);
  assert.deepEqual(c('RAL 35k–45k'), [35000, 45000, 'anno']);
  assert.deepEqual(c('range 40/50K'), [40000, 50000, 'anno']);
  assert.deepEqual(c('RAL fino a 50k'), [null, 50000, 'anno']);
  assert.deepEqual(c('RAL da 40k'), [40000, null, 'anno']);
  assert.deepEqual(c('RAL: 45.000 + bonus'), [45000, 45000, 'anno']);
  assert.deepEqual(c('Compensation range: 50.000 - 60.000 EUR gross per year'), [50000, 60000, 'anno']);
  assert.deepEqual(c('Cosa offriamo:\n- contratto a tempo indeterminato\n- RAL 32.000-36.000 €'), [32000, 36000, 'anno']);
  assert.deepEqual(c('What we offer\n• Base salary €55,000 – €65,000'), [55000, 65000, 'anno']);
});

test('verifica fase B: budget di formazione e sconti viaggio non sono stipendio (Doctrine, WeRoad)', () => {
  assert.equal(analizza('A genuine focus on individual and collective learning, with a €750 annual budget for any training you choose.').cifra, null);
  assert.equal(analizza('A free WeRoad trip every year – Choose your dream destination with €1,200/year travel discount or more.').cifra, null);
  const x = analizza('SALARY RANGE: €25.000 to €30.000 gross/year. A free trip every year with €1,200/year travel discount.').cifra;
  assert.deepEqual([x.da, x.a], [25000, 30000]);
});

test('cifra dichiarata per un altro paese: non è la RAL italiana', () => {
  const r = analizza('Application Security Engineer, Milan or Madrid. Discover life at TheFork. Starting salary in Spain : € 75 000 gross per year (full-time).');
  assert.equal(r.cifra, null);
  const ok = analizza('Software Engineer a Milano. Starting salary in Italy: € 45 000 gross per year.');
  assert.equal(ok.cifra.da, 45000);
});

test('OTE (fisso + variabile a obiettivo) non è la RAL: si prende il fisso, o niente', () => {
  const bari = analizza('Cosa offriamo: - Contratto CCNL del Commercio - Retribuzione fissa: €24.500 - 🎯OTE: €40.000 - €60.000 - Contributo carburante');
  assert.equal(bari.cifra.da, 24500);
  assert.equal(bari.cifra.a, 24500);
  const soloOte = analizza('Competitive compensation package, with an indicative OTE (on target earning) of €80,000–€100,000, depending on experience.');
  assert.equal(soloOte.cifra, null);
  const ote2 = analizza('Fascia di retribuzione annua: fisso 35K+ commissioni (OTE 50K - 70K uncapped).');
  assert.equal(ote2.cifra.da, 35000);
});

test('i numeri dentro un indirizzo web non sono cifre ("…/rs/503-FAP-074/…")', () => {
  const r = analizza('You can learn more here https://go.chainalysis.com/rs/503-FAP-074/images/Interview%20Accommodations%20Request.pdf. We can’t wait to meet you.');
  assert.equal(r.cifra, null);
});

test('fascia in dollari prima di quella in euro: "USD 90-105k … EUR 55-65k for those based in Europe"', () => {
  const r = analizza('A compensation range for this position is USD 90-105k per year for US-based employees, EUR 55-65k for those based in Europe, GBP 55-65k for those in the UK.');
  assert.notEqual(r.cifra?.da, 90000);
});

test("migliaia con l'apostrofo: \"RAL EUR 35'000-45'000\"", () => {
  const r = analizza("Per questa posizione, offriamo: - RAL EUR 35'000-45'000. - Contratto a tempo indeterminato (CCNL Commercio/Terziario)");
  assert.equal(r.cifra.da, 35000);
  assert.equal(r.cifra.a, 45000);
  assert.equal(r.cifra.periodo, 'anno');
});

test('verifica del 19/12: OTE scritto dopo la fascia ("€38,000 – €43,000 OTE") non è la RAL', () => {
  assert.equal(analizza('- Annual salary range: €38,000 – €43,000 OTE - Equity package: align your growth').cifra, null);
  assert.equal(analizza('Retribuzione: fisso 28-30k + variabile senza tetto, OTE 37-43k').cifra.da, 28000);
});

test('verifica del 19/12: decimali all\'inglese nelle cifre orarie ("€8.32+ all’ora", "9.50 € all’ora")', () => {
  assert.equal(analizza('Retribuzione: €8.32+ all’ora').cifra.da, 8.32);
  assert.equal(analizza('Retribuzione: 9.50 € lordi all’ora').cifra.da, 9.5);
  assert.equal(analizza('Retribuzione: 1.500 € lordi al mese').cifra.da, 1500); // le migliaia col punto restano migliaia
});

test('misura cifre 21/12, n. 22: "between EUR 100.000 gross and EUR 125.000 gross per year" è una fascia', () => {
  const c = analizza('The expected base salary remuneration range for these positions is between EUR 100.000 gross and EUR 125.000 gross per year.').cifra;
  assert.equal(c.da, 100000);
  assert.equal(c.a, 125000);
  assert.equal(c.periodo, 'anno');
  assert.equal(c.tipo, 'lordo');
});
