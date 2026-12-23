import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LETTORI, testoAllibo } from '../scripts/fonti.mjs';

test('Allibo: il testo si ferma prima degli altri annunci dell’azienda', () => {
  const h = '<title>Lavoro Torino</title><section><h1 class="x">Payroll Specialist</h1><hr/><div><p>Cerchiamo te.</p><ul><li>RAL (€34k - €40k)</li></ul></div><input type="hidden" value="Milano"/></section><section><div class="social-box solid"><label>Segnala ad un amico</label></div></section><p>Altre posizioni aperte: Addetto Genova RAL 20.000 €</p>';
  const t = testoAllibo(h); assert.match(t, /34k - €40k/); assert.doesNotMatch(t, /Genova|Milano|Segnala/); assert.equal(testoAllibo('<p>manutenzione</p>'), '');
});

test('Allibo: "in manutenzione" è un errore, non un elenco vuoto; candidature spontanee fuori', async () => {
  const vera = globalThis.fetch;
  const risposte = { robots: 'User-agent:*\nAllow: /' };
  globalThis.fetch = async (u) => { const s = String(u?.url || u); const corpo = /robots/.test(s) ? risposte.robots : /connector/.test(s) ? risposte.elenco : '<h1>x</h1><p>RAL 30.000 € - 35.000 €</p><div class="social-box">'; return new Response(corpo, { status: 200, headers: { 'content-type': /connector/.test(s) ? 'application/json' : 'text/html' } }); };
  try {
    const az = { nome: 'Prova', connettori: ['https://joblink.allibo.com/ats4/Widget/connector.aspx?DM=a'] };
    risposte.elenco = JSON.stringify({ ReturnCode: 1, ReturnMessage: 'Piattaforma in manutenzione' });
    await assert.rejects(() => LETTORI.allibo(az), /manutenzione/);
    const v = (ID, Title, p) => ({ Title, DetailLink: `https://joblink.allibo.com/ats4/job-offer.aspx?DM=1&ID=${ID}&LN=IT&FT=5&SG=2`, ListPlaces: [p] });
    risposte.elenco = JSON.stringify({ ReturnCode: 0, Content: { WidgetData: { AdsList: [v(1, 'HR &amp; Payroll', { CountryCode: 'IT', ProvinceCode: 'TO', PlaceName: 'Torino' }), v(2, 'Candidatura spontanea', {})] } } });
    const l = await LETTORI.allibo(az); assert.deepEqual(l.map((x) => [x.titolo, x.luogo, x.url]), [['HR & Payroll', 'Torino (TO), Italia', 'https://joblink.allibo.com/ats4/job-offer.aspx?DM=1&ID=1&LN=IT']]);
  } finally { globalThis.fetch = vera; }
});

test('Allibo: tante province non diventano la prima; la regione se è una sola', async () => {
  const { luogoAllibo } = await import('../scripts/fonti.mjs'); const p = (ProvinceCode, PlaceName = '') => ({ CountryCode: 'IT', ProvinceCode, PlaceName });
  assert.equal(luogoAllibo([p('GE'), p('MI'), p('PA')]), 'Italia'); assert.equal(luogoAllibo([p('CT'), p('PA')]), 'Sicilia, Italia'); assert.equal(luogoAllibo([p('MO', 'Maranello')]), 'Maranello (MO), Italia');
  assert.equal(luogoAllibo([p('TO', 'Torino'), p('RM', 'Roma')]), 'Torino, Roma'); assert.equal(luogoAllibo([{ CountryCode: 'BE', CountryName: 'Belgio', PlaceName: 'Sint-Truiden' }]), 'Sint-Truiden, Belgio');
});

test('più regioni senza comune: nessuna città scelta dal testo (Used Car Pricer di Barchetti diventava Trentino)', async () => {
  const { normalizza } = await import('../src/normalizza.js'); const g = { fonte: 'allibo', idEsterno: '1', titolo: 'Used Car Pricer', azienda: 'X', luogo: 'Italia', testo: 'RAL tra 29000€ e 33000€. Zona: Brescia / Verona / Trento', url: 'https://x.it/1' };
  const a = normalizza({ ...g, piuRegioni: true }).annuncio; assert.deepEqual([a.citta, a.regione, a.ral.da, a.ral.a], [null, null, 29000, 33000]);
});
