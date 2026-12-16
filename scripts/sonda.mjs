const UA = 'PagaInChiaro/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const get = async (u) => { try { const r = await fetch(u, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(25000) }); return [r.status, await r.text()]; } catch (e) { return [0, e.message]; } };
const re = /job|lavor|offert|annunc|posizion|vacanc/i;
for (const host of ['www.manpower.it', 'www.synergie-italia.it', 'www.openjobmetis.it', 'www.umana.it', 'www.huntersgroup.com', 'www.randstad.it']) {
  const [, robots] = await get(`https://${host}/robots.txt`);
  const sms = (robots.match(/^sitemap:\s*(\S+)/gim) || []).map((l) => l.replace(/^sitemap:\s*/i, ''));
  console.log(`\n=== ${host} sitemaps: ${sms.join(' ')}`);
  let jobUrl = null;
  for (const sm of sms.slice(0, 3)) {
    const [s, x] = await get(sm);
    const entries = [...x.matchAll(/<(?:url|sitemap)>([\s\S]*?)<\/(?:url|sitemap)>/g)].map((m) => m[1]);
    const figli = entries.map((e) => (e.match(/<loc>([^<]+)/) || [])[1]).filter((l) => /\.xml/.test(l || ''));
    console.log(`  ${sm} -> ${s} voci=${entries.length} figli=${figli.slice(0, 8).join(' ')}`);
    const job = entries.find((e) => re.test(e) && !/\.xml/.test(e));
    if (job) { console.log(`  esempio voce: ${job.replace(/\s+/g, ' ').slice(0, 250)}`); jobUrl = (job.match(/<loc>([^<]+)/) || [])[1]; }
    for (const f of figli.filter((f) => re.test(f)).slice(0, 2)) {
      const [s2, y] = await get(f);
      const e2 = [...y.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
      console.log(`  figlio ${f} -> ${s2} voci=${e2.length} esempio: ${(e2[1] || '').replace(/\s+/g, ' ').slice(0, 200)}`);
      if (!jobUrl && e2[1]) jobUrl = (e2[1].match(/<loc>([^<]+)/) || [])[1];
    }
  }
  if (jobUrl) {
    const [s, h] = await get(jobUrl);
    const m = h.match(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi) || [];
    const jp = m.map((b) => b.replace(/<[^>]+>/g, '')).find((b) => /JobPosting/.test(b)) || '';
    const breve = jp.replace(/"description"\s*:\s*"(?:[^"\\]|\\.)*"/, '"description":"…"').replace(/\s+/g, ' ');
    console.log(`  annuncio ${jobUrl} -> ${s}\n  JSONLD: ${breve.slice(0, 1200)}`);
  }
}
