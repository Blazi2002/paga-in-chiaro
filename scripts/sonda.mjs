// Sonda: struttura dei siti SuccessFactors (sitemap, pagina annuncio) e di Enel, IKEA, Conad, Eni.
const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const get = async (u) => { try { const r = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) }); return [r.status, await r.text()]; } catch (e) { return [0, e.message]; } };
for (const base of ['https://esselungajob.it', 'https://careers.ey.com', 'https://jobs.webuildgroup.com']) {
  const [s, xml] = await get(base + '/sitemap.xml');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  console.log('\n=====', base, s, 'loc', locs.length, locs.filter((l) => /\/job\//.test(l)).length, locs.slice(0, 4).join(' '));
  const job = locs.find((l) => /\/job\//.test(l));
  if (job) {
    const [s2, html] = await get(job);
    console.log('JOB', s2, job, 'len', html.length, 'jsonld', /application\/ld\+json/.test(html), 'JobPosting', /JobPosting/.test(html), 'itemprop', (html.match(/itemprop="[a-zA-Z]+"/g) || []).slice(0, 15).join(','));
    const i = html.indexOf('itemprop="description"');
    console.log('DESC', html.slice(i, i + 300).replace(/\s+/g, ' '));
    for (const k of ['jobLocation', 'addressLocality', 'data-careersite-propertyid="city"', 'jobdescription', 'datePosted']) { const j = html.indexOf(k); if (j > 0) console.log('K', k, html.slice(j - 80, j + 200).replace(/\s+/g, ' ')); }
  }
  const [s3, rss] = await get(base + '/services/rss/job/?locale=it_IT&keywords=&startrow=20');
  console.log('RSS startrow', s3, (rss.match(/<item>/g) || []).length);
}
for (const u of ['https://jobs.enel.com/it_IT/careers/SearchJobs', 'https://jobs.enel.com/sitemap.xml', 'https://jobs.enel.com/it_IT/careers/SearchJobs/feed/', 'https://jobs.enel.com/robots.txt', 'https://jobs.ikea.com/it/sitemap.xml', 'https://jobs.ikea.com/robots.txt', 'https://www.conad.it/lavora-con-noi', 'https://jobs.eni.com/it/sites/CX_1004/jobs', 'https://carriere.posteitaliane.it/it/sites/CX_3001/jobs']) {
  const [s, t] = await get(u);
  console.log('\n=====', u, s, t.length, t.slice(0, 300).replace(/\s+/g, ' '));
  const m = t.match(/[a-z0-9-]+\.fa\.[a-z0-9]+\.oraclecloud\.com/); if (m) console.log('ORACLE HOST', m[0]);
  const jd = [...t.matchAll(/JobDetail[^"'<\s]*/g)].slice(0, 3).map((x) => x[0]); if (jd.length) console.log('JD', jd.join(' '));
  const ir = [...t.matchAll(/https?:\/\/[a-z0-9.-]*(?:intervieweb|inrecruiting)[^"'<\s]*/g)].slice(0, 5).map((x) => x[0]); if (ir.length) console.log('IR', ir.join(' '));
  if (/robots/.test(u)) console.log(t.slice(0, 1500));
}
