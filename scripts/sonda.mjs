// Copertura di Adzuna sulle grandi aziende (usa le ultime chiamate di prova)
const id = process.env.ADZUNA_APP_ID, key = process.env.ADZUNA_APP_KEY;
for (const nome of ['Leonardo', 'Eni', 'Intesa Sanpaolo', 'Enav', 'Poste Italiane']) {
  const q = new URLSearchParams({ app_id: id, app_key: key, results_per_page: '50', what_phrase: nome, 'content-type': 'application/json' });
  const r = await fetch(`https://api.adzuna.com/v1/api/jobs/it/search/1?${q}`);
  const t = await r.text();
  if (!r.ok) { console.log(`AZ ${nome}: HTTP ${r.status} ${t.slice(0, 120)}`); continue; }
  const d = JSON.parse(t);
  const ris = d.results || [];
  const suoi = ris.filter((j) => String(j.company?.display_name || '').toLowerCase().includes(nome.toLowerCase().split(' ')[0]));
  const conCifra = suoi.filter((j) => j.salary_min && String(j.salary_is_predicted) !== '1');
  const ralTesto = suoi.filter((j) => /\bral\b|retribuzione|€/i.test(j.description || ''));
  console.log(`AZ ${nome}: totale ricerca ${d.count}, nei primi 50 dell'azienda ${suoi.length}, con stipendio dichiarato ${conCifra.length}, con RAL/€ nel testo ${ralTesto.length}. Esempi: ${suoi.slice(0, 3).map((j) => `${j.title} @ ${j.company?.display_name} (${j.location?.display_name})`).join(' ; ')}`);
}
