import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { senzaSpente } from '../scripts/togli-spente.mjs';
import { caricaRegistro, caricaDecisioni } from '../scripts/registro.mjs';

test('gli annunci delle fonti spente non si pubblicano, anche con i dati di ieri (22/12)', () => {
  const r = caricaRegistro(); const d = caricaDecisioni();
  const annunci = [{ azienda: 'Burger King Italia' }, { azienda: 'Cliente', tramite: 'Randstad' }, { azienda: 'Indra Group' }, { azienda: 'OHB Italia' }, { azienda: 'Burger King Italia', tramite: 'Synergie Italia' }];
  assert.deepEqual(senzaSpente(annunci, r, d).map((a) => a.tramite || a.azienda), ['OHB Italia', 'Synergie Italia']);
});

test('la pubblicazione passa sempre da togliSpente', () => {
  assert.match(readFileSync('scripts/prepara-sito.mjs', 'utf8'), /togliSpente\(\)/);
});

test('giro fallito: il job di rimedio ripubblica senza le fonti spente (richiesta di Christian del 22/12)', () => {
  const w = readFileSync('.github/workflows/aggiorna.yml', 'utf8');
  const job = w.slice(w.indexOf('\n  rimedio:'));
  assert.match(job, /needs: aggiorna/);
  assert.match(job, /always\(\) && \(needs\.aggiorna\.result == 'failure' \|\| needs\.aggiorna\.result == 'cancelled'\)/);
  assert.match(job, /bash scripts\/rimedio\.sh _site/);
  assert.match(job, /deploy-pages/);
  const r = readFileSync('scripts/rimedio.sh', 'utf8');
  // se i test non passano: codice dell'ultima pubblicazione riuscita, registro e decisioni di oggi
  assert.match(r, /data\/registro_fonti\.yaml data\/decisioni_manuali\.json/);
  assert.match(r, /prepara-sito\.mjs/);
  assert.doesNotMatch(r, /ingest\.mjs/);
});
