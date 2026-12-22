// Passaggio a pagainchiaro.it con un solo comando (decisione di Christian del 21/12, 20:43), da lanciare il giorno in
// cui il dominio funziona: `npm run passa-al-dominio` (o il workflow "Passa al dominio", che lo esegue su GitHub).
//
// Cosa fa, in ordine, e si ferma al primo controllo che non passa (il sito non resta mai senza indirizzo):
//   1. controlla che il DNS di pagainchiaro.it punti a GitHub Pages DIRETTAMENTE: su Cloudflare i record vanno in "DNS
//      only" (nuvola grigia) finché GitHub non ha emesso il certificato e "Enforce HTTPS" è attivo (decisione del 21/12,
//      21:00). Se gli indirizzi sono di Cloudflare (proxy acceso) si ferma, a meno che il certificato di GitHub sia già
//      emesso e HTTPS imposto (HTTPS_PAGES_PRONTO=1, lo imposta il workflow dopo averlo controllato con l'API di Pages);
//   2. controlla che https://pagainchiaro.it/ risponda con il sito (dopo aver impostato il dominio nelle impostazioni
//      Pages: il workflow prova a farlo da sé; se non ha il permesso, lo dice);
//   3. cambia l'indirizzo pubblico: canonical, og:url e dati strutturati nelle pagine, sources/sito.json
//      (dominioAttivo: true → sitemap con il dominio e file CNAME nel sito pubblicato);
//   4. stampa i passi che restano a Christian (Search Console, sitemap).
// Il redirect da blazi2002.github.io/paga-in-chiaro lo fa GitHub Pages da solo (301 verso il dominio personalizzato,
// pagina per pagina) appena il dominio è impostato: niente si perde su Google.
// Opzioni: --solo-dns (solo il punto 1), --solo-controlli (fa 1 e 2, non cambia niente).
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve4, resolveCname } from 'node:dns/promises';

export const PAGINE_HTML = ['index.html', 'privacy.html', 'note-legali.html'];
export function cambiaIndirizzo(html, da, a) {
  // solo gli indirizzi completi del sito (canonical, og:url, JSON-LD), non altri link a github.io
  return html.split(da).join(a);
}
export const IP_PAGES = ['185.199.108.153', '185.199.109.153', '185.199.110.153', '185.199.111.153'];
// indirizzi del proxy di Cloudflare (nuvola arancione): https://www.cloudflare.com/ips/
const RETI_CLOUDFLARE = ['104.16.', '104.17.', '104.18.', '104.19.', '104.20.', '104.21.', '104.22.', '104.23.', '104.24.', '104.25.', '104.26.', '104.27.', '172.64.', '172.65.', '172.66.', '172.67.', '188.114.', '162.158.', '141.101.', '108.162.', '190.93.', '197.234.', '198.41.', '173.245.', '103.21.', '103.22.', '103.31.', '131.0.'];
export const dietroCloudflare = (ips) => ips.some((x) => RETI_CLOUDFLARE.some((r) => x.startsWith(r)));
export function esitoDns(a, c, httpsPagesPronto = false) {
  if (a.length && a.every((x) => IP_PAGES.includes(x))) return { ok: true, perche: 'A verso GitHub Pages, nuvola grigia (DNS only)' };
  if (!a.length && c.some((x) => /github\.io\.?$/.test(x))) return { ok: true, perche: 'CNAME verso GitHub Pages' };
  if (dietroCloudflare(a)) {
    return httpsPagesPronto
      ? { ok: true, perche: 'proxy Cloudflare acceso, con certificato GitHub emesso e HTTPS imposto: va bene solo con SSL "Full (strict)"' }
      : { ok: false, perche: 'proxy Cloudflare acceso (nuvola arancione): metti i record in "DNS only" finché GitHub non ha emesso il certificato e "Enforce HTTPS" è attivo' };
  }
  return { ok: false, perche: 'il dominio non punta a GitHub Pages' };
}

if (process.argv[1]?.endsWith('passa-al-dominio.mjs')) {
  const sito = JSON.parse(readFileSync('sources/sito.json', 'utf8'));
  const host = new URL(sito.dominio).hostname;
  if (sito.dominioAttivo) { console.log(`Già su ${sito.dominio}: niente da fare.`); process.exit(0); }

  // 1. DNS
  const a = await resolve4(host).catch(() => []);
  const c = await resolveCname(host).catch(() => []);
  const dns = esitoDns(a, c, process.env.HTTPS_PAGES_PRONTO === '1');
  const dnsOk = dns.ok;
  console.log(`1. DNS di ${host}: A ${a.join(', ') || '–'}; CNAME ${c.join(', ') || '–'} → ${dns.perche}`);
  if (!dnsOk && !process.argv.includes('--solo-dns')) { console.log('\nNON CAMBIO NIENTE.'); process.exit(1); }

  if (process.argv.includes('--solo-dns')) process.exit(dnsOk ? 0 : 1);

  // 2. il dominio risponde con il sito?
  let httpOk = false;
  try {
    const r = await fetch(`${sito.dominio}/`, { redirect: 'follow', headers: { 'user-agent': 'PagaInChiaroBot/1.0' } });
    const t = await r.text();
    httpOk = r.ok && /Paga in chiaro/.test(t);
    console.log(`2. ${sito.dominio}/ → HTTP ${r.status}${httpOk ? ', è il sito' : ', non è ancora il sito'}`);
  } catch (e) {
    const giri = /redirect/i.test(String(e.cause?.message || e.message));
    console.log(`2. ${sito.dominio}/ non risponde (${e.cause?.code || e.cause?.message || e.message})${giri ? ': troppi rinvii, di solito SSL "Flexible" su Cloudflare con HTTPS imposto su GitHub: usa "Full (strict)"' : ''}`);
  }
  // anche http:// deve portare a https:// (Enforce HTTPS attivo)
  if (httpOk) {
    try {
      const r = await fetch(`http://${host}/`, { redirect: 'manual', headers: { 'user-agent': 'PagaInChiaroBot/1.0' } });
      const verso = r.headers.get('location') || '';
      const ok = r.status >= 300 && r.status < 400 && verso.startsWith('https://');
      console.log(`   http://${host}/ → ${r.status} ${verso || ''} ${ok ? '(HTTPS imposto)' : '(HTTPS NON imposto)'}`);
      if (!ok) httpOk = false;
    } catch (e) { console.log(`   http://${host}/ non risponde (${e.cause?.code || e.message})`); httpOk = false; }
  }
  if (!httpOk) {
    console.log(`\nNON CAMBIO NIENTE: il dominio non serve ancora il sito. Passi che mancano:
  - su Cloudflare (DNS di ${host}): 4 record A @ → ${IP_PAGES.join(', ')} e CNAME www → blazi2002.github.io, tutti in "DNS only" (nuvola grigia);
  - su GitHub, Settings → Pages → Custom domain: ${host}; aspetta il certificato, poi "Enforce HTTPS";
  - solo dopo, se vuoi il proxy di Cloudflare (nuvola arancione), SSL/TLS su "Full (strict)";
  - poi rilancia questo comando.`);
    process.exit(1);
  }
  if (process.argv.includes('--solo-controlli')) { console.log('\nControlli passati (--solo-controlli: non cambio niente).'); process.exit(0); }

  // 3. cambio dell'indirizzo pubblico
  for (const f of PAGINE_HTML) writeFileSync(f, cambiaIndirizzo(readFileSync(f, 'utf8'), sito.attuale, sito.dominio));
  writeFileSync('sources/sito.json', JSON.stringify({ ...sito, dominioAttivo: true, attivoDal: new Date().toISOString().slice(0, 10) }, null, 1) + '\n');
  console.log(`3. Indirizzo pubblico cambiato in ${sito.dominio}: canonical, og:url, dati strutturati, sitemap, CNAME.`);

  // 4. passi di Christian
  console.log(`
4. Da fare a mano (Christian):
  - Google Search Console: aggiungi la proprietà "Dominio" ${host} e verificala con il record TXT su Cloudflare;
  - invia la sitemap ${sito.dominio}/sitemap.xml;
  - tieni anche la proprietà vecchia (${sito.attuale}/) per vedere il passaggio: il redirect 301 di GitHub Pages porta lì Google.`);
}
