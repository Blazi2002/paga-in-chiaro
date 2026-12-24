#!/usr/bin/env python3
"""Lettore dei bilanci con i principi internazionali (quotate, gruppi grandi). Due letture indipendenti (pdftotext e MuPDF) della pagina del conto
economico consolidato (o separato), con la colonna dell'anno decisa dalla posizione. L'utile deve comparire uguale anche in un'altra pagina (conto
economico complessivo, patrimonio netto o rendiconto). Uso: ifrs.py <file.pdf> -> una riga JSON"""
import json, re, sys
from civile import righe_a, righe_b, dividi, cifra, occupati, testata

CE = re.compile(r'conto economico|income statement|statement of (?:profit|income)|profit (?:and|or) loss', re.I); CONS = re.compile(r'consolidat', re.I)
V = {'ricavi': [r'^(?:totale )?ricavi(?: netti)?(?: (?:di|delle) vendit[ae](?: e (?:delle )?prestazioni)?)?(?: consolidati)?$', r'^totale ricavi(?: e altri (?:proventi|ricavi).*)?$', r'^(?:totale )?ricavi (?:da contratti con (?:i )?clienti|della gestione caratteristica|operativi|e proventi)', r'^(?:total |net )?(?:revenues?|sales)(?: from (?:contracts with customers|sales and services))?$', r'^net (?:sales|revenues?)$'],
     'personale': [r'^(?:totale )?(?:costi?|spese|oneri) (?:del|per il|per) (?:personale|lavoro)$', r'^costo lavoro$', r'^(?:totale )?(?:personnel|staff|employee(?: benefits?)?|labou?r) (?:costs?|expenses?)$', r'^costi per benefici ai dipendenti', r'^personale$'],
     'utile': [r'^(?:utile|risultato|perdita)(?: netto| netta)?(?: ?[(/-]+ ?perdita\)?)?(?: netto| netta)?(?: consolidat[oa])?(?: (?:dell.|di|del|d.)\s?(?:esercizio|periodo|anno|gruppo e (?:di )?terzi).{0,30})?$', r'^(?:net )?(?:profit|income|result|earnings)(?: ?\(loss\))?(?: for the (?:year|period))?$', r'^utile ?.perdita.? (?:netto )?(?:dell.|di|del) ?(?:esercizio|periodo)'],
     'patrimonio': [r'^totale (?:del )?patrimonio netto(?: consolidato)?$', r'^patrimonio netto(?: consolidato)?$', r'^total (?:shareholders. )?equity$']}
V = {k: [re.compile(x, re.I) for x in l] for k, l in V.items()}


def pagine(righe):
    o = {}
    for p, r in righe: o.setdefault(p, []).append(r)
    return o


def colonne(rr):
    """gli anni in testa alla tavola, con la posizione"""
    for r in rr[:30]:
        d = []
        for w, a, b in r:
            for m in re.finditer(r'(?<![\d.,/])(?:31[./ -]12[./ -]|31 dicembre )?(20[12]\d)(?![\d.,])', w): d.append((int(m.group(1)), a + (b - a) * m.end() / max(1, len(w))))
        y = [x[0] for x in d]
        if len(set(y)) == 2 and abs(y[0] - y[-1]) == 1 and len(y) <= 4 and not any(re.search(r'\d\.\d{3}', w) for w, _, _ in r):
            c = {}
            for a, x in d: c.setdefault(a, x)
            return c
    return None


def valori(r, col):
    et, num = dividi(r); et = re.sub(r'\s*[*(]+(?:nota |note )?\d*[*)]*\s*$', '', re.sub(r'\s+\d{1,2}(?:[.,]\d)?$', '', et)).strip()
    num = [(w, b) for w, b in num]
    if len(num) > 2 and re.fullmatch(r'\d{1,2}(?:\.\d)?', num[0][0]): num = num[1:]
    if len(num) < 2: return et, None
    if len(num) == 2: ord_ = sorted(col.items(), key=lambda c: c[1]); return et, {ord_[0][0]: cifra(num[0][0]), ord_[1][0]: cifra(num[1][0])}
    out = {}
    for y, x in col.items():
        w, b = min(num, key=lambda n: abs(n[1] - x)); out[y] = cifra(w)
    return et, out if len(set(id(min(num, key=lambda n: abs(n[1] - x))) for x in col.values())) == 2 else None


def lettura(righe, cons):
    P = pagine(righe); migliore = None; utili = {}; pat = None; pers = None
    for p, rr in P.items():
        testo = ' '.join(w for r in rr for w, _, _ in r); capo = ' '.join(w for r in rr[:12] for w, _, _ in r); col = colonne(rr)
        if not col: continue
        q = {}
        for r in rr:
            et, v = valori(r, col)
            if not v or not et: continue
            for k, l in V.items():
                for i, rx in enumerate(l):
                    if rx.search(et): q.setdefault(k, []).append((i, et, v)); break
        if 'utile' in q: utili[p] = q['utile']
        if cons and not CONS.search(testo): continue
        if not cons and CONS.search(capo): continue
        if CE.search(capo) and 'ricavi' in q and 'utile' in q:
            punti = 3 * ('personale' in q) + 2 * bool(re.search('prospett|schem|statement', capo, re.I)) + min(3, len(rr) / 12)
            if migliore is None or punti > migliore[0] + 0.01: migliore = (punti, p, q, capo)
        if 'patrimonio' in q and pat is None and re.search(r'totale attiv|total assets|totale passiv', testo, re.I): pat = (p, q['patrimonio'][0][2])
        if 'personale' in q and re.search(r'salari|wages|oneri sociali|social', testo, re.I) and pers is None: pers = (p, [x for x in q['personale']][-1][2])
    if not migliore: return None
    _, p, q, capo = migliore; ric = max(q['ricavi'], key=lambda x: max(abs(z) for z in x[2].values())); o = {'ricavi': [ric[2], p, ric[1]], 'utile': [q['utile'][0][2], p, q['utile'][0][1]]}
    if 'personale' in q: o['personale'] = [q['personale'][0][2], p, q['personale'][0][1]]
    elif pers: o['personale'] = [pers[1], pers[0], 'Costo del personale, dalle note']
    if pat: o['patrimonio'] = [pat[1], pat[0], 'Totale patrimonio netto']
    u = o['utile'][0]; o['ripetuto'] = [x for x, l in utili.items() if x != p and any(z[2] == u for z in l)][:3]
    t = ' '.join(w for r in P[p][:14] for w, _, _ in r); o['unita'] = 'mln' if re.search(r'milion|€ ?mln|euro ?/ ?mln|€m\b|million', t, re.I) else 'k' if re.search(r'migliaia|/000|\.000|thousand|€ ?k\b|k€', t, re.I) else None; return o


def bilancio(f):
    A, t = righe_a(f)
    if len(t.strip()) < 3000: return {'no': 'senza testo (scansione)'}
    o = testata(t); o['pagine'] = t.count('\f'); B = righe_b(f); cons = bool(re.search(r'(?:conto economico|income statement|bilancio|statement[s]? of).{0,25}consolidat|consolidated (?:income|statement|financial)', t, re.I))
    a, b = lettura(A, cons), lettura(B, cons); o.update(gruppo=cons, cifre={}, scarti=[])
    if not a or not b: return {**o, 'no': 'conto economico non trovato'}
    o['unita'] = a['unita'] if a['unita'] == b['unita'] else None
    if not o['unita']: o['unita'] = 'mln' if len(re.findall(r'(?:in |€ ?|euro )milioni', t, re.I)) > 3 * len(re.findall(r'migliaia', t, re.I)) + 3 else 'k' if len(re.findall(r'migliaia', t, re.I)) > 5 else None; o['unitaIncerta'] = True
    for v in ('ricavi', 'utile', 'personale', 'patrimonio'):
        if v not in a or v not in b: continue
        for y, x in a[v][0].items():
            if b[v][0].get(y) == x: o['cifre'].setdefault(str(y), {})[v] = [x, a[v][1], a[v][2][:80]] + ([bool(a['ripetuto'] and b['ripetuto'])] if v == 'utile' else [])
            else: o['scarti'].append([y, v, x, b[v][0].get(y)])
    oa, ob = occupati(A), occupati(B)
    if oa and ob and oa['numeri'] == ob['numeri']: o['occupati'] = oa
    m = [(p, ' '.join(w for w, _, _ in r)) for p, r in A if re.search(r'(?:numero|organico|consistenza|forza) medi[oa]|average (?:number|headcount)|dipendenti (?:al|a fine)|totale (?:dipendenti|organico)|total (?:employees|headcount)', ' '.join(w for w, _, _ in r), re.I)]
    o['persone'] = [[p, re.sub(r'\s+', ' ', x)[:150]] for p, x in m if re.search(r'\b\d{1,3}[.,]\d{3}\b|\b\d{2,3}\b', x)][:8]; return o


if __name__ == '__main__': print(json.dumps(bilancio(sys.argv[1]), ensure_ascii=False))
