// Tipo di contratto, quinto indicatore del cancello di qualità (richiesta di Christian del 22/12): gli errori trovati
// etichettando alla cieca 250 annunci, ognuno con la sua regola.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { trovaContratto } from '../src/extract.js';
import { contrattoDaPagina } from '../scripts/fonti.mjs';
import { setDiRiferimento } from '../scripts/controlla-qualita.mjs';
const c = (t, o = {}) => trovaContratto(t, { stage: false, ...o });

test('vale il contratto iniziale, non quello sperato (Aldi, Ali Professional)', () => {
  assert.equal(c('Assunzione diretta con contratto part-time a tempo determinato di 6 mesi, con prospettiva di inserimento a tempo indeterminato'), 'Determinato');
  assert.equal(c('Contratto a tempo determinato di 12 mesi, finalizzato alla stabilizzazione a tempo indeterminato'), 'Determinato');
  assert.equal(c('Contratto a tempo indeterminato full-time'), 'Indeterminato');
  assert.equal(c('possibilità di inserimento con contratto a tempo determinato o indeterminato, in base alla seniority'), 'Determinato');
});

test('un benefit "una volta ottenuto l’indeterminato" non è il contratto offerto (OVS)', () => {
  assert.equal(c('Assicurazione sanitaria prevista dal CCNL, una volta ottenuto un contratto a tempo indeterminato'), null);
});

test('stagionale e sostituzione sono a termine (Club del Sole, Aldi)', () => {
  assert.equal(c('Cosa offriamo: inserimento stagionale da Maggio a Settembre'), 'Determinato');
  assert.equal(c('Contratto full-time in sostituzione maternità'), 'Determinato');
});

test('banco di somministrazione, partita IVA dell’azienda, "every stage": nessun contratto', () => {
  assert.equal(c('Gestione del banco di somministrazione, garantendo ordine e pulizia'), null);
  assert.equal(c('Rappresentante del Gruppo IVA. P.IVA \n'), null);
  assert.equal(c('Perform audits at every stage of the process'), null);
  assert.equal(c('Collaborazione con partita IVA'), 'Partita IVA');
});

test('contratto scritto nella testata della pagina o nel campo della piattaforma (Chiesi, Synergie, Prima)', () => {
  assert.equal(contrattoDaPagina('<div>Business Area: Quality Contract Type: Permanent Location: Parma</div>').startsWith('Permanent'), true);
  assert.equal(c('Quality lead', { campo: 'Permanent Location: Parma' }), 'Indeterminato');
  assert.equal(c('Project Manager', { campo: 'Tempo indeterminato Retribuzione' }), 'Indeterminato');
  assert.equal(c('Engineer', { campo: 'fulltime_permanent' }), 'Indeterminato');
  assert.equal(c('Engineer', { campo: 'Permanent Employment' }), 'Indeterminato');
  assert.equal(c('Engineer', { campo: 'Full-time' }), null);
});

test('il cancello misura il contratto su almeno 100 annunci etichettati alla cieca, con soglia al massimo del 5%', () => {
  assert.ok(setDiRiferimento().contratto.length >= 100);
  const s = JSON.parse(readFileSync('data/qualita/soglie.json', 'utf8')).soglie.contratto;
  assert.ok(s != null && s <= 0.05, `soglia ${s}`);
  const [e] = setDiRiferimento().contratto;
  assert.equal(e.giudica({ contratto: 'Stage' }).ok, true);
  assert.equal(e.giudica({ contratto: null }).ok, false);
});
