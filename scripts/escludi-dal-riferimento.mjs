// Toglie dai set di riferimento del cancello di qualità gli annunci di una fonte spenta per decisione di Christian.
// Non cancella le etichette e non tocca le soglie: scrive in data/qualita/esclusi.json quali annunci escono e l'ultimo esito
// misurato di ciascuno (scripts/controlla-qualita.mjs li usa per tenere uguali gli errori ammessi sugli altri).
// Uso: node scripts/escludi-dal-riferimento.mjs "Randstad" "Manpower"      (solo fonti già spente nel registro)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { setDiRiferimento } from './controlla-qualita.mjs';
import { caricaRegistro, caricaDecisioni, voceRegistro, spenta } from './registro.mjs';

const leggi = (f) => JSON.parse(readFileSync(f, 'utf8'));
const nomi = process.argv.slice(2);
const reg = caricaRegistro(); const dec = caricaDecisioni();
for (const n of nomi) if (!spenta(voceRegistro(reg, n), dec)) { console.error(`${n} non è spenta: i suoi annunci restano nei set`); process.exit(2); }
const F = 'data/qualita/esclusi.json';
const f = existsSync(F) ? leggi(F) : { nota: 'Annunci tolti dai set di riferimento perché la fonte è stata spenta. Scritto da scripts/escludi-dal-riferimento.mjs; ok = ultimo esito misurato.', fonti: {}, annunci: {} };
const azienda = {};
for (const x of ['test/dati/settori-riferimento.json', 'test/dati/settori-riferimento-2.json', 'test/dati/luoghi-riferimento.json']) for (const a of leggi(x).annunci) azienda[a.id] = a.azienda;
for (const a of leggi('test/dati/contratto-riferimento.json').annunci) azienda[a.id] ??= a.azienda;
for (const x of [leggi('test/dati/cifre-riferimento.json').campione, 'sources/verifica/campione-cieco-2026-12-21.json']) for (const a of leggi(x).campione) azienda[a.id] ??= a.azienda;
for (const a of leggi('data/jobs.json').annunci) azienda[a.id] ??= a.azienda;
const stato = leggi('data/qualita/stato.json').esiti;
const oggi = new Date().toLocaleDateString('sv', { timeZone: 'Europe/Rome' });
for (const n of nomi) f.fonti[n] ??= oggi;
for (const [ind, voci] of Object.entries(setDiRiferimento())) {
  for (const v of voci) {
    if (!nomi.includes(azienda[v.id]) || !stato[ind]?.[v.id]) continue;
    (f.annunci[ind] ??= {})[v.id] = { fonte: azienda[v.id], ok: stato[ind][v.id].ok };
  }
  const xs = Object.values(f.annunci[ind] || {});
  console.log(`${ind}: ${xs.length} annunci fuori dal set (${xs.filter((x) => !x.ok).length} sbagliati)`);
}
writeFileSync(F, JSON.stringify(f, null, 1) + '\n');
