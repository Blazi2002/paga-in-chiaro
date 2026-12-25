#!/usr/bin/env python3
"""Perché le cifre non sono quelle dei giornali (Christian, 25/12, 00:39). Per ogni gruppo cerca nel prospetto:
 - l'utile del solo gruppo, senza la parte dei soci di minoranza: vale solo se gruppo + terzi fa l'utile che pubblichiamo;
 - il totale dei ricavi con gli altri proventi, se è diverso: vale solo se le righe in mezzo sommate danno quel totale.
Due letture (MuPDF e pdftotext) devono dare le stesse righe. Uso: quote.py nome,nome|tutte   (documenti in AZ_CACHE)"""
import base64, gzip, json, re, sys
from civile import cifra, dividi, righe_a, righe_b
from conferma import file_di
from prove import colonna, in_colonna, somma

T = re.compile(r'\bterz[io]|minoran|non[- ]?controlling|minorit|third part', re.I)
G = re.compile(r'gruppo|azionisti|soci\b|capogruppo|controllante|owners|shareholders|parent|group|equity holders|attribuibil|attributable|pertinenza|spettant', re.I)
NO = re.compile(r'complessiv|comprehensive|per azione|per share|cedol|continu|patrimonio', re.I)
TOT = re.compile(r'^tot(?:ale|al)?\b.{0,12}(?:ricavi|revenue|proventi operativi|net revenue)|^(?:total )?(?:net )?revenues? and (?:other )?(?:operating )?income|^ricavi e (?:altri )?proventi', re.I)


def numeri(t):
    o = []
    for m in re.finditer(r'\(?[-–−]?\s?\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?\)?|\(?[-–−]?\s?\d+(?:[.,]\d{1,2})?\)?', t):
        x = m.group(); neg = x.startswith('(') or re.match(r'[-–−]', x); y = re.sub(r'[^\d.,]', '', x)
        if re.fullmatch(r'\d{1,3}(?:[.,]\d{3})+', y): v = float(re.sub(r'[.,]', '', y))
        elif re.fullmatch(r'\d{1,3}(?:[.,]\d{3})+[.,]\d{1,2}', y): d = re.search(r'[.,](\d{1,2})$', y); v = float(re.sub(r'[.,]', '', y[:d.start()]) + '.' + d.group(1))
        else: v = float(y.replace(',', '.'))
        o.append(-v if neg else v)
    return o


def testo(R): return [(p, re.sub(r'\s+', ' ', ' '.join(w for w, _, _ in r))) for p, r in R]


def utile(R, v, p):
    """(utile del gruppo, terzi, pagina, unità) se la somma torna"""
    out = []
    for q in (p, p + 1, p - 1):
        l = [(t, numeri(t)) for z, t in R if z == q and not NO.search(t)]; g = [(t, n) for t, n in l if G.search(t) and not T.search(t) and n]; m = [(t, n) for t, n in l if T.search(t) and n]
        for u in (1, 1e3, 1e6):
            x = v / u; tol = 1.01 if u < 1e6 else 0.11 if x != int(x) or any(z != int(z) for _, n in g for z in n) else 1.01
            for tg, ng in g:
                for tm, nm in m:
                    for a in ng:
                        for b in nm:
                            if not b or abs(b) < 1e-9 or abs(a) < 0.3 * abs(x) or abs(a) == abs(b): continue
                            if (abs(a + b - x) <= tol or abs(a - b - x) <= tol) and abs(a - x) > 0.5 * tol: out.append((a * u, (x - a) * u, q, tg[:80], tm[:80]))
        if out: break
    k = {round(o[0]) for o in out}; return out[0] if len(k) == 1 else None


def ricavi(R, v, p):
    t = testo(R)
    for i, (q, x) in enumerate(t):
        if q != p: continue
        for u in (1, 1e3, 1e6):
            b = colonna(R, i, v / u)
            if b is None: continue
            for j in range(i + 1, min(i + 8, len(R))):
                if R[j][0] != p: break
                w = in_colonna(R[j][1], b)
                if w is None or not TOT.search(t[j][1]): continue
                r = [in_colonna(R[k][1], b) for k in range(i + 1, j)]
                if w > v / u * 1.0005 and [z for z in r if z] and somma(r, w, v / u): return (w * u, q, t[j][1][:80])
    return None


ALTRI = re.compile(r'^(?:\d+[.)] )?(?:altri (?:ricavi|proventi)|other (?:operating )?(?:income|revenue|proceeds))', re.I)


def altri(R, v, p):
    """(altri proventi, pagina, etichetta) scritti subito sotto le vendite, nella stessa colonna"""
    t = testo(R)
    for i, (q, x) in enumerate(t):
        if q != p: continue
        for u in (1, 1e3, 1e6):
            b = colonna(R, i, v / u)
            if b is None: continue
            for j in range(i + 1, min(i + 4, len(R))):
                w = in_colonna(R[j][1], b) if R[j][0] == p else None
                if w is None: continue
                return (w * u, q, t[j][1][:60]) if ALTRI.search(t[j][1]) and 0 < w < v / u * 0.5 else None
    return None


if __name__ == '__main__':
    D = {}
    for f in ('data/bilanci.json', 'data/bilanci-brevi.json'): D.update(json.load(open(f))['aziende'])
    nomi = [s for s, b in D.items() if b['perimetro'] == 'gruppo'] if sys.argv[1] == 'tutte' else sys.argv[1].split(','); out = {}
    for s in nomi:
        if '--guarda' in sys.argv: # le righe da leggere a occhio: dopo i ricavi, e gruppo/terzi vicino all'utile
            b = D[s]; y = max(b['cifre']); c = b['cifre'][y]; print('==', s, y)
            for voce in ('ricavi', 'utile'):
                if not c.get(voce, {}).get('p'): continue
                try: t = testo(righe_b(file_di(b['documenti'][c[voce]['doc']]['pdf'])))
                except Exception as e: print('  non letto'); continue
                v = c[voce]['v']; p = c[voce]['p']; pag = [x for q, x in t if q == p]
                if voce == 'ricavi':
                    i = next((i for i, x in enumerate(pag) if any(abs(n * u - v) < max(u, 1) * 1.01 for n in numeri(x) for u in (1, 1e3, 1e6) if n > 9)), None); print('\n'.join('  R ' + x[:120] for x in pag[i:i + 7]) if i is not None else '  R non trovata')
                else: print('\n'.join(f'  U{q} {x[:130]}' for q, x in t if p - 1 <= q <= p + 1 and (T.search(x) or re.search('pertinenza|attribu|spettan|del gruppo', x, re.I)) and numeri(x) and not NO.search(x)))
            continue
        b = D[s]; y = max(b['cifre']); c = b['cifre'][y]; o = out[s] = {'anno': y}
        for voce, fa in (('utile', utile), ('ricavi', ricavi), ('altri', altri)):
            nota, voce = voce, 'ricavi' if voce == 'altri' else voce
            if voce not in c or not c[voce].get('p'): continue
            try: f = file_di(b['documenti'][c[voce]['doc']]['pdf']); B = righe_b(f); A = righe_a(f)[0]
            except Exception as e: o[nota] = f'non letto {str(e)[:50]}'; continue
            x = fa(testo(B) if voce == 'utile' else B, c[voce]['v'], c[voce]['p']); z = fa(testo(A) if voce == 'utile' else A, c[voce]['v'], c[voce]['p'])
            o[nota] = x if x and z and round(x[0]) == round(z[0]) else ['una lettura sola', x or z] if x or z else None
        print(s, json.dumps(o, ensure_ascii=False)[:400])
    if '--guarda' in sys.argv: sys.exit()
    print('@@INIZIO@@'); print(base64.b64encode(gzip.compress(json.dumps(out).encode())).decode()); print('@@FINE@@')
