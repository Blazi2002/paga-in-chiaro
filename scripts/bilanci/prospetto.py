#!/usr/bin/env python3
"""Ricavi e utile dei gruppi letti a occhio devono venire dal prospetto di bilancio, non da una tabella riclassificata della relazione (24/12: Zignago
Vetro, 596 milioni gestionali contro 444,8 di bilancio; Policlinico Gemelli, 939,9 riclassificati). Per ogni azienda dice in quante pagine sta la cifra e
se una è quella del prospetto (utile, imposte, patrimonio o costi nella stessa pagina, colonna delle note). Uso: prospetto.py elenco.json [nome,nome]"""
import json, re, sys
from conferma import ha, righe
P = json.load(open(sys.argv[1])); solo = sys.argv[2].split(',') if len(sys.argv) > 2 else list(P)
for n in solo:
    a = P[n]
    try: R = righe(a['url'])
    except Exception as e: print('##', n, 'non letto', str(e)[:60]); continue
    for v in ('ricavi', 'utile'):
        if v not in a['voci']: continue
        x, y, p, *_ = a['voci'][v]; pag = {}
        for q, t in R:
            if ha(t, x) and (y is None or ha(t, y)) and re.search(r'[a-z]{4}', t, re.I): pag.setdefault(q, t[:70])
        o = []
        for q, t in pag.items():
            testo = ' '.join(z for w, z in R if w == q); s = bool(re.search(r'prospett|schem[ai]|statement of|income statement|conto economico', testo[:900], re.I)) + bool(re.search(r'\bnot[ae]s?\b', testo[:900], re.I)) + bool(re.search(r'imposte|taxes', testo, re.I) and re.search(r'ammortament|amorti[sz]ation|depreciation', testo, re.I)) - 2 * bool(re.search(r'riclassific|reclassif|adjusted|gestional|var\.? ?%|variazione|change', testo, re.I)); o.append((s, q, t))
        o.sort(key=lambda z: (-z[0], z[1])); print(n, v, x, 'usata p', p, '|', ' | '.join(f'{s}:p{q} {t}' for s, q, t in o[:3]))
