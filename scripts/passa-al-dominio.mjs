// Passaggio a pagainchiaro.it con un solo comando (decisione di Christian del 21/12, 20:43), da lanciare il giorno in
// cui il dominio funziona: `npm run passa-al-dominio` (o il workflow "Passa al dominio", che lo esegue su GitHub).
//
// Cosa fa, in ordine, e si ferma al primo controllo che non passa (il sito non resta mai senza indirizzo):
//   1. controlla che il DNS di pagainchiaro.it punti a GitHub Pages (record A 185.199.108-111.153 o CNAME blazi2002.github.io);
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
const IP_PAGES = ['185.199.108.153', '185.199.109.153', '185.199.110.153', '185.199.111.153'];

if (process.argv[1]?.endsWith('passa-al-dominio.mjs')) {
  const sito = JSON.parse(readFileSync('sources/sito.json', 'utf8'));
  const host = new URL(sito.dominio).hostname;
  if (sito.dominioAttivo) { console.log(`Già su ${sito.dominio}: niente da fare.`); process.exit(0); }

  // 1. DNS
  const a = await resolve4(host).catch(() => []);
  const c = await resolveCname(host).catch(() => []);
  const dnsOk = a.some((x) => IP_PAGES.includes(x)) || c.some((x) => /github\.io\.?$/.test(x));
  // con il proxy Cloudflare acceso (nuvola arancione) gli A sono di Cloudflare: allora conta la risposta HTTP sotto
  console.log(`1. DNS di ${host}: A ${a.join(', ') || '–'}; CNAME ${c.join(', ') || '–'} → ${dnsOk ? 'punta a GitHub Pages' : 'non punta direttamente a GitHub Pages'}`);

  if (process.argv.includes('--solo-dns')) process.exit(dnsOk ? 0 : 1);

  // 2. il dominio risponde con il sito?
  let httpOk = false;
  try {
    const r = await fetch(`${sito.dominio}/`, { redirect: 'follow', headers: { 'user-agent': 'PagaInChiaroBot/1.0' } });
    const t = await r.text();
    httpOk = r.ok && /Paga in chiaro/.test(t);
    console.log(`2. ${sito.dominio}/ → HTTP ${r.status}${httpOk ? ', è il sito' : ', non è ancora il sito'}`);
  } catch (e) {
    console.log(`2. ${sito.dominio}/ non risponde (${e.cause?.code || e.message})`);
  }
  if (!httpOk) {
    console.log(`\nNON CAMBIO NIENTE: il dominio non serve ancora il sito. Passi che mancano:
  - su Cloudflare (DNS di ${host}): 4 record A @ → ${IP_PAGES.join(', ')} e CNAME www → blazi2002.github.io;
  - su GitHub, Settings → Pages → Custom domain: ${host} (poi "Enforce HTTPS" quando il certificato è pronto);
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
