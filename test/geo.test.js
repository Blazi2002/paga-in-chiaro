import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trovaLuogo, luogoDalTesto } from '../src/geo.js';
import { inItalia } from '../src/extract.js';

const c = (t) => trovaLuogo(t)?.comune ?? null;

test('comuni, nomi inglesi e province', () => {
  assert.equal(c('Milan, Metropolitan City of Milan, Italy'), 'Milano');
  assert.equal(c('Turin, Piedmont, Italy'), 'Torino');
  assert.equal(c('Schio (VI)'), 'Schio');
  assert.equal(trovaLuogo('Schio (VI)').regione, 'Veneto');
  assert.equal(c('Albenga | Province of Savona | Italy'), 'Albenga');
  assert.equal(c('Torre Maura, Roma'), 'Roma');
  assert.equal(c('Sesto San Giovanni'), 'Sesto San Giovanni');
  assert.equal(trovaLuogo('Lombardy, Italy').regione, 'Lombardia');
  assert.equal(trovaLuogo('Villese (GO)').provincia, 'Gorizia');
});

test('luoghi stranieri o generici', () => {
  assert.equal(trovaLuogo('Berlin, Germany'), null);
  assert.equal(trovaLuogo('London'), null);
  assert.equal(trovaLuogo('Remote - Italy'), null);
});

test('sede scritta nel testo', () => {
  assert.equal(luogoDalTesto('Luogo di Lavoro: Cornedo Vicentino RAL di Riferimento').comune, 'Cornedo Vicentino');
  assert.equal(luogoDalTesto('Sede di lavoro: Arco, Trento - POSIZIONE').comune, 'Arco');
});

// Omonimi esteri: un annuncio all'estero non deve mai sembrare italiano
test('omonimi esteri: "Ne" (Nebraska o abbreviazione) non è Ne (GE) senza un segno d’Italia', () => {
  assert.equal(trovaLuogo('Ne'), null);
  assert.equal(inItalia('Ne'), false);
  assert.equal(trovaLuogo('Ne (GE)')?.comune, 'Ne');
  assert.equal(inItalia('Omaha, NE'), false);
});
test('omonimi esteri: Colonia (Köln/Cologne) non è Cologne (BS)', () => {
  assert.equal(inItalia('Köln/Cologne'), false);
  assert.equal(inItalia('Cologne, North Rhine-Westphalia, Germany'), false);
  assert.equal(trovaLuogo('Cologne (BS)')?.comune, 'Cologne');
});
test('omonimi esteri: Burgos, Pau, Arona di Tenerife, Nicosia di Cipro, Florence negli USA', () => {
  assert.equal(inItalia('Burgos, Spain'), false);
  assert.equal(inItalia('Pau, France'), false);
  assert.equal(inItalia('Arona, Tenerife'), false);
  assert.equal(inItalia('Nicosia, Cyprus'), false);
  assert.equal(inItalia('Florence, SC, United States'), false);
  assert.equal(trovaLuogo('Arona (NO)')?.comune, 'Arona');
});
test('omonimi esteri: le città italiane vere restano italiane', () => {
  for (const t of ['Rho', 'Bra', 'Lodi', 'Cento', 'Mira', 'Milano', 'Rome, Italy', 'Catania, CT', 'Sale (AL)', 'Milan | Berlin, Germany']) assert.equal(inItalia(t), true, t);
});
test('sigla di provincia da sola: "Emilia-Romagna, RE, IT" è Reggio Emilia, non il comune di Re (VB)', () => {
  const l = trovaLuogo('Emilia-Romagna, RE, IT');
  assert.equal(l.sigla, 'RE');
  assert.notEqual(l.comune, 'Re');
  assert.equal(trovaLuogo('Piemonte, AT, IT').sigla, 'AT');
});
test('comune seguito dalla sigla: "Rho MI, IT", "Salò BS, IT"', () => {
  assert.equal(trovaLuogo('Rho MI, IT').comune, 'Rho');
  assert.equal(trovaLuogo('Salò BS, IT').comune, 'Salò');
});
test('omonimi esteri, secondo giro: Augusta (USA), Alès e Albi (Francia), Châtillon e Saint-Denis (Parigi), Salo (Finlandia)', () => {
  for (const t of ['Augusta, GA', 'Augusta', 'Alès', 'Albi', 'Châtillon', 'Saint-Denis', 'Salo', 'Puntala, Finland', 'Lincoln, NE', 'Venice, FL']) assert.equal(inItalia(t), false, t);
  for (const t of ['Augusta (SR)', 'Salò (BS)', 'Châtillon (AO)', 'Ales (OR)']) assert.equal(inItalia(t), true, t);
});
test('sigle di provincia che sono anche stati USA restano italiane: "Rho, MI", "Trento, TN", "Varese, VA", "Massa, MS", "Mantova, MN"', () => {
  for (const t of ['Rho, MI', 'Trento, TN', 'Varese, VA', 'Messina, ME', 'Massa, MS', 'Mantova, MN', 'Oristano, OR']) assert.equal(inItalia(t), true, t);
});
test('luoghi tutti esteri con sigle o vie che sembrano italiane: "Albany, OR | Oregon", "Paris | 66 Rue de Rome | France", "Nantes … France | FR"', () => {
  for (const t of ['Albany, OR | Oregon', 'Athens, AL | Alabama', 'Bakersfield, CA | California', 'Paris  | 66 Rue de Rome | Paris | France', 'Casa di Peppe | 222 Rue Saint-Jacques | Paris | France', 'Nantes, Pays de la Loire, France | Nantes | France | FR']) assert.equal(inItalia(t), false, t);
  for (const t of ['Milan | Berlin, Germany', 'Barcelona, Spain | Chiavari, Genova, Italy', 'London | England | United Kingdom | GB | London United Kingdom | Milan Italy']) assert.equal(inItalia(t), true, t);
});
test('città USA con sigle di stato uguali a province italiane: "Fort Morgan, CO", "Bethel, ME", "Dubois, PA", "Manchester, CT" non sono in Italia', () => {
  for (const t of ['Fort Morgan, CO | Field', 'Greeley, CO | Field', 'City of Industry, CA | Field', '602 W Bethel Rd Bethel, ME | 0613|Bethel - ME - Dispensary', '1222 S Brady St Dubois, PA', 'Middletown, PA | Londonderry Animal Hospital', '240 Buckland St Manchester, CT']) assert.equal(inItalia(t), false, t);
  for (const t of ['Lurate Caccivio, CO', 'Emilia-Romagna, RE, IT', 'Sede (CO)', 'Cantù (CO)', 'Rho, MI']) assert.equal(inItalia(t), true, t);
});
test('titolo che dice estero anche se l\'ATS dice Italia: "Spain (Remote)", "Zona Suroeste España"', async () => {
  const { normalizza } = await import('../src/normalizza.js');
  for (const titolo of ['District Manager / Regional Visual Merchandiser Zona Suroeste España', 'Solutions Consultant (Sales-Focused) - Spain (Remote)']) {
    const r = normalizza({ fonte: 'workable', titolo, azienda: 'X', luogo: 'Italy | TELECOMMUTE | Italy', url: 'https://example.com/j/1', testo: 'RAL 40.000 €' });
    assert.ok(!r.annuncio, titolo);
  }
  const ok = normalizza({ fonte: 'workable', titolo: 'Export Manager Germania', azienda: 'X', luogo: 'Bologna', url: 'https://example.com/j/2', testo: 'RAL 40.000 € lordi annui' });
  assert.ok(ok.annuncio);
});
test('verifica del 19/12: "Paris (FR)", "Cergy-Pontoise (FR)" non sono la provincia di Frosinone; "Sora (FR)" sì', () => {
  for (const t of ['Paris (FR) | Paris (FR) | FR', 'Cergy-Pontoise (FR) | Cergy-Pontoise (FR) | Evreux', 'Paris (FR) | Paris (FR) | Lille (FR) | Amiens (FR)', 'München (DE)', 'Lyon (FR) | Grenoble (FR)']) assert.equal(inItalia(t), false, t);
  for (const t of ['Sora (FR)', 'Cassino (FR) | IT', 'Sede (CO)', 'Frosinone']) assert.equal(inItalia(t), true, t);
});
test('verifica del 19/12: città estera tra parentesi in fondo al titolo ("BDR | Italian Market (Barcelona)")', async () => {
  const { titoloEstero } = await import('../src/normalizza.js');
  assert.equal(titoloEstero('BDR | Italian Market (Barcelona)'), true);
  assert.equal(titoloEstero('BDR | Italian Market (Milan)'), false);
});
