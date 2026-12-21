import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizzaTitolo, pulisciDescrizione, classificaGruppo, settoreMisto, richiesta } from '../src/settori-ai.js';

test('titolo normalizzato: generi, parentesi e luoghi tra parentesi non contano', () => {
  assert.equal(normalizzaTitolo('Software Engineer (m/f/d)'), 'software engineer');
  assert.equal(normalizzaTitolo('Software Engineer m/w/d'), 'software engineer');
  assert.equal(normalizzaTitolo('Addetto Vendite (m/f/x) - Milano (MI)'), 'addetto vendite milano');
});

test('nessun dato personale verso il modello: email, telefoni, link, referenti', () => {
  const t = pulisciDescrizione('Cerchiamo un magazziniere. Referente: Mario Rossi. Scrivi a mario.rossi@azienda.it o chiama +39 333 1234567. Info su https://azienda.it/lavora. Turni dal lunedì al venerdì.');
  assert.doesNotMatch(t, /Mario|Rossi|@|333|https|azienda\.it/);
  assert.match(t, /magazziniere/); assert.match(t, /Turni/);
  assert.ok(pulisciDescrizione('x'.repeat(900)).length <= 500);
});

test('la richiesta contiene solo titolo e descrizione, e il settore è vincolato ai 16 valori', () => {
  const r = richiesta('DEFINIZIONI', [{ titolo: 'Barista', descrizione: 'Bar in centro' }]);
  assert.equal(r.messages[0].content, '1. Titolo: Barista\nDescrizione: Bar in centro');
  assert.equal(r.tools[0].input_schema.properties.risultati.items.properties.settore.enum.length, 16);
  assert.equal(r.tool_choice.name, 'classifica');
});

test('risposta del modello: settori fuori elenco o mancanti diventano Altro con confidenza bassa', async () => {
  const fetchFn = async () => ({ ok: true, json: async () => ({ usage: { input_tokens: 10, output_tokens: 5 }, content: [{ type: 'tool_use', input: { risultati: [{ n: 1, settore: 'Tech e IT', confidenza: 'alta' }, { n: 2, settore: 'Inventato', confidenza: 'alta' }] } }] }) });
  const { risultati } = await classificaGruppo('D', [{ titolo: 'a' }, { titolo: 'b' }, { titolo: 'c' }], { chiave: 'x', fetchFn });
  assert.deepEqual(risultati, [{ settore: 'Tech e IT', confidenza: 'alta' }, { settore: 'Altro', confidenza: 'bassa' }, { settore: 'Altro', confidenza: 'bassa' }]);
});

test('sistema misto: regola forzata, poi reparto, poi AI; confidenza bassa → Altro da guardare', () => {
  assert.equal(settoreMisto({ forzato: 'Ristorazione e turismo', daReparto: 'Finanza e amministrazione', ai: { settore: 'Tech e IT', confidenza: 'alta' } }).settore, 'Ristorazione e turismo');
  assert.equal(settoreMisto({ daReparto: 'Finanza e amministrazione', ai: { settore: 'Tech e IT', confidenza: 'alta' } }).settore, 'Finanza e amministrazione');
  assert.equal(settoreMisto({ ai: { settore: 'Tech e IT', confidenza: 'media' } }).settore, 'Tech e IT');
  assert.deepEqual(settoreMisto({ ai: { settore: 'Tech e IT', confidenza: 'bassa' } }), { settore: 'Altro', metodo: 'ai-bassa', daGuardare: true });
});

test('sistema misto: titolo non ancora classificato dall\'AI → valgono le regole (non Altro)', () => {
  assert.equal(settoreMisto({ regole: 'Tech e IT' }).settore, 'Tech e IT');
  assert.equal(settoreMisto({ ai: { settore: 'Tech e IT', confidenza: 'bassa' }, regole: 'Tech e IT' }).settore, 'Altro');
});

test('Sonnet e Opus non accettano lo strumento obbligato: per loro tool_choice è "auto"', async () => {
  const { richiesta } = await import('../src/settori-ai.js');
  assert.deepEqual(richiesta('d', [{ titolo: 'x' }], 'claude-haiku-5-5').tool_choice, { type: 'tool', name: 'classifica' });
  assert.deepEqual(richiesta('d', [{ titolo: 'x' }], 'claude-sonnet-5-5').tool_choice, { type: 'auto' });
  assert.deepEqual(richiesta('d', [{ titolo: 'x' }], 'claude-opus-5-5').tool_choice, { type: 'auto' });
});
