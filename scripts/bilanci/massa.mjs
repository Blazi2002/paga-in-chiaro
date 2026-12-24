// Lettura in massa: scarica i bilanci di un elenco (siti diversi in parallelo, sempre una richiesta al secondo per sito) e li passa al lettore
// scripts/bilanci/civile.py. Stampa solo il risultato della lettura, mai il documento. Uso: node scripts/bilanci/massa.mjs elenco.json.gz da a
import { readFileSync, rmSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { gunzipSync, gzipSync } from 'node:zlib';
import { delGruppoEscluso } from '../../src/gruppo-escluso.js';
import { scarica, fileDi, stampa } from './rete.mjs';
const [f, da, a] = process.argv.slice(2); const b = readFileSync(f); const l = JSON.parse(f.endsWith('.gz') ? gunzipSync(b) : b).slice(Number(da || 0), Number(a || 1e9)); const corri = promisify(execFile);
const FINE = Date.now() + Number(process.env.AZ_FINE || 20) * 60000; const perSito = new Map(); for (const u of l) { const h = new URL(u).host; if (!perSito.has(h)) perSito.set(h, []); perSito.get(h).push(u); }
const out = {}; const conta = { letti: 0, buoni: 0, no: {}, errori: {} }; const segna = (o, k) => { o[k] = (o[k] || 0) + 1; }; let attivi = 0; const coda = [...perSito.values()]; const LETTORI = 4; let inLettura = 0; const attesa = [];
const posto = () => new Promise((r) => { if (inLettura < LETTORI) { inLettura++; r(); } else attesa.push(r); }); const libera = () => { const r = attesa.shift(); if (r) r(); else inLettura--; };
async function sito(urls) {
  for (const u of urls) {
    if (Date.now() > FINE) { segna(conta.errori, 'tempo'); continue; }
    try {
      const x = await scarica(u, { ms: 90000, prove: 0 }); if (x.subarray(0, 5).toString() !== '%PDF-') { segna(conta.no, 'non è un pdf'); continue; } if (x.length > 60e6) { segna(conta.no, 'troppo grande'); continue; }
      await posto(); let r; try { const { stdout } = await corri('python3', ['-W', 'ignore', `scripts/bilanci/${process.env.LETTORE || 'civile'}.py`, fileDi(u)], { maxBuffer: 1e8, timeout: Number(process.env.AZ_LENTO || 90) * 1000 }); r = JSON.parse(stdout.trim().split('\n').at(-1)); if (process.env.LETTORE === undefined && process.env.ANCHE && r.no?.startsWith('non è lo schema')) { const q = await corri('python3', ['-W', 'ignore', `scripts/bilanci/${process.env.ANCHE === 'scheda' ? 'scheda' : 'ifrs'}.py`, fileDi(u)], { maxBuffer: 1e8, timeout: 240000 }); r = { ...JSON.parse(q.stdout.trim().split('\n').at(-1)), [process.env.ANCHE === 'scheda' ? 'scheda' : 'ifrs']: true }; } } finally { libera(); }
      conta.letti++; if (delGruppoEscluso(r.nome || '', r.capogruppo || '')) continue; if (r.no) { segna(conta.no, r.no.slice(0, 40)); if (!process.env.TUTTI) continue; } else conta.buoni++; out[u] = { ...r, byte: x.length };
    } catch (e) { segna(conta.errori, String(e.killed ? 'lettore lento' : e.message).replace(/https?:\S+|[\w.-]+\.\w{2,}/g, '').slice(0, 40)); if (e.bloccata || e.rallentata || e.ferma || e.esclusa) break; } finally { try { rmSync(fileDi(u), { force: true }); } catch { /* già via */ } }
  }
}
await new Promise((fine) => { const avanti = () => { while (attivi < Number(process.env.AZ_SITI || 60) && coda.length) { attivi++; sito(coda.shift()).finally(() => { attivi--; avanti(); }); } if (!attivi && !coda.length) fine(); }; const t = setInterval(() => console.log('letti', conta.letti, 'buoni', conta.buoni, 'siti in attesa', coda.length), 30000); avanti(); setTimeout(() => { clearInterval(t); fine(); }, FINE - Date.now() + 90000).unref(); process.on('exit', () => clearInterval(t)); });
console.log(JSON.stringify(conta)); stampa(out, gzipSync); setTimeout(() => process.exit(0), 3000);
