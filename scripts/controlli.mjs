// Controlli automatici dopo ogni giro: cifre da guardare a mano e fonti che calano di colpo.
// Scrive data/controlli.json e, su GitHub, un riepilogo nella pagina del giro.
import { readFileSync, writeFileSync, appendFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RUOLO_DI_VERTICE } from '../src/normalizza.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const STAGE = /\b(stage|stagista|tirocin|internship|intern|apprendist)/i;

export function controlla(annunci, prec = []) {
  const voce = (a, motivo) => ({ motivo, azienda: a.azienda, titolo: a.titolo, citta: a.citta || null, cifra: `${a.ral.da ?? ''}-${a.ral.a ?? ''} ${a.ral.periodo}`, annua: `${a.ralAnnua.da}-${a.ralAnnua.a}`, url: a.url });
  const sospetti = [];
  for (const a of annunci) {
    const da = a.ralAnnua.da ?? a.ralAnnua.a;
    const fino = a.ralAnnua.a ?? a.ralAnnua.da;
    if (fino > 120000 && !RUOLO_DI_VERTICE.test(a.titolo)) sospetti.push(voce(a, 'sopra 120K senza ruolo di vertice'));
    if (da < 10000 && !a.partTime && !STAGE.test(a.titolo)) sospetti.push(voce(a, 'sotto 10K annui, non part-time né stage'));
    if (a.ral.da && a.ral.a && a.ral.a / a.ral.da > 2.5) sospetti.push(voce(a, 'fascia molto ampia'));
    if (a.ral.periodo === 'ora' && Math.max(a.ral.da || 0, a.ral.a || 0) > 35) sospetti.push(voce(a, 'oltre 35 € l’ora'));
  }
  const conta = (l) => l.reduce((m, a) => ((m[a.azienda] = (m[a.azienda] || 0) + 1), m), {});
  const oggi = conta(annunci);
  const ieri = conta(prec);
  const cali = Object.entries(ieri)
    .filter(([az, n]) => n >= 20 && (oggi[az] || 0) < n * 0.5)
    .map(([az, n]) => ({ azienda: az, ieri: n, oggi: oggi[az] || 0 }));
  const senzaCitta = annunci.filter((a) => !a.citta).length;
  const altro = annunci.filter((a) => a.area === 'Altro').length;
  return { totale: annunci.length, sospetti, cali, senzaCitta, settoreAltro: altro };
}

export function scriviControlli(annunci, prec) {
  const r = controlla(annunci, prec);
  writeFileSync(join(root, 'data/controlli.json'), JSON.stringify(r, null, 1) + '\n');
  const perMotivo = r.sospetti.reduce((m, s) => ((m[s.motivo] = (m[s.motivo] || 0) + 1), m), {});
  const testo = [
    `## Controlli del giro`,
    `Annunci pubblicati: **${r.totale}**. Senza città: ${r.senzaCitta}. Settore "Altro": ${r.settoreAltro}.`,
    '',
    `### Cifre da guardare a mano (${r.sospetti.length})`,
    ...Object.entries(perMotivo).map(([m, n]) => `- ${m}: ${n}`),
    ...r.sospetti.slice(0, 25).map((s) => `  - ${s.azienda}: ${s.titolo} (${s.cifra}) ${s.url}`),
    '',
    `### Aziende che calano di colpo (${r.cali.length})`,
    ...r.cali.map((c) => `- ${c.azienda}: da ${c.ieri} a ${c.oggi}`),
  ].join('\n');
  console.log(`\nControlli: ${r.sospetti.length} cifre da guardare, ${r.cali.length} aziende in calo forte.`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, testo + '\n');
  return r;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dati = JSON.parse(readFileSync(join(root, 'data/jobs.json'), 'utf8'));
  const r = scriviControlli(dati.annunci, []);
  console.log(JSON.stringify(r.sospetti.reduce((m, s) => ((m[s.motivo] = (m[s.motivo] || 0) + 1), m), {})));
  for (const s of r.sospetti.slice(0, 40)) console.log(' ', s.motivo, '|', s.azienda, '|', s.titolo.slice(0, 50), '|', s.cifra);
}
