// Stato di pagainchiaro.it, sola lettura: nameserver, record, verifica GitHub, HTTPS. Non cambia niente.
// Uso: node scripts/controlla-dominio.mjs   (nel workflow "Sonda fonti", comando: node scripts/controlla-dominio.mjs)
import { readFileSync } from 'node:fs';
import { IP_PAGES, dietroCloudflare } from './passa-al-dominio.mjs';

const senzaPunto = (x) => String(x).toLowerCase().replace(/\.$/, '');
// Che cosa manca, nell'ordine dei passi di docs/dominio-collegamento.md
export function passiMancanti(d) {
  const v = [];
  if (!(d.ns.length && d.ns.every((x) => /\.ns\.cloudflare\.com$/.test(senzaPunto(x))))) return ['0. i nameserver non sono ancora quelli di Cloudflare'];
  if (!d.txt.length) v.push('1. manca il record TXT per la verifica su GitHub');
  if (dietroCloudflare(d.a) || dietroCloudflare(d.wwwA || [])) v.push('2. nuvola arancione accesa: metti i record in "DNS only"');
  else if (!(d.a.length === 4 && IP_PAGES.every((x) => d.a.includes(x)))) v.push(`2. i record A di @ devono essere solo i quattro di GitHub (ora: ${d.a.join(', ') || 'nessuno'})`);
  if (d.aaaa.some((x) => !/^2606:50c0:800[0-3]::153$/.test(x))) v.push(`2. c'è un record AAAA che non è di GitHub: ${d.aaaa.join(', ')}`);
  if (senzaPunto(d.www[0] || '') !== 'blazi2002.github.io') v.push(`2. www deve essere un CNAME verso blazi2002.github.io (ora: ${d.www.join(', ') || 'nessuno'})`);
  if (d.caa.length && !d.caa.some((x) => /letsencrypt\.org/.test(x))) v.push(`2. un record CAA impedisce il certificato di GitHub: ${d.caa.join(', ')}`);
  if (d.jolly?.length) v.push('2. c\'è un record jolly (*): va tolto, GitHub lo sconsiglia anche con il dominio verificato');
  if (!v.length && !d.sito) v.push('3. GitHub non serve ancora il sito in HTTPS su questo dominio (Custom domain da impostare, o certificato in arrivo)');
  else if (!v.length && !d.httpsImposto) v.push('3. manca "Enforce HTTPS"');
  return v;
}

if (process.argv[1]?.endsWith('controlla-dominio.mjs')) {
  const host = new URL(JSON.parse(readFileSync('sources/sito.json', 'utf8')).dominio).hostname;
  const TIPI = { A: 1, NS: 2, CNAME: 5, TXT: 16, AAAA: 28, DS: 43, CAA: 257, MX: 15 };
  const chiedi = async (nome, tipo) => {
    const r = await fetch(`https://cloudflare-dns.com/dns-query?name=${nome}&type=${tipo}`, { headers: { accept: 'application/dns-json' } });
    const j = await r.json(); if (j.Status) console.log(`   ${nome} ${tipo}: risposta ${{ 2: 'SERVFAIL', 3: 'NXDOMAIN (non esiste)' }[j.Status] || j.Status}`);
    return (j.Answer || []).filter((x) => x.type === TIPI[tipo]).map((x) => x.data);
  };
  const d = { ns: await chiedi(host, 'NS'), a: await chiedi(host, 'A'), aaaa: await chiedi(host, 'AAAA'), www: await chiedi(`www.${host}`, 'CNAME'), wwwA: await chiedi(`www.${host}`, 'A'), txt: await chiedi(`_github-pages-challenge-Blazi2002.${host}`, 'TXT'), caa: await chiedi(host, 'CAA'), ds: await chiedi(host, 'DS'), mx: await chiedi(host, 'MX'), jolly: await chiedi(`nome-a-caso-7391.${host}`, 'A') };
  // il valore della verifica non si stampa: il log è pubblico
  for (const [k, v] of Object.entries(d)) console.log(`${k.padEnd(5)} ${k === 'txt' ? (v.length ? 'presente' : '–') : v.join(', ') || '–'}`);
  const prova = async (u) => { try { const r = await fetch(u, { redirect: 'manual', headers: { 'user-agent': 'PagaInChiaroBot/1.0' }, signal: AbortSignal.timeout(20000) }); const t = r.status === 200 ? await r.text() : ''; return { stato: r.status, verso: r.headers.get('location') || '', sito: /Paga in chiaro/.test(t) }; } catch (e) { return { stato: `non risponde (${e.cause?.code || e.message})`, verso: '', sito: false }; } };
  const indirizzi = [`https://${host}/`, `http://${host}/`, `https://www.${host}/`, 'https://blazi2002.github.io/paga-in-chiaro/'];
  const esiti = {}; for (const u of indirizzi) { esiti[u] = await prova(u); console.log(`${u} → ${esiti[u].stato} ${esiti[u].verso}${esiti[u].sito ? ' (è il sito)' : ''}`); }
  d.sito = esiti[indirizzi[0]].sito; d.httpsImposto = esiti[indirizzi[1]].verso.startsWith('https://');
  // dopo il passaggio: canonical, sitemap e robots.txt come li vede Google
  const testo = async (u) => { try { return await (await fetch(u, { headers: { 'user-agent': 'PagaInChiaroBot/1.0' }, signal: AbortSignal.timeout(20000) })).text(); } catch (e) { return `errore ${e.message}`; } };
  for (const p of ['/', '/privacy.html', '/note-legali.html']) { const h = await testo(`https://${host}${p}`); console.log(`canonical ${p} → ${(h.match(/rel="canonical" href="([^"]+)"/) || [])[1] || 'manca'}; vecchi indirizzi: ${(h.match(/blazi2002\.github\.io/g) || []).length}`); }
  const sm = await testo(`https://${host}/sitemap.xml`); const loc = [...sm.matchAll(/<loc>([^<]+)/g)].map((x) => x[1]); console.log(`sitemap: ${loc.length} indirizzi, fuori dal dominio ${loc.filter((x) => !x.startsWith(`https://${host}/`)).length}`);
  console.log(`robots.txt: ${((await testo(`https://${host}/robots.txt`)).match(/Sitemap:.*/) || ['manca'])[0]}`);
  console.log(`dati: elenco.json ${(await fetch(`https://${host}/data/elenco.json`).catch(() => ({}))).status}`);
  const m = passiMancanti(d); console.log(m.length ? `\nMANCA:\n${m.join('\n')}` : '\nTUTTO PRONTO: si può lanciare "Passa al dominio".');
}
