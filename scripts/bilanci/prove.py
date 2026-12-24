#!/usr/bin/env python3
"""La prova diversa (Christian, 24/12, 22:35): pdftotext e MuPDF hanno la stessa regola, se scelgono la riga sbagliata sbagliano insieme. Per ogni cifra
che ha solo le loro due letture si cerca una prova che non dipende dalla riga scelta:
 - somma: le altre righe della stessa colonna, sommate, danno il totale scritto nel bilancio;
 - altra pagina: la stessa cifra scritta in un'altra pagina, accanto a parole della stessa voce.
Stampa le prove trovate, un pezzo di testo su cosa fa la società (per il settore) e, con --strisce, le fotografie delle righe da leggere a occhio.
Uso: prove.py [--strisce azienda:voce:anno,...]   (documenti già in AZ_CACHE; legge data/bilanci-brevi.json)"""
import base64, gzip, json, re, sys
from itertools import combinations
from civile import cifra, dividi, righe_b
from conferma import file_di, forme, ha

VOCE = {'ricavi': re.compile(r'ricav|vendit|prestazion|fatturat|valore della produzione|^totale \(?a\)?', re.I), 'patrimonio': re.compile(r'patrimonio|mezzi propri|valore di fine|saldo|totale', re.I)}
NO = {'ricavi': re.compile(r'altri ricavi|costi|contribut|%', re.I), 'patrimonio': re.compile(r'fondo|debiti|attivo|passivo e', re.I)}
FA = re.compile(r'(?:la|vostra|nostra) (?:societ|azienda|cooperativa|fondazione)[^.]{0,60}(?:svolge|opera|gestisce|si occupa|ha per oggetto|eroga|esercita)|oggetto sociale|attività svolt|attività prevalente|settore di attivit|ateco', re.I)


def tonda(a, b): return abs(a - b) <= 2


def somma(val, tot, resto):
    """le cifre `val` che insieme a `resto` danno `tot`: tutte, o tutte meno pochi «di cui»"""
    m = tot - resto; val = [x for x in val if x]
    if tonda(m, 0): return True
    if not val: return False
    s = sum(val)
    for k in range(0, min(4, len(val))):
        if len(val) > 16 and k > 2: break
        if any(tonda(s - sum(c), m) for c in combinations(val, k)): return True
    return False


def colonna(R, i, v):
    """posizione del bordo destro della cifra v nella riga i"""
    for w, b in dividi(R[i][1])[1]:
        try:
            if tonda(abs(cifra(w)), abs(v)): return b
        except ValueError: pass
    return None


def in_colonna(riga, b):
    o = []
    for w, c in dividi(riga)[1]:
        if abs(c - b) < 14:
            try: o.append(cifra(w))
            except ValueError: pass
    return o[0] if len(o) == 1 else None


def prova(R, voce, v, p):
    righe = [(q, re.sub(r'\s+', ' ', ' '.join(w for w, _, _ in r))) for q, r in R]
    qui = [i for i, (q, t) in enumerate(righe) if q == p and ha(t, v) and VOCE[voce].search(t)]
    for i in qui:
        b = colonna(R, i, v)
        if b is None: continue
        if voce == 'ricavi' and re.search(r'totale (?:del )?valore della produzione|^totale \(?a\)?', righe[i][1], re.I):
            # ricavi e contributi insieme: la cifra è già il totale. Meno i costi deve dare la differenza scritta sotto, oppure le voci sopra devono sommare
            vic = range(i + 1, min(i + 75, len(R))); c = [in_colonna(R[j][1], b) for j in vic if re.search(r'totale (?:dei )?costi della produzione|^totale \(?b\)?', righe[j][1], re.I)]; dif = [in_colonna(R[j][1], b) for j in vic if re.search(r'differenza', righe[j][1], re.I)]
            if any(x is not None and y is not None and tonda(v - abs(x), y) for x in c for y in dif): return 'meno i costi della produzione dà la differenza scritta nel bilancio'
            j0 = next((j for j in range(i - 1, max(-1, i - 25), -1) if re.search(r'ricavi delle vendite', righe[j][1], re.I)), None)
            if j0 is not None and somma([in_colonna(R[j][1], b) for j in range(j0, i)], v, 0): return 'le voci del valore della produzione, sommate, danno il totale'
        elif voce == 'ricavi':
            fine = next((j for j in range(i + 1, min(i + 45, len(R))) if re.search(r'totale (?:del )?valore della produzione|^totale \(?a\)?$', righe[j][1], re.I) and in_colonna(R[j][1], b) is not None), None)
            if fine and somma([in_colonna(R[j][1], b) for j in range(i + 1, fine)], in_colonna(R[fine][1], b), v): return 'le voci del valore della produzione, sommate, danno il totale'
        else:
            j0 = next((j for j in range(i - 1, max(-1, i - 45), -1) if re.search(r'patrimonio netto', righe[j][1], re.I)), max(0, i - 30))
            if somma([in_colonna(R[j][1], b) for j in range(j0, i)], v, 0): return 'capitale, riserve e utile, sommati, danno il totale'
    for i, (q, t) in enumerate(righe):
        if q == p or not ha(t, v): continue
        vicino = t if re.search(r'[a-z]{4}', t, re.I) else ' '.join(x for z, x in righe[max(0, i - 2):i] if z == q) + ' ' + t
        if VOCE[voce].search(vicino) and not NO[voce].search(vicino): return f'stessa cifra a pagina {q}'
    return None


def striscia(f, p, v, anno):
    import fitz
    pag = fitz.open(f)[p - 1]; r = next((x for s in sorted(forme(v), key=len, reverse=True) if len(s) > 4 for x in pag.search_for(s)), None)
    if not r: return None
    d = [x for y in (anno, str(int(anno) - 1)) for x in pag.search_for(y) if x.y0 < r.y0 - 5]; top = max((x.y0 for x in d), default=None); w = pag.rect.width
    im = [pag.get_pixmap(dpi=95, colorspace=fitz.csGRAY, clip=fitz.Rect(0, max(0, r.y0 - 26), w, r.y1 + 24))]
    if top is not None: im.insert(0, pag.get_pixmap(dpi=95, colorspace=fitz.csGRAY, clip=fitz.Rect(0, top - 4, w, top + 14)))
    return [base64.b64encode(x.tobytes('png')).decode() for x in im]


if __name__ == '__main__':
    D = json.load(open('data/bilanci-brevi.json'))['aziende']; out = {}
    if '--strisce' in sys.argv:
        for k in sys.argv[sys.argv.index('--strisce') + 1].split(','):
            s, voce, a = k.split(':'); x = D[s]['cifre'][a][voce]
            try: out[k] = striscia(file_di(D[s]['documenti'][x['doc']]['pdf']), x['p'], x['v'], a)
            except Exception as e: out[k] = None; print('no', k, str(e)[:80])
    else:
        for s, b in D.items():
            if not any(x['letture'] == ['pdftotext', 'MuPDF'] for l in b['cifre'].values() for x in l.values()): continue
            u = b['documenti'][max(b['documenti'])]['pdf']
            try: R = righe_b(file_di(u))
            except Exception as e: print('non letto', s, str(e)[:60]); continue
            o = out[s] = {'prove': {}, 'fa': []}
            for a, l in b['cifre'].items():
                for voce, x in l.items():
                    if voce in VOCE and x['letture'] == ['pdftotext', 'MuPDF']: o['prove'][f'{voce}:{a}'] = prova(R, voce, x['v'], x['p'])
            T = [re.sub(r'\s+', ' ', ' '.join(w for w, _, _ in r)) for _, r in R]
            for i, t in enumerate(T):
                if FA.search(t) and len(o['fa']) < 4: o['fa'].append(' '.join(T[i:i + 3])[:260])
        t = [z for o in out.values() for z in o['prove'].values()]; print('cifre', len(t), 'con una prova diversa', sum(bool(z) for z in t))
    print('@@INIZIO@@'); z = base64.b64encode(gzip.compress(json.dumps(out).encode())).decode(); print('\n'.join(z[i:i + 4000] for i in range(0, len(z), 4000))); print('@@FINE@@')
