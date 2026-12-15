// Sonda: prova indirizzi pubblici di possibili fonti e stampa la forma delle risposte.
const UA = 'PagaInChiaro/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const prove = [
  ['workable-board', 'https://jobs.workable.com/api/v1/jobs?location=Italy'],
  ['workable-board-q', 'https://jobs.workable.com/api/v1/jobs?query=RAL&location=Italia'],
  ['workable-board-v2', 'https://jobs.workable.com/api/v2/jobs?location=Italy'],
  ['teamtailor-rss', 'https://unobravo.teamtailor.com/jobs.rss'],
  ['teamtailor-rss2', 'https://career.freeda.com/jobs.rss'],
  ['personio-xml', 'https://personio.jobs.personio.de/xml?language=it'],
  ['smartrecruiters-search', 'https://jobs.smartrecruiters.com/sr-jobs/search?keyword=&location=Italy&limit=5'],
  ['eures', 'https://europa.eu/eures/eures-apps/searchengine/page/jv-search/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ resultsPerPage: 5, page: 1, sortSearch: 'MOST_RECENT', keywords: [], publicationPeriod: null, occupationUris: [], skillUris: [], requiredExperienceCodes: [], positionScheduleCodes: [], sectorCodes: [], educationAndQualificationLevelCodes: [], positionOfferingCodes: [], locationCodes: ['it'], euresFlagCodes: [], otherBenefitsCodes: [], requiredLanguages: [], minNumberPost: null, sessionId: 'pic' }) }],
  ['arbeitnow', 'https://www.arbeitnow.com/api/job-board-api'],
  ['breezy', 'https://breezy.breezy.hr/json'],
  ['join', 'https://join.com/api/public/companies/join/jobs'],
];
for (const [nome, url, opt = {}] of prove) {
  try {
    const r = await fetch(url, { ...opt, headers: { 'User-Agent': UA, Accept: 'application/json, application/xml, text/xml, */*', ...(opt.headers || {}) }, signal: AbortSignal.timeout(20000) });
    const t = await r.text();
    console.log(`\n=== ${nome} ${r.status} ${r.headers.get('content-type')} len=${t.length}\n${t.slice(0, 1500).replace(/\s+/g, ' ')}`);
  } catch (e) {
    console.log(`\n=== ${nome} ERRORE ${e.message}`);
  }
}
