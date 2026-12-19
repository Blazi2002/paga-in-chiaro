import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { caricaRegistro, caricaDecisioni, fonteAmmessa } from '../scripts/registro.mjs';

const aziende = JSON.parse(readFileSync(new URL('../sources/aziende.json', import.meta.url), 'utf8')).aziende;
const registro = caricaRegistro();
const decisioni = caricaDecisioni();

test('verifica del 19/12: due fonti accese non leggono la stessa pagina carriere (Irideos = Retelit)', () => {
  const visti = new Map();
  for (const a of aziende.filter((x) => fonteAmmessa(registro, x.nome, decisioni).ok)) {
    const chiave = `${a.ats}|${(a.url || a.slug || '').replace(/\/+$/, '').toLowerCase()}|${a.host || ''}|${a.site || ''}|${a.elenco || ''}|${a.dominio || ''}`;
    if (chiave.endsWith('|||||')) continue;
    assert.ok(!visti.has(chiave), `${a.nome} e ${visti.get(chiave)} leggono la stessa fonte (${chiave})`);
    visti.set(chiave, a.nome);
  }
});

test('verifica del 19/12: nomi e agenzie corretti (Cigierre, Digital Pills/Welyk)', () => {
  assert.ok(aziende.some((a) => a.nome === 'Cigierre' && /cigierre/.test(a.url)));
  assert.ok(!aziende.some((a) => a.nome === 'Old Wild West'));
  assert.equal(aziende.find((a) => a.nome === 'Digital Pills').agenzia, true);
});
