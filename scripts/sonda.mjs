const r = await fetch('https://unobravo.teamtailor.com/jobs.rss', { headers: { 'User-Agent': 'PagaInChiaro/0.1' } });
const t = await r.text();
const item = t.match(/<item>[\s\S]*?<\/item>/)[0];
console.log(item.replace(/<description>[\s\S]*?<\/description>/, '<description>…</description>').slice(0, 2500));
