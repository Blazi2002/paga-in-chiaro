// Prova del sito online come lo usa una persona, su telefono e su computer (Christian, 22/12/2026, 21:58). Sola lettura.
//   npm i --no-save playwright-core && node scripts/prova-online.mjs [indirizzo]
// Le pagine delle aziende non si caricano: "Candidati" si prova guardando quale indirizzo si apre, senza caricare la pagina dell'azienda.
import { readFileSync, existsSync } from 'node:fs';
import { chromium } from 'playwright-core';

const BASE = (process.argv[2] || JSON.parse(readFileSync('sources/sito.json', 'utf8')).dominio).replace(/\/$/, '');
const CV = 'Data Analyst\nEsperienza professionale\nData Analyst presso Azienda Alfa, Milano, 2019 - 2025. Analisi dati con SQL, Python, Excel, Power BI, Tableau, reporting e dashboard per il controllo di gestione.\nIstruzione: Laurea in Statistica, Milano 2018. Lingue: inglese C1.';
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
let male = 0; let dove = '';
const dico = (cosa, bene, nota = '') => { if (!bene) male++; console.log(`STATO ${bene ? 'ok' : 'NO'} | ${dove} | ${cosa}${nota === '' ? '' : ` | ${nota}`}`); };
const b = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
for (const tel of [true, false]) {
  dove = tel ? 'telefono' : 'computer';
  const c = await b.newContext({ ...(tel ? { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 900 } }), locale: 'it-IT' });
  const errori = []; const fuori = [];
  await c.route((u) => u.origin !== new URL(BASE).origin && u.protocol.startsWith('http'), (r) => { fuori.push(r.request().url()); r.fulfill({ status: 200, body: 'fermato' }); });
  const pg = await c.newPage(); pg.on('pageerror', (e) => errori.push(e.message));
  const apri = async (via) => { await pg.goto(BASE + via); await pg.waitForSelector('.job, .vuoto', { timeout: 20000 }); await pg.waitForTimeout(300); };
  const t = (s) => pg.innerText(s); const n = async () => Number(((await t('#conteggio')).match(/[\d.]+/) || ['0'])[0].replace(/\./g, ''));
  const cerca = async (q, d = '') => { await pg.fill('#q', q); await pg.fill('#f-dove', d); await pg.press('#q', 'Enter'); await pg.waitForTimeout(900); };
  const prova = async (cosa, f) => { try { await f(); } catch (e) { dico(cosa, false, e.message.split('\n')[0]); } };

  await prova('apertura', async () => { await apri('/'); const y = await pg.evaluate(() => Math.round(document.querySelector('.job').getBoundingClientRect().top)); dico('apertura: primo annuncio', y < (tel ? 700 : 900), `a ${y} pixel; ${await t('#contatore')}`); const fine = await pg.evaluate(() => Math.round(document.querySelector('.job .ev').getBoundingClientRect().bottom)); dico('il primo stipendio si vede senza scorrere', fine <= (tel ? 640 : 900), `finisce a ${fine} pixel; su un iPhone se ne vedono 664`); dico('titolo evidenziato', (await t('h1 .ev')) === 'stipendio scritto'); dico('niente scorrimento di lato', await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); });
  await prova('ricerca', async () => {
    for (const [q, giusto] of [['devops', /devops/i], ['data scientist milano', /data scientist/i], ['machine learning', /machine learning/i], ['sistemista linux', /sistemist/i], ['consulente sap', /sap/i]]) { await cerca(q); const primo = (await pg.$('.job h3')) ? await t('.job h3') : ''; dico(`"${q}": il primo è quello giusto`, giusto.test(primo) && (await pg.inputValue('#f-ordine')) === 'adatti', primo); }
    await cerca('devops 50k'); dico('50k scritto nella ricerca', /50\.000/.test(await t('#capito')), `${await n()} annunci`);
    await cerca('sviluppatore'); const a = await n(); await cerca('programmatore'); dico('sinonimi: sviluppatore = programmatore', a > 5 && a === await n(), `${a} annunci`);
    dico('dopo la ricerca si vedono i risultati', !tel || await pg.evaluate(() => Math.abs(document.querySelector('.res-head').getBoundingClientRect().top) < 60));
    await cerca('svilupatore milano'); dico('errore di battitura e città nella ricerca', /sviluppatore.*Milano/s.test(await t('#capito')) && await n() > 0, `${await n()} annunci`);
    await cerca('contabile', 'Milano'); dico('campo Dove', (await pg.$$eval('.job .meta', (l) => l.every((x) => /Milano/.test(x.textContent)))) && await n() > 0, `${await n()} annunci`);
    await pg.selectOption('#f-min', '40'); await pg.waitForTimeout(300); const m = await n(); await pg.selectOption('#f-min', '0'); await pg.waitForTimeout(300); dico('RAL minima', m < await n(), `da 40.000 €: ${m}, senza: ${await n()}`);
    await cerca('ingegnere'); const visti = () => pg.$$eval('.job', (l) => l.length); const tutti = await n(); for (let i = 0; i < 40 && await visti() < 60; i++) { await pg.evaluate(() => window.scrollBy(0, 900)); await pg.waitForTimeout(80); }
    const ids = await pg.$$eval('.job', (l) => l.map((x) => x.dataset.id)); dico('gli altri annunci arrivano scorrendo', ids.length >= Math.min(60, tutti) && new Set(ids).size === ids.length, `${ids.length} di ${tutti}`);
    for (let i = 0; i < 40; i++) { await pg.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await pg.waitForTimeout(60); } dico('il piede della pagina si raggiunge', await pg.evaluate(() => document.querySelector('footer').getBoundingClientRect().top < innerHeight), `${await visti()} schede`);
    if (tutti > await visti()) { const p = await visti(); await pg.click('#mostra-altri'); await pg.waitForTimeout(300); dico('pulsante Mostra altri', await visti() > p); }
    const cdp = await c.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); const ms = []; for (const q of ['sviluppatore', 'contabile milano', 'svilupatore java', 'commessa', 'risorse umane']) { ms.push(await pg.evaluate(async (x) => { document.getElementById('q').value = x; const t0 = performance.now(); document.getElementById('form-cerca').requestSubmit(); await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); return Math.round(performance.now() - t0); }, q)); await pg.waitForTimeout(700); } await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    dico('velocità della ricerca con il processore rallentato 4 volte', Math.max(...ms) <= 200, `${ms.join(', ')} millesimi`);
    await cerca('constructor'); dico('parole strane non bloccano la ricerca', (await t('#conteggio')) !== 'Caricamento' && !errori.length);
    await cerca('qwzkjx'); dico('nessun risultato: messaggio', /nessun annuncio/i.test(await t('#risultati')));
  });
  await prova('filtri', async () => {
    await cerca('commessa'); const prima = await n(); await pg.click('#apri-filtri'); await pg.click('#f-protette [data-p=escludi]'); await pg.click('#f-vecchi'); await pg.waitForTimeout(300);
    { if (tel) await pg.click('#mostra-annunci'); await pg.waitForTimeout(700); dico('pulsante Filtri col numero', (await t('#apri-filtri')) === 'Filtri (2)' && (!tel || !(await pg.isVisible('#fil-tit'))), await t('#apri-filtri')); }
    dico('filtri: categorie protette e 3 mesi', await n() < prima && await n() > 0, `da ${prima} a ${await n()}`);
    if (tel) { await pg.click('#apri-filtri'); await pg.goBack(); await pg.waitForTimeout(300); dico('il tasto indietro chiude i filtri', !(await pg.isVisible('#fil-tit')) && pg.url().startsWith(BASE)); await pg.click('#apri-filtri'); }
    await pg.click('#azzera'); if (tel) await pg.click('#chiudi-filtri'); await pg.waitForTimeout(300); dico('azzera tutto', (await pg.inputValue('#q')) === '' && (await t('#apri-filtri').catch(() => 'Filtri')).trim().replace(/^$/, 'Filtri') === 'Filtri');
  });
  await prova('Candidati', async () => {
    await cerca('infermiere'); const link = await pg.$$eval('.job a.btn.primary', (l) => l.map((x) => [x.href, x.target, x.rel])); dico('Candidati: ogni scheda ha il link all’annuncio', link.length > 0 && link.every(([h, tg, r]) => /^https?:\/\/[^/]+\/.+/.test(h) && !h.startsWith(BASE) && tg === '_blank' && /noopener/.test(r)), `${link.length} schede`);
    const [nuova] = await Promise.all([c.waitForEvent('page'), pg.click('.job a.btn.primary')]); await nuova.waitForLoadState(); dico('Candidati: apre l’annuncio originale in un’altra scheda', nuova.url() === link[0][0], new URL(nuova.url()).hostname); await nuova.close(); fuori.length = 0;
    await pg.click('.job button.toggle'); await pg.waitForTimeout(900); dico('Dettagli', await pg.isVisible('.job .det') && !/Carico i dettagli/.test(await t('.job .det')));
  });
  await prova('stage', async () => { await cerca('stage marketing'); dico('stage dalla ricerca', await n() > 0 && (await pg.$$eval('.job', (l) => l.every((x) => /\(stage\)|Stage/.test(x.querySelector('.ral-sub')?.textContent + (x.querySelector('.segnali')?.textContent || ''))))), `${await n()} annunci`); await apri('/?tipo=stage'); dico('stage dai filtri: niente RAL mediana', await n() > 0 && !/RAL mediana/.test(await t('#risultati')), `${await n()} stage`); });
  await prova('CV', async () => {
    await pg.evaluate(() => localStorage.clear()); await apri('/'); await pg.click('#cv-vuoto summary'); await pg.click('#cv-incolla-apri'); await pg.fill('#cv-testo', CV); const chieste = []; const spia = (r) => chieste.push(`${r.method()} ${new URL(r.url()).pathname}`); pg.on('request', spia);
    await pg.click('#cv-analizza'); await pg.waitForTimeout(1200); pg.off('request', spia); dico('match col CV', /^\d+%/.test((await t('.job .match')).trim()) && /Match attivo/.test(await t('#cv-profilo summary')), `${await n()} annunci, il primo ${(await t('.job .match b')).trim()}`);
    dico('il CV non parte dal dispositivo', chieste.every((x) => x.startsWith('GET ')), chieste.join(', ') || 'nessuna richiesta');
    await pg.click('#cv-profilo summary'); await pg.click('#cv-dimentica'); await pg.waitForTimeout(400); dico('dimentica il CV', await pg.isVisible('#cv-vuoto') && !(await pg.$('.match')));
  });
  await prova('Controlla un annuncio', async () => {
    await pg.locator('a[href="#controlla"]:visible').first().click(); await pg.fill('#vista-controlla textarea', 'Contabile, Milano. CCNL Commercio, 3° livello, tempo indeterminato. RAL 28.000 - 32.000 € lordi annui, buoni pasto.'); await pg.locator('#vista-controlla button[type=submit], #vista-controlla .actions .primary').first().click(); await pg.waitForTimeout(500);
    dico('Controlla un annuncio', (await t('#esito')).length > 40 && /28\.000/.test(await t('#esito')), (await t('#esito h2')).replace(/\s+/g, ' ')); await pg.click('.brand'); await pg.waitForTimeout(200); dico('ritorno a Cerca lavoro', await pg.isVisible('#q'));
  });
  await prova('Quanto paga', async () => {
    await apri('/'); if (!(await pg.$('nav a[href="/quanto-paga/"]'))) return; // sezione spenta (npm run sezione)
    await pg.click('nav a[href="/quanto-paga/"]'); await pg.waitForSelector('#qp-esito .frase'); await pg.waitForFunction(() => document.querySelectorAll('#qp-mestieri option').length > 0); /* la prima risposta è già nell'HTML: si aspetta che il modulo sia partito (25/12) */ dico('Quanto paga: si apre dal menu', await pg.isVisible('#qp-lavoro') && !(await pg.isVisible('#q')));
    const num = (x) => Number(x.replace(/[^\d]/g, '')); const mostrati = await pg.$$eval('#qp-mestieri option', (l) => l.map((x) => x.value)); let bene = 0; const sbagliati = [];
    for (const m of mostrati) { // rifà i conti da capo con gli annunci elencati nella pagina e li confronta con le cifre scritte
      await pg.fill('#qp-lavoro', m); await pg.fill('#qp-dove', ''); await pg.click('#form-paga button'); await pg.waitForTimeout(40);
      const v = await pg.evaluate(() => ({ frase: document.querySelector('#qp-esito .frase')?.textContent || '', q: [...document.querySelectorAll('#qp-esito .quattro dd')].map((x) => x.textContent), l: [...document.querySelectorAll('#qp-esito .qp-ann li')].map((x) => ({ c: x.querySelector('b').textContent, a: x.querySelector('span').textContent.split(',')[0] })), p: document.querySelectorAll('#qp-esito circle').length, largo: document.documentElement.scrollWidth <= innerWidth }));
      const c = v.l.map((x) => x.c.split('–').map(num)); const mezzi = c.map((x) => (x[0] + (x[1] ?? x[0])) / 2).sort((x, y) => x - y); const k = mezzi.length; const med = k % 2 ? mezzi[(k - 1) / 2] : (mezzi[k / 2 - 1] + mezzi[k / 2]) / 2; const [mi, ti, me, ma] = v.q.map(num);
      const ok = k >= 5 && new Set(v.l.map((x) => x.a.toLowerCase())).size >= 3 && v.p === k && v.largo && v.frase.startsWith(m) && Math.abs(ti - med) <= 1 && Math.abs(me - mezzi.reduce((x, y) => x + y, 0) / k) <= 1 && Math.abs(mi - Math.min(...c.flat())) <= 1 && Math.abs(ma - Math.max(...c.flat())) <= 1; if (ok) bene++; else sbagliati.push(`${m} (${k} annunci, ${v.q.join(' ')})`);
    }
    dico('Quanto paga: cifre rifatte dagli annunci elencati', bene === mostrati.length && bene >= 20, `${bene} mestieri su ${mostrati.length} ${sbagliati.join(' / ')}`);
    dico('Quanto paga: stipendi pagati a parte, con fonte e link', await pg.$$eval('.pagati li', (l) => l.length >= 6 && l.every((x) => /20\d\d/.test(x.textContent) && /^https:\/\/www\.(istat|inps)\.it\//.test(x.querySelector('a').href))));
    await pg.fill('#qp-lavoro', 'magazziniere'); await pg.fill('#qp-dove', 'Bergamo'); await pg.click('#form-paga button'); await pg.waitForTimeout(100); dico('Quanto paga: pochi annunci, si allarga e lo scrive', /Dati insufficienti a Bergamo/.test(await t('#qp-esito')) || /a Bergamo:/.test(await t('.frase')), (await t('.frase')).trim());
    await pg.fill('#qp-lavoro', 'astronauta'); await pg.fill('#qp-dove', ''); await pg.click('#form-paga button'); await pg.waitForTimeout(100); dico('Quanto paga: mestiere sconosciuto', /Non abbiamo ancora i dati/.test(await t('#qp-esito')) && !(await pg.$('#qp-esito .ev')));
    await pg.goto(`${BASE}/?mestiere=contabile&luogo=Milano#quanto-paga`); await pg.waitForSelector('#qp-esito .frase'); dico('Quanto paga: link diretto', /Contabile/.test(await t('.frase')), (await t('.frase')).trim()); await pg.goto('about:blank');
  });
  await prova('Stipendio netto', async () => {
    await apri('/'); if (!(await pg.$('nav a[href="/stipendio-netto/"]'))) return; const chieste = []; const spia = (r) => chieste.push(`${r.method()} ${new URL(r.url()).pathname}${new URL(r.url()).search}`); pg.on('request', spia);
    await pg.goto(`${BASE}/?ral=30000#stipendio-netto`); await pg.waitForURL(/\/stipendio-netto\/\?ral=30000$/); await pg.waitForFunction(() => /30\.000/.test(document.querySelector('#sn-esito .frase')?.textContent || ''), null, { timeout: 8000 }).catch(() => {}); dico('Stipendio netto: il vecchio link porta alla pagina nuova con la cifra', /30\.000 €/.test(await t('#sn-esito .frase'))); await pg.goto(BASE + '/', { waitUntil: 'networkidle' }); await pg.click('nav a[href="/stipendio-netto/"]'); await pg.waitForSelector('#sn-esito .frase'); await pg.waitForLoadState('networkidle'); chieste.length = 0; const frase = async () => (await t('#sn-esito .frase')).replace(/\s+/g, ' ').trim();
    dico('Stipendio netto: 45.000 € a Milano = 2.305 €', /2\.305 €/.test(await frase()), await frase()); dico('Stipendio netto: anno e ipotesi accanto al risultato', /Regole 2026/.test(await t('.spiega')) && /13 mensilità.*Milano.*più di 15 dipendenti.*nessun familiare a carico/s.test(await t('.ipotesi')));
    dico('Stipendio netto: si calcola subito, niente scorrimento di lato', await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const num = (x) => Number(x.replace(/[^\d,−-]/g, '').replace('−', '-').replace(',', '.')); const righe = await pg.$$eval('.busta tbody tr:not(.nota) td:nth-child(2)', (l) => l.map((x) => x.textContent)); const somma = righe.reduce((a, x) => a + num(x), 0); const tot = num(await t('.busta tfoot td')); dico('Stipendio netto: le voci sommate fanno il netto', Math.abs(somma - tot) < 0.02, `${somma.toFixed(2)} e ${tot}`);
    await pg.click('#sn-più summary'); await pg.selectOption('#sn-dipendenti', 'fino15'); await pg.waitForTimeout(80); dico('Stipendio netto: sotto 15 dipendenti = 2.310 €', /2\.310 €/.test(await frase()), await frase()); await pg.selectOption('#sn-dipendenti', 'oltre15');
    const casi = [['Roma', '32k', '14', /1\.7\d\d €/], ['Bolzano', '60.000', '14', /€/], ['trento', '28000', '13', /€/], ["l'aquila", '45000', '13', /€/], ['Aosta', '24.000', '12', /€/]]; let bene = 0; for (const [c, r, m, re] of casi) { await pg.fill('#sn-cifra', r); await pg.selectOption('#sn-mensilita', m); await pg.fill('#sn-comune', c); await pg.press('#sn-comune', 'Enter'); await pg.waitForTimeout(80); if (re.test(await frase())) bene++; } dico('Stipendio netto: altri comuni', bene === casi.length, await frase());
    await pg.fill('#sn-comune', 'Acquedolci'); await pg.press('#sn-comune', 'Enter'); await pg.waitForTimeout(80); const chiede = /va scritta a mano/.test(await t('#sn-esito')); await pg.fill('#sn-aliquota', '0,6'); await pg.press('#sn-aliquota', 'Enter'); await pg.waitForTimeout(80); dico('Stipendio netto: comune non verificato, l’aliquota la scrive l’utente', chiede && /Aliquota scritta da te: 0,6%/.test(await t('.busta')));
    await pg.fill('#sn-aliquota', ''); await pg.fill('#sn-cifra', '45000'); await pg.selectOption('#sn-mensilita', '13'); await pg.fill('#sn-comune', 'Milano'); await pg.press('#sn-comune', 'Enter'); await pg.click('[data-verso=lordo]'); await pg.fill('#sn-cifra', '2.300'); await pg.press('#sn-cifra', 'Enter'); await pg.waitForTimeout(80); dico('Stipendio netto: da netto a RAL', /servono 44\.8\d\d €|servono 44\.9\d\d €/.test(await frase()), await frase()); await pg.click('[data-verso=netto]');
    await pg.fill('#sn-cifra', '45.000'); await pg.press('#sn-cifra', 'Enter'); await pg.waitForTimeout(80); dico('Stipendio netto: confronto tra due offerte', /Milano[\s\S]*Bari/.test(await t('#sn-due')) && /netti in più/.test(await t('#sn-due')), (await t('#sn-due .frase')).trim());
    await pg.fill('#sn-cifra', 'tanti'); await pg.press('#sn-cifra', 'Enter'); await pg.waitForTimeout(80); dico('Stipendio netto: cifra non valida', /Scrivi la RAL/.test(await t('#sn-esito')));
    pg.off('request', spia); dico('Stipendio netto: niente inviato né salvato', chieste.every((x) => /^GET \/(|stipendio-netto\/|data\/netto\/comuni\.json|src\/[\w-]+\.js|assets\/[\w./-]+)$/.test(x)) && !(await pg.evaluate(() => location.search + JSON.stringify(localStorage))).match(/45|Milano/), chieste.join(', ')); await pg.goto('about:blank');
  });
  await prova('pagine', async () => { for (const p of ['/privacy.html', '/note-legali.html']) { const r = await pg.goto(BASE + p); dico(`pagina ${p}`, r.status() === 200 && (await t('body')).length > 800 && await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), await pg.title()); } });
  for (const x of ['reddit', 'linkedin', 'whatsapp']) await prova(`/da/${x}`, async () => { const r = await pg.goto(`${BASE}/da/${x}`); await pg.waitForSelector('.job', { timeout: 20000 }); dico(`/da/${x}`, r.status() === 200 && new URL(pg.url()).pathname === '/', `porta a ${pg.url()}`); });
  await prova('evidenziatore', async () => { await apri('/'); dico('cifra evidenziata in ogni scheda', await pg.$$eval('.job', (l) => l.length > 0 && l.every((x) => x.querySelector('.ral .ev')?.textContent.trim())) && await pg.evaluate(() => [...document.fonts].some((f) => /Stix/.test(f.family) && f.status === 'loaded'))); });
  dico('nessuna richiesta fuori dal sito', !fuori.length, fuori.slice(0, 3).join(', ')); dico('nessun errore nella pagina', !errori.length, errori.slice(0, 3).join(' / '));
  await c.close();
}
await b.close();
console.log(male ? `STATO NO | in tutto ${male} prove non riuscite` : 'STATO ok | tutte le prove riuscite');
process.exit(male ? 1 : 0);
