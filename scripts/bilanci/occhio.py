#!/usr/bin/env python3
"""Dalle cifre lette a occhio e confermate da MuPDF (conferma.py) all'esito per brevi.mjs. Una voce non confermata resta fuori.
Uso: occhio.py sources/aziende/occhio/gruppo-N.json conferma.json esito.json"""
import json, sys
P, C = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])); M = {'k': 1e3, 'mln': 1e6, 'eur': 1}; out = {}; via = []
for n, a in P.items():
    c = C.get(n, {}); y = a['anno']; q = {y: {}, str(int(y) - 1): {}}; voci = {}
    for v, (ora, prima, p, et, *altrove) in a['voci'].items():
        terza = altrove[0] if altrove else 'riga con i due anni' if prima is not None else 'scritta con il suo nome accanto'
        if not c.get(v): via.append(f'{n} {v}'); continue
        m = 1 if v in ('dipendenti', 'medi') else M[a['unita']]; voci[v] = et; q[y][v] = [round(ora * m, 2), p, ['a occhio', 'MuPDF', terza]]
        if prima is not None: q[str(int(y) - 1)][v] = [round(prima * m, 2), p, ['a occhio', 'MuPDF', 'riga con i due anni']]
    if not all(k in q[y] for k in ('ricavi', 'utile')) or not ('medi' in q[y] or 'dipendenti' in q[y]): via.append(f'{n}: fuori'); continue
    out[n] = {'anno': y, 'nome': n.replace("'", '’'), 'ente': a['ente'], 'ramo': [a['ramo'], a['settore'], a['famiglia']], 'citta': a['citta'], 'regione': a['regione'], 'perimetro': a.get('perimetro', 'gruppo'), 'url': a['url'], 'cifre': {k: x for k, x in q.items() if x}, 'voci': voci, **({'cambi': a['cambi']} if 'cambi' in a else {}), **{k: a[k] for k in ('marchi', 'rilette', 'chiusura') if k in a}}
json.dump({'buoni': out}, open(sys.argv[3], 'w'), ensure_ascii=False); print(len(out), 'aziende; non confermate:', ', '.join(via) or 'nessuna')
