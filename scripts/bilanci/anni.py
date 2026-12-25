#!/usr/bin/env python3
"""Le due colonne dell'anno sono quelle giuste? (25/12: in un bilancio l'intestazione vecchia di un altro prospetto aveva scambiato 2025 e 2024.)
Per ricavi e utile cerca la riga con le due cifre e l'intestazione più vicina sopra: ogni cifra deve stare sotto il suo anno. Stampa le schede dove
non torna o non si capisce. Uso: anni.py [elenco di nomi|tutte] [gruppo.json]   (documenti in AZ_CACHE)"""
import json, re, sys
from civile import righe_b, cifra
from conferma import file_di, ha
A = re.compile(r'(?<!\d)(20[12]\d)(?!\d)|[./-](\d{2})(?!\d)')


def date(pezzi):
    o = []
    for w, a, b in pezzi:
        if len(w) > 40 or re.search(r'\d[.,]\d{3}', w): continue
        for m in re.finditer(r'(?<!\d)(20[12]\d)(?!\d)|(?<=\d[./-]\d\d[./-])(\d\d)(?!\d)', w):
            y = int(m.group(1) or '20' + m.group(2))
            if 2018 <= y <= 2027: o.append((y, a + (b - a) * m.end() / max(len(w), 1)))
    return o


def prova(R, ora, prima, p, y):
    """'bene', 'scambiate' o 'non si capisce'"""
    for u in (1, 1e3, 1e6):
        x, z = ora / u, prima / u
        for i, (q, pezzi) in enumerate(R):
            if q != p: continue
            t = ' '.join(w for w, _, _ in pezzi)
            if not (ha(t, round(x, 1) if u == 1e6 else round(x)) and ha(t, round(z, 1) if u == 1e6 else round(z))): continue
            dove = {}
            for k, v in (('ora', x), ('prima', z)):
                v = round(v, 1) if u == 1e6 else round(v); c = [(a, b) for w, a, b in pezzi if ha(w, v)]
                if c: dove[k] = c[0]
            if len(dove) < 2 or dove['ora'] == dove['prima']:
                f = [t.find(next((s for s in __import__('conferma').forme(round(v, 1) if u == 1e6 else round(v)) if s in t), '\0')) for v in (x, z)]; ordine = f[0] < f[1]
            else: ordine = dove['ora'][0] < dove['prima'][0]
            for j in range(i - 1, max(-1, i - 160), -1):
                if p - R[j][0] > 2: break
                d = date(R[j][1])
                if len({a for a, _ in d}) >= 2 and {y, y - 1} <= {a for a, _ in d}:
                    d.sort(key=lambda s: s[1]); primo = next(a for a, _ in d if a in (y, y - 1)); return 'bene' if (primo == y) == ordine else f'scambiate? intestazione p{R[j][0]}: ' + ' '.join(w for w, _, _ in R[j][1])[:90] + ' | ' + t[:90]
                if len(d) == 1 and j and R[j][0] == R[j - 1][0]: # date su due righe vicine
                    e = date(R[j - 1][1])
                    if len(e) == 1 and {d[0][0], e[0][0]} == {y, y - 1}: s = sorted(d + e, key=lambda s: s[1]); return 'bene' if (s[0][0] == y) == ordine else f'scambiate? p{R[j][0]} {t[:90]}'
    return 'non si capisce'


if __name__ == '__main__':
    D = {}
    for f in ('data/bilanci-brevi.json',): D.update(json.load(open(f))['aziende'])
    L = []
    if len(sys.argv) > 2:
        for n, a in json.load(open(sys.argv[2])).items(): M = {'k': 1e3, 'mln': 1e6, 'eur': 1}[a['unita']]; L.append((n, a['url'], int(a['anno']), [(v, a['voci'][v][0] * M, a['voci'][v][1] * M, a['voci'][v][2]) for v in ('ricavi', 'utile') if v in a['voci'] and a['voci'][v][1] is not None]))
    else:
        for s, b in D.items():
            if sys.argv[1] != 'tutte' and s not in sys.argv[1].split(','): continue
            y = max(b['cifre']); q = b['cifre'][y]; z = b['cifre'].get(str(int(y) - 1), {}); L.append((s, b['documenti'][y]['pdf'], int(y), [(v, q[v]['v'], z[v]['v'], q[v]['p']) for v in ('ricavi', 'utile') if v in q and v in z]))
    conta = {}
    for n, u, y, voci in L:
        try: R = righe_b(file_di(u))
        except Exception as e: print('##', n, 'non letto', str(e)[:50]); continue
        e = [(v, prova(R, a, b, p, y)) for v, a, b, p in voci]; k = 'scambiate' if any('scambiate' in x for _, x in e) else 'bene' if any(x == 'bene' for _, x in e) else 'non si capisce'; conta[k] = conta.get(k, 0) + 1
        if k != 'bene': print('##', n, y, k, [x for x in e if x[1] != 'bene'])
    print(conta)
