// Stampa luogo e fasce retributive ufficiali (pay transparency di Greenhouse) degli annunci in Italia.
import { richiesta } from '../rete.mjs';
import { inItalia } from '../../src/extract.js';
for (const slug of process.argv.slice(2)) {
  const d = await (await richiesta(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?pay_transparency=true`, { accetta: 'application/json' })).json();
  for (const j of d.jobs || []) {
    const luogo = [j.location?.name, ...(j.offices || []).map((o) => o.location || o.name)].filter(Boolean).join(' | ');
    if (!inItalia(luogo) || !(j.pay_input_ranges || []).length) continue;
    console.log(`PAY ${JSON.stringify({ slug, titolo: j.title, luogo: luogo.slice(0, 80), fasce: j.pay_input_ranges.map((p) => `${p.title || ''} ${p.min_cents / 100}-${p.max_cents / 100} ${p.currency_type} ${String(p.blurb || '').replace(/<[^>]+>/g, '').slice(0, 120)}`) })}`);
  }
}
