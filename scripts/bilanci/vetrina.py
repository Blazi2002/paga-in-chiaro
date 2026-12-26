#!/usr/bin/env python3
"""Bilanci sociali impaginati a mano: le righe da leggere a occhio per ricavi, utile e dipendenti, solo se ci sono tutte e tre e l'azienda può avere
più di 50 persone. Non decide niente. Uso: vetrina.py <file.pdf> -> una riga JSON"""
import json, re, sys, fitz
R = re.compile(r'valore della produzione|totale (?:dei )?(?:ricavi|proventi)|ricavi (?:totali|delle vendite)|fatturato|totale valore', re.I)
U = re.compile(r'(?:utile|perdita|avanzo|risultato)\b.{0,30}(?:esercizio|netto|gestione)|^(?:utile|perdita|risultato)\b', re.I)
D = re.compile(r'dipendent|occupat[ie]|lavorator|organico|subordinat', re.I)
T = re.compile(r'\btotal[ei]\b|\bnumero\b|\bn\.|\bn°|complessiv|in forza|al 31|contava|impiega|sono', re.I)
N = re.compile(r'(?<![\d/.,])\d{1,3}(?:\.\d{3})+(?:,\d+)?|(?<![\d/.,])\d{2,5}(?![\d/%]|[.,]\d)')
v = lambda s: float(s.replace('.', '').replace(',', '.'))
def righe(pag):
    r = {}
    for x0, y0, x1, y1, w, *_ in pag.get_text('words'): r.setdefault(round((y0 + y1) / 2 / 4), []).append((x0, w))
    return [' '.join(w for _, w in sorted(l)) for _, l in sorted(r.items())]
def main(f):
    d = fitz.open(f)
    if sum(len(p.get_text()) for p in d) < 1500: return {'no': 'senza testo'}
    o = {'R': [], 'U': [], 'D': []}; anno = 0
    for i, p in enumerate(d):
        l = righe(p)
        for j, x in enumerate(l):
            if len(x) > 260: continue
            n = [v(z) for z in N.findall(x)]; sotto = l[j + 1] if j + 1 < len(l) and len(x) < 60 and not n else ''; n = n or [v(z) for z in N.findall(sotto)]; t = (x + (' // ' + sotto if sotto else ''))[:120]
            if R.search(x) and any(2.5e6 <= z < 3e9 for z in n): o['R'].append([i + 1, t, 2 - (len(re.findall(r'\d\.\d{3}\.\d{3}', t)) >= 2)])
            if U.search(x) and any(z >= 1000 and z not in range(2019, 2028) for z in n): o['U'].append([i + 1, t, 2 - (len(re.findall(r'\d\.\d{3}', t)) >= 2)])
            if D.search(x) and T.search(x) and any(50 <= z < 20000 and z not in range(2015, 2030) for z in n): o['D'].append([i + 1, t, 0 if re.search(r'^\W*totale', x, re.I) else 1])
    if not all(o.values()): return {'no': 'manca ' + ' '.join(k for k in o if not o[k]), 'pagine': len(d)}
    for k, q in (('R', 3), ('U', 3), ('D', 5)): o[k] = [a[:2] for a in sorted(o[k], key=lambda a: a[2])[:q]]
    capo = re.sub(r'\s+', ' ', ' '.join(p.get_text() for p in list(d)[:2]))[:140]
    return {**o, 'capo': capo, 'pagine': len(d)}
print(json.dumps(main(sys.argv[1]), ensure_ascii=False))
