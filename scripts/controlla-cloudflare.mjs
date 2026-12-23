// Dopo l'accensione del proxy di Cloudflare: il sito che arriva ai visitatori è identico a quello che pubblichiamo?
// Cloudflare può aggiungere da solo script alle pagine (Web Analytics, email nascoste, rilevamento dei bot) e chiedere ai
// browser di mandargli gli errori di rete (NEL). Sola lettura, si lancia dal workflow "Sonda fonti":
//   node scripts/controlla-cloudflare.mjs
// I runner di GitHub stanno negli Stati Uniti: serve, perché lo script di Web Analytics di solito non viene messo ai visitatori UE.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { esterniIn } from './esterni.mjs';
import { UA } from './rete.mjs';
import { togliSezioni } from './sezione.mjs';

const SITO = JSON.parse(readFileSync('sources/sito.json', 'utf8')).dominio;
export const INSERITI = /cloudflareinsights|beacon\.min\.js|\/cdn-cgi\/|email-decode|data-cfemail|rocket-loader|zaraz/gi;
export function esito({ servito, nostro, intestazioni = {}, aperto = '' }) {
  const p = [];
  const script = [...new Set([...(servito.match(INSERITI) || []), ...(aperto.match(INSERITI) || [])])];
  if (script.length) p.push(`script inseriti: ${script.join(', ')}`);
  if (servito.trim() !== nostro.trim()) p.push('la pagina servita è diversa da quella pubblicata');
  const fuori = [...new Set([...esterniIn(servito), ...esterniIn(aperto)])]; if (fuori.length) p.push(`carica da fuori: ${fuori.join(', ')}`);
  for (const k of ['nel', 'report-to', 'reporting-endpoints', 'set-cookie']) if (intestazioni[k]) p.push(`intestazione ${k}: ${intestazioni[k].slice(0, 120)}`);
  return p;
}
if (process.argv[1]?.endsWith('controlla-cloudflare.mjs')) {
  let male = 0;
  for (const [via, file] of [['/', 'index.html'], ['/privacy.html', 'privacy.html'], ['/note-legali.html', 'note-legali.html']]) {
    const r = await fetch(SITO + via, { headers: { 'user-agent': UA } }); const servito = await r.text();
    let aperto = ''; try { aperto = execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=8000', '--dump-dom', SITO + via], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { console.log('Chrome non disponibile: controllo solo la pagina servita'); }
    const p = esito({ servito, nostro: togliSezioni(readFileSync(file, 'utf8')), intestazioni: Object.fromEntries(r.headers), aperto });
    console.log(`PAGINA ${via} → ${r.status}${r.redirected ? ` (rinvio a ${r.url})` : ''}, server ${r.headers.get('server')}, aperta in Chrome: ${aperto ? 'sì' : 'no'}: ${p.length ? p.join('; ') : 'identica a quella pubblicata, niente di inserito'}`); male += p.length;
  }
  console.log(male ? `CLOUDFLARE: ${male} cose da spegnere` : 'CLOUDFLARE: tutto pulito');
  process.exit(male ? 1 : 0);
}
