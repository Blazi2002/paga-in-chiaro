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
