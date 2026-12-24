import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizzaTitolo, pulisciDescrizione, dalLavoro, lettoMale, classificaGruppo, settoreMisto, richiesta } from '../src/settori-ai.js';

test('titolo normalizzato: generi, parentesi e luoghi tra parentesi non contano', () => {
  assert.equal(normalizzaTitolo('Software Engineer (m/f/d)'), 'software engineer');
  assert.equal(normalizzaTitolo('Software Engineer m/w/d'), 'software engineer');
  assert.equal(normalizzaTitolo('Addetto Vendite (m/f/x) - Milano (MI)'), 'addetto vendite milano');
});

test('nessun dato personale verso il modello: email, telefoni, link, referenti', () => {
  const t = pulisciDescrizione('Cerchiamo un magazziniere. Referente: Mario Rossi. Scrivi a mario.rossi@azienda.it o chiama +39 333 1234567. Info su https://azienda.it/lavora. Turni dal lunedì al venerdì.');
  assert.doesNotMatch(t, /Mario|Rossi|@|333|https|azienda\.it/);
  assert.match(t, /magazziniere/); assert.match(t, /Turni/);
  assert.ok(pulisciDescrizione('x'.repeat(900)).length <= 500);
});

test('la richiesta contiene solo titolo e descrizione, e il settore è vincolato ai 18 valori', () => {
  const r = richiesta('DEFINIZIONI', [{ titolo: 'Barista', descrizione: 'Bar in centro' }]);
  assert.equal(r.messages[0].content, '1. Titolo: Barista\nDescrizione: Bar in centro');
  assert.equal(r.tools[0].input_schema.properties.risultati.items.properties.settore.enum.length, 18);
  assert.equal(r.tool_choice.name, 'classifica');
});

test('risposta del modello: settori fuori elenco o mancanti diventano Altro con confidenza bassa', async () => {
  const fetchFn = async () => ({ ok: true, json: async () => ({ usage: { input_tokens: 10, output_tokens: 5 }, content: [{ type: 'tool_use', input: { risultati: [{ n: 1, settore: 'Tech e IT', confidenza: 'alta' }, { n: 2, settore: 'Inventato', confidenza: 'alta' }] } }] }) });
  const { risultati } = await classificaGruppo('D', [{ titolo: 'a' }, { titolo: 'b' }, { titolo: 'c' }], { chiave: 'x', fetchFn });
  assert.deepEqual(risultati, [{ settore: 'Tech e IT', confidenza: 'alta' }, { settore: 'Altro', confidenza: 'bassa' }, { settore: 'Altro', confidenza: 'bassa' }]);
});

test('sistema misto: regola forzata, poi reparto, poi AI; confidenza bassa → la sua risposta, da guardare (22/12)', () => {
  assert.equal(settoreMisto({ forzato: 'Ristorazione e turismo', daReparto: 'Finanza e amministrazione', ai: { settore: 'Tech e IT', confidenza: 'alta' } }).settore, 'Ristorazione e turismo');
  // dal 22/12 il titolo letto dal modello vale più del reparto, se il modello è sicuro
  assert.equal(settoreMisto({ daReparto: 'Finanza e amministrazione', ai: { settore: 'Tech e IT', confidenza: 'alta' } }).settore, 'Tech e IT');
  assert.equal(settoreMisto({ daReparto: 'Pulizie e servizi', ai: { settore: 'Finanza e amministrazione', confidenza: 'media' } }).metodo, 'ai-titolo');
  assert.equal(settoreMisto({ daReparto: 'Finanza e amministrazione', ai: { settore: 'Tech e IT', confidenza: 'bassa' } }).settore, 'Finanza e amministrazione');
  assert.equal(settoreMisto({ daReparto: 'Finanza e amministrazione', ai: { settore: 'Altro', confidenza: 'alta' } }).settore, 'Finanza e amministrazione');
  assert.equal(settoreMisto({ daReparto: 'Finanza e amministrazione' }).settore, 'Finanza e amministrazione');
  assert.equal(settoreMisto({ ai: { settore: 'Tech e IT', confidenza: 'media' } }).settore, 'Tech e IT');
  assert.deepEqual(settoreMisto({ ai: { settore: 'Tech e IT', confidenza: 'bassa' } }), { settore: 'Tech e IT', metodo: 'ai-bassa', daGuardare: true });
  assert.equal(settoreMisto({ ai: { settore: 'Altro', confidenza: 'bassa' } }).settore, 'Altro');
});

test('sistema misto: titolo non ancora classificato dall\'AI → valgono le regole (non Altro)', () => {
  assert.equal(settoreMisto({ regole: 'Tech e IT' }).settore, 'Tech e IT');
  assert.equal(settoreMisto({ ai: { settore: 'Tech e IT', confidenza: 'bassa' }, regole: 'Altro' }).settore, 'Tech e IT');
});

test('Sonnet e Opus non accettano lo strumento obbligato: per loro tool_choice è "auto"', async () => {
  const { richiesta } = await import('../src/settori-ai.js');
  assert.deepEqual(richiesta('d', [{ titolo: 'x' }], 'claude-haiku-5-5').tool_choice, { type: 'tool', name: 'classifica' });
  assert.deepEqual(richiesta('d', [{ titolo: 'x' }], 'claude-sonnet-5-5').tool_choice, { type: 'auto' });
  assert.deepEqual(richiesta('d', [{ titolo: 'x' }], 'claude-opus-5-5').tool_choice, { type: 'auto' });
});

test('chiave della cache: agenzie con il settore del cliente (o per annuncio), titoli generici con l\'azienda', async () => {
  const { chiaveCache, rispostaAI, titoloGenerico, settoreCliente } = await import('../src/settori-ai.js');
  // il caso del 21/12: due "Store manager" di agenzia, uno in un ristorante e uno in un negozio di moda
  const ris = chiaveCache({ id: 'a1', titolo: 'Store manager (f/m/nb)', azienda: 'Randstad', tramite: 'Randstad' }, 'Randstad Italia è alla ricerca di uno Store Manager per un\'importante azienda cliente operante nel settore ristorativo.');
  const moda = chiaveCache({ id: 'a2', titolo: 'STORE MANAGER', azienda: 'Synergie', tramite: 'Synergie' }, 'Per importante realtà operante nel settore retail fashion un/a STORE MANAGER');
  assert.equal(ris, 'store manager | settore ristorativo');
  assert.equal(moda, 'store manager | settore retail fashion');
  assert.equal(chiaveCache({ id: 'a3', titolo: 'Addetta Mensa', azienda: 'Randstad', tramite: 'Randstad' }, 'Cerchiamo addetta.'), 'addetta mensa | annuncio a3');
  assert.equal(chiaveCache({ id: 'a4', titolo: 'Store manager', azienda: 'Randstad', tramite: 'Randstad', cliente: 'Rom\'antica' }), 'store manager | rom antica');
  assert.equal(chiaveCache({ id: 'a5', titolo: 'Store manager', azienda: 'Randstad', tramite: 'Randstad', settoreCliente: 'ristorativo' }), 'store manager | settore ristorativo');
  assert.equal(chiaveCache({ id: 'd1', titolo: 'Store manager', azienda: 'Aldi Italia' }), 'store manager | aldi italia');
  assert.equal(chiaveCache({ id: 'd2', titolo: 'Senior Backend Software Engineer', azienda: 'Leaf Space' }), 'senior backend software engineer');
  assert.ok(titoloGenerico('responsabile') && titoloGenerico('addetto vendite') && !titoloGenerico('responsabile sicurezza fisica data center'));
  assert.equal(settoreCliente('leader nel settore dei servizi aeroportuali, ricerca'), 'servizi aeroportuali');
  assert.equal(settoreCliente('Il settore dichiarato non c\'è: cerchiamo addetti.'), null);
  // finché la chiave nuova non è classificata vale la risposta vecchia per titolo
  const cache = { 'store manager': { settore: 'Negozi e supermercati' }, 'store manager | settore ristorativo': { settore: 'Ristorazione e turismo' } };
  assert.equal(rispostaAI(cache, { id: 'a1', titolo: 'Store manager', azienda: 'Randstad', tramite: 'Randstad' }, 'operante nel settore ristorativo').settore, 'Ristorazione e turismo');
  assert.equal(rispostaAI(cache, { id: 'a2', titolo: 'Store manager', azienda: 'Synergie', tramite: 'Synergie' }, 'settore retail fashion').settore, 'Negozi e supermercati');
});

test('definizioni cambiate: si rifanno solo i titoli dei settori toccati, tutto se cambia un\'istruzione generale', async () => {
  const { blocchiDefinizioni, settoriToccati, daRifare } = await import('../src/settori-ai.js');
  const v1 = '# Titolo\n\nIl settore descrive il lavoro.\n\n**Autisti.** Chi guida è Logistica, non Tecnici.\n\n- "Barista" → Ristorazione.';
  const v2 = v1.replace('Chi guida è', 'Chi guida camion o autobus è');
  const v3 = v1.replace('descrive il lavoro', 'descrive il lavoro della persona');
  const b1 = blocchiDefinizioni(v1); const b2 = blocchiDefinizioni(v2); const b3 = blocchiDefinizioni(v3);
  assert.deepEqual([...settoriToccati(b1, b2)].sort(), ['Logistica e magazzino', 'Tecnici ed edilizia']);
  assert.equal(settoriToccati(b1, b3), 'tutti');
  assert.equal(settoriToccati(undefined, b2), 'tutti');
  const versioni = { v1: b1, v2: b2 };
  const opz = { modello: 'm', versione: 'v2', versioni };
  assert.equal(daRifare({ modello: 'm', versione: 'v1', settore: 'Ristorazione e turismo', confidenza: 'alta' }, opz), false);
  assert.equal(daRifare({ modello: 'm', versione: 'v1', settore: 'Logistica e magazzino', confidenza: 'alta' }, opz), true);
  assert.equal(daRifare({ modello: 'm', versione: 'v1', settore: 'Altro', confidenza: 'media' }, opz), true);
  assert.equal(daRifare({ modello: 'm', versione: 'v1', settore: 'Negozi e supermercati', confidenza: 'bassa' }, opz), true);
  assert.equal(daRifare({ modello: 'altro', versione: 'v2', settore: 'Negozi e supermercati', confidenza: 'alta' }, opz), true);
  assert.equal(daRifare({ modello: 'm', versione: 'vX', settore: 'Negozi e supermercati', confidenza: 'alta' }, opz), true);
});

test('spesa AI cumulata: somma dai token, avviso oltre la soglia e quando il credito finisce', async () => {
  const { riepilogoSpesa, spesaCumulata } = await import('../src/settori-ai.js');
  const storico = [{ costoDollari: 0.0878 }, { costoDollari: 0.206 }, { costoDollari: 0.5289 }];
  assert.equal(spesaCumulata(storico), 0.8227);
  const ok = riepilogoSpesa(storico, { caricato: 10, avvisoOltre: 7 });
  assert.equal(ok.avviso, false);
  assert.match(ok.testo, /0,82 \$\*\* su 10,00 \$/);
  const oltre = riepilogoSpesa([...storico, { costoDollari: 6.5 }], { caricato: 10, avvisoOltre: 7 });
  assert.equal(oltre.avviso, true);
  assert.match(oltre.testo, /⚠️ \*\*Spesa oltre 7,00 \$/);
  const finito = riepilogoSpesa([...storico, { costoDollari: 0, creditoFinito: true }], { caricato: 10, avvisoOltre: 7 });
  assert.equal(finito.finito, true);
  assert.match(finito.testo, /Credito finito/);
});

test('credito finito: l\'errore 400 "credit balance is too low" è riconosciuto (il giro si ferma senza bloccarsi)', async () => {
  const { classificaGruppo } = await import('../src/settori-ai.js');
  const fetchFn = async () => ({ ok: false, status: 400, text: async () => '{"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API."}}' });
  await assert.rejects(classificaGruppo('d', [{ titolo: 'x' }], { chiave: 'k', fetchFn }), (e) => e.creditoFinito === true && e.status === 400);
});

test('stabilità dei settori (21/12): temperatura 0 in ogni richiesta, stessa chiave di cache per lo stesso annuncio', async () => {
  const { richiesta, chiaveCache, classificaGruppo, avvisiStabilita } = await import('../src/settori-ai.js');
  for (const m of ['claude-sonnet-5-5', 'claude-haiku-5-5']) assert.equal(richiesta('def', [{ titolo: 'Contabile' }], m).temperature, 0);
  const a = { id: 'x1', titolo: 'Contabile senior', azienda: 'Ferrero' };
  assert.equal(chiaveCache(a, 'descr'), chiaveCache({ ...a }, 'descr'));
  // un modello che rifiuta la temperatura: si riprova una volta senza e lo si segnala
  const corpi = [];
  const fetchFn = async (_u, o) => {
    const b = JSON.parse(o.body); corpi.push(b);
    if ('temperature' in b) return new Response(JSON.stringify({ error: { message: 'temperature is not supported' } }), { status: 400 });
    return new Response(JSON.stringify({ content: [{ type: 'tool_use', name: 'classifica', input: { risultati: [{ n: 1, settore: 'Finanza e amministrazione', confidenza: 'alta' }] } }], usage: {} }), { status: 200 });
  };
  await classificaGruppo('def', [{ titolo: 'Contabile' }], { chiave: 'k', fetchFn, modello: 'claude-sonnet-5-5' }).catch(() => null);
  assert.equal(corpi.length, 2);
  assert.ok(!('temperature' in corpi[1]));
  assert.ok(avvisiStabilita.some((x) => /temperature/.test(x)));
});

test('titolo contro reparto: sui 65 casi etichettati alla cieca il 22/12 il metodo in produzione non sbaglia', async () => {
  const { readFileSync } = await import('node:fs');
  const { annunci } = JSON.parse(readFileSync('sources/verifica/settori-titolo-reparto-2026-12-22.json', 'utf8'));
  assert.ok(annunci.reduce((n, a) => n + a.annunci, 0) >= 50);
  const sbagliati = annunci.filter((a) => !a.giusti.includes(settoreMisto({ daReparto: a.reparto, ai: { settore: a.modello, confidenza: a.confidenza } }).settore));
  assert.deepEqual(sbagliati.map((a) => a.titolo), []);
});

test('il modello legge il lavoro, non i cookie e la presentazione dell\'azienda (BDO, 23/12)', () => {
  const intro = 'Questo sito usa i cookie. Accetta tutti. Chi siamo: siamo una società di consulenza che da oltre 50 anni affianca imprese di ogni dimensione. '.repeat(4);
  assert.match(pulisciDescrizione(dalLavoro(`${intro}\nCosa farai come parte del team? Analisi della normativa antiriciclaggio.`)), /^Cosa farai .*antiriciclaggio/);
  assert.equal(dalLavoro('Cerchiamo un contabile. Responsabilità: registrare fatture.'), 'Cerchiamo un contabile. Responsabilità: registrare fatture.');
  assert.equal(dalLavoro(intro), intro);
});

test('letto male: solo se allora il modello vedeva cookie o presentazione e ora c\'è il lavoro (24/12)', () => {
  const azienda = 'Siamo un gruppo nato nel 1960, presente in 30 paesi con oltre mille negozi e una grande passione per le persone. '.repeat(6); const lavoro = 'Responsabilità: registrare le fatture dei fornitori, seguire i pagamenti e preparare le chiusure mensili insieme al team di amministrazione della sede.';
  assert.equal(lettoMale(`${azienda}\n${lavoro}`).perche, 'presentazione'); assert.match(lettoMale(`${azienda}\n${lavoro}`).ora, /^Responsabilità: registrare/);
  assert.equal(lettoMale(`Questo sito usa i cookie. Accetta tutti. ${'Menu Lavora con noi Sedi Contattaci. '.repeat(9)}\n${lavoro}`).perche, 'cookie o menu');
  assert.equal(lettoMale(lavoro), null, 'il lavoro era già in cima'); assert.equal(lettoMale(`Cerchiamo un contabile per la sede di Milano. ${lavoro}`), null); assert.equal(lettoMale(azienda), null, 'senza mansioni riconoscibili non si rifà');
});
