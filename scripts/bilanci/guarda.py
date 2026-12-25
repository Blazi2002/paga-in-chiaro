#!/usr/bin/env python3
"""Le righe da leggere a occhio, documento per documento: ricavi, utile (gruppo e terzi), personale, patrimonio dal prospetto; dipendenti con la riga
degli anni. Non decide niente. Uso: guarda.py elenco.json   ([[nome, indirizzo]…]; documenti già scaricati in AZ_CACHE)"""
import json, re, sys
from civile import righe_b
from conferma import file_di
R = lambda x: re.compile(x, re.I)
V = {'R': R(r'^(?:[A-D0-9]{1,2}[.)] ?)*(?:totale? )?(?:net )?(?:ricavi|revenues?|sales|valore della produzione|proventi operativi|proventi e ricavi|vendite)\b|^totale? (?:ricavi|valore|proventi|revenue)'),
     'P': R(r'^(?:[A-D0-9]{1,2}[.)] ?)*(?:totale )?(?:cost[io]|spese|oneri|personnel|staff|employee|labou?r|payroll)\b.{0,22}(?:personale|lavoro|dipendenti|costs?|expenses?|benefits)'),
     'U': R(r'^(?:[A-D0-9]{1,2}[.)] ?)*(?:\W{0,3}di cui )?(?:utile|risultato|perdita|avanzo|disavanzo|(?:net |consolidated )?(?:profit|result|income|loss))\b(?!.*(?:per azione|per share|prima|before|ante\b|operativ|operating|lord|gross|gestione|complessiv|comprehensive|portat))'),
     'N': R(r'^totale? (?:del )?patrimonio netto|^total (?:shareholders.? )?equity')}
D = R(r'numero medio|organico|average (?:number|workforce|headcount)|headcount|dipendenti|occupat[ie]|employees|personale (?:in forza|dipendente|medio)|lavoratori')
N = R(r'\d{1,3}(?:[.,]\d{3})+|\d+[.,]\d'); CE = R(r'conto economico|income statement|profit (?:and|or) loss|rendiconto gestionale|statement of (?:profit|income)|valore della produzione')
for n, u in json.load(open(sys.argv[1])):
    print('##', n, '|', u.split('/')[-1][:70])
    try: T = [(p, re.sub(r'\s+', ' ', ' '.join(w for w, _, _ in r))) for p, r in righe_b(file_di(u))]
    except Exception as e: print('  non letto', str(e)[:60]); continue
    P = {}
    for i, (p, x) in enumerate(T): P.setdefault(p, []).append((i, x))
    if not P: print('  vuoto'); continue
    voti = []
    for p, l in P.items():
        q = {k: [x for _, x in l if rx.search(x) and len(N.findall(x)) >= 2 and len(x) < 170] for k, rx in V.items()}; capo = ' '.join(x for _, x in l[:12])
        if q['R'] and q['U'] and CE.search(' '.join(x for _, x in l)): voti.append((3 * bool(re.search('consolidat', capo, re.I)) + 2 * bool(q['P']) + bool(CE.search(capo)) - 2 * bool(re.search('riclassificat|%', capo, re.I)), -p, q, capo))
    voti.sort(key=lambda z: z[:2], reverse=True)
    for _, p, q, capo in voti[:2]:
        m = re.search(r'[^.]{0,14}(?:migliaia|milioni|thousand|million|€/?000|unit. di euro)[^.]{0,10}', capo, re.I); a = re.findall(r'(?:3[01][./ ]\w+[./ ])?20(?:2[0-6])', capo)[:3]; print(f'  p{-p} [{m.group(0).strip() if m else "?"}] {a}')
        for k in 'RPU': print('\n'.join(f'   {k} {x[:104]}' for x in q[k][:4 if k == 'U' else 3]))
    vis = set(); d = []
    for i, (p, x) in enumerate(T):
        if not D.search(x) or re.search(r'azioni|shares|tfr|fine rapporto|benefici|formazione|infortun|privacy', x, re.I) or len(x) > 170: continue
        for j in range(i, min(i + 9, len(T))):
            q, y = T[j]
            if q != p or (p, y) in vis: continue
            if (re.match(r'^(?:totale?|media|organico|numero|dipendenti|average|occupat|personale|lavoratori)\b', y, re.I) or j == i) and re.search(r'(?<![\d.,])\d{2,3}(?:[.,]\d{3}|,\d{1,2})?(?![\d.,]\d)', re.sub(r'20[12]\d|3[01][./]\d\d?', '', y)): vis.add((p, y)); d.append((3 * bool(re.search('numero medio|average|media', x + y, re.I)) + 2 * bool(re.match('totale?', y, re.I)) + bool(re.search(r'impiegat|operai|dirigent|white|blue', ' '.join(z for _, z in T[max(0, i - 3):j + 6]), re.I)), -p, y, next((z for _, z in reversed(T[max(0, j - 8):j]) if len(re.findall('20[12]\\d', z)) >= 1), '')))
    d.sort(key=lambda z: z[:2], reverse=True)
    for _, p, y, a in d[:4]: print(f'   D p{-p} {y[:90]}  <{a[-50:]}>')
