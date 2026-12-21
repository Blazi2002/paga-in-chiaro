import test from 'node:test';
import assert from 'node:assert/strict';
import { analizza } from '../src/analyzer.js';
import { controllaCoerenza, esitoControllato, firmaCifra } from '../src/coerenza.js';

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
  assert.match(dalTesto('Retribuzione: fisso 28-30k + variabile senza tetto, OTE 37-43k')?.sospeso, /ote/);
  assert.match(dalTesto('RAL 30.000 € più provvigioni sulle vendite')?.sospeso, /provvigion/);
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
  assert.match(dalTesto('Total compensation 50.000 € including bonus')?.sospeso || '', /dentro la cifra/);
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
