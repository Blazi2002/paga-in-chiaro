const UA = 'PagaInChiaro/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const get = async (u, opt = {}) => { try { const r = await fetch(u, { ...opt, headers: { 'User-Agent': UA, Accept: 'application/json, text/html, application/xml, */*', ...(opt.headers || {}) }, signal: AbortSignal.timeout(25000) }); return [r.status, await r.text(), r.url]; } catch (e) { return [0, e.message, u]; } };
const out = (n, s) => console.log(`\n=== ${n}\n${String(s).replace(/\s+/g, ' ').slice(0, 1400)}`);
// InRecruiting: pagina annuncio
const [, avio] = await get('https://zinrec.intervieweb.it/avio/it/career');
const linkAvio = [...new Set(avio.match(/https:\/\/zinrec\.intervieweb\.it\/avio\/jobs\/[^"'\s]+/g) || [])];
out('inrec-lista', `${linkAvio.length} link: ${linkAvio.slice(0, 3).join(' ')}`);
const [s1, j1] = await get(linkAvio[0]);
out('inrec-annuncio', `${s1} jsonld=${(j1.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/) || ['no'])[0].slice(0, 1200)}`);
// InRecruiting: altri possibili elenchi
for (const u of ['https://zinrec.intervieweb.it/avio/it/career?format=json', 'https://zinrec.intervieweb.it/avio/feed/', 'https://zinrec.intervieweb.it/avio/rss/it/']) { const [s, t] = await get(u); out('inrec ' + u, `${s} ${t.slice(0, 200)}`); }
// Oracle: annunci
const [s2, o] = await get('https://hdix.fa.em3.oraclecloud.com/hcmRestApi/resources/latest/recruitingCEJobRequisitions?onlyData=true&expand=requisitionList.secondaryLocations&finder=findReqs;siteNumber=CX_1,limit=3,offset=0');
const od = JSON.parse(o); const it = od.items[0];
out('oracle', `TotalJobsCount=${it.TotalJobsCount} req0=${JSON.stringify(it.requisitionList?.[0])}`);
const id = it.requisitionList?.[0]?.Id;
const [s3, od2] = await get(`https://hdix.fa.em3.oraclecloud.com/hcmRestApi/resources/latest/recruitingCEJobRequisitionDetails?expand=all&onlyData=true&finder=ById;Id=%22${id}%22,siteNumber=CX_1`);
out('oracle-dettaglio', `${s3} ${od2.slice(0, 1400)}`);
// SuccessFactors Career Site Builder: RSS
for (const u of ['https://jobs.ferrero.com/services/rss/job/?locale=it_IT&keywords=', 'https://jobs.ferrero.com/sitemap.xml', 'https://jobs.lidl/sitemap.xml']) { const [s, t] = await get(u); out('csb ' + u, `${s} ${t.slice(0, 600)}`); }
// Avature feed
const [s4, av] = await get('https://deloittecm.avature.net/en_US/careers/SearchJobs/feed/?listFilterMode=1&jobRecordsPerPage=3');
out('avature-feed', `${s4} ${av.slice(0, 1200)}`);
// Amazon: campi
const [, am] = await get('https://www.amazon.jobs/it/search.json?loc_query=Italia&country=ITA&result_limit=2');
const aj = JSON.parse(am).jobs[0];
out('amazon-job', JSON.stringify(Object.fromEntries(Object.entries(aj).map(([k, v]) => [k, typeof v === 'string' ? v.slice(0, 80) : v]))));
