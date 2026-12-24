import { gunzipSync } from 'node:zlib'; import { readFileSync } from 'node:fs'; import { stessoAnnuncio } from '../stesso-annuncio.mjs'; import { canonico } from '../../src/aziende.js';
const d = JSON.parse(gunzipSync(readFileSync('data-cache/letture.json.gz')).toString('utf8')); console.log('ESITO giorno', d.giorno, 'letti', d.grezzi.length); const g0 = d.grezzi[0]; console.log('ESITO campi', Object.keys(g0).join(' '));
const l = d.grezzi.map((g) => ({ azienda: g.agenzia || g.fonte === 'agenzia' ? g._az : g.azienda, fonte: g._az, titolo: g.titolo, luogo: g.luogo, url: g.url, testo: g.testo, cifra: g.retribuzione ? `${g.retribuzione.da}-${g.retribuzione.a}` : '' }));
const r = stessoAnnuncio(l, { canone: canonico(JSON.parse(readFileSync('sources/aziende-nomi.json', 'utf8'))), fontiPrima: new Set() });
console.log('ESITO coppie', r.coppie.length); for (const c of r.coppie.slice(0, 60)) console.log('ESITO', c.come, '|', c.aziende.join(' / '), '|', c.quanti, '|', c.esempi.slice(0, 2).map((e) => `${e.titolo} ${e.url.join(' = ')}`).join(' || ').slice(0, 330));
console.log('ESITO nuove', JSON.stringify(r.nuove).slice(0, 3000));
