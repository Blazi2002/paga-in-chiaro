#!/usr/bin/env python3
"""Seconda lettura delle cifre lette a occhio (sources/aziende/occhio/*.json): MuPDF deve trovare, nella pagina indicata, una riga con tutte e due le
cifre (anno e anno prima) e un'etichetta della stessa famiglia. Stampa OK o NO per ogni voce. Per i dipendenti stampa anche le righe sopra: anno e
significato si guardano a occhio. Uso: conferma.py elenco.json | conferma.py --guarda guarda.json   (documenti già scaricati in AZ_CACHE)"""
import hashlib, json, os, re, sys
from urllib.parse import urlparse
from civile import righe_b

ET = {'ricavi': r'ricav|revenue|sales|proventi|produzione|premi|margine di intermediazione|fatturat', 'utile': r'utile|risultato|perdita|profit|result|income|earning|avanzo', 'personale': r'personale|lavoro|personnel|staff|employee|labou?r|benefi|payroll', 'patrimonio': r'patrimonio|equity'}


def file_di(u):
    e = re.search(r'\.(\w{2,5})$', urlparse(u).path); return f"{os.environ.get('AZ_CACHE', 'az-cache')}/{urlparse(u).netloc}/{hashlib.sha1(u.encode()).hexdigest()[:20]}{e.group(0) if e else ''}"


def forme(v):
    a = abs(v); n = f'{a:,.0f}' if float(a).is_integer() else f'{a:,.1f}'; m = f'{a:,.2f}'; o = {n, m, n.replace(',', '\0').replace('.', ',').replace('\0', '.'), m.replace(',', '\0').replace('.', ',').replace('\0', '.')}
    return o | {str(int(a))} if float(a).is_integer() else o


def ha(t, v): return any(re.search(r'(?<![\d.,])' + re.escape(x) + r'(?![\d]|[.,]\d{3})', t) for x in forme(v))


def righe(u, cache={}):
    if u not in cache: cache[u] = [(p, re.sub(r'\s+', ' ', ' '.join(w for w, _, _ in r))) for p, r in righe_b(file_di(u))]
    return cache[u]


if __name__ == '__main__':
    if sys.argv[1] == '--guarda':
        for n, u, p in json.load(open(sys.argv[2])):
            try: R = righe(u)
            except Exception as e: print('##', n, 'non letto', str(e)[:60]); continue
            pag = [p] if p else []
            if not p:
                for i, (q, x) in enumerate(R):
                    if re.search(r'numero medio|organico medio|average number|headcount|organico al|totale dipendenti|dipendenti al', x, re.I) and re.search(r'\d{3}', ' '.join(y for _, y in R[i:i + 10])) and q not in pag and not re.search('azioni|shares|formazione', x, re.I): pag.append(q)
            print('##', n)
            for q in pag[:3]:
                k = [i for i, (z, x) in enumerate(R) if z == q and re.search(r'medio|average|organico|headcount|dipendent|employees|totale?\b|dirigenti|managers|operai|white|blue|ricavi|revenue|personale|risultat|utile|20(?:24|25)', x, re.I) and len(x) < 140]
                for i in k[:16]: print(' ', q, R[i][1][:110])
        sys.exit()
    esito = {}
    for n, a in json.load(open(sys.argv[1])).items():
        try: R = righe(a['url'])
        except Exception as e: print('##', n, 'non letto', str(e)[:60]); continue
        o = esito[n] = {}
        for v, (ora, prima, p, et, *_) in a['voci'].items():
            l = [(i, x) for i, (q, x) in enumerate(R) if q == p and ha(x, ora) and (prima is None or ha(x, prima))]
            buone = [x for i, x in l if v not in ET or re.search(ET[v], x, re.I) or re.search(ET[v], R[i - 1][1], re.I)]; o[v] = bool(buone)
            if not buone: print('NO', n, v, ora, prima, 'pagina', p, '| simili:', [x[:80] for q, x in R if q == p and ha(x, ora)][:2])
            elif v not in ET:
                i = next(i for i, x in l if x in buone); print('DIP', n, ora, prima, '|', ' / '.join(x[:60] for q, x in R[max(0, i - 9):i + 1] if q == p)[-420:])
        print('OK' if all(o.values()) else '--', n, sum(o.values()), 'su', len(o))
    print('@@INIZIO@@'); import base64, gzip; print(base64.b64encode(gzip.compress(json.dumps(esito).encode())).decode()); print('@@FINE@@')
