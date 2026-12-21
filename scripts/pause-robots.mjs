// Quali fonti collegate chiedono una pausa tra le richieste (Crawl-delay nel robots.txt)? Una sola richiesta per dominio.
// Serve a sapere quanto si allunga il giro prima di rispettarla ovunque. Uso: node scripts/pause-robots.mjs
import { robotsConsente, ROBOTS } from './rete.mjs';
import { caricaRegistro } from './registro.mjs';
import { readFileSync } from 'node:fs';
const host = new Map();
const metti = (u, nome) => { try { const h = new URL(u); if (!host.has(h.host)) host.set(h.host, { u: h.origin + '/', nomi: new Set() }); host.get(h.host).nomi.add(nome); } catch {} };
for (const v of caricaRegistro()) if (v.stato === 'collegata') metti(v.endpoint, v.azienda);
for (const a of JSON.parse(readFileSync('data/jobs.json', 'utf8')).annunci) metti(a.url, a.tramite || a.azienda);
const lista = [...host.entries()];
for (let i = 0; i < lista.length; i += 10) await Promise.all(lista.slice(i, i + 10).map(async ([h, x]) => {
  await robotsConsente(x.u).catch(() => null);
  const r = await ROBOTS.get(h);
  if (r?.pausaMs) console.log(`PAUSA ${h} ${r.pausaMs / 1000}s ${[...x.nomi].slice(0, 5).join(', ')}`);
}));
console.log(`FINE ${lista.length} domini`);
