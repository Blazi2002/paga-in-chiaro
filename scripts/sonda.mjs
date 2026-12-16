// Agenzie per il lavoro: robots.txt, sitemap degli annunci, dati strutturati JobPosting
const UA = 'PagaInChiaro/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const get = async (u) => { try { const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: '*/*' }, redirect: 'follow', signal: AbortSignal.timeout(20000) }); return [r.status, await r.text(), r.url]; } catch (e) { return [0, '', u]; } };
const SITI = ['www.randstad.it', 'www.gigroup.it', 'www.adecco.it', 'www.manpower.it', 'www.openjobmetis.it', 'www.umana.it', 'www.synergie-italia.it', 'www.etjca.it', 'www.orienta.net', 'www.temporary.it', 'www.lavoropiu.it', 'www.maw.it', 'www.tempor.it', 'www.during.it', 'www.e-work.it', 'www.hays.it', 'www.michaelpage.it', 'www.huntersgroup.com', 'www.spring-professional.it', 'www.alilavoro.it', 'www.workopportunity.it', 'www.sgb-humangest.it', 'www.oasilavoro.it', 'www.iziwork.com'];
async function sonda(host) {
  const [sr, robots] = await get(`https://${host}/robots.txt`);
  const sitemaps = (robots.match(/^sitemap:\s*(\S+)/gim) || []).map((l) => l.replace(/^sitemap:\s*/i, ''));
  const vietati = (robots.match(/^disallow:\s*(\S+)/gim) || []).map((l) => l.replace(/^disallow:\s*/i, '')).filter((x) => /job|lavor|offert|annunc|candid|posizion/i.test(x));
  const tuttoVietato = /user-agent:\s*\*\s*[\s\S]{0,200}?disallow:\s*\/\s*$/im.test(robots);
  let annunci = [];
  const elenco = sitemaps.length ? sitemaps : [`https://${host}/sitemap.xml`];
  for (const sm of elenco.slice(0, 6)) {
    const [, x] = await get(sm);
    const locs = (x.match(/<loc>([^<]+)<\/loc>/g) || []).map((l) => l.slice(5, -6));
    const figli = locs.filter((l) => /\.xml/i.test(l));
    const job = locs.filter((l) => /job|lavor|offert|annunc|posizion|vacanc|ricerca\/|\/o\//i.test(l) && !/\.xml/i.test(l));
    annunci.push(...job);
    for (const f of figli.filter((f) => /job|lavor|offert|annunc|vacanc|posizion/i.test(f)).slice(0, 3)) {
      const [, y] = await get(f);
      annunci.push(...(y.match(/<loc>([^<]+)<\/loc>/g) || []).map((l) => l.slice(5, -6)));
    }
  }
  annunci = [...new Set(annunci)];
  let info = '';
  if (annunci.length) {
    const campione = annunci[Math.floor(annunci.length / 2)];
    const [s, h] = await get(campione);
    const jp = /"JobPosting"/.test(h);
    const sal = /"baseSalary"/.test(h);
    const ral = /\bRAL\b|retribuzione|€\s?\d|\d\s?€/i.test(h.replace(/<[^>]+>/g, ' '));
    info = `campione=${s} JobPosting=${jp} baseSalary=${sal} cifreNelTesto=${ral} ${campione.slice(0, 90)}`;
  }
  console.log(`AG ${host.padEnd(28)} robots=${sr} sitemap=${sitemaps.length} vietatiJob=${vietati.join(',') || '-'} tuttoVietato=${tuttoVietato} annunciInSitemap=${annunci.length} ${info}`);
}
let i = 0;
await Promise.all(Array.from({ length: 4 }, async () => { while (i < SITI.length) await sonda(SITI[i++]); }));
