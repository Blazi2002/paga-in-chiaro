#!/usr/bin/env python3
"""Dalle letture (raccogli.mjs con FUOCO=1) alla prima lettura da controllare a occhio: per ogni azienda e anno stampa la cifra proposta e la riga
del documento da cui viene. Non pubblica niente. Uso: proposta.py <letture.json> <azienda>[,azienda]"""
import json, re, sys
from verifica import CIF, scritture

RIC = r'^(?:totale |net |total |sub-?total )?(?:ricavi|revenues?|sales|net sales|valore della produzione)\b'
UT = r'^(?:totale )?\(?(?:utile|risultato|perdita|profit|net (?:profit|income|result|earnings)|result|loss)\b(?!.*(?:per azione|per share|adjusted|operativ|ante|prima|before|rettific|gestione|lordo|intermedi|attribu|complessiv|comprehensive|partecipazion|associat|joint|equity-acc|attivit|cessat|discontin))'
PN = r'^(?:totale )?(?:patrimonio netto|total (?:shareholders. )?equity|totale? patrimonio|equity)\b(?!.*(?:passiv|liabil|quota|per ))'
PE = r'^(?:totale )?(?:costo|costi|spese|oneri|personnel|employee|labou?r|staff)?.{0,14}(?:personale|lavoro|personnel|employee|staff|labour|benefits)\b'
DIP = r'(?:organico|dipendenti|addetti|headcount|employees|personale|workforce|risorse|unità|FTE|Totale|Total)\b'
TAG = {'ricavi': ['RevenueFromContractsWithCustomers', 'Revenue', 'RevenueAndOperatingIncome'], 'utile': ['ProfitLoss'], 'patrimonio': ['Equity'], 'personale': ['EmployeeBenefitsExpense']}


def righe(q):
    return [(r[0], r[2], r[3]) for r in q.get('pdf', {}).get('letto', {}).get('righe', [])]


def numeri(r):
    out = []
    for c in CIF.findall(r):
        t = c.strip('()')
        if re.fullmatch(r'-?\d{1,2}', t) and len(CIF.findall(r)) > 2: continue  # nota di bilancio
        out.append(c)
    return out


if __name__ == '__main__':
    D = json.load(open(sys.argv[1])); chi = sys.argv[2].split(',') if len(sys.argv) > 2 else list(D)
    for a in chi:
        print(f'\n#### {a}')
        for y in sorted(D[a], reverse=True):
            q = D[a][y]; e = q.get('esef', {}).get('letto', []); fine = sorted({f['a'] for f in e if f.get('voce', '').endswith(':ProfitLoss')}); u = fine[-1] if fine else None; print(f'-- {y}', 'ESEF ' + u if u else 'solo PDF', '' if 'pdf' in q else 'senza PDF')
            if u:
                for v, t in TAG.items():
                    for k in t:
                        x = [(f['a'], f['valore']) for f in e if f.get('voce', '').split(':')[-1] == k and f.get('valore') is not None and (not f.get('da') or f['a'] in fine)][:3]
                        if x: print(f'   {v} {k}:', ' '.join(f'{d[:4]}={n/1e6:,.3f}'.rstrip('0').rstrip('.') for d, n in x if d in fine))
            R = righe(q)
            if not u:
                for nome, rx, solo in (('ricavi', RIC, None), ('utile', UT, None), ('patrimonio', PN, None), ('personale', PE, None)):
                    n = 0; visti = set()
                    for p, r, t in sorted(R, key=lambda x: (-('consolidat' in x[2].lower()) - 2 * bool(re.search('prospett|conto economico cons|income statement|financial position|situazione patrimoniale', x[2].lower())), x[0])):
                        if re.search(rx, r, re.I) and len(numeri(r)) >= 2 and r[:40] not in visti: visti.add(r[:40]); n += 1; print(f'   {nome} p{p}: {r[:110]}')
                        if n >= 3: break
            n = 0; visti = set()
            for p, nome, t in q.get('fuoco', []):
                l = t.split('\n')
                for i, r in enumerate(l):
                    s = r.strip(); m = re.search(r'numero medio|organico medio|consistenza media|average number|average (?:head|employ|work)|occupazione media|forza media|media (?:retribu|dell)|FTE medi', s, re.I)
                    if m and n < 3 and s[:50] not in visti:
                        visti.add(s[:50]); n += 1; dopo = [re.sub(r'\s{2,}', '  ', z.strip())[:100] for z in l[i:i + 12] if re.search(r'\d{3}', z) and re.search(DIP + r'|^\W*[\d.,]+', z, re.I)]; print(f'   MEDI p{p}: {s[:110]} >>', ' / '.join(dopo[-3:]))
            n = 0
            for p, r, t in R:
                if re.search(r'^(?:totale )?(?:organico|dipendenti|numero (?:dei |di )?dipendenti|totale dipendenti|total(?:e)? (?:employees|headcount|organico)|employees|headcount|personale (?:in|a) )', r, re.I) and re.search(r'\d{1,3}[.,]\d{3}', r) and '%' not in r[:30]: n += 1; print(f'   FINE p{p}: {r[:110]}')
                if n >= 3: break
