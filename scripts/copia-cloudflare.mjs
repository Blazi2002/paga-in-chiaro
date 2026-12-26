// Copia di prova del sito su Cloudflare Pages (docs/passaggio-29-12.md). Il sito vero e il DNS non si toccano.
//   controllo <sito>          segreti presenti, token valido, numero e peso dei file sotto i limiti: legge soltanto
//   chiudi <sito> <copia>     copia del sito chiusa ai motori di ricerca (robots.txt e intestazione noindex)
//   progetto                  crea il progetto Pages se manca
//   confronta <sito>          pagine della copia e del sito vero, byte per byte
import { cpSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { UA } from './rete.mjs';

export const PROGETTO = 'paga-in-chiaro';
export const LIMITI = { file: 20000, peso: 25 * 1024 * 1024 }; // piano gratuito di Cloudflare Pages
export const elenca = (dir) => readdirSync(dir, { recursive: true }).map((x) => join(dir, x)).filter((x) => statSync(x).isFile()).map((x) => relative(dir, x));
export function limiti(files) {
  const p = [];
  if (files.length > LIMITI.file) p.push(`${files.length} file, il massimo è ${LIMITI.file}`);
  for (const f of files) if (f.peso > LIMITI.peso) p.push(`${f.nome} pesa ${Math.round(f.peso / 1048576)} MB, il massimo è 25`);
  return p;
}
// CNAME serve solo a GitHub Pages: sulla copia non va
export function chiudi(sito, copia) {
  cpSync(sito, copia, { recursive: true, filter: (x) => relative(sito, x) !== 'CNAME' });
  writeFileSync(join(copia, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
  writeFileSync(join(copia, '_headers'), '/*\n  X-Robots-Tag: noindex, nofollow\n');
}
// tutte le pagine principali e un campione delle altre, sempre lo stesso per la stessa lista
export function campione(files, n = 120) {
  const capo = files.filter((f) => !f.includes('/') && !['CNAME', 'robots.txt'].includes(f)); const altri = files.filter((f) => f.includes('/')).sort(); const passo = Math.max(1, Math.floor(altri.length / n));
  return [...capo, ...altri.filter((_, i) => i % passo === 0).slice(0, n)];
}
export const via = (f) => '/' + f.replace(/(^|\/)index\.html$/, '$1');

if (process.argv[1]?.endsWith('copia-cloudflare.mjs')) {
  const [modo, a, b] = process.argv.slice(2); const { CLOUDFLARE_API_TOKEN: T, CLOUDFLARE_ACCOUNT_ID: C } = process.env;
  const cf = async (percorso, opzioni = {}) => { const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${C}/pages/projects${percorso}`, { ...opzioni, headers: { authorization: `Bearer ${T}`, 'content-type': 'application/json' } }); const d = await r.json().catch(() => ({})); return { stato: r.status, ok: d.success === true, dati: d.result, errori: (d.errors || []).map((e) => `${e.code} ${e.message}`).join('; ') }; };
  if (modo === 'controllo') {
    console.log(`STATO segreti: CLOUDFLARE_API_TOKEN ${T ? 'presente' : 'MANCA'}, CLOUDFLARE_ACCOUNT_ID ${C ? 'presente' : 'MANCA'}`);
    const files = elenca(a).map((nome) => ({ nome, peso: statSync(join(a, nome)).size })); const p = limiti(files);
    console.log(`STATO file: ${files.length} su ${LIMITI.file}, il più grande ${Math.max(...files.map((f) => f.peso)) >> 10} KB${p.length ? `: ${p.join('; ')}` : ', sotto i limiti'}`);
    const r = T && C ? await cf('') : { ok: false, stato: '-', errori: 'segreti mancanti' };
    console.log(`STATO token: ${r.ok ? `funziona, progetti Pages: ${r.dati.map((x) => x.name).join(', ') || 'nessuno'}` : `NON funziona (${r.stato}: ${r.errori})`}`);
    process.exit(r.ok && !p.length ? 0 : 1);
  }
  if (modo === 'chiudi') chiudi(a, b);
  if (modo === 'progetto') {
    let r = await cf(`/${PROGETTO}`);
    if (!r.ok) r = await cf('', { method: 'POST', body: JSON.stringify({ name: PROGETTO, production_branch: 'main' }) });
    console.log(`STATO progetto: ${r.ok ? r.dati.subdomain : `non creato (${r.errori})`}`); process.exit(r.ok ? 0 : 1);
  }
  if (modo === 'confronta') {
    const p = await cf(`/${PROGETTO}`); const copia = `https://prova.${p.dati.subdomain}`; const vero = JSON.parse(readFileSync('sources/sito.json', 'utf8')).dominio;
    const leggi = async (u) => { const r = await fetch(u, { headers: { 'user-agent': UA } }); return { stato: r.status, robots: r.headers.get('x-robots-tag') || '', corpo: Buffer.from(await r.arrayBuffer()) }; };
    let diversi = 0; const scelti = campione(elenca(a)); let chiusa = true;
    for (const f of scelti) {
      const [x, y] = [await leggi(copia + via(f)), await leggi(vero + via(f))]; if (!/noindex/.test(x.robots)) chiusa = false;
      if (x.stato !== 200 || y.stato !== 200 || !x.corpo.equals(y.corpo)) { diversi++; console.log(`DIVERSA ${via(f)}: copia ${x.stato}, sito ${y.stato}, uguale al file pubblicato: ${x.corpo.equals(readFileSync(join(a, f)))}`); }
      await new Promise((r) => setTimeout(r, 200));
    }
    console.log(`STATO copia ${copia}: ${scelti.length} pagine e file confrontati, ${diversi} diversi; chiusa ai motori di ricerca: ${chiusa ? 'sì' : 'NO'}`); process.exit(diversi || !chiusa ? 1 : 0);
  }
}
