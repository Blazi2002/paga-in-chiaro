// Agenzie che assumono per sé, stesso annuncio in più città, pagine "avanti" di InRecruiting, scheda dello stage (Christian, 23/12, 10:32)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agenziaPerSe, improntaTesto, unisciCitta } from '../src/per-se.js';
import { normalizza } from '../src/normalizza.js';
import { codifica, decodifica } from '../src/formato.js';
import { applicaTetto } from '../scripts/tetto.mjs';
process.env.RETE_INTERVALLO_MS = '0'; process.env.ROBOTS_RIPROVA_MS = '0';

test('il datore è l’agenzia solo se il testo lo dice chiaramente', () => {
  for (const [t, titolo, ag] of [
    ['Synergie Italia Spa, filiale di Perugia, ricerca per il proprio staff interno: un/una HR RECRUITER in STAGE.', 'STAGE HR RECRUITER', 'Synergie'],
    ['Synergie Italia S.p.a., Agenzia per il lavoro, filiale di Rho, ricerca per l’organico interno: HR consultant', 'HR CONSULTANT', 'Synergie'],
    ['Synergie, specializzata nella ricerca di personale su richiesta delle aziende locali, sta cercando per potenziamento dello staff interno della filiale di Latina un/una HR RECRUITER', 'HR RECRUITER', 'Synergie'],
    ['Sei pronto ad entrare a far parte della nostra squadra? #BeSynergiePeople Il talento ha un volto nuovo', 'SENIOR PAYROLL SPECIALIST', 'Synergie'],
    ['Manpower cerca Recruiter appartenente alle categorie protette per la nostra filiale di Mestre.', 'Recruiter', 'Manpower'],
    ['Randstad Italia Spa ricerca per ampliamento organico interno una figura da inserire tramite stage', 'Stage HR', 'Randstad'],
  ]) assert.ok(agenziaPerSe(t, titolo, ag), t);
});

test('se parla il cliente, o c’è un dubbio, resta un annuncio d’agenzia', () => {
  for (const [t, titolo, ag] of [
    ['Synergie ricerca per azienda cliente un agronomo che coordini le attività del personale interno e dei fornitori', 'AGRONOMO', 'Synergie'],
    ['Synergie Italia. Posizione: Per il potenziamento dell’organico interno di un’azienda meccanica ricerchiamo un manutentore', 'MANUTENTORE', 'Synergie'],
    ['Randstad. Stiamo cercando un Operatore Piegatura per la nostra sede di San Daniele del Friuli.', 'Operaio piegatura lamiera', 'Randstad'],
    ['Hunters Group, per conto del nostro prestigioso cliente, ricerca un commercialista per la propria sede di Verona.', 'Commercialista', 'Hunters Group'],
    ['Azienda manifatturiera, per il rafforzamento del proprio organico interno, ricerca un manutentore elettrico', 'MANUTENTORE ELETTRICO', 'Manpower'],
    ['Randstad. Collaborazione costante con lo staff interno per garantire il decoro degli ambienti', 'Addetto pulizie', 'Randstad'],
  ]) assert.equal(agenziaPerSe(t, titolo, ag), false, t);
});

const syn = (id, titolo, luogo, testo, altro = {}) => normalizza({ fonte: 'agenzia', idEsterno: id, titolo, azienda: 'Synergie', luogo, testo, url: `https://s.it/${id}`, pubblicato: '2026-12-20', ...altro }).annuncio;
test('chi assume per sé è fuori dal tetto e non dice "tramite agenzia"', () => {
  const p = syn('1', 'HR RECRUITER', 'Torino, Italy', 'Sei pronto ad entrare a far parte della nostra squadra? #BeSynergiePeople Contratto a tempo indeterminato. RAL 26.000 - 27.000 €');
  assert.deepEqual([p.azienda, p.tramite, p.internoAgenzia], ['Synergie', null, true]);
  const c = syn('2', 'Magazziniere', 'Torino, Italy', 'Synergie ricerca per azienda cliente un magazziniere. RAL 24.000 €'); assert.equal(c.tramite, 'Synergie');
  const l = [p, c, ...Array.from({ length: 5 }, (_, i) => ({ id: `x${i}`, azienda: 'X', area: c.area, ral: {} }))]; applicaTetto(l, 0.05, 'settore'); assert.ok(l.includes(p)); assert.equal(l.includes(c), false);
});

test('lo stesso annuncio in più città è una scheda sola, con le città; testi diversi restano separati', () => {
  const testo = (c) => `Synergie ricerca per azienda cliente un addetto vendita per il negozio di ${c}. Turni nel weekend. RAL 22.000 - 24.000 €`;
  const l = ['Torino', 'Rimini', 'Udine'].map((c, i) => syn(`c${i}`, `ADDETTO VENDITA - ${c.toUpperCase()}`, `${c}, Italy`, testo(c)));
  const diverso = syn('d', 'ADDETTO VENDITA - PARMA', 'Parma, Italy', `${testo('Parma')} Serve il patentino.`); const tutti = [...l, diverso];
  const imp = new Map([...['Torino', 'Rimini', 'Udine'].map((c, i) => [l[i].id, improntaTesto(testo(c), [c])]), [diverso.id, improntaTesto(`${testo('Parma')} Serve il patentino.`, ['Parma'])]]);
  const via = unisciCitta(tutti, imp); assert.equal(via.length, 2);
  const resta = tutti.find((a) => a.id === via[0].resta); assert.deepEqual(resta.sedi.map((s) => s.comune).sort(), ['Rimini', 'Torino', 'Udine']); assert.equal(diverso.sedi, undefined);
  // il file del sito le conserva, con l'indirizzo di ogni città
  const [r] = decodifica(JSON.parse(JSON.stringify(codifica([resta])))).annunci; assert.equal(r.sedi.length, 3); assert.ok(r.sedi.every((s) => /^https:\/\/s\.it\/c\d$/.test(s.url)));
});

test('InRecruiting: si leggono tutte le pagine; se ne manca una la lettura fallisce invece di sembrare completa', async () => {
  const { inrecruiting, richiestaAvanti } = await import('../scripts/fonti.mjs'); const vero = globalThis.fetch; const post = [];
  const l = (n) => `<a href="https://prova.intervieweb.it/jobs/ruolo-${n}/it/">x</a>`;
  const prima = `${l(1)}${l(2)}<input type="hidden" id="url-for-announces" value="https://prova.intervieweb.it/app.php?a=1&amp;CSRFToken=t"> Pagina 1 di 3 <i onclick="researchAnnounces(2, 'name')"></i> data: { 'act1': 'vacancyListCareer', 'section': 'S1' }`;
  let rotta = false;
  globalThis.fetch = async (u, o) => {
    if (/robots\.txt/.test(u)) return new Response('', { status: 404 });
    if (o?.method === 'POST') { const p = new URLSearchParams(o.body); post.push(p.get('page')); assert.equal(p.get('section'), 'S1'); assert.match(o.headers['User-Agent'], /PagaInChiaroBot/); return new Response(JSON.stringify(rotta && p.get('page') === '3' ? { success: false } : { success: true, data: l(Number(p.get('page')) * 10).replace(/\//g, '\\/') })); }
    return new Response(prima);
  };
  try {
    const az = { nome: 'Prova', elenco: 'https://prova.intervieweb.it/it/career' };
    assert.equal((await inrecruiting(az, { maxDettagli: 0 })).length, 4); assert.deepEqual(post, ['2', '3']);
    rotta = true; await assert.rejects(inrecruiting(az, { maxDettagli: 0 }), /pagina 3 di 3 non è arrivata/);
    assert.equal(richiestaAvanti('una pagina sola'), null);
  } finally { globalThis.fetch = vero; }
});

test('scheda dello stage: il rimborso è scritto una volta', async () => {
  const { readFileSync } = await import('node:fs'); const s = readFileSync('src/cerca.js', 'utf8');
  assert.doesNotMatch(s, /Stage\$\{|– rimborso \$\{/); assert.match(s, /rimborso al mese \(stage\)/);
});
