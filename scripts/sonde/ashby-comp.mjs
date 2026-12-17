// Stampa luogo e retribuzione ufficiale (campo compensation dell'API Ashby) degli annunci in Italia.
import { richiesta } from '../rete.mjs';
const getJson = async (u) => (await richiesta(u, { accetta: 'application/json' })).json();
import { inItalia } from '../../src/extract.js';
for (const slug of process.argv.slice(2)) {
  const d = await getJson(`https://api.ashbyhq.com/posting-api/job-board/${slug}?includeCompensation=true`);
  for (const j of d.jobs || []) {
    const luogo = [j.location, ...(j.secondaryLocations || []).map((l) => l.location), j.address?.postalAddress?.addressCountry].filter(Boolean).join(' | ');
    if (!inItalia(luogo) && !/ital|milan|rome/i.test(j.title)) continue;
    console.log(`COMP ${JSON.stringify({ slug, titolo: j.title, luogo, comp: j.compensation?.compensationTierSummary, sal: (j.compensation?.summaryComponents || []).filter((x) => x.compensationType === 'Salary') })}`);
  }
}
