// La qualità può solo salire (regola di Christian del 21/12/2026, docs/decisioni-operative.md):
// soglie a cricchetto, test che non si cancellano né si indeboliscono.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { decidi } from '../scripts/controlla-qualita.mjs';

const git = (...a) => { try { return execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };
const versioni = (file) => git('log', '--format=%H', '--', file).split('\n').filter(Boolean)
  .map((sha) => { try { return JSON.parse(git('show', `${sha}:${file}`)); } catch { return null; } }).filter(Boolean);

export function contaTest() {
  let test_ = 0; let assert_ = 0;
  for (const f of readdirSync('test').filter((x) => x.endsWith('.test.js'))) {
    const s = readFileSync(`test/${f}`, 'utf8');
    test_ += (s.match(/^\s*test\(/gm) || []).length;
    assert_ += (s.match(/\bassert\.\w+\(/g) || []).length;
  }
  return { test: test_, assert: assert_ };
}

test('i test non si cancellano né si indeboliscono: numero di test e di controlli mai sotto il minimo', () => {
  const minimi = JSON.parse(readFileSync('test/minimi.json', 'utf8'));
  const ora = contaTest();
  assert.ok(ora.test >= minimi.test, `test: ${ora.test} < minimo ${minimi.test}`);
  assert.ok(ora.assert >= minimi.assert, `controlli (assert): ${ora.assert} < minimo ${minimi.assert}`);
});

test('il minimo dei test sale soltanto (cronologia di test/minimi.json)', () => {
  const ora = JSON.parse(readFileSync('test/minimi.json', 'utf8'));
  for (const v of versioni('test/minimi.json')) {
    assert.ok(ora.test >= v.test && ora.assert >= v.assert, `minimi scesi: ora ${JSON.stringify(ora)}, prima ${JSON.stringify({ test: v.test, assert: v.assert })}`);
  }
});

test('le soglie di qualità si stringono soltanto (cronologia di data/qualita/soglie.json)', () => {
  const ora = JSON.parse(readFileSync('data/qualita/soglie.json', 'utf8')).soglie;
  for (const v of versioni('data/qualita/soglie.json')) {
    for (const [k, x] of Object.entries(v.soglie || {})) {
      assert.ok(ora[k] != null, `soglia ${k} tolta`);
      assert.ok(ora[k] <= x + 1e-9, `soglia ${k} allargata: ${ora[k]} > ${x}`);
    }
  }
});

test('cricchetto: un indicatore che peggiora blocca, uno che migliora stringe la soglia', () => {
  // decisione del 21/12 (20:34): blocca solo con almeno 2 annunci sbagliati in più rispetto alla soglia; 1 in più = ⚠️
  const s = { cifre: 0.05, luoghi: 0.08 };
  const meglio = decidi(s, { cifre: { tasso: 0.03, errori: 3, annunci: 100 }, luoghi: { tasso: 0.08, errori: 24, annunci: 300 } });
  assert.deepEqual(meglio.sopra, []);
  assert.deepEqual(meglio.attenzione, []);
  assert.deepEqual(meglio.nuove, { cifre: 0.03, luoghi: 0.08 });
  const peggio = decidi(s, { cifre: { tasso: 0.02, errori: 2, annunci: 100 }, luoghi: { tasso: 26 / 300, errori: 26, annunci: 300 } });
  assert.deepEqual(peggio.sopra, ['luoghi']); // 26 contro 24 ammessi: 2 in più
  assert.deepEqual(peggio.nuove, s); // se si blocca, nessuna soglia cambia
  assert.deepEqual(decidi({}, { settori: { tasso: 0.17, errori: 17, annunci: 100 } }).nuove, { settori: 0.17 }); // prima misura = prima soglia
  assert.deepEqual(decidi({ modalita: 0 }, { modalita: { tasso: 2 / 96, errori: 2, annunci: 96 } }).sopra, ['modalita']);
});

test('margine per il rumore: un solo annuncio in più segnala ⚠️ ma non blocca, e la soglia non sale', () => {
  const s = { luoghi: 0.08 };
  const uno = decidi(s, { luoghi: { tasso: 25 / 300, errori: 25, annunci: 300 } });
  assert.deepEqual(uno.sopra, []);
  assert.deepEqual(uno.attenzione, ['luoghi']);
  assert.equal(uno.nuove.luoghi, 0.08); // la soglia resta, non sale al 8,3%
  assert.deepEqual(decidi({ settori: 0.1736 }, { settori: { tasso: 0.1736, errori: 100, annunci: 576 } }).attenzione, []); // arrotondamento non conta
  assert.deepEqual(decidi({ modalita: 0 }, { modalita: { tasso: 1 / 96, errori: 1, annunci: 96 } }).sopra, []);
});

test('annunci cambiati alla fonte: escono dalla misura e restano fuori finché non si rietichettano', async () => {
  const { misura, impronta } = await import('../scripts/controlla-qualita.mjs');
  const { annunci } = JSON.parse(readFileSync('data/jobs.json', 'utf8'));
  const base = misura(annunci);
  const id = Object.keys(base.stato.luoghi)[0];
  const a = annunci.find((x) => x.id === id);
  const imp = impronta(a, 'descrizione di ieri');
  assert.notEqual(impronta(a, 'descrizione cambiata'), imp);
  assert.equal(impronta({ ...a }, 'descrizione  di   ieri'), imp); // spazi diversi: stesso contenuto
  const m = misura(annunci, base.stato, { impronte: { [id]: impronta(a, 'descrizione cambiata') }, improntePrima: { [id]: imp }, oggi: '2026-12-22' });
  assert.deepEqual(m.nuoviCambiati, [id]);
  assert.ok(!(id in m.stato.luoghi));
  assert.equal(m.risultato.luoghi.annunci, base.risultato.luoghi.annunci - 1);
  const dopo = misura(annunci, m.stato, { impronte: { [id]: impronta(a, 'descrizione cambiata') }, improntePrima: { [id]: impronta(a, 'descrizione cambiata') }, cambiatiPrima: m.cambiati });
  assert.ok(!(id in dopo.stato.luoghi)); // resta fuori anche la notte dopo
});

test('fonte spenta (Randstad, Manpower): i suoi annunci escono dal set, gli errori ammessi sugli altri restano gli stessi', async () => {
  const { congela } = await import('../scripts/controlla-qualita.mjs');
  // set di 576 con soglia 0.1736 (100 errori); escono 54 annunci con 5 errori: sui 522 rimasti ne restano ammessi 95
  const esclusi = { settori: Object.fromEntries(Array.from({ length: 54 }, (_, i) => [`x${i}`, { fonte: 'Randstad', ok: i >= 5 }])) };
  const f = congela(esclusi);
  assert.deepEqual(f, { settori: { annunci: 54, errori: 5 } });
  const s = { settori: 0.1736 };
  const uguale = decidi(s, { settori: { tasso: 95 / 522, errori: 95, annunci: 522 } }, f);
  assert.deepEqual(uguale.sopra, []);
  assert.deepEqual(uguale.attenzione, []);
  assert.ok(uguale.nuove.settori <= 0.1736); // la soglia non sale
  assert.deepEqual(decidi(s, { settori: { tasso: 97 / 522, errori: 97, annunci: 522 } }, f).sopra, ['settori']); // 2 errori in più bloccano come prima
  // i set veri: nessun annuncio delle fonti spente resta nella misura
  const e = JSON.parse(readFileSync('data/qualita/esclusi.json', 'utf8'));
  const { misura } = await import('../scripts/controlla-qualita.mjs');
  const stato = JSON.parse(readFileSync('data/qualita/stato.json', 'utf8')).esiti;
  const m = misura([], stato, { esclusi: e.annunci });
  for (const [ind, ids] of Object.entries(e.annunci)) for (const id of Object.keys(ids)) assert.ok(!(id in m.stato[ind]));
});

test('soglia = valore misurato più 2 annunci, senza residui di annunci usciti dal set (Christian, 22/12, 21:02)', async () => {
  const { congela, consolida } = await import('../scripts/controlla-qualita.mjs');
  // il 22/12 la soglia mostrata era 13,2% con 1 errore su 76: gli errori ammessi erano ancora quelli del set intero
  assert.deepEqual(congela({ cifre: { a: { ok: false, contato: true }, b: { ok: true, contato: true } } }), {});
  const esclusi = { cifre: { a: { ok: false }, b: { ok: true } } }; const f = congela(esclusi);
  const nuove = { cifre: 0.05 };
  assert.deepEqual(consolida(nuove, { cifre: { errori: 1, annunci: 76, tasso: 0.0132 } }, f, esclusi), ['cifre']);
  assert.equal(nuove.cifre, 0.0132); assert.deepEqual(congela(esclusi), {});
  const alto = { cifre: 0.01 }; assert.deepEqual(consolida(alto, { cifre: { errori: 1, annunci: 76, tasso: 0.0132 } }, { cifre: { annunci: 1, errori: 0 } }, { cifre: { c: { ok: true } } }), []); assert.equal(alto.cifre, 0.01); // non sale mai
  // le soglie di stanotte: 1 errore in più segnala, 2 in più bloccano
  const s = { cifre: 0.0132, settori: 0.0811, luoghi: 0.0335, modalita: 0 };
  const r = (n) => ({ cifre: { errori: 1 + n, annunci: 76, tasso: (1 + n) / 76 }, settori: { errori: 37 + n, annunci: 456, tasso: (37 + n) / 456 }, luoghi: { errori: 8 + n, annunci: 239, tasso: (8 + n) / 239 }, modalita: { errori: n, annunci: 75, tasso: n / 75 } });
  assert.deepEqual(decidi(s, r(0)).sopra, []); assert.deepEqual(decidi(s, r(0)).attenzione, []);
  assert.deepEqual(decidi(s, r(1)).attenzione.sort(), ['cifre', 'luoghi', 'modalita', 'settori']);
  assert.deepEqual(decidi(s, r(2)).sopra.sort(), ['cifre', 'luoghi', 'modalita', 'settori']);
  const ora = JSON.parse(readFileSync('data/qualita/soglie.json', 'utf8')).soglie;
  for (const [k, x] of Object.entries(s)) assert.ok(ora[k] <= x, `${k}: ${ora[k]}`);
});
