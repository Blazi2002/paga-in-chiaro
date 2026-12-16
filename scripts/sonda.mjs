const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const get = async (u) => { try { const r = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) }); return [r.status, await r.text()]; } catch (e) { return [0, e.message]; } };
for (const s of ['Saipem', 'SaipemSpA', 'saipem', 'Saipem1']) { const [st, t] = await get(`https://api.smartrecruiters.com/v1/companies/${s}/postings?limit=3&country=it`); console.log('SR', s, st, t.slice(0, 250).replace(/\s+/g, ' ')); }
for (const u of ['https://psa-recrute.talent-soft.com/sitemap.xml', 'https://psa-recrute.talent-soft.com/handlers/offerRss.ashx?LCID=1040', 'https://psa-recrute.talent-soft.com/robots.txt', 'https://psa-recrute.talent-soft.com/job/list-of-jobs.aspx?LCID=2057']) {
  const [s, t] = await get(u); console.log('TS', u, s, t.length, t.slice(0, 300).replace(/\s+/g, ' '), 'item', (t.match(/<item>/g) || []).length, 'loc', (t.match(/<loc>/g) || []).length, 'joblink', (t.match(/\/job\/job-[^"']+/g) || []).length);
}
for (const u of ['https://fscareers.gruppofs.it/jobs.php', 'https://fscareers.gruppofs.it/robots.txt', 'https://fscareers.gruppofs.it/sitemap.xml']) {
  const [s, t] = await get(u); console.log('FS', u, s, t.length, t.slice(0, 200).replace(/\s+/g, ' '), [...new Set((t.match(/(?:href|src)="[^"]*(?:job|annunc|ncore|api)[^"]*"/gi) || []))].slice(0, 12).join(' '));
}
for (const u of ['https://gps.ncorehr.com/', 'https://www.terna.it/it/carriere/posizioni-aperte', 'https://www.snam.it/it/persone/posizioni-aperte/']) {
  const [s, t] = await get(u); console.log('X', u, s, t.length, [...new Set((t.match(/https?:\/\/[^"'\s<>]*(?:job|career|recruit|candid|ncore|lavora|posizion)[^"'\s<>]*/gi) || []))].slice(0, 12).join(' '));
}
