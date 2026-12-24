import { readFileSync } from 'node:fs'; import { richiesta } from '../rete.mjs'; import { daPaginaAnnuncio } from '../fonti.mjs'; import { giudica, statoNuovo } from '../attese.mjs';
const c = JSON.parse(readFileSync('data-cache/agenzie.json', 'utf8')); const ag = JSON.parse(readFileSync('sources/agenzie.json', 'utf8')).agenzie;
for (const h of ['www.synergie-italia.it', 'www.openjobmetis.it', 'www.nexi.it', 'www.manpower.it']) {
  const l = Object.entries(c).filter(([u, v]) => u.includes(h) && !v.grezzo).map(([u]) => u); const az = ag.find((a) => (a.sitemaps || a.elenchi || []).some((s) => s.includes(h)) || (a.paginaElenco || '').includes(h)) || {}; const s = statoNuovo();
  for (const u of l.slice(-5)) { let r; try { r = await richiesta(u); } catch (e) { console.log('VISTA', h, 'errore', e.message.slice(0, 90)); continue; } const t = await r.text(); const x = r.ok ? daPaginaAnnuncio(t, u, az) : null;
    console.log('VISTA', h, r.status, t.length, u.slice(-50), '| h1', (t.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || ['', '-'])[1].replace(/<[^>]+>|\s+/g, ' ').trim().slice(0, 60), '| titolo', x?.titolo?.slice(0, 40), 'testo', x?.testo?.length, r.ok ? giudica(s, { url: u, titolo: x?.titolo, testo: x?.testo, dati: Boolean(x && 'scade' in x) }) : 'errore: non conta'); }
}
process.exit(0);
