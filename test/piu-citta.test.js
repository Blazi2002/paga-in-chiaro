// Controllo alla cieca del 23/12 su 30 Deloitte e 30 tra Cigierre, Club del Sole e Axpo: cifre e contratti giusti, 15 Deloitte con una città sola su più d'una
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sediDalCampo, trovaLuogo } from '../src/geo.js';
import { normalizza } from '../src/normalizza.js';
import { settoreForzato } from '../src/settori.js';
import { codifica, decodifica } from '../src/formato.js';

test('le città scritte dall’azienda si mostrano tutte', () => {
  assert.deepEqual(sediDalCampo('Milano, Roma, Torino').map((l) => l.comune), ['Milano', 'Roma', 'Torino']);
  for (const x of ['Milano', 'Milano, Italia', 'Milano, Lombardia, Italia', 'Roma, Remoto', '']) assert.equal(sediDalCampo(x), null, x);
  const g = { idEsterno: '1', titolo: 'Experienced - Payroll Specialist', azienda: 'Deloitte', luogo: 'Milano, Roma', testo: 'La retribuzione prevista per questa posizione è compresa tra EUR 29.000 e EUR 35.000 lordi annui per il grade Consultant, e tra EUR 37.000 e EUR 41.000 lordi annui per il grade Senior Consultant.', url: 'https://x.it/1', pubblicato: '2026-12-20' };
  const a = normalizza({ ...g, fonte: 'avature' }).annuncio; assert.equal(a.citta, 'Milano'); assert.equal(a.sedi.length, 2); assert.deepEqual([a.ral.da, a.ral.a], [29000, 41000]);
  assert.deepEqual(decodifica(JSON.parse(JSON.stringify(codifica([a])))).annunci[0].sedi.map((l) => l.comune), ['Milano', 'Roma']);
  assert.equal(normalizza({ ...g, fonte: 'teamtailor', luogo: 'Ispra | Varese | Italy' }).annuncio.sedi, undefined);
});

test('RAL dell’Analyst con "in caso di stage" resta un lavoro; frazioni e settori letti a mano', () => {
  const a = normalizza({ fonte: 'avature', idEsterno: '2', titolo: 'Junior - Finance & Accounting Analyst', azienda: 'Deloitte', luogo: 'Bologna, Milano, Roma', testo: 'La retribuzione prevista per la posizione di Analyst è compresa tra EUR 25.000 e EUR 28.000 lordi annui. In caso di stage, è prevista un’indennità di tirocinio.', url: 'https://x.it/2', pubblicato: '2026-12-20' }).annuncio;
  assert.deepEqual([a.ral.da, a.ral.a, a.stage], [25000, 28000, false]);
  assert.equal(trovaLuogo('Bellamonte')?.comune, 'Predazzo');
  assert.equal(settoreForzato('Experienced - Corporate Governance'), 'Consulenza e progetti'); assert.equal(settoreForzato('Categorie Protette Art.1/18 - Junior STEM'), 'Tech e IT'); assert.notEqual(settoreForzato('Corporate Governance Specialist'), 'Consulenza e progetti');
});

test('"Incarico stagionale" è un contratto a termine (Club del Sole)', () => {
  assert.equal(normalizza({ fonte: 'teamtailor', idEsterno: '3', titolo: 'AMMINISTRATIVO/A VILLAGGIO', azienda: 'Club del Sole', luogo: 'Riccione | Italy', testo: 'Cosa offriamo - Incarico stagionale indicativamente da Marzo a Novembre - Retribuzione compresa tra 1.300 e 1.650 mensili', url: 'https://x.it/3', pubblicato: '2026-12-20' }).annuncio.contratto, 'Determinato');
});
