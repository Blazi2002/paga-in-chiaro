// Ricerca (Christian, 22/12/2026, 21:37). Le ricerche girano su una copia fissa degli annunci: il giro della notte non le può rompere.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { preparaRicerca, interpreta, cerca, leggiLuogo, radice, normalizza, distanza, ruoliSimili, senzaIgnote, pertinenza, fraseNelTitolo, radici, indicizza, FUORI_TITOLO } from '../src/ricerca.js';

const annunci = JSON.parse(readFileSync('test/dati/ricerca-annunci.json', 'utf8')).righe.map(([titolo, azienda, cliente, citta, regione, modalita, area, comp, stage]) => ({ titolo, azienda, cliente, citta, regione, modalita, area, comp: comp ? comp.split(' ') : [], stage: Boolean(stage), benefit: [] }));
const R = preparaRicerca(annunci);
const nelLuogo = (o) => annunci.filter((a) => a.stage === Boolean(o.stage) && (!o.citta || a.citta === o.citta) && (!o.regione || a.regione === o.regione) && (!o.modalita || a.modalita === o.modalita));
export function prova(q) {
  const o = interpreta(q, R); const lista = nelLuogo(o); const m = cerca(lista, o, R);
  // l'ordine della pagina quando si cerca un ruolo: "Più adatti" (Christian, 23/12/2026, 00:16)
  const punti = new Map([...m].map(([a, l]) => [a, pertinenza(R.indice.get(a), o, l)]));
  return { o, lista, trovati: [...m].sort((x, y) => punti.get(x[0]) - punti.get(y[0])).map(([a, livello]) => ({ titolo: a.titolo, livello, a })) };
}

// [ricerca, titoli adatti (scritti a mano, senza guardare i sinonimi), luogo atteso]
const RICERCHE = [
  ['sviluppatore', /software (?:engineer|developer)|developer|sviluppator|programmator(?!e plc)/i], ['programmatore', /software (?:engineer|developer)|developer|sviluppator/i], ['developer', /software (?:engineer|developer)|developer|sviluppator/i],
  ['software engineer', /software (?:engineer|developer)|developer|sviluppator/i], ['programmatore java', /java\b/i], ['full stack', /full[- ]?stack/i], ['back-end', /back[- ]?end/i], ['frontend developer', /front[- ]?end/i],
  ['sicurezza informatica', /cyber|soc analyst|security (?:engineer|analyst|architect)/i], ['cybersecurity', /cyber|soc analyst|security (?:engineer|analyst|architect)/i], ['cyber security', /cyber|soc analyst|security (?:engineer|analyst|architect)/i],
  ['risorse umane', /\bhr\b|human resources|risorse umane|people (?:operations|&)|recruit|talent acquisition/i], ['HR', /\bhr\b|human resources|risorse umane|people (?:operations|&)|recruit|talent acquisition/i],
  ['analista dati', /data analyst|analista dati|business intelligence/i], ['data analyst', /data analyst|analista dati|business intelligence/i], ['data scientist', /data scientist|machine learning/i], ['intelligenza artificiale', /\bAI\b|machine learning|data scientist/],
  ['ingegnere meccanico', /mechanical (?:\w+ )?(?:engineer|designer)|progettista meccanic|ingegnere meccanic/i], ['mechanical engineer', /mechanical (?:\w+ )?(?:engineer|designer)|progettista meccanic|ingegnere meccanic/i], ['ingegnere elettrico', /electrical (?:\w+ )?(?:engineer|designer)|progettista elettric/i],
  ['ingegnere elettronico', /electronics? (?:\w+ )?engineer|progettista elettronic|hardware engineer/i], ['ingegnere civile', /civil engineer|ingegnere civile|structural|strutturist/i], ['ingegneri gestionali', /industrial (?:\w+ )?engineer|process(?:es)? engineer|industrializ/i], ['firmware', /firmware|embedded/i],
  ['commercialista', /accountant|contabil|accounting/i], ['contabile', /accountant|contabil|accounting/i], ['accountant', /accountant|contabil|accounting/i], ['addetta contabilità', /accountant|contabil|accounting/i],
  ['controllo di gestione', /controller|controlling|controllo di gestione/i], ['controller', /controller|controlling|controllo di gestione/i], ['revisore contabile', /\baudit(?:or)?\b|revisor/i], ['fiscalista', /\btax\b|fiscal/i],
  ['sistemista', /sistemist|system administrator|network engineer/i], ['system administrator', /sistemist|system administrator|network engineer/i], ['help desk', /help ?desk|it support/i], ['devops', /devops|site reliability/i],
  ['project manager', /project manager|\bpmo\b|project leader/i], ['capo progetto', /project manager|\bpmo\b|project leader/i], ['consulente sap', /\bsap\b/i], ['business analyst', /business analyst/i], ['product owner', /product (?:owner|manager)/i],
  ['marketing', /marketing/i], ['social media manager', /social (?:media|content)/i], ['grafico', /\bgraphic|\bgrafic|art director/i], ['ux designer', /\bux\b|\bui\b/i], ['ufficio stampa', /\bcommunications?\b|comunicazione/i],
  ['avvocato', /legal (?:counsel|advisor|expert|litigation)/i], ['paghe', /payroll|paghe/i], ['recruiter', /recruit|talent acquisition/i], ['segretaria', /segreteri|receptionist|front office|assistente di direzione/i], ['impiegata amministrativa', /amministrativ|administrat/i],
  ['commerciale', /commercial[ei]|sales (?:manager|account|specialist|engineer)|account (?:manager|executive)/i], ['agente di commercio', /commercial[ei]|sales (?:manager|account|specialist)|account (?:manager|executive)/i], ['buyer', /buyer|procurement|acquisti|purchasing/i], ['ufficio acquisti', /buyer|procurement|acquisti|purchasing/i],
  ['qualità', /quality|qualit/i], ['HSE', /\bhse\b|rspp|aspp/i], ['disegnatore CAD', /disegnator|\bcad\b/i],
  ['magazziniere', /magazzinier|carrellist|mulettist/i], ['commessa', /addett[aoie/ ]+(?:alla )?vendit|sales assistant/i], ['cameriere', /camerier|chef de rang/i], ['infermiere', /infermier/i], ['elettricista', /elettricist|manutentore elettric/i],
  ['devops roma', /devops/i, { citta: 'Roma' }], ['java remoto', /java\b/i, { modalita: 'Da remoto' }], ['contabile milano', /accountant|contabil|accounting/i, { citta: 'Milano' }], ['project manager lombardia', /project manager|project leader|\bpmo\b/i, { regione: 'Lombardia' }], ['data engineer Milan', /data engineer/i, { citta: 'Milano' }],
  ['addetto vendite a torino', /addett[aoie/ ]+(?:alla )?vendit|sales assistant/i, { citta: 'Torino' }], ['sviluppatore smart working', /developer|software engineer|sviluppator/i, { modalita: 'Da remoto' }],
  ['svilupatore', /software (?:engineer|developer)|developer/i], ['contabbile', /accountant|contabil|accounting/i], ['project manger', /project manager/i], ['cybersecurty', /cyber/i], ['infermeire', /infermier/i], ['ingeniere mecanico', /mechanical (?:\w+ )?engineer/i], ['sistemista rma', /sistemist/i, { citta: 'Roma' }],
];
test(`${RICERCHE.length} ricerche tipiche: nessuna dà zero se ci sono annunci adatti, e i primi sono quelli giusti`, () => {
  assert.ok(RICERCHE.length >= 50);
  const male = [];
  for (const [q, adatto, luogo = {}] of RICERCHE) {
    const { o, lista, trovati } = prova(q);
    for (const k of ['citta', 'regione', 'modalita']) if ((o[k] || null) !== (luogo[k] || null)) male.push(`"${q}": ${k} letto come ${o[k]}`);
    const adatti = lista.filter((a) => adatto.test(a.titolo));
    const presi = adatti.filter((a) => trovati.some((t) => t.a === a)).length;
    if (adatti.length && !trovati.length) male.push(`"${q}": zero risultati, adatti ${adatti.length}`);
    if (adatti.length && presi / adatti.length < 0.8) male.push(`"${q}": trovati ${presi} adatti su ${adatti.length}, mancano ${adatti.filter((a) => !trovati.some((t) => t.a === a)).slice(0, 6).map((a) => a.titolo).join(' | ')}`);
    const primi = trovati.slice(0, Math.min(5, adatti.length)); const giusti = primi.filter((t) => adatto.test(t.titolo)).length;
    if (giusti < Math.ceil(primi.length * 0.6)) male.push(`"${q}": nei primi ${primi.length} solo ${giusti} giusti: ${primi.map((t) => t.titolo).join(' | ')}`);
  }
  assert.deepEqual(male, []);
});

const quanti = (q) => prova(q).trovati.length;
const titoli = (q, livello = FUORI_TITOLO - 1) => prova(q).trovati.filter((t) => t.livello <= livello).map((t) => t.titolo);
test('i sinonimi italiano/inglese danno gli stessi annunci', () => {
  for (const gruppo of [['sviluppatore', 'programmatore', 'developer', 'software engineer'], ['sicurezza informatica', 'cybersecurity', 'cyber security'], ['risorse umane', 'HR', 'human resources'], ['analista dati', 'data analyst'], ['ingegnere meccanico', 'mechanical engineer'], ['commercialista', 'contabile', 'accountant'], ['sistemista', 'system administrator'], ['controllo di gestione', 'controller'], ['acquisti', 'buyer'], ['paghe', 'payroll'], ['capo progetto', 'project manager']]) {
    const insiemi = gruppo.map((q) => new Set(titoli(q))); for (const [i, s] of insiemi.entries()) assert.deepEqual([...s].sort(), [...insiemi[0]].sort(), `${gruppo[i]} diverso da ${gruppo[0]}`);
    assert.ok(insiemi[0].size >= 3, gruppo[0]);
  }
});
test('maiuscole, accenti, trattini, plurale e genere non contano', () => {
  for (const [a, b] of [['SVILUPPATORE', 'sviluppatore'], ['sviluppatrice', 'sviluppatori'], ['qualita', 'Qualità'], ['back end', 'back-end'], ['full stack', 'fullstack'], ['infermiera', 'infermieri'], ['impiegate', 'impiegato'], ['tecnici', 'tecnico'], ['cameriera', 'camerieri'], ['ing. meccanico', 'ingegnere meccanico'], ['ingegneri elettrici', 'ingegnere elettrico'], ['mechanical engineers', 'mechanical engineer']]) assert.equal(quanti(a), quanti(b), `${a} / ${b}`);
  assert.equal(radice('sviluppatrici'), radice('sviluppatore')); assert.equal(normalizza('Qualità & R&D'), 'qualita rnd'); assert.notEqual(radice('banca'), radice('banco'));
});
test('città, regione e "remoto" scritti nella ricerca sono filtri, non parole', () => {
  for (const [q, atteso] of [['devops roma', { citta: 'Roma' }], ['java remoto', { modalita: 'Da remoto' }], ['contabile da remoto', { modalita: 'Da remoto' }], ['roma', { citta: 'Roma' }], ['project manager Lombardia', { regione: 'Lombardia' }], ['developer Milan', { citta: 'Milano' }], ['sviluppatore ibrido torino', { citta: 'Torino', modalita: 'Ibrido' }], ['stage marketing milano', { citta: 'Milano', stage: true }]]) {
    const o = interpreta(q, R); for (const k of ['citta', 'regione', 'modalita', 'stage']) assert.equal(o[k], atteso[k], `${q}: ${k}`);
  }
  assert.equal(interpreta('roma', R).condizioni.length, 0); assert.equal(interpreta('cerco lavoro a milano', R).condizioni.length, 0);
  assert.deepEqual(leggiLuogo('Milan', R), { citta: 'Milano' }); assert.deepEqual(leggiLuogo('tutta Italia', R), {}); assert.equal(leggiLuogo('milnao', R).citta, 'Milano'); assert.equal(leggiLuogo('da remoto', R).modalita, 'Da remoto'); assert.equal(leggiLuogo('Atlantide felice', R).sconosciuto, 'Atlantide felice');
});
test('gli errori di battitura si correggono e la correzione si dice', () => {
  for (const [q, giusta] of [['svilupatore', 'sviluppatore'], ['contabbile', 'contabile'], ['sistemsita', 'sistemista']]) { const o = interpreta(q, R); assert.equal(o.correzioni.length, 1, q); assert.equal(radice(o.correzioni[0][1]), radice(giusta), q); assert.equal(quanti(q), quanti(giusta), q); }
  assert.equal(distanza('manger', 'manager', 2), 1); assert.equal(distanza('rmoa', 'roma', 2), 1); assert.ok(distanza('cuoco', 'sistemista', 2) > 2);
  assert.deepEqual(interpreta('java', R).correzioni, []);
});
test('prima il ruolo nel titolo, e le parole lontane non fanno un ruolo', () => {
  for (const q of ['java', 'python', 'marketing', 'sap', 'excel']) { const l = prova(q).trovati.map((t) => t.livello); assert.deepEqual(l, [...l].sort((a, b) => a - b), q); }
  const nel = (t, f) => fraseNelTitolo(indicizza({ titolo: t, comp: [] }).parole, radici(f));
  assert.ok(nel('Project Risk Manager', 'project manager')); assert.ok(nel('Engineer, Mechanical', 'mechanical engineer'));
  assert.ok(!nel('Talent Manager - 12-month contract', 'contract manager')); assert.ok(!nel('Network Specialist – Data Center', 'data specialist')); assert.ok(!nel('Design and Construction Manager, Construction Project team', 'project manager'));
  assert.ok(!titoli('banca').some((t) => /gastronomia|macelleria/i.test(t)), 'banca non è il banco del supermercato');
  assert.ok(!titoli('intelligenza artificiale').some((t) => /ADDETTO.*\bAI\b (?:REPARTI|BANCHI|SERVIZI)/.test(t)));
});
test('se non c\'è niente: ruoli simili, e una parola che non esiste non azzera la ricerca', () => {
  const { o, trovati } = prova('sviluppatore xyzzyk'); assert.equal(trovati.length, 0);
  const senza = senzaIgnote(o); assert.ok(senza); assert.equal(cerca(annunci, senza, R).size, cerca(annunci, interpreta('sviluppatore', R), R).size);
  assert.equal(senzaIgnote(interpreta('xyzzyk', R)), null);
  const simili = ruoliSimili(annunci, interpreta('ingegnere aerospaziale', R), R); assert.ok(simili.length >= 2); for (const s of simili) { assert.ok(s.n > 0); assert.ok(quanti(s.nome) > 0, s.nome); }
});
test('titoli e parole strane non bloccano la ricerca (il giro della notte può portarne)', () => {
  const strani = ['constructor __proto__ toString', '', '   —  ', '🐟 ADDETTO <b>banco</b>', '保育士', 'Ingénieur C++/C# & .NET (m/w/d) – 50% | "R&D"', null].map((titolo, i) => ({ titolo, azienda: i ? 'Alfa' : null, citta: i % 2 ? 'L’Aquila' : null, regione: null, comp: [], benefit: [] }));
  const R2 = preparaRicerca([...annunci, ...strani]);
  for (const q of ['constructor', '__proto__', 'toString', 'valueOf roma', 'hasOwnProperty', '保育士', '%%%', '<b>', 'c++', '.net', "l'aquila", '     ', '*', 'a']) { const o = interpreta(q, R2); assert.ok(cerca(R2.annunci, o, R2) instanceof Map, q); ruoliSimili(R2.annunci, o, R2); }
  assert.equal(cerca(R2.annunci, interpreta('constructor', R2), R2).size, 1);
  assert.equal(interpreta("l'aquila", R2).citta, 'L’Aquila');
});
// casi di Christian del 23/12/2026, 00:16: i primi 5 risultati
const PRIMI5 = [
  ['devops', /devops|site reliability|\bsre\b/i, 4], ['data scientist milano', /data scientist/i, 3], ['machine learning', /machine learning/i, 4], ['sistemista linux', /sistemist/i, 5],
  ['devops 50k', /devops|site reliability|kubernetes/i, 1], ['ingegnere aerospaziale', /space systems|avionics|flight|launch vehicle|spacecraft|satellite/i, 5], ['primo impiego', /graduate|neolaureat|neodiplomat|entry[- ]level/i, 5],
  ['capo cantiere', /cantiere|construction manager|direzione lavori|construction project/i, 2], ['react', /frontend|full ?stack|software|developer|engineer/i, 2], ['consulente sap', /\bsap\b/i, 5],
  ['sviluppatore', /developer|software engineer|sviluppator|programmator/i, 5], ['contabile', /contabil|account/i, 5], ['infermiere', /infermier|nurse/i, 5], ['project manager', /project manager/i, 5], ['buyer', /buyer|acquisti|procurement|purchasing/i, 5],
];
test(`${PRIMI5.length} ricerche: i primi 5 risultati sono del ruolo cercato`, () => {
  const male = [];
  for (const [q, giusto, almeno] of PRIMI5) { const p = prova(q).trovati.slice(0, 5); const n = p.filter((x) => giusto.test(x.titolo)).length; if (n < almeno) male.push(`"${q}": ${n} giusti su ${p.length}: ${p.map((x) => x.titolo).join(' | ')}`); }
  assert.deepEqual(male, []);
});
test('il titolo uguale a quello cercato viene prima di tutti', () => {
  const con = (titoli) => { const l = titoli.map((titolo) => ({ titolo, azienda: 'Alfa', area: 'Tech e IT', citta: 'Milano', regione: 'Lombardia', comp: [], benefit: [] })); const R2 = preparaRicerca([...annunci, ...l]); return (q) => { const o = interpreta(q, R2); const m = cerca(l, o, R2); return [...m].sort((x, y) => pertinenza(R2.indice.get(x[0]), o, x[1]) - pertinenza(R2.indice.get(y[0]), o, y[1])).map(([a]) => a.titolo); }; };
  const f = con(['Cloud Security Engineer (Azure, AKS)', 'Sistemista DevOps', 'Site Reliability Engineer', 'Senior DevOps - Milano', 'Data & AI Engineer', 'Full Stack Data Scientist', 'Data Scientist (Junior)', 'Data Engineer | AI & Machine Learning', 'Machine Learning Engineer', 'Sistemista', 'Sistemista Linux Senior']);
  assert.equal(f('devops')[0], 'Senior DevOps - Milano'); assert.equal(f('devops')[1], 'Sistemista DevOps'); assert.equal(f('data scientist')[0], 'Data Scientist (Junior)'); assert.equal(f('machine learning')[0], 'Machine Learning Engineer'); assert.equal(f('sistemista linux')[0], 'Sistemista Linux Senior'); assert.equal(f('sistemista linux').length, 1);
});
test('falsi amici: non escono, nemmeno in fondo', () => {
  const l = [['Space Allocation Specialist', 'ingegnere aerospaziale'], ['Sales Assistant OVS (Castano Primo)', 'primo impiego'], ['Dirigente medico', 'primo impiego'], ['Multi Site Manager', 'capo cantiere'], ['Maintenance Operator', 'react'], ['IMPIEGATO/A UFFICIO LOGISTICA CON SAP - BASSA VALSUGANA', 'consulente sap'], ['Senior Site Reliability Engineer', 'capo cantiere']]
    .map(([titolo, q]) => ({ q, titolo, azienda: 'Alfa', area: 'Produzione e operai', citta: 'Castano Primo', regione: 'Lombardia', comp: ['react', 'sap'], benefit: [] }));
  const R2 = preparaRicerca([...annunci, ...l]);
  for (const a of l) { const o = interpreta(a.q, R2); assert.ok(!cerca(R2.annunci, o, R2).has(a), `"${a.q}" → ${a.titolo}`); }
});
test('la cifra scritta nella ricerca è la RAL minima', () => {
  for (const [q, min, resto] of [['50k', 50, 0], ['devops 50k', 50, 1], ['contabile 35.000 euro', 35, 1], ['contabile 35000', 35, 1], ['ral 40', 40, 0], ['da 45 mila milano', 45, 0], ['sviluppatore 60 k roma', 60, 1], ['java 17', undefined, 2]]) { const o = interpreta(q, R); assert.equal(o.min, min, q); assert.equal(o.condizioni.length, resto, q); }
  assert.equal(interpreta('devops 50k roma', R).citta, 'Roma');
});
