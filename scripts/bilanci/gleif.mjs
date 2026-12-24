// Anagrafica e legami di gruppo da GLEIF (CC0). Uso: node scripts/bilanci/gleif.mjs nome|nome|...  (nome legale, oppure cf:codice fiscale, oppure lei:codice)
import { gzipSync } from 'node:zlib';
import { scarica, stampa } from './rete.mjs';
const B = 'https://api.gleif.org/api/v1/lei-records'; const out = {};
const g = async (u) => { try { return JSON.parse(await scarica(u, { ms: 30000, prove: 2 })); } catch (e) { return { errore: e.message }; } };
const corto = (r) => { const e = r.attributes.entity; return { lei: r.id, nome: e.legalName.name, altri: (e.otherNames || []).map((x) => x.name).slice(0, 3), cf: e.registeredAs, citta: e.legalAddress.city, regione: e.legalAddress.region, paese: e.legalAddress.country, sedeCitta: e.headquartersAddress?.city, forma: e.legalForm?.id, stato: e.status, nata: e.creationDate?.slice(0, 10) || null, iscritta: r.attributes.registration.status, madre: Object.keys(r.relationships?.['direct-parent']?.links || {})[0], capo: Object.keys(r.relationships?.['ultimate-parent']?.links || {})[0] }; };
for (const n of process.argv.slice(2).join(' ').split('|').map((x) => x.trim()).filter(Boolean)) {
  const f = n.startsWith('cf:') ? `filter[entity.registeredAs]=${n.slice(3)}` : n.startsWith('lei:') ? `filter[lei]=${n.slice(4)}` : `filter[entity.legalName]=${encodeURIComponent(n)}`;
  const j = await g(`${B}?${f}&page[size]=5`); const l = (j.data || []).map(corto);
  for (const x of l.slice(0, 2)) for (const [k, campo] of [['madre', 'direct-parent'], ['capo', 'ultimate-parent']]) if (x[k] === 'lei-record') { const p = await g(`${B}/${x.lei}/${campo}`); x[k] = p.data ? { lei: p.data.id, nome: p.data.attributes.entity.legalName.name, paese: p.data.attributes.entity.legalAddress.country } : null; }
  out[n] = j.errore ? j.errore : l; console.log(n, l.length, l[0]?.nome || j.errore || '');
}
stampa(out, gzipSync);
