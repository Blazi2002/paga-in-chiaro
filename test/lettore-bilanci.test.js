import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
const py = (c) => JSON.parse(execFileSync('python3', ['-c', `import sys,json\nsys.path.insert(0,'scripts/bilanci')\nimport civile as C\nT=lambda t:C.occupati([(1+k//6,[(w,0,0)]) for k,w in enumerate(t.split('|'))])\nprint(json.dumps(${c}))`]).toString());
test('dipendenti: la tabella divisa per sesso non è il totale (24/12: Irisacqua, 72 uomini presi per 102 dipendenti)', () => {
  assert.equal(py("T('Dipendenti per categoria e per sesso 31.12.2025 31.12.2024|uomini donne uomini donne|Dirigenti 1 0 1 0|Impiegati 41 30 42 30|Operai 30 0 30 0|TOTALE 72 30 73 30')"), null);
});
test('dipendenti: tabella verticale, orizzontale, con decimali, per livelli e scritta in frase', () => {
  const n = (t) => py(`T(${JSON.stringify(t)})`)?.numeri[0];
  assert.equal(n('Numero medio|Dirigenti 1.00|Impiegati 26.00|Operai 141.00|Totale Dipendenti 168.00'), 168);
  assert.equal(n('Dati sull’occupazione|Totale|Dirigenti Quadri Impiegati Operai Altri dipendenti|dipendenti|Numero medio 3 10 93,2 88,9 0 195,1'), 195.1);
  assert.equal(n('Organico 31/12/2024 31/12/2023 Variazioni|Quadro 2 2 0|I° livello 5 4 1|II° livello 4 4 0|IV° livello 21 18 3|32 28 4'), 32);
  assert.equal(n('Il numero medio dei dipendenti è pari a 246 unità|x|x|x|x|x|x|il personale in forza risulta di 246 unità'), 246);
  assert.equal(py("T('Numero medio|Dirigenti 1|Impiegati 26|Totale Dipendenti 90')")?.torna[0] ?? false, false);
});
test('bilanci fotografati: le cifre si normalizzano, il numero della voce non è una cifra, quello dubbio non passa', () => {
  const n = (l) => JSON.parse(execFileSync('python3', ['-c', `import sys,json\nsys.path.insert(0,'scripts/bilanci')\nimport scan as S\nprint(json.dumps([S.numero(x) for x in json.loads(sys.argv[1])]))`, JSON.stringify(l)]).toString());
  assert.deepEqual(n(['1.234.567', '1,234,567', '(12.345)', '1. 234.567', '-3.400', '1)', '9.', '12.34.567', 'l2.345', '31']), ['1.234.567', '1.234.567', '(12.345)', '1.234.567', '(3.400)', null, null, null, null, '31']);
});
test('banche: schema della Banca d’Italia, margine con la somma delle voci, dipendenti come sono scritti (24/12: Volksbank 1.316, non 1.317)', () => {
  const r = JSON.parse(execFileSync('python3', ['-c', `import sys,json\nsys.path.insert(0,'scripts/bilanci')\nimport banca as B\nR=lambda t,p=1:[(p,[(w,i*100,i*100+90) for i,w in enumerate(x.split('|'))]) for x in t.split('/')]\nc=B.conti(R("Conto economico consolidato/31.12.2025|31.12.2024/30. Margine di interesse|80.000|70.000/60. Commissioni nette|30.000|28.000/110. Risultato netto delle altre attività finanziarie valutate/al fair value|(1.000)|500/120. Margine di intermediazione|109.000|98.500/190. Spese amministrative: a) spese per il personale|(40.000)|(39.000)/330. Utile (Perdita) d'esercizio|9.000|8.000/350. Utile (Perdita) d'esercizio di pertinenza della capogruppo|8.000|7.000"))\nm=B.medi(R("12.2 Numero medio dei dipendenti per categoria/2025|2024/a) dirigenti|24|23/b) quadri direttivi|500|480/c) restante personale dipendente|793|766/Totale|1.316|1.269"))\nprint(json.dumps([c,m]))`]).toString());
  const [c] = r[0]; assert.equal(c.cons, true); assert.deepEqual(c.v.margine, [109000, 98500]); assert.deepEqual(c.v.fv, [-1000, 500]); assert.deepEqual(c.v.utile, [9000, 8000]); assert.deepEqual(c.v.personale.map(Math.abs), [40000, 39000]);
  assert.deepEqual(r[1][0].numeri, [1316, 1269]); assert.equal(r[1][0].torna, true);
});
test('le due colonne dell’anno: intestazione con l’anno ripetuto, e una vecchia di un altro prospetto non vale (25/12: Autostrade Alto Adriatico, 2025 e 2024 scambiati)', () => {
  const r = JSON.parse(execFileSync('python3', ['-c', `import sys,json
sys.path.insert(0,'scripts/bilanci')
import civile as C
def R(p,*l): return [(p,[(w,x,x+40) for w,x in r]) for r in l]
righe=R(3,[('31.12.2024',300),('31.12.2025',400)])+R(9,[('31.12.2025',200),('31.12.2025',300),('31.12.2024',400)],[('1) ricavi delle vendite e delle prestazioni',0),('236.271.568',300),('228.990.453',400)],[('Totale valore della produzione',0),('261.112.541',300),('246.430.531',400)],[('Totale costi per il personale',0),('56.198.869',300),('52.679.281',400)],[('21) utile dell\\'esercizio',0),('38.498.637',300),('22.847.472',400)])
vecchie=[x for x in righe if not (x[0]==9 and len(x[1])==3 and '31.12' in x[1][0][0])]
print(json.dumps([C.leggi(righe,60).get('ricavi'),C.leggi(vecchie,60)]))`]).toString());
  assert.equal(r[0]['2025'][0], 236271568); assert.equal(r[0]['2024'][0], 228990453); assert.deepEqual(r[1], {}); // senza intestazione vicina non si indovina l'anno
});
test('una relazione di metà anno non è un bilancio (25/12: Allcore al 30.06.2024)', () => {
  const m = (u) => execFileSync('python3', ['-c', `import sys\nsys.path.insert(0,'scripts/bilanci')\nimport breve as B\nprint(bool(B.MEZZO.search(sys.argv[1])))`, u]).toString().trim();
  for (const u of ['Relazione-finanziaria-al-30.06.2024-1.pdf', 'Bilancio-Consolidato-Intermedio-al-30-giugno-2026.pdf', 'BilancioIntermedioConsolidatoAl30062026.pdf', 'Semi-Annual-2026.pdf', 'half-year-report.pdf']) assert.equal(m(u), 'True', u);
  for (const u of ['Bilancio-al-31.12.2025.pdf', 'Fascicolo-di-Bilancio-2025.pdf', 'bilancio_30_12_2025.pdf']) assert.equal(m(u), 'False', u);
});
test('bilanci sociali col modello delle cooperative: utile uguale in due tabelle, dipendenti che tornano (25/12)', () => {
  const r = JSON.parse(execFileSync('python3', ['-c', `import sys,json
sys.path.insert(0,'scripts/bilanci')
import sociale as S
T=lambda l:[(p,[(w,0,0)]) for p,w in l]
righe=json.loads(sys.argv[1]); a=S.leggi(T(righe)); b=S.leggi(T([x for x in righe if 'Risultato Netto' not in x[1] and 'indeterminato' not in x[1] and 'subordinati' not in x[1]]))
print(json.dumps([a,b]))`, JSON.stringify([[3, '254 Totale lavoratori subordinati occupati anno di riferimento'], [4, '254 Totale dipendenti 242 Totale dipendenti'], [4, '159 Totale dipendenti indeterminato 68 91'], [9, '2025 2024 2023'], [9, "Utile/perdita dell'esercizio 2.680,44 € 1.120,84 € 1.392,00 €"], [9, 'Risultato Netto di Esercizio 2.680,44 € 1.120,84 € 1.392,00 €'], [9, 'Valore della produzione (Voce Totale A. del 8.310.625,00 7.810.625 7.561.468'], [9, 'Costo del lavoro (Totale voce B.9 Conto'], [9, '5.100.000,00 € 4.900.000,00 € 4.000.000,00 €']])]).toString());
  const [[v, d], [w, e]] = r; assert.equal(v.ricavi[2025][0], 8310625); assert.equal(v.utile[2024][0], 1120.84); assert.equal(v.personale[2025][0], 5100000); assert.equal(d[0], 254);
  assert.deepEqual(w.utile, {}); assert.equal(e, null); // una tabella sola non basta
});
test('bilanci sociali veri: gli anni sotto il titolo non sono cifre, il totale dei dipendenti è la somma dei contratti (25/12: Cristoforo, Stranaidea)', () => {
  const r = JSON.parse(execFileSync('python3', ['-c', `import sys,json
sys.path.insert(0,'scripts/bilanci')
import sociale as S
T=lambda l:[(p,[(w,0,0)]) for p,w in l]
print(json.dumps([S.leggi(T(x)) for x in json.loads(sys.argv[1])]))`, JSON.stringify([
    [[13, 'Totale 3.272 2.879 2.375'], [15, '2680 Totale dipendenti indeterminato 576 2104'], [15, '592 Totale dipendenti determinato 211 381'], [26, 'Valore della produzione'], [26, '2025 2024 2023'], [26, 'Valore della produzione (voce A del Conto'], [26, '100.262.935 81.111.956 60.454.177']],
    [[29, '267 251 Totale dipendenti'], [33, '210 Totale dipendenti indeterminato 76 134'], [33, '57 Totale dipendenti determinato 2 55']],
    [[15, '2680 Totale dipendenti indeterminato 576 2104'], [15, '592 Totale dipendenti determinato 211 381']],
  ])]).toString());
  assert.equal(r[0][0].ricavi[2025][0], 100262935); assert.equal(r[0][1][0], 3272); assert.equal(r[1][1][0], 267); assert.equal(r[2][1], null); // la somma da sola non è una prova
});
test('volontari, soci che non lavorano e collaboratori non sono dipendenti: quel totale non vale (Socioculturale, 26/12: 3.222 invece di 3.131)', () => {
  const T = (righe) => py(`T(${JSON.stringify(righe)})`);
  const soli = 'Dati sull’occupazione|ORGANICO 31/12/25 31/12/24|Lavoratori ordinari soci coop A 1770 1615|Lavoratori ordinari non soci coop A 1300 1230|Lavoratori ordinari non soci coop B 61 43|3131 2888';
  assert.equal(T(soli).numeri[0], 3131);
  assert.equal(T(soli.replace('|3131 2888', '|Soci volontari 10 15|Soci non lavoratori 80 79|3221 2982')), null);
  assert.equal(T('Dati sull’occupazione|Organico medio 2025 2024|Quadri 6 6|Impiegati 96 79|Collaboratori 33 26|Totale 135 111'), null);
  assert.equal(T('Dati sull’occupazione|Organico medio 2025 2024|Quadri 6 6|Impiegati 96 79|Collaboratori 0 0|Totale 102 85').numeri[0], 102);
});
