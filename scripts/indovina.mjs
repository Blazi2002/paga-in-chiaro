// Prova host carriere tipici (jobs., careers., carriere., …) per i domini delle aziende non ancora collegate:
// cerca sitemap con annunci (/job/) o firme di sistemi noti.
const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const domini = process.argv[2].split(',');
const pref = ['jobs', 'careers', 'carriere', 'career', 'lavoro', 'lavoraconnoi', 'job', 'recruiting', 'talent', 'join', 'opportunities', 'work'];
const get = async (u) => { try { const r = await fetch(u, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(10000) }); return [r.status, r.url, await r.text()]; } catch (e) { return [0, u, '']; } };
let i = 0;
const lista = domini.flatMap((d) => pref.map((p) => [d, `${p}.${d}`]));
await Promise.all(Array.from({ length: 12 }, async () => {
  while (i < lista.length) {
    const [d, h] = lista[i++];
    const [s, fin, t] = await get(`https://${h}/sitemap.xml`);
    if (!s) continue;
    const job = (t.match(/<loc>[^<]*\/job[s]?\/[^<]*<\/loc>/gi) || []).length + (t.match(/<item>/g) || []).length;
    const [s2, fin2, home] = await get(`https://${h}/`);
    const firma = (home.match(/rmkcdn|successfactors|myworkdayjobs|oraclecloud|avature|phenom|smartrecruiters|greenhouse|lever\.co|workable|teamtailor|inrecruiting|intervieweb|icims|csod|talent-soft|taleo|eightfold|radancy|tmpwebeng|jobvite|recruitee|personio|cornerstone|zucchetti|altamira/gi) || []).slice(0, 3).join('+');
    console.log(`HOST ${d} ${h} sitemap=${s} job=${job} home=${s2} ${fin2.slice(0, 80)} ${firma}`);
  }
}));
