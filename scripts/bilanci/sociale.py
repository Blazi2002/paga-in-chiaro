#!/usr/bin/env python3
"""Bilanci sociali fatti con il modello delle cooperative (d.lgs. 117/2017 e DM 4 luglio 2019: stesse tabelle e stesse parole per tutte). Due letture
(pdftotext e MuPDF) che devono coincidere; l'utile deve comparire uguale in due tabelle, i dipendenti devono tornare: totale occupati uguale al totale in
forza, o tempo indeterminato più determinato. Uso: sociale.py file.pdf -> una riga JSON con le stesse chiavi di civile.py"""
import json, re, sys
from civile import righe_a, righe_b

N = r'-?\s?\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|-?\s?\d+(?:,\d{1,2})?'
VOCI = {'ricavi': re.compile(r'^valore della produzione', re.I), 'personale': re.compile(r'^costo del (?:lavoro|personale)', re.I), 'utile': re.compile(r"^utile/perdita dell.esercizio|^risultato netto di esercizio", re.I)}
OCC = re.compile(r'^(\d{1,3}(?:\.\d{3})|\d+)(?:\s+(?:\d{1,3}(?:\.\d{3})|\d+)){0,2}\s+totale (lavoratori subordinati|dipendenti(?: indeterminato| determinato)?)\b(?! .{0,10}cessaz)', re.I)


def cifre(t):
    o = []
    for x in re.findall(r'(?<![\d,.])(?:' + N + r')(?![\d,.]*\d)', re.sub(r'€|\*', ' ', t)): o.append(float(x.replace(' ', '').replace('.', '').replace(',', '.')))
    return o


def leggi(R):
    T = [(p, re.sub(r'\s+', ' ', ' '.join(w for w, _, _ in r)).strip()) for p, r in R]; anni = None; pa = 0; out = {k: {} for k in VOCI}; due = {}; occ = {}
    for i, (p, t) in enumerate(T):
        y = [int(a) for a in re.findall(r'(?<!\d)(20[12]\d)(?!\d)', t)]
        if 2 <= len(y) <= 4 and all(a - b == 1 for a, b in zip(y, y[1:])) and len(re.sub(r'\D', '', t)) == 4 * len(y): anni = y; pa = p
        m = OCC.search(t)
        if m: k = re.sub(r'\s+', ' ', m.group(2).lower()); occ.setdefault(k, (int(m.group(1).replace('.', '')), p))
        if not anni or p - pa > 1: continue
        for v, rx in VOCI.items():
            g = rx.search(t)
            if not g: continue
            c = cifre(re.sub(r'voce totale \w\.?|b\.?\s?9', ' ', t[g.end():], flags=re.I))
            if len(c) < 2:  # etichetta su due righe: le cifre possono stare in quella dopo
                c = cifre(T[i + 1][1]) if i + 1 < len(T) and T[i + 1][0] == p else c
            if len(c) < min(2, len(anni)) or all(2010 <= x <= 2040 for x in c): continue  # il titolo della tabella è seguito dagli anni, non dalle cifre
            if v == 'utile':
                for a, x in zip(anni, c): due.setdefault(a, []).append((x, p))
            else:
                for a, x in zip(anni, c): out[v].setdefault(a, (x, p))
            break
    for a, l in due.items():
        if len(l) > 1 and len({round(x) for x, _ in l}) == 1: out['utile'][a] = l[0]
    d = None; tot = occ.get('dipendenti'); sub = occ.get('lavoratori subordinati'); ind, det = occ.get('dipendenti indeterminato'), occ.get('dipendenti determinato')
    if tot and sub and tot[0] == sub[0]: d = tot
    elif tot and ind and tot[0] == ind[0] + (det[0] if det else 0): d = tot
    elif sub and ind and sub[0] == ind[0] + (det[0] if det else 0): d = sub
    elif ind and det:  # il totale stampato altrove (tabella per mansione o frase) deve essere la somma dei contratti
        s = ind[0] + det[0]; q = {f'{s}', f'{s:,}'.replace(',', '.')}
        d = next(((s, p) for p, x in T if re.search(r'total|dipendent|lavorator', x, re.I) and q & set(re.findall(r'(?<![\d.,])\d[\d.]*\d(?![\d.,]*\d)', x))), None)
    if not d and tot: d = next(((tot[0], p) for p, x in T if abs(p - tot[1]) <= 3 and re.match(r'totale\s+' + re.escape(f'{tot[0]}') + r'\b', x, re.I)), None)
    return out, d


def main(f):
    A, t = righe_a(f)
    if len(t) < 3000: return {'no': 'senza testo (scansione)'}
    if not re.search(r'bilancio sociale', t[:200000], re.I): return {'no': 'non è un bilancio sociale'}
    (a, da), (b, db) = leggi(A), leggi(righe_b(f)); o = {'sociale': True, 'chiusura': '31-12', 'nome': '', 'pagine': t.count('\f'), 'cifre': {}, 'occupati': None}
    for y in sorted(set(a['ricavi']) & set(b['ricavi']), reverse=True)[:2]:
        z = {}
        for v in VOCI:
            if y in a[v] and y in b[v] and abs(a[v][y][0] - b[v][y][0]) < 1: z[v] = [round(a[v][y][0], 2), a[v][y][1], *([True] if v != 'ricavi' else [])]
        if 'ricavi' in z: z['produzione'] = z['ricavi']; o['cifre'][str(y)] = z
    if da and db and da[0] == db[0]: o['occupati'] = {'numeri': [da[0]], 'torna': [True], 'anni': [], 'medio': False, 'p': da[1], 'v': []}
    m = re.search(r'(?:codice fiscale|c\.? ?f\.?|partita iva)[^\d]{0,25}(\d{11})\b', t[:60000], re.I); o['cf'] = m.group(1) if m else None
    m = re.search(r'(?:nome dell.ente|denominazione)\s+([^\n]{4,80})', t[:60000], re.I); o['nome'] = m.group(1).strip() if m else ''
    m = re.search(r'(?:sede legale|indirizzo sede legale)[^\n]{0,10}\s+([^\n]{6,120})', t[:60000], re.I); o['sede'] = m.group(1).strip() if m else None
    if not o['cifre']: return {'no': 'non è il modello delle cooperative'}
    return o


if __name__ == '__main__': print(json.dumps(main(sys.argv[1]), ensure_ascii=False))
