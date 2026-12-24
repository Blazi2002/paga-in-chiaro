#!/usr/bin/env python3
"""Dalle letture di banca.py alle schede brevi. Passa solo se: conto unico o di tutto il gruppo, tabella dei dipendenti con la somma che torna, costo a
persona possibile con una sola unità (euro o migliaia), ogni cifra dell'anno con la sua prova diversa. Uso: banche.py letti.json chi.json esito.json
chi.json: {indirizzo: nome}; sede e ragione sociale in sources/aziende/banche.json"""
import json, sys
L, chi = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])); A = json.load(open('sources/aziende/banche.json')); out = {}; no = {}
for u, r in L.items():
    n = chi.get(u) or r.get('nome'); s = lambda m: no.setdefault(m, []).append(n)
    if r.get('no'): s(r['no']); continue
    c = [x for x in r['conti'] if x.get('medi') and x['medi'][2] and not x.get('no')]
    if not c: s('conto senza tabella dei dipendenti'); continue
    g = [x for x in c if x['cons']] or (c if len(c) == 1 and not any(x['cons'] for x in r['conti']) else [])
    if len(g) != 1: s('quale conto? più di uno'); continue
    c = g[0]; m, pm, _, am = c['medi']; y = c['anni']
    if am and am != y: s('anni della tabella dipendenti diversi'); continue
    if y[0] < y[1]: s('colonne al contrario, da guardare'); continue
    if not all(v in c['cifre'] for v in ('margine', 'utile', 'personale')) or not m[0]: s('manca una cifra'); continue
    k = [q for q in (1, 1000, 1e6) if 35000 <= c['cifre']['personale'][0] * q / m[0] <= 170000]
    if len(k) != 1: s('unità non chiara'); continue
    if m[0] < 50: s('meno di 50 dipendenti'); continue
    k = k[0]; f = {str(a): {} for a in y[:2]}
    for v, nome in (('margine', 'ricavi'), ('utile', 'utile'), ('personale', 'personale')):
        for j in (0, 1):
            pr = c['prove'][v][j]
            if pr: f[str(y[j])][nome] = [c['cifre'][v][j] * k, c['cifre'][v][2], ['pdftotext', 'MuPDF', pr]]
    for j in range(min(2, len(m))): f[str(y[j])]['medi'] = [m[j], pm, ['pdftotext', 'MuPDF', 'somma delle categorie']]
    a = str(y[0])
    if not all(v in f[a] for v in ('ricavi', 'utile')): s('margine o utile senza una prova diversa'); continue
    if n not in A: s('manca la sede in banche.json'); continue
    if n in out and out[n]['anno'] >= a: continue
    b = A[n]; out[n] = {'anno': a, 'punti': len(f[a]), 'nome': n, 'ente': b['ente'], 'cf': None, 'ramo': ['banca', b.get('settore', 'Banca'), 'Banche e assicurazioni'], 'citta': b['citta'], 'regione': b['regione'], 'prod': False, 'perimetro': 'gruppo' if c['cons'] else 'societa', 'url': u, 'byte': r.get('byte'), 'cifre': f,
        'voci': {'ricavi': 'Margine di intermediazione', 'utile': 'Utile dell’esercizio' + (', quota di terzi compresa' if c['cons'] else ''), 'personale': 'Spese per il personale', 'medi': 'Numero medio dei dipendenti'}}
print(len(out), 'banche;', json.dumps(no, ensure_ascii=False)); json.dump({'buoni': out}, open(sys.argv[3], 'w'), ensure_ascii=False, indent=1)
