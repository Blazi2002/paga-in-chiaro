import { sitemap } from './fonti.mjs';
process.env.AGENZIE_PAUSA_MS = '300';
const az = { nome: 'FS', fonte: 'diretto', paginaElenco: 'https://fscareers.gruppofs.it/jobs.php?page={n}', filtro: 'view-job\\.php\\?id=\\d+', maxNuovi: 3, pagineMax: 3 };
const orig = globalThis.fetch;
globalThis.fetch = async (u, o) => { const r = await orig(u, o); console.log('FETCH', String(u).slice(0, 100), r.status); return r; };
const l = await sitemap(az, {});
console.log('FSRES', l.length, JSON.stringify(l[0] || {}).slice(0, 600));
