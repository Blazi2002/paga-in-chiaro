// Jooble: quale indirizzo dà annunci italiani? (poche chiamate: limite 100 al giorno)
const k = process.env.JOOBLE_API_KEY;
for (const [host, body] of [['it.jooble.org', { keywords: '', location: 'Milano' }], ['jooble.org', { keywords: '', location: 'Milano, Italia' }], ['it.jooble.org', { keywords: 'Leonardo', location: 'Roma' }]]) {
  try {
    const r = await fetch(`https://${host}/api/${k}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const t = await r.text();
    let d; try { d = JSON.parse(t); } catch { console.log(`JB ${host} ${r.status} ${t.slice(0, 150)}`); continue; }
    const j = d.jobs || [];
    console.log(`JB ${host} ${JSON.stringify(body)} -> ${r.status} totale=${d.totalCount} pagina=${j.length} conSalary=${j.filter((x) => x.salary).length}`);
    for (const x of j.slice(0, 4)) console.log(`   ${x.title} | ${x.company} | ${x.location} | salary="${x.salary}" | ${x.source}`);
  } catch (e) { console.log(`JB ${host} ERRORE ${e.message}`); }
}
