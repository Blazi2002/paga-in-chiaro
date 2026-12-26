#!/usr/bin/env python3
"""Lettore dei bilanci con lo schema del codice civile (art. 2424 e 2425): quelli di quasi tutte le società non quotate, delle partecipate e delle
cooperative. Due letture indipendenti con due programmi diversi, più i conti che il bilancio deve far tornare:
 A) pdftotext, riga per riga;   B) MuPDF, parola per parola, con la colonna dell'anno decisa dalla posizione sulla pagina.
Una cifra vale solo se A e B coincidono. Poi: utile uguale nel conto economico e nel patrimonio, personale uguale alla somma delle sue voci,
dipendenti uguali alla somma delle categorie. Uso: civile.py <file.pdf> -> una riga JSON"""
import json, os, re, subprocess, sys

NUM = r'\(?-?\d{1,3}(?:\.\d{3})+\)?|\(?-?\d+\)?'
NUMERO = re.compile(r'^\(?[-–−]?\s?\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?\)?-?$|^\(?[-–−]?\d+(?:,\d{1,2})?\)?$')
DATA = re.compile(r'(?:31[-/. ]12[-/. ]|31 dicembre |30[-/. ]0?[69][-/. ]|31[-/. ]0?[358][-/. ])(20\d\d)|^(?:anno |esercizio )?(20\d\d)$', re.I)
VOCI = {
    'ricavi': re.compile(r'^(?:A\)?\.?\s*)?1[).]?\s*(?:\(?\w?\)?\s*)?-?\s*ricavi (?:delle|da|per) vendite e (?:delle |da )?prestazioni|^ricavi delle vendite e delle prestazioni$|^totale ricavi delle vendite', re.I),
    'produzione': re.compile(r'^totale (?:del )?valore della produzione|^totale \(?a\)?$|^valore della produzione \(a\)$', re.I),
    'salari': re.compile(r'^(?:\w?9?\.?)?a\s?[).-]\s*salari e stipendi', re.I), 'oneri': re.compile(r'^(?:\w?9?\.?)?b\s?[).-]\s*oneri sociali', re.I),
'cde': re.compile(r'^c\)?, ?d\)?,? ?(?:ed? ?)?e\)? trattamento di fine rapporto', re.I), 'coltfr': re.compile(r'^(?:\w?9?\.?)?c\s?[).-].*(?:trattamento di fine rapporto)', re.I), 'quies': re.compile(r'^(?:\w?9?\.?)?d\s?[).-].*quiescenza', re.I), 'altripers': re.compile(r'^(?:\w?9?\.?)?e\s?[).-]\s*altri costi', re.I),
    'personale': re.compile(r'^totale (?:dei )?costi (?:per il|del) personale|^totale (?:per il |del )?personale', re.I),
    'utile': re.compile(r'^(?:\(?(?:\d\d|[IVX]{1,4}|[A-E])[).]?\s*)?[-–.)]*\s*(?:utile|perdita|risultato)(?: ?[(/-]+ ?(?:perdita|perdite|utile)\)?)? (?:dell.|di |d.)\s?esercizio', re.I),
    'patrimonio': re.compile(r'^totale (?:del )?patrimonio netto(?: \(?a\)?)?$', re.I),
    'attivo': re.compile(r'^totale (?:dell.)?\s?attivo', re.I), 'passivo': re.compile(r'^totale (?:del )?passivo', re.I),
}


def cifra(t):
    t = t.strip(); neg = t.startswith('(') or t.startswith(('-', '–', '−')) or t.endswith('-'); t = re.sub(r'[()\s–−-]', '', t).replace('.', '')
    if ',' in t: t = t.split(',')[0] if set(t.split(',')[1]) <= {'0'} else t.replace(',', '.')
    v = float(t); return -v if neg else v


def pulita(e): return re.sub(r'\s+', ' ', e.replace('’', "'").replace('`', "'")).strip(' .:')


# --- lettura A: pdftotext con le colonne
def righe_a(f):
    t = subprocess.run(['pdftotext', '-layout', f, '-'], capture_output=True).stdout.decode('utf8', 'replace'); out = []
    for p, pag in enumerate(t.split('\f'), 1):
        for r in pag.split('\n'):
            r = r.rstrip()
            if not r.strip(): continue
            pezzi = [(m.group(), m.start(), m.end()) for m in re.finditer(r'\S+(?: \S+)*', r)]; out.append((p, pezzi))
    return out, t


def dividi(pezzi):
    """etichetta e numeri in fondo alla riga, con la posizione del bordo destro"""
    num = []; p = [(w, a, b) for w, a, b in pezzi]
    while p:
        w, a, b = p[-1]
        if NUMERO.match(w): num.insert(0, (w, b)); p.pop(); continue
        if w in ('-', '–', '0'): num.insert(0, ('0', b)); p.pop(); continue
        k = w.split(' ')
        if len(k) > 1 and NUMERO.match(k[-1]) and '.' in k[-1]: num.insert(0, (k[-1], b)); p[-1] = (' '.join(k[:-1]), a, b - len(k[-1]) - 1); continue
        break
    return pulita(' '.join(x[0] for x in p)), num


# --- lettura B: MuPDF, parole con le coordinate
def righe_b(f):
    import fitz
    out = []; d = fitz.open(f)
    for p, pag in enumerate(d, 1):
        w = sorted(pag.get_text('words'), key=lambda x: ((x[1] + x[3]) / 2, x[0])); r = []; y = None
        for x in w:
            c = (x[1] + x[3]) / 2
            if y is not None and abs(c - y) > 3.2:
                if r: out.append((p, unisci(r)))
                r = []
            if not r: y = c
            r.append((x[4], x[0], x[2]))
        if r: out.append((p, unisci(r)))
    return out


def unisci(r):
    r = sorted(r, key=lambda x: x[1]); out = [r[0]]
    for w, a, b in r[1:]:
        if a - out[-1][2] < 9 and not NUMERO.match(w) and not (NUMERO.match(out[-1][0]) and '.' in out[-1][0]): out[-1] = (out[-1][0] + ' ' + w, out[-1][1], b)
        else: out.append((w, a, b))
    return out


def anni(testo):
    y = [int(a or b) for a, b in (m.groups() for m in (DATA.search(x) for x in testo) if m)]
    return y


def leggi(righe, passo):
    """{voce: {anno: (valore, pagina)}}: raccoglie tutte le righe con le etichette dello schema, poi sceglie il conto economico completo (ricavi, valore
    della produzione, personale, utile vicini tra loro). Se due conti completi dello stesso anno sono diversi il documento è ambiguo: 'multipli'"""
    col = None; H = []; pc = 0
    for n, (p, pezzi) in enumerate(righe):
        d = [(DATA.search(w), b) for w, a, b in pezzi if DATA.search(w) and len(w) < 26]
        # le colonne valgono per la pagina dell'intestazione e le tre dopo: un'intestazione vecchia di un altro prospetto scambia i due anni (25/12, Autostrade Alto Adriatico)
        if col and p - pc > 3: col = None
        if len(d) > 2 and not any(re.search(r'\d\.\d{3}', DATA.sub('', w)) for w, _, _ in pezzi): # «31.12.2025 | 31.12.2025 | 31.12.2024»: colonne parziali e totali dello stesso anno
            y = [int(m.group(1) or m.group(2)) for m, _ in d]; z = [y[0]]
            for k in y[1:]:
                if k != z[-1]: z.append(k)
            if len(z) == 2 and abs(z[0] - z[1]) == 1: d = [[q for q, k in zip(d, y) if k == z[0]][-1], [q for q, k in zip(d, y) if k == z[1]][-1]]
            else: col = None
        if len(d) == 2 and not any(re.search(r'\d\.\d{3}', DATA.sub('', w)) for w, _, _ in pezzi):
            y = [int(m.group(1) or m.group(2)) for m, _ in d]
            if abs(y[0] - y[1]) == 1: col = sorted([(y[0], d[0][1]), (y[1], d[1][1])], key=lambda c: c[1]); pc = p
        et, num = dividi(pezzi); t = et.lower()
        if not col or not num or len(num) > 4: continue
        if len(num) == 3: num = num[-2:] if re.fullmatch(r'\d{1,2}', num[0][0]) else num[:2]
        if len(num) == 4: num = num[:2]
        for v, rx in VOCI.items():
            if not rx.search(et): continue
            if v == 'utile' and re.search(r'prima|ante|preced|portat|per azione|terzi|complessiv|distribu|destina', t): continue
            if len(num) == 2: val = {col[0][0]: cifra(num[0][0]), col[1][0]: cifra(num[1][0])}
            else:
                vic = min(col, key=lambda c: abs(c[1] - num[0][1])); val = {vic[0]: cifra(num[0][0])} if abs(vic[1] - num[0][1]) <= passo else {}
            if val: H.append((n, p, v, val))
            break
    conti = []
    for n, p, v, val in H:
        if v != 'produzione': continue
        q = {'produzione': (p, val)}; vic = [h for h in H if set(h[3]) & set(val) and abs(h[1] - p) <= 2]
        for k, prima in (('ricavi', True), ('personale', False), ('utile', False)):
            c = [h for h in vic if h[2] == k and (0 < n - h[0] < 60 if prima else 0 < h[0] - n < 130)]
            if c: h = (max if prima else min)(c, key=lambda h: h[0]); q[k] = (h[1], h[3], h[0])
        if 'personale' in q:
            for k in ('salari', 'oneri', 'coltfr', 'quies', 'altripers', 'cde'):
                c = [h for h in vic if h[2] == k and 0 < q['personale'][2] - h[0] < 14]
                if c: q[k] = (c[-1][1], c[-1][3], c[-1][0])
        conti.append((len([k for k in q if k in ('ricavi', 'produzione', 'personale', 'utile')]) + (0.5 if 'salari' in q else 0), max(val), q))
    if not conti:
        o = {}
        for n, p, v, val in H:
            if v in ('personale', 'ricavi'): o.setdefault(v, {y: (x, p) for y, x in val.items()})
        return o
    m = max(c[0] for c in conti); top = [c for c in conti if c[0] == m]; ya = max(c[1] for c in top); top = [c for c in top if c[1] == ya]; q = top[0][2]
    o = {k: {y: (x, z[0]) for y, x in z[1].items()} for k, z in q.items()}
    if len({c[2]['produzione'][1].get(ya) for c in top}) > 1: o['multipli'] = {ya: (len(top), 0)}
    if 'utile' in q:
        u = o['utile_ce'] = o.pop('utile'); conf = {}
        for n, p, v, val in H:
            if v == 'utile' and n != q['utile'][2] and p != q['utile'][0]:
                for y, x in val.items():
                    if y in u and abs(abs(x) - abs(u[y][0])) <= 1: conf[y] = (x, p)
        o['utile_sp'] = conf
    pn = [h for h in H if h[2] == 'patrimonio' and ya in h[3]]
    if pn: h = min(pn, key=lambda h: abs(h[1] - q['produzione'][0])); o['patrimonio'] = {y: (x, h[1]) for y, x in h[3].items()}
    return o


CAT = r"(?:dirigent[ei]|quadr[oi]|impiegat[oiae]|opera[io]|altr[io](?: dipendenti| personale)?|apprendist[ai]|soc[io](?: lavoratori| dipendenti)?|collaborator[ie]|educator[ie]|autist[ai]|insegnanti|docenti|tecnic[oi]|infermier[ie]|ausiliar[ie]|lavorator[ie](?: a domicilio| subordinati)?|medic[io]|farmacist[ai]|intermed[io]|tempi? determinat[oi]|amministrativ[oi]|conducenti|viaggianti|personale [a-z ]{3,30}|area [a-z ]{3,25}|equiparat[io])"
RIGA = re.compile(r"^[\W_]*(?:n\.? ?)?(" + CAT + r")\b([^\d]{0,45}?)[:.]?\s*(?:n\.?\s*)?((?:[-–]?\d[\d.,]*|[-–])(?:\s+(?:[-–+]?\s?\d[\d.,]*|[-–]))*)\s*(?:unit.)?$", re.I)
TOT = re.compile(r"^[\W_]*(?:in )?totale?(?: (?:media|medio|n\.?|numero|complessivo|generale|dipendenti|organico|personale|occupati|addetti|unit.|dei|del|medi))*[^\w\d]*(?:n\.?\s*)?((?:\d[\d.,]*)(?:\s+(?:[-–+]?\s?\d[\d.,]*|[-–]))*)\s*(?:unit.)?$", re.I)


def quanti(t):
    o = []
    for x in re.findall(r'[-–+]?\s?\d[\d.,]*|[-–]', t):
        x = x.replace(' ', '').replace('–', '-').lstrip('+').rstrip('.,')
        if x == '-': o.append(0.0); continue
        g = x.startswith('-'); x = x.lstrip('-')
        if re.fullmatch(r'\d{1,3}(?:\.\d{3})+(?:,\d+)?', x): x = x.replace('.', '').replace(',', '.')
        elif re.fullmatch(r'\d+[.,]\d{1,2}', x): x = x.replace(',', '.')
        elif not x.isdigit(): return []
        o.append(-float(x) if g else float(x))
    return o


# tabelle che contano solo una parte delle persone o i movimenti dell'anno (24/12: Irisacqua, 72 uomini presi per 102 dipendenti)
PARTE = re.compile(r'uomini|donne|maschi|femmin|sesso|\bgenere\b|\bet[àa]\b|turn ?over|entrat[ei]|uscit[ei]|cessa|\bnuov[ei] assun|\bassunzion|part.?time|full.?time|infortun|\bformazion|\blaurea|diplom|titolo di studio|malatti|ore lavorate|interinal|somministra', re.I)


# chi non è dipendente ma a volte sta nella stessa tabella: con queste righe il totale non vale (Socioculturale, 26/12: 3.222 invece di 3.131)
ESTRANEI = re.compile(r'volontar|non lavorator|collaborator|liber[oi].?professionist|partit[ae] iva|stagist|tirocin|amministrator|autonomi\b|borsist|\bco\.? ?co\b', re.I)


def occupati(righe):
    """dipendenti: la tabella con le categorie e il totale, in verticale (una categoria per riga) o in orizzontale. Vale solo se la somma torna"""
    R = [(p, re.sub(r'\((\d[\d.,]*)\)', r'-\1', re.sub(r'\s+', ' ', ' '.join(w for w, _, _ in r))).strip()) for p, r in righe]; trovate = []
    contesto = lambda i: ' '.join(x for _, x in R[max(0, i - 16):i]).lower()
    for i, (p, x) in enumerate(R):
        m = TOT.match(x); n = quanti(m.group(1)) if m else []
        if n and 0 < n[0] < 200000:
            c = []; salti = 0; k = i - 1; altri = False
            while k >= 0 and i - k < 20 and salti < 3:
                q = RIGA.match(re.sub(r'\s+(?:di cui|cui) .*$', '', R[k][1])); v = quanti(q.group(3)) if q else []
                if v: c.append(v); salti = 0; altri |= bool(ESTRANEI.search(q.group(0)) and v[0] > 0)
                elif len(R[k][1]) < 4 or re.search('di cui', R[k][1], re.I): pass
                else: salti += 1
                k -= 1
            t = contesto(i); vicino = ' '.join(y for _, y in R[max(0, k - 1):i + 1])
            ufficiale = any(re.fullmatch(r'(?:n\.? ?medio|numero medio|organico medio)', y, re.I) for _, y in R[max(0, k):i])  # la tabella del formato ufficiale
            if c and not altri and (ufficiale or not PARTE.search(vicino)) and re.search(r'numero medio|occupazion|organico|dipendenti|forza lavoro|personale in', t) and not re.search(r'salari|oneri sociali|compenso', ' '.join(y for _, y in R[max(0, i - 8):i]).lower()):
                z = min(len(n), min(len(v) for v in c)); s = [sum(v[j] for v in c) for j in range(z)]; torna = [abs(s[j] - n[j]) <= 1.01 for j in range(z)]
                an = re.findall(r'\b(20[12]\d)\b', ' '.join(y for _, y in R[max(0, k):i + 1])); trovate.append({'numeri': n, 'torna': torna, 'anni': an[:4], 'medio': bool(re.search(r'medi[oa]', t + x.lower())), 'p': p, 'v': (torna[0], bool(re.search('numero medio|organico medio|occupazion', t)), len(c))})
        m = re.match(r'^(?:numero medio|n\.? medio|dipendenti|media|organico medio|totale)[^\d]{0,25}((?:\d[\d.,]*|-)(?:\s+(?:\d[\d.,]*|-))+)$', x, re.I); n = quanti(m.group(1)) if m else []
        if len(n) >= 2 and 0 < n[-1] < 200000 and abs(sum(n[:-1]) - n[-1]) <= 1.01:
            t = ' '.join(y for _, y in R[max(0, i - 6):i]).lower()
            if len(re.findall(r'dirigenti|quadri|impiegati|operai', t)) >= 1 and 'totale' in t and not PARTE.search(t[-260:]): trovate.append({'numeri': [n[-1]], 'torna': [True], 'anni': [], 'medio': 'medio' in t + x.lower(), 'p': p, 'v': (True, True, len(n) - 1)})
        # livelli del contratto al posto delle categorie: una riga di soli numeri che chiude la tabella
        if re.fullmatch(r'(?:totale? ?)?\d[\d.,]*(?: [-–+]?\d[\d.,]*){1,3}', x, re.I) and re.search(r'organico|occupazion|numero medio|dipendenti', contesto(i)):
            n = quanti(x); c = []; k = i - 1
            while k >= 0 and i - k < 18:
                q = re.match(r'^(.*?[^\d\s.,/-].*?)\s((?:\d[\d.,]*|-)(?: [-–+]?\d[\d.,]*| -){1,3})$', R[k][1]); v = quanti(q.group(2)) if q else []
                if len(v) != len(n): break
                if ESTRANEI.search(q.group(1)) and v[0] > 0: c = []; break
                c.append(v); k -= 1
            if len(c) >= 3 and not PARTE.search(' '.join(y for _, y in R[max(0, k - 2):i + 1])) and 0 < n[0] < 200000 and abs(sum(v[0] for v in c) - n[0]) <= 1.01: trovate.append({'numeri': n, 'torna': [abs(sum(v[j] for v in c) - n[j]) <= 1.01 for j in range(len(n))], 'anni': re.findall(r'\b(20[12]\d)\b', R[k][1])[:4] if k >= 0 else [], 'medio': 'medi' in contesto(i), 'p': p, 'v': (True, False, len(c))})
    f = {}
    if True:  # scritto in una frase: vale solo se la stessa cifra è in almeno due pagine
        for i, (p, x) in enumerate(R):
            y = x + ' ' + (R[i + 1][1] if i + 1 < len(R) else '')
            for m in re.finditer(r'(?:numero medio|organico medio|forza media|numero|organico|personale|dipendenti)[^.;\d]{0,90}?(?:pari a|di|risulta|stat[oi]|composto da|conta|è|erano|sono)\s+(?:n\.? ?)?(\d{1,3}(?:\.\d{3})+|\d{2,4})(,\d+)?\s*(?:unit|dipendenti|risorse|addetti|persone|lavoratori)', y, re.I):
                v = quanti(m.group(1) + (m.group(2) or ''))
                if v and 10 <= v[0] < 200000: f.setdefault(v[0], {'p': set(), 'm': False}); f[v[0]]['p'].add(p); f[v[0]]['m'] |= bool(re.search('medi[oa]', m.group(0), re.I))
        due = [] if any(z['v'][0] for z in trovate) else [(len(z['p']), v, z) for v, z in f.items() if len(z['p']) >= 2]
        if due: n, v, z = max(due, key=lambda q: q[:2]); return {'numeri': [v], 'torna': [True], 'anni': [], 'medio': z['m'], 'p': min(z['p']), 'frase': n}
    if not trovate: return None
    b = max(trovate, key=lambda z: z['v']); buone = [z['numeri'][0] for z in trovate if z['v'][0] and z is not b] + [v for v, z in f.items() if z['m']]; b['altri'] = sorted(set(buone))[:12]; b.pop('v'); return b


def testata(t):
    """nome, codice fiscale, sede, forma, ATECO dalla prima pagina del formato ufficiale"""
    capo = t[:9000]; g = lambda rx: (re.search(rx, capo, re.I | re.M) or [None, None])[1]
    o = {'cf': g(r'^\s*(?:codice fiscale|cod\.? ?fisc\w*\.?|c\.f\.)[^\d\n]{0,60}(\d{11})\b') or g(r'(?:codice fiscale|c\.f\.|p\.? ?iva|partita iva|registro (?:delle )?imprese)[^\n]{0,60}?\b(\d{11})\b'), 'sede': g(r'^\s*sede in\s+(.+?)\s*$'), 'forma': g(r'^\s*forma giuridica\s+(.+?)\s*$'), 'ateco': g(r'settore di attivit.\s?prevalente \(ateco\)\s+(.+?)\s*$'), 'capogruppo': g(r'denominazione della societ.\s?capogruppo\s+(.+?)\s*$')}
    m = re.search(r'^\s*(\S.{2,90}?)\s*\n+\s*bilancio (di esercizio|consolidato|sociale|d.esercizio)?[^\n]{0,20}(?:al|chiuso)', capo, re.I | re.M); o['nome'] = m and re.sub(r'^v\.\d[\d.]*\s*', '', m.group(1)).strip()
    o['ufficiale'] = 'tassonomia itcc' in t; o['consolidato'] = bool(re.search(r'bilancio consolidato', capo[:2500], re.I)); o['migliaia'] = bool(re.search(r'(?:in|importi in|valori in|dati in) (?:migliaia|/000|€/000|euro/000)', t[:60000], re.I)); m = re.search(r'bilancio[^\n]{0,60}(?:al|chiuso il)\s+(\d\d)[-/. ](\d\d)[-/. ]20\d\d', capo, re.I); o['chiusura'] = m and f'{m.group(1)}-{m.group(2)}'; return o


def bilancio(f):
    A, t = righe_a(f); 
    if len(t.strip()) < 1500: return {'no': 'senza testo (scansione)'}
    o = testata(t); o['pagine'] = t.count('\f')
    try: B = righe_b(f)
    except Exception as e: return {**o, 'no': f'seconda lettura non riuscita: {e}'}
    return confronta(o, A, B)


def confronta(o, A, B, passo_a=14):
    """le due letture una contro l'altra, poi i conti che devono tornare"""
    a = leggi(A, passo_a)
    if 'produzione' not in a and 'personale' not in a: return {**o, 'no': 'non è lo schema del codice civile'}
    b = leggi(B, 30); o['multipli'] = 'multipli' in a or 'multipli' in b; o['cifre'] = {}; o['scarti'] = []; anni_ = sorted({y for v in ('ricavi', 'produzione', 'utile_ce') for y in a.get(v, {})}, reverse=True)[:2]
    for y in anni_:
        x = lambda q, v: q.get(v, {}).get(y, (None, None))[0]; r = {}
        for v in ('ricavi', 'produzione', 'personale', 'patrimonio'):
            if x(a, v) is None and x(b, v) is None: continue
            if x(a, v) == x(b, v): r[v] = [x(a, v), a[v][y][1]]
            else: o['scarti'].append([y, v, x(a, v), x(b, v)])
        uce = (x(a, 'utile_ce'), x(b, 'utile_ce')); usp = (x(a, 'utile_sp'), x(b, 'utile_sp'))
        if uce[0] is not None and uce[0] == uce[1]: r['utile'] = [uce[0], a['utile_ce'][y][1], usp[0] is not None and usp[1] is not None]
        elif uce != (None, None): o['scarti'].append([y, 'utile', *uce])
        parti = [x(a, k) for k in ('salari', 'oneri', 'coltfr', 'quies', 'altripers')]; s = sum(k or 0 for k in parti)
        if 'personale' in r:
            if parti[0] and x(a, 'cde') is None and abs(s - r['personale'][0]) <= 3: r['personale'].append(True)
            elif parti[0] and x(a, 'cde') and abs((parti[0] or 0) + (parti[1] or 0) + x(a, 'cde') - r['personale'][0]) <= 3: r['personale'].append(True)
            else: r['personale'].append(False)
        if r: o['cifre'][str(y)] = r
    oa, ob = occupati(A), occupati(B)
    if oa and ob and oa['numeri'] == ob['numeri']: o['occupati'] = oa
    if 'occupati' not in o and os.environ.get('SPIA'):
        R = [(p, re.sub(r'\s+', ' ', ' '.join(w for w, _, _ in r))) for p, r in A]; k = [i for i, (p, x) in enumerate(R) if re.search(r'numero medio|organico medio|dati sull.occupazione|consistenza (?:media|dell.organico|del personale)|(?:n\.|numero|totale)(?: \w+){0,2} dipendenti|forza lavoro|personale in (?:servizio|forza)|unit. lavorative', x, re.I)][:3]
        o['spia'] = [[R[i][0], [y[:90] for _, y in R[i:i + 13]]] for i in k]
    if 'occupati' not in o and (oa or ob): o['scarti'].append(['occupati', oa and oa['numeri'], ob and ob['numeri']])
    return o


if __name__ == '__main__': print(json.dumps(bilancio(sys.argv[1]), ensure_ascii=False))
