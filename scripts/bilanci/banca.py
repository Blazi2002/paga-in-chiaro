#!/usr/bin/env python3
"""Lettore dei bilanci delle banche: schema obbligatorio della Banca d'Italia (circolare 262), uguale per tutte, dalle BCC ai gruppi grandi.
Voci: 120 margine di intermediazione, 160/190 a) spese per il personale, 300/330 utile, 12.2 numero medio dei dipendenti per categoria.
Due letture (pdftotext e MuPDF) più una prova diversa per ogni cifra: margine uguale alla somma delle voci 30-110 o scritto anche in un'altra pagina;
utile uguale nello stato patrimoniale; spese per il personale uguali al totale della tabella 10.1 o in un'altra pagina; dipendenti uguali alla somma delle categorie.
L'unità (euro o migliaia) deve dare un costo a persona possibile. Uso: banca.py <file.pdf> -> una riga JSON"""
import json, re, sys
from civile import DATA, cifra, dividi, quanti, righe_a, righe_b

V = {'interesse': r'^(?:30\.?)?\s*margine d.\s?interesse', 'comm': r'^(?:60\.?)?\s*commissioni nette', 'div': r'^(?:70\.?)?\s*dividendi e proventi', 'neg': r'^(?:80\.?)?\s*risultato netto dell.attivit. di negoz', 'cop': r'^(?:90\.?)?\s*risultato netto dell.attivit. di copert',
     'ces': r'^(?:100\.?)?\s*util[ei] ?\(?perdit[ae]\)? da cessione o riacquisto', 'fv': r'^(?:110\.?)?\s*risultato netto delle altre attivit', 'margine': r'^(?:1[24]0\.?)?\s*margine d.\s?intermediazione', 'personale': r'^(?:1[5-9]0\.?)?.{0,28}\ba\)\s*spese per il personale',
     'utile': r'^(?:3[0-3]0\.?)?\s*(?:utile|perdita|risultato)\s*(?:\(perdita\)|/\s*\(?perdita\)?|\(utile\))?\s*(?:d.|dell.)\s?(?:esercizio|periodo)'}
V = {k: re.compile(x, re.I) for k, x in V.items()}
NO = re.compile(r'pertinenza|per azione|al lordo|al netto delle imposte|prima|operativit|complessiv', re.I)


def conti(R):
    """i conti economici completi del documento: [{pagina, anni, voci, cons}]"""
    per = {}
    for i, (p, r) in enumerate(R): per.setdefault(p, []).append((i, r))
    out = []
    for p, l in per.items():
        q = {}; col = None; testo = [re.sub(r'\s+', ' ', ' '.join(w for w, _, _ in r)) for _, r in l]
        aperta = None
        for (i, r), t in zip(l, testo):
            y = [int(m.group(1) or m.group(2)) for m in (DATA.search(w) for w, _, _ in r) if m]
            if not col and len(y) == 2 and abs(y[0] - y[1]) == 1 and not re.search(r'\d\.\d{3}', t): col = y
            et, num = dividi(r)
            if not num: aperta = next((k for k, rx in V.items() if k not in q and k in ('fv', 'ces', 'neg', 'cop') and rx.search(et)), aperta if aperta and not re.match(r'\d{2,3}\.', et) else None); continue
            if len(num) not in (2, 3): continue
            if aperta and aperta not in q and not re.match(r'(?:\d{2,3}\.|[abc]\))', et) and len(num) >= 2:
                try: q[aperta] = [cifra(num[-2][0]), cifra(num[-1][0])]
                except ValueError: pass
                aperta = None; continue
            if len(num) == 3: num = num[1:] if re.fullmatch(r'\d{1,2}', num[0][0]) else num[:2]
            for k, rx in V.items():
                if k not in q and rx.search(et) and not (k == 'utile' and NO.search(et)):
                    try: q[k] = [cifra(num[0][0]), cifra(num[1][0])]
                    except ValueError: pass
                    break
        if not col:  # date su due righe o solo l'anno
            y = [int(a) for a in re.findall(r'\b(20[12]\d)\b', ' '.join(testo[:8]))]; y = [a for j, a in enumerate(y) if a not in y[:j]]
            if len(y) >= 2 and abs(y[-1] - y[-2]) == 1: col = y[-2:]
        if 'margine' in q and 'interesse' in q and 'comm' in q and col: out.append({'p': p, 'anni': col, 'v': q, 'cons': bool(re.search('consolidat', ' '.join(testo[:6]), re.I)), 'i': l[-1][0]})
    # l'utile e le spese per il personale a volte sono nella pagina dopo
    for c in out:
        for k in ('personale', 'utile'):
            if k in c['v']: continue
            for i, (p, r) in enumerate(R[c['i'] + 1:c['i'] + 60]):
                if p > c['p'] + 1: break
                et, num = dividi(r)
                if len(num) == 3 and re.fullmatch(r'\d{1,2}', num[0][0]): num = num[1:]
                if len(num) == 2 and V[k].search(et) and not (k == 'utile' and NO.search(et)): c['v'][k] = [cifra(num[0][0]), cifra(num[1][0])]; c.setdefault('pag', {})[k] = p; break
    return [c for c in out if 'personale' in c['v'] and 'utile' in c['v']]


def medi(R):
    """tabelle 12.2: [(numeri, pagina)] solo se dirigenti + quadri + resto danno il totale"""
    T = [(p, re.sub(r'\s+', ' ', ' '.join(w for w, _, _ in r))) for p, r in R]; out = []
    for i, (p, x) in enumerate(T):
        if not re.search(r'numero medio de. dipendenti (?:per|ripartit|suddivis)', x, re.I) or re.search(r'\.{5}', x): continue
        c = {}; an = None
        for q, y in T[i:i + 22]:
            m = re.match(r'^(.*?)((?:\s[-–]?\d[\d.,]*|\s[-–])+)$', ' ' + y); n = quanti(m.group(2)) if m else []; e = (m.group(1) if m else y).lower()
            ya = [int(a) for a in re.findall(r'\b(20[12]\d)\b', y)]
            if not an and len(ya) == 2 and not re.search('dirigenti|quadri', e): an = ya; continue
            if re.search(r'^\s*(?:a\)?\.?|-|•|–)?\s*dirigenti', e): c['a'] = n
            elif re.search('quadri', e) and 'di cui' not in e: c['b'] = n
            elif re.search(r'restante personale|altro personale dip|aree professionali|impiegati', e): c['c'] = n
            elif re.search(r'personale dipendente|dipendenti|altro personale|total', e) and n: c.setdefault('righe', []).append((n, q))
            if len(c) >= 4 and re.search('^ ?total', e): break
        if all(k in c and c[k] for k in 'abc'):
            z = min(len(c[k]) for k in 'abc'); s = [c['a'][j] + c['b'][j] + c['c'][j] for j in range(z)]
            ok = next(((n, q) for n, q in c.get('righe', []) if len(n) >= z and all(abs(n[j] - s[j]) <= 1.01 for j in range(z))), None)  # vale il numero scritto, non la nostra somma (24/12: Volksbank 1.316, non 1.317)
            if z >= 1: out.append({'numeri': (ok[0] if ok else s)[:2], 'p': ok[1] if ok else p, 'torna': ok is not None, 'anni': an})
    vis = []; return [x for x in out if not (x['numeri'] in vis or vis.append(x['numeri']))]


def altrove(R, v, p, rx):
    F = [f'{abs(v):,.0f}'.replace(',', '.')] + ([f'{abs(v) / 1000:,.0f}'.replace(',', '.')] if abs(v) >= 1e7 else [])
    f = '|'.join(re.escape(x) for x in F if len(x) >= 5)
    if not f: return None
    for q, r in R:
        t = ' '.join(w for w, _, _ in r)
        if q != p and rx.search(t) and re.search(r'(?<![\d.,])(?:' + f + r')(?![\d]|[.,]\d{3})', t): return q
    return None


def banca(f):
    A, t = righe_a(f)
    if len(t.strip()) < 3000: return {'no': 'senza testo (scansione)'}
    a = conti(A)
    if not a: return {'no': 'non è lo schema delle banche'}
    B = righe_b(f); b = conti(B); ma, mb = medi(A), medi(B); mm = [x for x in ma if any(x['numeri'] == y['numeri'] for y in mb)]
    vis = []; a = [c for c in a if not (c['v']['margine'] in vis or vis.append(c['v']['margine']))]; o = {'conti': [], 'banca': True, 'tabelle': [[x['numeri'], x['p'], x['torna']] for x in mm], 'pagine': t.count('\f')}
    y = max(max(c['anni']) for c in a); a = [c for c in a if max(c['anni']) == y]
    for k, c in enumerate(a):
        d = next((x for x in b if x['v']['margine'] == c['v']['margine'] and x['anni'] == c['anni']), None); z = {'cons': c['cons'], 'anni': c['anni'], 'p': c['p'], 'cifre': {}, 'prove': {}}
        if not d: z['no'] = 'le due letture non coincidono'; o['conti'].append(z); continue
        for v in ('margine', 'personale', 'utile'):
            if d['v'].get(v) != c['v'][v]: continue
            pag = c.get('pag', {}).get(v, c['p']); pr = [None, None]
            for j in (0, 1):
                x = c['v'][v][j]
                if v == 'margine':
                    s = sum(c['v'].get(q, [0, 0])[j] for q in ('interesse', 'comm', 'div', 'neg', 'cop', 'ces', 'fv'))
                    if abs(s - x) <= 3: pr[j] = 'somma delle voci da 30 a 110'
                rx = {'margine': re.compile(r'margine d.\s?intermediazione|totale', re.I), 'personale': re.compile(r'personale|totale', re.I), 'utile': re.compile(r'utile|perdita|risultato', re.I)}[v]
                if not pr[j]:
                    q = altrove(B, x, pag, rx); pr[j] = q and f'stessa cifra a pagina {q}'
            z['cifre'][v] = [abs(n) if v == 'personale' else n for n in c['v'][v]] + [pag]; z['prove'][v] = pr
        # la tabella dei dipendenti del conto è quella che sta tra questo conto e il successivo: prima il gruppo con le sue note, poi la banca
        dopo = min([e['p'] for e in a if e['p'] > c['p']], default=1e9); m = [x for x in mm if c['p'] < x['p'] < dopo]; m = m[0] if len(m) == 1 else None
        if m: z['medi'] = [m['numeri'], m['p'], m['torna'], m['anni']]
        o['conti'].append(z)
    return o


if __name__ == '__main__': print(json.dumps(banca(sys.argv[1]), ensure_ascii=False))
