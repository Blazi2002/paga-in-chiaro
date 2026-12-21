// Protezione del registro: una fonte spenta (vietata_tos, bloccata o spenta a mano) non può risultare accesa
// né essere letta, e nessun salvataggio automatico può cambiarne lo stato.
// Con REGISTRO_FILE / DECISIONI_FILE si può far girare il primo test su un registro di prova.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { caricaRegistro, caricaDecisioni, salvaRegistro, fonteAmmessa, spenta, violazioni, voceRegistro, FILE_REGISTRO, FILE_DECISIONI, yaml } from '../scripts/registro.mjs';

test(`registro (${FILE_REGISTRO.split('/').slice(-2).join('/')}): nessuna fonte spenta è accesa o viene letta`, () => {
  const registro = caricaRegistro();
  const decisioni = caricaDecisioni();
  assert.deepEqual(violazioni(registro, decisioni), [], 'fonti spente che risultano accese');
  const config = [
    ...JSON.parse(readFileSync('sources/aziende.json', 'utf8')).aziende.map((a) => a.nome),
    ...JSON.parse(readFileSync('sources/agenzie.json', 'utf8')).agenzie.map((a) => a.nome),
    ...registro.map((v) => v.azienda),
  ];
  const lette = config.filter((nome) => spenta(voceRegistro(registro, nome), decisioni) && fonteAmmessa(registro, nome, decisioni).ok);
  assert.deepEqual(lette, [], 'fonti spente che il giro notturno leggerebbe');
});

test('un salvataggio automatico non riaccende una fonte spenta (il caso KPMG)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'registro-'));
  const file = join(dir, 'registro.yaml');
  const fileDecisioni = join(dir, 'decisioni.json');
  writeFileSync(file, yaml([
    { azienda: 'KPMG', stato: 'vietata_tos', decisione_manuale: '2026-12-17 | spenta | condizioni d\'uso', tos_estratto: 'You may not use any scraper' },
    { azienda: 'Cisco', stato: 'collegata' },
    { azienda: 'Hays', stato: 'bloccata' },
  ]));
  writeFileSync(fileDecisioni, JSON.stringify({ decisioni: [{ azienda: 'KPMG', data: '2026-12-17', azione: 'spenta', stato: 'vietata_tos', motivo: 'condizioni d\'uso' }] }));
  // un censimento con risultati vecchi prova a riaccendere KPMG, sbloccare Hays e cancellare tutto il resto
  salvaRegistro([{ azienda: 'KPMG', stato: 'collegata', decisione_manuale: '' }, { azienda: 'Cisco', stato: 'bloccata' }], { file, fileDecisioni });
  const dopo = caricaRegistro(file);
  assert.equal(voceRegistro(dopo, 'KPMG').stato, 'vietata_tos');
  assert.match(voceRegistro(dopo, 'KPMG').decisione_manuale, /spenta/);
  assert.equal(voceRegistro(dopo, 'Hays').stato, 'bloccata', 'la voce protetta cancellata torna');
  assert.equal(voceRegistro(dopo, 'Cisco').stato, 'bloccata', 'spegnere in automatico (403) resta possibile');
  // anche se il file del registro torna a una versione vecchia, il registro delle decisioni vince
  writeFileSync(file, yaml([{ azienda: 'KPMG', stato: 'collegata' }]));
  assert.equal(violazioni(caricaRegistro(file), caricaDecisioni(fileDecisioni)).length, 1);
  assert.equal(fonteAmmessa(caricaRegistro(file), 'KPMG', caricaDecisioni(fileDecisioni)).ok, false);
  salvaRegistro(caricaRegistro(file), { file, fileDecisioni });
  assert.equal(voceRegistro(caricaRegistro(file), 'KPMG').stato, 'vietata_tos');
  // solo la decisione manuale esplicita cambia lo stato
  salvaRegistro([{ azienda: 'KPMG', stato: 'collegata', decisione_manuale: '2026-12-18 | accesa | feed ufficiale' }], { file, fileDecisioni, manuale: ['KPMG'] });
  assert.equal(voceRegistro(caricaRegistro(file), 'KPMG').stato, 'collegata');
});

test('una fonte accesa non può essere la stessa azienda di una spenta sotto un altro nome (Indra, Unobravo: 21/12)', async () => {
  const { caricaRegistro, caricaDecisioni, spenta } = await import('../scripts/registro.mjs');
  const reg = caricaRegistro(); const dec = caricaDecisioni();
  const ats = /teamtailor\.com|greenhouse|lever\.co|ashbyhq|workable|recruitee|oraclecloud|breezy|github|intervieweb|myworkday|smartrecruiters|google|icims|personio|avature\.net/i;
  const host = (u) => { try { const h = new URL(String(u).split(' ')[0]).hostname; return ats.test(h) ? null : h; } catch { return null; } };
  // Irideos era un doppione di Retelit, non un divieto
  const vietate = reg.filter((v) => v.stato === 'vietata_tos' && /\|\s*spenta\s*\|/.test(v.decisione_manuale || ''));
  const proibiti = new Map(vietate.flatMap((v) => [host(v.sito_carriere), host(v.endpoint)].filter(Boolean).map((h) => [h, v.azienda])));
  const errori = reg.filter((v) => v.stato === 'collegata' && !spenta(v, dec)).flatMap((v) => [host(v.sito_carriere), host(v.endpoint)].filter((h) => h && proibiti.has(h)).map((h) => `${v.azienda} usa ${h}, spento per ${proibiti.get(h)}`));
  assert.deepEqual(errori, []);
});
