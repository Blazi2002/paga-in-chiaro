// Lettura dei documenti ufficiali (bilanci): stessa rete educata degli annunci (robots.txt, 1 richiesta al secondo, 403 = basta), più una cartella
// dove restano i documenti già letti, perché non si chiedano due volte. filings.xbrl.org a volte non risponde: si aspetta e si riprova, piano.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { richiesta, robotsConsente, impostaIntervallo, ROBOTS } from '../rete.mjs';

export const DOVE = process.env.AZ_CACHE || 'az-cache';
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const FINE = Date.now() + Number(process.env.AZ_MINUTI || 60) * 60000;
export const inTempo = () => Date.now() < FINE;
impostaIntervallo('filings.xbrl.org', 2000); // Crawl-delay: 2
export const fileDi = (url) => join(DOVE, new URL(url).host, `${createHash('sha1').update(url).digest('hex').slice(0, 20)}${/\.(\w{2,5})(?:\?|$)/.exec(new URL(url).pathname)?.[0] || ''}`);
export async function scarica(url, { nuovo = false, ms = 180000, prove = 6 } = {}) {
  const f = fileDi(url); if (!nuovo && existsSync(f)) return readFileSync(f);
  for (let i = 0; ; i++) {
    try {
      if (!(await robotsConsente(url))) { const r = await ROBOTS.get(new URL(url).host); if (r?.stato !== 'errore') throw Object.assign(new Error('robots.txt lo vieta'), { definitivo: true }); ROBOTS.delete(new URL(url).host); throw new Error(`robots.txt non risponde: ${r.errore || ''}`); }
      const r = await richiesta(url, { ms, tentativi: 0 }); if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { definitivo: r.status < 500 });
      const b = Buffer.from(await r.arrayBuffer()); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, b); return b;
    } catch (e) { if (e.definitivo || e.bloccata || e.rallentata || e.ferma || i >= prove || !inTempo()) throw e; await pausa(Math.min(60000, 5000 * 2 ** i)); }
  }
}
export function stampa(oggetto, gz) { console.log('@@INIZIO@@'); const b = gz(JSON.stringify(oggetto)).toString('base64'); for (let i = 0; i < b.length; i += 20000) console.log(b.slice(i, i + 20000)); console.log('@@FINE@@'); }
