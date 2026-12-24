#!/usr/bin/env python3
"""Per i gruppi grandi: le righe da leggere a occhio (conto economico, patrimonio, personale, dipendenti), con pagina e unità. Non decide niente.
Uso: scheda.py <file.pdf> -> una riga JSON {righe: [[pagina, testo]], unita}"""
import json, re, sys
from civile import righe_a, testata
R = lambda x: re.compile(x, re.I)
CE = R(r'conto economico|income statement|statement of (?:profit|income|comprehensive)|profit (?:and|or) loss'); SP = R(r'patrimoniale|financial position|balance sheet')
VOCI = {'ric': R(r'^(?:totale? )?(?:net )?(?:ricavi|revenues?|sales|valore della produzione|proventi operativi|margine di intermediazione|premi)\b'), 'per': R(r'^(?:totale )?(?:costi?|spese|oneri|personnel|staff|employee|labou?r|payroll)\b.{0,22}(?:personale|lavoro|costs?|expenses?|benefits|dipendenti)\b|^personale\b'),
        'uti': R(r'^(?:utile|risultato|perdita|(?:net |consolidated )?(?:profit|result|income|earnings|loss))\b(?!.*(?:per azione|per share|prima|before|ante|operativ|operating|lord|gross|gestione|complessiv|comprehensive))'), 'pat': R(r'^(?:totale? |total )(?:del )?(?:patrimonio netto|(?:shareholders. |consolidated |group )?equity)\b(?!.*(?:passiv|liabil))')}
DIP = R(r'(?:numero medio|organico medio|consistenza media|forza media|average (?:number|workforce|headcount)|totale (?:dipendenti|organico|personale)|total (?:employees|workforce|headcount|personnel)|dipendenti (?:al|a fine)|employees (?:at|as of)|organico (?:al|a fine|puntuale)|^totale\b|^total\b)')


def main(f):
    A, t = righe_a(f)
    if len(t) < 3000: return {'no': 'senza testo'}
    P = {}
    for p, r in A: P.setdefault(p, []).append(re.sub(r'\s+', ' ', '  '.join(w for w, _, _ in r)))
    out = []; vis = set(); ce = []; sp = []
    for p, l in P.items():
        testo = ' '.join(l); capo = ' '.join(l[:9]); q = {}
        for x in l:
            if len(re.findall(r'\d{1,3}(?:[.,]\d{3})+|\d+[.,]\d', x)) < 2 or len(x) > 170: continue
            for k, rx in VOCI.items():
                if rx.search(x): q.setdefault(k, []).append(x[:105]); break
        c = 3 * bool(re.search('consolidat', capo, re.I)) - 3 * bool(re.search(r'separat|d.esercizio di|parent company', capo, re.I))
        if 'ric' in q and 'uti' in q and (CE.search(testo[:1800]) or 'per' in q): ce.append((c + 2 * ('per' in q) + bool(CE.search(capo)) + bool(re.search(r'costi|costs|expenses', testo, re.I)) + bool(re.search('prospett|schem|statement', capo, re.I)), -p, p, q, l))
        if 'pat' in q and SP.search(testo[:900]) and re.search(r'totale attiv|total assets|totale passiv', testo, re.I): sp.append((c, -p, p, q))
    ce.sort(key=lambda x: x[:2], reverse=True); sp.sort(key=lambda x: x[:2], reverse=True); unita = ''
    for _, _, p, q, l in ce[:2]:
        u = re.search(r'[^.]{0,20}(?:migliaia|milioni|thousand|million|€/?000|unit. di euro)[^.]{0,12}', ' '.join(l[:12]), re.I); unita += f'p{p}:{u.group(0).strip()[:34] if u else "?"} '
        for k in ('ric', 'per', 'uti'): out += [[p, x] for x in q.get(k, [])[:2 if k != 'per' else 1]]
    for _, _, p, q in sp[:1]: out.append([p, q['pat'][-1]])
    d = []
    for p, l in P.items():
        for i, x in enumerate(l):
            if DIP.search(x) and len(x) < 150 and re.search(r'\b\d{1,3}[.,]\d{3}\b|\b\d{2,3}\b', x):
                vic = ' '.join(l[max(0, i - 12):i + 1])
                if re.match(r'^tot', x, re.I) and not re.search(r'(?:numero medio|organico|headcount|workforce|average number|forza lavoro).{0,400}$', vic, re.I): continue
                if re.search(r'azioni|shares|formazion|training|ore |€|euro', x, re.I): continue
                y = re.sub(r'[^a-z]', '', x.lower())[:22]
                if (p, y) in vis: continue
                vis.add((p, y)); d.append((2 * bool(re.search(r'numero medio|organico medio|average', vic, re.I)) + bool(re.search(r'impiegat|operai|white|blue|dirigenti|executives', vic, re.I)), -p, p, x[:70] + ' <' + next((z[-40:] for z in reversed(l[max(0, i - 14):i]) if len(set(re.findall(r'20[12]\d', z))) >= 2), '?') + '>'))
    d.sort(key=lambda x: x[:2], reverse=True); out += [[p, x] for _, _, p, x in d[:3]]
    return {'nome': '', 'righe': out, 'unita': unita, 'pagine': t.count('\f')}


if __name__ == '__main__': print(json.dumps(main(sys.argv[1]), ensure_ascii=False))
