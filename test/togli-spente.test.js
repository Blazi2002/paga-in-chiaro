import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { senzaSpente } from '../scripts/togli-spente.mjs';
import { caricaRegistro, caricaDecisioni } from '../scripts/registro.mjs';

test('gli annunci delle fonti spente non si pubblicano, anche con i dati di ieri (22/12)', () => {
  const r = caricaRegistro(); const d = caricaDecisioni();
  const annunci = [{ azienda: 'Intesa Sanpaolo' }, { azienda: 'Cliente', tramite: 'Randstad' }, { azienda: 'TIM' }, { azienda: 'OHB Italia' }, { azienda: 'Intesa Sanpaolo', tramite: 'Synergie Italia' }];
  assert.deepEqual(senzaSpente(annunci, r, d).map((a) => a.tramite || a.azienda), ['OHB Italia', 'Synergie Italia']);
});

test('la pubblicazione passa sempre da togliSpente', () => {
  assert.match(readFileSync('scripts/prepara-sito.mjs', 'utf8'), /togliSpente\(\)/);
});
