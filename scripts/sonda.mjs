const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const get = async (u, o = {}) => { try { const r = await fetch(u, { headers: { 'User-Agent': UA, ...(o.headers || {}) }, method: o.method || 'GET', body: o.body, signal: AbortSignal.timeout(20000) }); return [r.status, await r.text()]; } catch (e) { return [0, e.message]; } };
const trova = (t, re, n = 8) => [...new Set([...t.matchAll(re)].map((m) => m[0]))].slice(0, n).join(' ');
for (const u of ['https://www.enav.it/lavora-con-noi', 'https://www.mediobanca.com/it/carriere/posizioni-aperte.html', 'https://www.mediobanca.com/it/carriere', 'https://www.exprivia.it/it/lavora-con-noi/', 'https://www.exprivia.it/careers/', 'https://www.conad.it/chi-siamo/lavora-con-noi', 'https://gruppo.bancobpm.it/careers/']) {
  const [s, t] = await get(u); console.log('IR', u, s, trova(t, /https?:\/\/[a-z0-9.-]*(?:intervieweb|inrecruiting)[^"'<\s)]*/g));
}
for (const [t, sl] of [['leonardocompany.wd3', 'LeonardoCareerSite'], ['accenture.wd103', 'AccentureCareers'], ['eng.wd3', 'ExternalCareers'], ['prysmiangroup.wd3', 'Careers']]) {
  const ten = t.split('.')[0];
  const [s, b] = await get(`https://${t}.myworkdayjobs.com/wday/cxs/${ten}/${sl}/jobs`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ limit: 1, offset: 0, searchText: '', appliedFacets: {} }) });
  console.log('WD', t, s, b.slice(0, 200).replace(/\s+/g, ' '));
  await new Promise((r) => setTimeout(r, 3000));
}
for (const c of ['career5.successfactors.eu/career?company=Pirelli', 'career55.sapsf.eu/career?company=autostrade', 'career5.successfactors.eu/career?company=lidlstiftuP2', 'career5.successfactors.eu/career?company=3397177P']) {
  const [s, t] = await get(`https://${c}&career_ns=job_listing_summary&navBarLevel=JOB_SEARCH&lang=it_IT`);
  console.log('SFC', c, s, t.length, 'jobReqId', (t.match(/career_job_req_id=\d+/g) || []).length, trova(t, /career_job_req_id=\d+/g, 3), (t.match(/jobTitle[^>]*>([^<]{3,80})</) || [])[1]);
}
const [fs, fh] = await get('https://www.fincantieri.com/it/persone/lavora-con-noi/posizioni-aperte');
console.log('FIN', fs, fh.length, 'link', (fh.match(/nPostingID=\d+/g) || []).length, trova(fh, /dettaglio-posizione\?[^"']+/g, 2));
const det = (fh.match(/dettaglio-posizione\?[^"']+/) || [])[0];
if (det) { const [ds, dh] = await get('https://www.fincantieri.com/it/persone/lavora-con-noi/posizioni-aperte/' + det.replace(/&amp;/g, '&')); console.log('FINDET', ds, dh.length, /JobPosting/.test(dh), (dh.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').match(/(RAL|Retribuzione|retribuzione|€)[^.]{0,120}/) || ['nessuna cifra'])[0]); }
const [is, ih] = await get('https://irenfutura.gruppoiren.it/irenlavoraconnoi/Default.aspx?tabid=188');
console.log('IREN', is, ih.length, (ih.match(/jobid=[A-Z0-9]+/g) || []).length, trova(ih, /jobid=[A-Z0-9]+/g, 3));
const [rs, rh] = await get('https://www.reply.com/it/about/careers/un/job-search');
console.log('REPLY', rs, rh.length, trova(rh, /https?:\/\/[^"'\s]*(?:api|json|search)[^"'\s]*/gi, 10));
const [cs, ch] = await get('https://www.capgemini.com/careers/join-capgemini/job-search/');
console.log('CAPG', cs, ch.length, trova(ch, /https?:\/\/[^"'\s]*(?:api|azurewebsites|job-search)[^"'\s]*/gi, 10));
const [gs, gh] = await get('https://www.generali.com/people-and-careers/work-with-us');
console.log('GEN', gs, gh.length, trova(gh, /https?:\/\/[^"'\s]*(?:job|career|recruit)[^"'\s]*/gi, 15));
const [ms, mh] = await get('https://www.gruppomps.it/lavora-con-noi/opportunita.html');
console.log('MPS', ms, mh.length, trova(mh, /https?:\/\/[^"'\s]*(?:job|career|recruit|intervieweb|candid)[^"'\s]*/gi, 15), (mh.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').match(/opportunit[^.]{0,300}/i) || [''])[0]);
