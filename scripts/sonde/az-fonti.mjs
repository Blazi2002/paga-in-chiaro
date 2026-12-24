// Prima verifica delle fonti per la sezione Aziende: robots.txt e qualche pagina. Uso: node scripts/sonde/az-fonti.mjs <indirizzo>...
import { richiesta, robotsConsente } from '../rete.mjs';
import { gzipSync } from 'node:zlib';
const out = {};
for (const u of process.argv.slice(2)) {
  const o = new URL(u).origin; let rob = ''; try { rob = await robotsConsente(u); } catch (e) { rob = String(e.message || e); }
  try { const r = await richiesta(u); const t = await r.text(); out[u] = { robots: rob, stato: r.status, tipo: r.headers.get('content-type'), corpo: t.slice(0, 400000) }; console.log(u, 'robots', rob, r.status, r.headers.get('content-type'), t.length); }
  catch (e) { out[u] = { robots: rob, errore: String(e.message || e) }; console.log(u, 'robots', rob, 'ERRORE', e.message, e.cause?.code || ''); }
}
console.log('@@INIZIO@@'); const b = gzipSync(JSON.stringify(out)).toString('base64'); for (let i = 0; i < b.length; i += 20000) console.log(b.slice(i, i + 20000)); console.log('@@FINE@@');
