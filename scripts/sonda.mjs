const UA = 'PagaInChiaro/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const prove = [
  ['intesa', 'https://group.intesasanpaolo.com/it/careers/posizioni-aperte/experienced'],
  ['thales', 'https://careers.thalesgroup.com/global/en/search-results?keywords=&location=Italy'],
  ['mbda', 'https://www.mbda-systems.com/careers'],
  ['ibm', 'https://www.ibm.com/careers/search?field_keyword_05[0]=Italy'],
  ['accenture', 'https://www.accenture.com/it-it/careers/jobsearch?jk=&sb=1&vw=0&is_rj=0&pg=1'],
  ['telespazio', 'https://www.telespazio.com/it/careers'],
  ['leonardo-sito', 'https://leonardocompany.wd3.myworkdayjobs.com/it-IT/LeonardoCareerSite'],
];
for (const [n, u] of prove) {
  try {
    const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'text/html' }, signal: AbortSignal.timeout(20000) });
    const t = await r.text();
    const ats = (t.match(/myworkdayjobs|successfactors|jobs2web|phenom|avature|taleo|oraclecloud|eightfold|smartrecruiters|greenhouse|lever\.co|workable|inrecruiting|intervieweb|teamtailor|cornerstone|icims/gi) || []).map((x) => x.toLowerCase());
    const links = [...new Set((t.match(/https?:\/\/[a-z0-9.-]*(?:myworkdayjobs|successfactors|jobs2web|avature|taleo|oraclecloud|eightfold|inrecruiting|intervieweb|icims|cornerstoneondemand)[^"'\s<>]*/gi) || []))].slice(0, 5);
    console.log(`SITO ${n} ${r.status} ${r.headers.get('server')} len=${t.length} ats=${[...new Set(ats)].join(',')} jsonld=${/JobPosting/.test(t)} ${links.join(' ')}`);
  } catch (e) { console.log(`SITO ${n} ERRORE ${e.message}`); }
}
