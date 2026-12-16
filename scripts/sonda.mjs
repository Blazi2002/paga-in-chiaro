// Sonda: come sono scritti luogo e stipendio nelle pagine di Openjobmetis e Hunters Group.
const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const pagine = [
  'https://www.openjobmetis.it/it/candidati/offerte-di-lavoro/manutentore-meccanico-134426',
  'https://huntersgroup.com/it/new-job-offer/backend-developer-c-python-node-js/',
  'https://huntersgroup.com/it/new-job-offer/ingegnere-idraulico/',
];
for (const u of pagine) {
  const html = await (await fetch(u, { headers: { 'User-Agent': UA } })).text();
  console.log('\n=====', u, html.length);
  for (const parola of ['ocalit', 'LOCALIT', 'Sede', 'sede', 'RAL', 'addressLocality', 'location', 'Location', 'luogo', 'Luogo']) {
    let i = -1, n = 0;
    while ((i = html.indexOf(parola, i + 1)) >= 0 && n < 3) {
      n++;
      console.log(`--- ${parola} @${i}:`, html.slice(Math.max(0, i - 200), i + 250).replace(/\s+/g, ' '));
    }
  }
}
