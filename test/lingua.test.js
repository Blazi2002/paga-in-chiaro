import test from 'node:test';
import assert from 'node:assert/strict';
import { linguaTitolo, linguaTesto, versioniTradotte } from '../src/lingua.js';

const a = (n, titolo, lingua, x = {}) => ({ id: String(n), azienda: 'CNH', citta: 'Modena', fonte: 'successfactors', titolo, lingua, ral: { da: 39000 }, contratto: null, comp: [], url: `https://join.cnh.com/job/Modena-x/${n}/`, ...x });

test('lingua del titolo e del testo', () => {
  assert.deepEqual(['Ingeniero aplicaciones sénior', 'Engenheiro Aplicação Sênior', 'Senior-Anwendungsentwickler', 'Responsable du Développement du Réseau', 'Capo ingegnere', 'Systems Engineer'].map(linguaTitolo), ['es', 'pt', 'de', 'fr', null, null]);
  const it = 'La persona che cerchiamo si occupa della gestione dei clienti e del team di vendita, con una buona conoscenza delle lingue e la capacità di lavorare per obiettivi nella sede di Milano. Offriamo un contratto a tempo indeterminato e la formazione iniziale per il ruolo.';
  const en = 'We are looking for a person to join our team and to work with the sales manager on the development of the business in Italy. You will be responsible for the relationship with our clients and for the quality of the service that we offer as a company.';
  assert.deepEqual([linguaTesto(it), linguaTesto(en), linguaTesto('poche parole')], ['it', 'en', null]);
});

test('lo stesso posto in più lingue conta una volta (CNH, 22/12, 19:33)', () => {
  const l = [a(1380913555, 'Engenheiro Aplicação Sênior', 'pt'), a(1380913655, 'Senior-Anwendungsentwickler', 'de'), a(1380913755, 'Ingeniero aplicaciones sénior', 'es'), a(1380913955, 'Senior Application Engineer', 'en'),
    a(1373797655, 'Engine Installation Designer', 'en'), a(1373797755, 'Engenheiro de Sistemas', 'pt'), a(1373798055, 'Progettista di sistemi motore', 'it')];
  const v = versioniTradotte(l);
  assert.deepEqual(v.map((x) => x.annuncio.id).sort(), ['1373797655', '1373797755', '1380913555', '1380913655', '1380913755']);
  assert.equal(v.find((x) => x.annuncio.id === '1380913755').resta, '1380913955');
  assert.equal(v.find((x) => x.annuncio.id === '1373797755').resta, '1373798055'); // resta l'italiano
});

test('posti diversi con numeri vicini non si toccano', () => {
  // stessa lingua (Diasorin), competenze diverse (IMA), altra città, altra fonte, agenzia
  const no = (l) => assert.deepEqual(versioniTradotte(l), []);
  no([a(1000000100, 'Biology Development Operator', 'en'), a(1000000200, 'Biochemistry Development Operator', 'en')]);
  no([a(1000000100, 'Project Manager', 'en', { comp: ['pm', 'budget'] }), a(1000000200, 'Progettista software PLC', 'it', { comp: ['plc', 'c++'] })]);
  no([a(1000000100, 'Buyer', 'en'), a(1000000200, 'Addetto acquisti', 'it', { citta: 'Torino' })]);
  no([a(1000000100, 'Buyer', 'en', { fonte: 'teamtailor' }), a(1000000200, 'Addetto acquisti', 'it', { fonte: 'teamtailor' })]);
  no([a(1000000100, 'Buyer', 'en'), a(1000009200, 'Addetto acquisti', 'it')]);
  assert.equal(versioniTradotte([a(1000000100, 'Buyer', 'en', { comp: ['sap'] }), a(1000000200, 'Addetto acquisti', 'it', { comp: ['sap'] })]).length, 1);
});
