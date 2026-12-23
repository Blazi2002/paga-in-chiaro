import test from 'node:test';
import assert from 'node:assert/strict';
import { analizza } from '../src/analyzer.js';
import { controllaCoerenza, fissoScritto, orarioCorto, esitoControllato, firmaCifra } from '../src/coerenza.js';

// come in normalizza(): cifra dal testo, oppure dal campo strutturato
const dalTesto = (testo) => {
  const a = analizza(testo);
  return controllaCoerenza({ testo, ral: a.cifra, scritto: a.cifra });
};
const dalCampo = (testo, campo) => {
  const a = analizza(testo);
  return controllaCoerenza({ testo, ral: campo, campo, scritto: a.cifra && { ...a.cifra } });
};

test('coerenza cifre (20/12): OTE, on target, commissioni, provvigioni sospendono sempre', () => {
  assert.match(dalCampo('Annual Salary Range: €40.000 - 65.000 OTE (uncapped)', { da: 40000, a: 65000, periodo: 'anno' })?.sospeso, /ote/);
  // casi sbloccati da Christian il 22/12: il fisso è scritto e il variabile è a parte
  assert.equal(dalTesto('Retribuzione: fisso 28-30k + variabile senza tetto, OTE 37-43k')?.extra, true);
  assert.equal(dalTesto('RAL 30.000 € più provvigioni sulle vendite')?.extra, true);
  assert.match(dalTesto('Compenso 2.000 € al mese + commissioni')?.sospeso, /commission/);
});

test('coerenza cifre: "fino a" con una cifra sospende, non le date né la fascia "da… fino a…"', () => {
  assert.match(dalTesto('RAL fino a 35.000 € in base all’esperienza')?.sospeso, /fino a/);
  assert.match(dalTesto('Stipendio 1.500 € lordi al mese, fino a 1.800 € con gli straordinari')?.sospeso, /fino a/);
  assert.equal(dalTesto('RAL: 27.000 - 28.000 € Luogo di lavoro: Montecchio Emilia (RE) Annuncio valido fino a: 31-Dec-2026'), null);
  assert.equal(dalTesto('Retribuzione: € 9 - € 10 Oraria - Industria: GDO - Validità annuncio fino a : 31 dicembre 2026'), null);
  assert.equal(dalCampo('Offriamo una retribuzione da 30.000 fino a 35.000 € lordi annui', { da: 30000, a: 35000, periodo: 'anno' }), null);
});

test('coerenza cifre: variabile/bonus dopo una RAL dichiarata → si pubblica con "+ bonus/variabile"', () => {
  for (const t of [
    'Retribuzione Annua Lorda: da €. 38.000 a €. 43.000 + Bonus Individuale e Premio Aziendale Variabile',
    'RAL: fascia retributiva compresa tra € 23.698 e € 28.000 lordi annui Variabile: sistema incentivante collegato agli obiettivi',
    'Retribuzione annua lorda a partire da 40.000 € - Il Gruppo prevede una componente variabile della remunerazione',
    'Salary range: €55,000 – €73,000 gross/year + bonus, based on experience',
  ]) assert.deepEqual(Object.keys(dalTesto(t) || {}).sort(), ['estratto', 'extra'], t);
});

test('coerenza cifre: variabile/bonus ambiguo o dentro la cifra → sospeso', () => {
  assert.equal(analizza('Previsto un bonus annuale di 5.000 € lordi').cifra, null); // l'analizzatore già non la prende
  assert.match(dalCampo('Offerta: variabile di 12.000 € annui oltre al fisso', { da: 12000, a: 12000, periodo: 'anno' })?.sospeso || '', /sembra il bonus/);
  // dal 23/12 (12:55, regola di Christian): se il testo dice che il variabile è dentro, si pubblica con "variabile compreso"
  const dentro = dalTesto('Total compensation 50.000 € including bonus'); assert.equal(dentro?.compreso, true); assert.equal(dentro?.sospeso, undefined);
  assert.match(dalTesto('Pacchetto complessivo di 45.000 € annui con variabile')?.sospeso || '', /dentro la cifra|variabile/);
  assert.ok(dalTesto('Si offre 35.000 € e un variabile interessante')?.sospeso);
});

test('coerenza cifre: "importo variabile in base alle ore" non è un extra', () => {
  assert.equal(dalTesto('RETRIBUZIONE 7° livello CCNL Commercio: € 644,20 lordi mensili su 18h (14 mensilità), importo variabile in base alle ore'), null);
});

test('coerenza cifre: campo strutturato e testo diversi → sospeso; uguali → ok', () => {
  assert.match(dalCampo('Contabile, ral a partire da 12.000 €. Luogo di lavoro: Roma', { da: 35000, a: 35000, periodo: 'anno' })?.sospeso, /diversi/);
  assert.equal(dalCampo('Retribuzione annua lorda: 40.000 - 45.000 €', { da: 40000, a: 45000, periodo: 'anno' }), null);
  assert.equal(dalCampo('Nessuna cifra nel testo, solo il campo.', { da: 40000, a: 45000, periodo: 'anno' }), null);
});

test('coerenza cifre: una decisione a mano vale solo per la stessa cifra', () => {
  const a = { id: 'x1', ral: { da: 30000, a: 35000, periodo: 'anno' } };
  const controllate = { x1: { esito: 'pubblica', firma: firmaCifra(a.ral) } };
  assert.equal(esitoControllato(controllate, a), 'pubblica');
  assert.equal(esitoControllato(controllate, { ...a, ral: { da: 30000, a: 40000, periodo: 'anno' } }), null);
});

test('normalizza(): annuncio sospeso con OTE dal campo, "+ bonus/variabile" con RAL dichiarata', async () => {
  const { normalizza } = await import('../src/normalizza.js');
  const base = { fonte: 'ashby', idEsterno: '1', azienda: 'Prova', luogo: 'Milano, Italia', url: 'https://example.com/1' };
  const ote = normalizza({ ...base, titolo: 'Account Executive', retribuzione: { da: 40000, a: 65000, periodo: 'anno', origine: 'ashby' }, testo: 'We offer: Annual Salary Range: €40.000 - 65.000 OTE (uncapped). Hybrid work in Milano.' });
  assert.match(ote.annuncio.sospeso, /ote/);
  const bonus = normalizza({ ...base, idEsterno: '2', url: 'https://example.com/2', titolo: 'Analista', testo: 'Condizioni: Retribuzione Annua Lorda: da €. 38.000 a €. 43.000 + Bonus Individuale e Premio Aziendale Variabile. Sede di Milano.' });
  assert.equal(bonus.annuncio.extra, true);
  assert.equal(bonus.annuncio.sospeso, undefined);
});

test('controllo del 21/12: stessi numeri con periodo letto diverso, o testo dentro la fascia del campo, non sono cifre diverse', () => {
  assert.equal(dalCampo('somministrazione; RAL 21K- 23K Orario di lavoro: su tre turni.', { da: 21000, a: 23000, periodo: 'anno' }), null);
  assert.equal(dalCampo('Inquadramento e retribuzione lorda mensile: - 2° livello: € 1.811,11 lordi mensili.', { da: 1811.11, a: 2096.11, periodo: 'mese' }), null);
  assert.match(dalCampo('RAL 24.000-26.000€; welfare da CCNL', { da: 22000, a: 25000, periodo: 'anno' })?.sospeso, /diversi/);
  assert.match(dalCampo('ral a partire da 12.000 €', { da: 35000, a: 35000, periodo: 'anno' })?.sospeso, /diversi/);
});

test('"Orario di lavoro" dopo la cifra non la rende oraria; "lordi orari" sì', () => {
  assert.equal(analizza('RAL 21K- 23K Orario di lavoro: su tre turni').cifra.periodo, 'anno');
  assert.equal(analizza('Retribuzione: 25.000 € Orario: full time').cifra.periodo, 'anno');
  assert.equal(analizza('Paga: 9,75 € lordi orari').cifra.periodo, 'ora');
});

// --- 22/12, 07:13: i tre casi approvati da Christian e, accanto, quelli che restano sospesi ---
test('sospesi, caso 1: fisso scritto e variabile a parte → si pubblica il fisso con "+ variabile"', () => {
  for (const t of [
    'RAL: 25.000 - 27.000 euro + commissioni su eventi procacciati',
    'Gross Annual Salary starting from €32,000 + sales commissions',
    'Retribuzione: RAL base compresa tra € 25.000 e i € 26.000, come da CCNL del Commercio, più provvigioni sul venduto',
    'Range retributivo annuo lordo previsto: € 65.000 – € 80.000, con sistema premiante variabile e bonus annuale',
    'range retributivo lordo indicativo da € 50.000 a € 60.000, commisurato all\'esperienza maturata e una parte variabile del 30%',
    'range retributivo indicativo compreso € 25.000 – € 35.000 + variabile e benefit aziendali',
    'Le salaire annuel pour ce poste est de 39 000,00 € à 47 000,00 € EUR, plus tout bonus applicable',
    'Le salaire annuel pour ce poste est de 55 000 à 65 000 EUR, plus toute prime applicable',
    'Das Jahresgehalt liegt zwischen 60.000,00 € und 92.000,00 € zzgl. etwaiger Boni',
    'Das Jahresgehalt für diese Position beträgt 55.000 - 65.000 EUR zuzüglich eines etwaigen Bonus',
    'Salary Package: - Annual Gross Salary: 43.000 Eur – 55.000 Eur - Performance Bonus: An additional MBO bonus',
  ]) { const r = dalTesto(t); assert.equal(r?.extra, true, t); assert.equal(r?.sospeso, undefined, t); }
});

test('ciò che comprende il variabile esce con "variabile compreso" (23/12); provvigioni dentro e solo massimo restano sospesi', () => {
  for (const t of [
    'Retribuzione globale da 30.000€ a 36.000€ comprensivo di bonus',
    'Pacchetto totale: €40.000 - €48.000 annui lordi (incluso bonus legato alla performance) - Bonus senza tetto',
    'Total Package: between €45.000 and €60.000 (comprising base salary and performance-based variable bonuses)',
    'Range di retribuzione lorda annua comprensiva delle componenti complementari e/o variabili: 45.000 € – 65.000 €',
    'The total compensation package, including gross annual salary, company and/or individual variable components, will be in a range between € 56.000 and € 60.000',
  ]) { const e = dalTesto(t); assert.equal(e?.sospeso, undefined, t); assert.equal(e?.compreso, true, t); }
  for (const t of [
    'RAL 35.000 € comprensiva di provvigioni',
    'RAL fino a 60.000 € + MBO 10%',
  ]) assert.ok(dalTesto(t)?.sospeso, t);
});

test('sospesi, caso 2: "fino a" di un\'altra voce non sospende lo stipendio', () => {
  assert.equal(dalTesto('RAL 26.000€ in 14 mensilità. - Bonus variabile fino a 7.000 € annui')?.extra, true);
  assert.equal(dalTesto('retribuzione annua lorda di 28.400 euro; - compensi variabili fino a 1.800 euro lordi annui')?.extra, true);
  assert.equal(dalTesto('Lomazzo (up to 2 remote working days per week) - Salary range: €32,000-35,000 gross annual salary'), null);
});

test('sospesi, caso 3: campo e testo con periodi diversi ma stessa paga', () => {
  const c = (t, campo, scrittoDaCampo = campo) => { const tt = `Titolo\n${t}`; return controllaCoerenza({ testo: tt, ral: scrittoDaCampo, campo, scritto: analizza(tt).cifra }); };
  assert.equal(c('RAL di 25.000 euro', { da: 11.5, a: 12, periodo: 'ora' })?.sospeso, undefined);
  assert.equal(c('Retribuzione lorda mensile: € 1.689,63 su 14 mensilità', { da: 23000, a: 25000, periodo: 'anno' })?.sospeso, undefined);
  // non tornano: restano sospesi
  assert.ok(c('Retribuzione a partire da 1300€ netti al mese', { da: 8, a: 8, periodo: 'ora' })?.sospeso);
  assert.ok(c('- RAL: 24.000/28.000 €, commisurata all\'esperienza', { da: 1300, a: 1300, periodo: 'mese' })?.sospeso);
  assert.ok(c('RAL: 27k - 30k', { da: 1600, a: 1900, periodo: 'mese' })?.sospeso);
  assert.ok(c('Retribuzione mensile lorda: da 1595 a 1656 euro', { da: 1560, a: 1560, periodo: 'mese' })?.sospeso);
});

test('sospesi: se la cifra comprende il variabile ma la pagina scrive il fisso, vale il fisso', () => {
  assert.deepEqual((({ da, a }) => ({ da, a }))(fissoScritto('retribuzione totale fino a €27.100 lordi annui composta da: - una retribuzione fissa di 26.650 euro lordi annui; - compensi variabili')), { da: 26650, a: 26650 });
  assert.deepEqual((({ da, a }) => ({ da, a }))(fissoScritto('OTE: €36,000 – €45,000 gross per year, of which base salary is €31,320 – €39,150.')), { da: 31320, a: 39150 });
  assert.equal(fissoScritto('RAL 30.000'), null);
});

test('sospesi, caso 3: con un turno corto la paga mensile piena resta sospesa (addetto mensa, 22/12)', () => {
  const t = 'ADDETTO/A MENSA\nCCNL Turismo: 6° livello (retribuzione oraria lorda 8,60 euro) - Orario di lavoro: dal lunedì al venerdì, turni indicativi: 11:30-15:00 - Luogo: Roma';
  const campo = { da: 1390, a: 1490, periodo: 'mese' };
  assert.match(controllaCoerenza({ testo: t, ral: campo, campo, scritto: analizza(t).cifra })?.sospeso, /orario ridotto/);
  assert.equal(orarioCorto('Orario di lavoro: 08.00-12.00 e 14.00-18.00'), false);
  assert.equal(orarioCorto('Orario di lavoro: full time 3 turni (6-14, 14-22, 22-6)'), false);
});

test('cifre: errori della misura del 22/12 su annunci mai visti', async () => {
  const { analizza } = await import('../src/analyzer.js'); const { normalizza } = await import('../src/normalizza.js');
  const cifra = (t) => analizza(`Ruolo\n${t}`).cifra;
  // "gross" lontano dalla cifra, nella stessa frase o in quella prima
  assert.equal(cifra('Pay range: For this position, the initial gross monthly full-time pay (14 monthly payments) is expected to range indicatively between € 1580,09 and € 1580,09 , to be pro-rated').tipo, 'lordo');
  const ohb = 'The gross annual remuneration package will be determined based on the degree of alignment between the candidate’s profile and the requirements of the role, as well as the level of professional experience acquired. The salary range is therefore as follows: €30,000–€60,000';
  assert.equal(cifra(ohb).tipo, 'lordo');
  // ma non quando "lordo" è di un'altra cifra, è in un'altra frase, o si parla di netto
  assert.notEqual(cifra('Premio di 500 euro lordi per i primi mesi di lavoro in azienda e nei punti vendita della rete italiana, poi retribuzione di 30.000 €').tipo, 'lordo');
  assert.notEqual(cifra('We pay gross bonuses to all our people around the world, in every single country and team. Our compensation for this role in the Milan office: € 30.000').tipo, 'lordo');
  assert.notEqual(cifra('The gross to net difference depends on many personal factors that we will explain during the interview, compensation for this role € 30.000').tipo, 'lordo');
  // OTE nella stessa frase: si mostra la base, con "+ variabile"
  const a = normalizza({ fonte: 'x', idEsterno: '1', azienda: 'Esempio', titolo: 'Business Development Manager', url: 'https://esempio.it/lavoro/123', luogo: 'Parma', testo: 'The total target compensation (OTE (On-Target Earnings, ovvero la retribuzione totale prevista al raggiungimento del 100% degli obiettivi) for this role is €35,200 – €44,000 gross per year, of which the base salary range is €17,200 – €26,000. The pay range depends on skills.' }).annuncio;
  assert.deepEqual([a.ral.da, a.ral.a, a.extra, a.sospeso], [17200, 26000, true, undefined]);
});

test('cifra che comprende premi o variabile: formule trovate il 22/12 in tutte le fonti', async () => {
  const { sospettoVariabile } = await import('../src/coerenza.js');
  const easy = 'The gross annual salary (RAL) for a full-time role ranges from €38,000 to €45,000, paid in 14 monthly salaries, depending on professional experience and specialist expertise, assuming 100% target achievement.';
  const ral = { da: 38000, a: 45000, periodo: 'anno' };
  assert.match(controllaCoerenza({ testo: easy, ral, scritto: analizza(easy).cifra }).sospeso, /obiettivi raggiunti/);
  assert.equal(sospettoVariabile(easy, ral), 'obiettivi raggiunti');
  const tipo = (t, da, a) => sospettoVariabile(t, { da, a, periodo: 'anno' });
  assert.equal(tipo('Retribuzione di 35.000 € comprensiva di premio di risultato', 35000, 35000), 'premio o variabile compreso');
  assert.equal(tipo('RAL: 35.000 € (comprensiva di indennità)', 35000, 35000), 'indennità compresa');
  assert.equal(tipo('È prevista una retribuzione complessiva compresa in un range tra €35.000 - €45.000 lordi annui', 35000, 45000), 'totale non spiegato');
  // il fisso dichiarato e il variabile a parte non sono sospetti
  assert.equal(tipo('Pacchetto retributivo: RAL €37.000 - €45.000 | welfare aziendale', 37000, 45000), null);
  assert.equal(tipo('Base salary: €70,000 – €90,000. Bonus: 10–15% upon achievement of the target', 70000, 90000), null);
  const base = 'Gross annual salary starting from €80,000. Annual performance bonus starting from 15% of the salary at 100% target';
  assert.equal(controllaCoerenza({ testo: base, ral: { da: 80000, a: null, periodo: 'anno' }, scritto: analizza(base).cifra })?.sospeso, undefined);
});

test('cifra complessiva o a pacchetto senza spiegazione: sospesa (Christian, 22/12, 19:33)', () => {
  const esito = (t, da, a, periodo = 'anno') => controllaCoerenza({ testo: t, ral: { da, a, periodo }, scritto: analizza(t).cifra })?.sospeso || null;
  for (const [t, da, a] of [['Per questa posizione è prevista una retribuzione complessiva compresa in un range tra €35.000 - €45.000 lordi annui.', 35000, 45000], ['Contratto: CCNL Commercio. Pacchetto retributivo: 85.000-95.000 + welfare aziendale', 85000, 95000], ['Retribuzione globale indicativa tra 30.000 e 35.000 euro, commisurata', 30000, 35000], ['What we offer: Compensation package between EUR 60.000-70.000 , according to experience', 60000, 70000]]) assert.match(String(esito(t, da, a)), /complessiva o a pacchetto/, t);
  // la cifra è dichiarata: resta online
  for (const [t, da, a, p] of [['Pacchetto retributivo: RAL €37.000 - €45.000 | welfare aziendale', 37000, 45000], ['Salary Package: Annual Gross Salary: 55.000 Eur – 75.000 Eur', 55000, 75000], ['Pacchetto retributivo: 600 euro di rimborso mensili | welfare', 600, 600, 'mese'], ['Retribuzione annua lorda compresa tra 30.000 € e 35.000 €', 30000, 35000]]) assert.equal(esito(t, da, a, p), null, t);
});
