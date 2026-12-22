// Divieti espressi nelle condizioni d'uso (regola definitiva del 22/12): le clausole che non devono sfuggire.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clausole, divietiEspressi } from '../scripts/verifica/clausole.mjs';
const tipi = (t) => Object.keys(clausole(t));

test('il divieto di creare un collegamento si trova anche in fondo a un elenco (Meat Crew)', () => {
  assert.ok(tipi('l’Utente non potrà: a) copiare, riprodurre, trasmettere, modificare, vendere o sfruttare il Sito, incluso, a titolo di esempio, includere o creare un collegamento con il Sito, senza previa autorizzazione').includes('link'));
  assert.ok(tipi('You must not establish a link to our Site from any website that is not owned by you.').includes('link'));
});

test('divieto di pubblicare senza permesso scritto (TIM, Indra)', () => {
  assert.ok(tipi('I contenuti non possono essere copiati, caricati, pubblicati o distribuiti senza consenso scritto.').includes('pubblicazione'));
  assert.ok(tipi('Se prohíbe expresamente su utilización para su distribución, comunicación pública o transformación.').includes('pubblicazione'));
});

test('bot, estrazione e banche dati', () => {
  assert.ok(tipi('You agree not to use any robot, spider or other automatic device to access the site.').includes('bot'));
  assert.ok(tipi('È vietata l’estrazione dei contenuti con qualsiasi mezzo.').includes('estrazione'));
  assert.ok(tipi('Il contenuto non può essere utilizzato per costruire un database di qualsiasi tipo.').includes('banche_dati'));
  assert.ok(tipi('You must not conduct any systematic or automated data collection activities.').includes('estrazione'));
});

test('una clausola generica non fa scattare niente', () => {
  assert.deepEqual(tipi('È vietata la riproduzione dei contenuti a uso commerciale.'), []);
  assert.deepEqual(tipi('You may download materials for personal, non-commercial use only.'), []);
});

test('regola finale del 22/12 (08:00): il divieto generico di pubblicare o distribuire non spegne la fonte', () => {
  assert.deepEqual(divietiEspressi('I contenuti non possono essere pubblicati, distribuiti o riprodotti senza consenso scritto.'), []);
  assert.deepEqual(divietiEspressi('Contents cannot be copied, reproduced, published or distributed without prior written permission.'), []);
  assert.deepEqual(divietiEspressi('You agree not to use any robot, spider or other automatic device to access the site.'), ['bot']);
  assert.ok(divietiEspressi('You must not establish a link to our Site from any website that is not owned by you.').includes('link'));
});
