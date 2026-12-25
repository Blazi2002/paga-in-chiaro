#!/usr/bin/env python3
"""Scrive sources/aziende/quote.json: utile del solo gruppo e altri proventi, con la pagina (Christian, 25/12, 00:39). Uso: quote-scrivi.py quote.json
occhio.json   (quote.json: uscita di quote.py, due letture; occhio.json: quelle lette a occhio). Entra solo quello che torna con la cifra pubblicata."""
import json, sys
D = {}
for f in ('data/bilanci-brevi.json', 'data/bilanci.json'): D.update(json.load(open(f))['aziende'])
Q, O = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])); out = {}; no = []
buona = lambda x: isinstance(x, list) and x and x[0] != 'una lettura sola'
for s in sorted(D):
    b = D[s]; y = max(b['cifre']); c = b['cifre'][y]; q = Q.get(s, {}) if Q.get(s, {}).get('anno') == y else {}; o = O.get(s, {}); r = {'anno': y}
    u = o.get('utile') or (q['utile'][:3] if buona(q.get('utile')) else None); a = o.get('altri') or ([q['altri'][0], q['altri'][1]] if buona(q.get('altri')) else None)
    if u and 'utile' in c:
        g, t, p = u
        if abs(g + t - c['utile']['v']) <= max(1100, abs(c['utile']['v']) * 6e-4, 1.1e5 if abs(c['utile']['v']) >= 1e8 else 0) and 0 < abs(t) < 3 * abs(c['utile']['v']) + 1e7: r['utile'] = {'gruppo': round(g), 'terzi': round(t), 'p': p}
        else: no.append((s, 'utile', u, c['utile']['v']))
    if a and 'ricavi' in c: r['ricavi'] = {'altri': round(a[0]), 'totale': round(c['ricavi']['v'] + a[0]), 'p': a[1]}
    if len(r) > 1: out[s] = r
json.dump({'nota': 'Utile del solo gruppo (senza i soci di minoranza) e altri proventi, con la pagina del bilancio: spiegano le cifre diverse da quelle dei giornali. Scritto da scripts/bilanci/quote-scrivi.py.', 'aziende': out}, open('sources/aziende/quote.json', 'w'), ensure_ascii=False, indent=1)
print(len(out), 'aziende', sum('utile' in x for x in out.values()), 'utili', sum('ricavi' in x for x in out.values()), 'ricavi; fuori:', no)
