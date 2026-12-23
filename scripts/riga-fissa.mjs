// La riga fissa del report della sera (23/12, 12:55): posti, schede, HR, Legal, nuovi e persi oggi.
// "Oggi" = rispetto agli annunci online prima della mezzanotte (ora italiana). Uso: node scripts/riga-fissa.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { decodifica } from '../src/formato.js';
import { HR, LEGALE } from '../src/uffici.js';
import { quanteSchede } from './gruppi.mjs';

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 }).trim();
const QUALIFICATI = new Set(JSON.parse(readFileSync('sources/regole.json', 'utf8')).settoriQualificati);
const SUD = new Set(['Abruzzo', 'Molise', 'Campania', 'Puglia', 'Basilicata', 'Calabria', 'Sicilia', 'Sardegna']);
export function riga(oggi, ieri) {
  const n = (x) => x.toLocaleString('it-IT', { useGrouping: 'always' });
  const lavori = oggi.filter((a) => !a.stage); const stage = oggi.length - lavori.length;
  const voce = (v) => { const l = oggi.filter((a) => a.area === v); const s = l.filter((a) => a.stage).length; return `${n(l.length)}${s ? ` (${n(s)} stage)` : ''}`; };
  const prima = new Set(ieri.map((a) => a.id)); const ora = new Set(oggi.map((a) => a.id));
  const quota = (f) => { const k = lavori.filter(f).length; return `${n(k)}, ${(lavori.length ? (k / lavori.length) * 100 : 0).toLocaleString('it-IT', { maximumFractionDigits: 1 })}%`; };
  return `Posti ${n(lavori.length)} (più ${n(stage)} stage) · schede ${n(quanteSchede(lavori))} · qualificati ${quota((a) => QUALIFICATI.has(a.area))} · Sud e isole ${quota((a) => SUD.has(a.regione))} · HR ${voce(HR)} · Legal ${voce(LEGALE)} · nuovi oggi ${n(oggi.filter((a) => !prima.has(a.id)).length)} · persi oggi ${n(ieri.filter((a) => !ora.has(a.id)).length)}`;
}
if (process.argv[1]?.endsWith('riga-fissa.mjs')) {
  const mezzanotte = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }) + 'T00:00:00+01:00';
  const c = git('log', '-1', '--format=%H', `--before=${mezzanotte}`, 'origin/main', '--', 'data/elenco.json');
  const di = (t) => decodifica(JSON.parse(t)).annunci;
  console.log(riga(di(readFileSync('data/elenco.json', 'utf8')), c ? di(git('show', `${c}:data/elenco.json`)) : []));
}
