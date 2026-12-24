#!/usr/bin/env python3
"""Legge i bilanci scaricati. Due strade indipendenti:
 - ESEF: i valori marcati dall'azienda nel documento ufficiale (iXBRL), con concetto, periodo, unità e scala;
 - PDF: il testo delle tavole, riga per riga, con il numero di pagina.
Non decide niente: stampa quello che trova. Uso: leggi.py esef|pdf <file> """
import io, json, re, subprocess, sys, zipfile
from lxml import etree

IX = '{http://www.xbrl.org/2013/inlineXBRL}'
XI = '{http://www.xbrl.org/2003/instance}'
VOCI = {'Revenue', 'RevenueFromContractsWithCustomers', 'RevenueAndOperatingIncome', 'ProfitLoss', 'ProfitLossAttributableToOwnersOfParent', 'Equity', 'EquityAttributableToOwnersOfParent',
        'EmployeeBenefitsExpense', 'NumberOfEmployees', 'AverageNumberOfEmployees', 'ProfitLossFromContinuingOperations', 'ProfitLossFromDiscontinuedOperations', 'NameOfReportingEntityOrOtherMeansOfIdentification',
        'InsuranceRevenue', 'InterestRevenueExpense', 'FeeAndCommissionIncomeExpense', 'OtherIncome', 'OtherOperatingIncome', 'WagesAndSalaries', 'LengthOfLifeOfLimitedLifeEntity', 'DomicileOfEntity'}


def numero(testo, formato):
    t = re.sub(r'[\s\u00a0\u202f]', '', testo)
    if not t or re.fullmatch(r'[-–—]+', t):
        return 0.0
    f = (formato or '').split(':')[-1]
    if 'zero' in f or f in ('fixed-zero', 'numdash'):
        return 0.0
    if 'comma-decimal' in f or 'commadot' in f or f == 'numdotcomma':
        t = t.replace('.', '').replace("'", '').replace(',', '.')
    else:
        t = t.replace(',', '').replace("'", '')
    return float(t)


def esef(percorso):
    dati = open(percorso, 'rb').read()
    if dati[:2] == b'PK':
        z = zipfile.ZipFile(io.BytesIO(dati))
        interni = [n for n in z.namelist() if n.lower().endswith(('.zip', '.xbri'))]
        docs = [(n, z.read(n)) for n in z.namelist() if n.lower().endswith(('.xhtml', '.html')) and '__MACOSX' not in n]
        for n in interni:
            y = zipfile.ZipFile(io.BytesIO(z.read(n)))
            docs += [(m, y.read(m)) for m in y.namelist() if m.lower().endswith(('.xhtml', '.html'))]
    else:
        docs = [(percorso, dati)]
    fatti = []
    for nome, x in docs:
        if b'nonFraction' not in x:
            continue
        try:
            r = etree.fromstring(x, etree.XMLParser(huge_tree=True, recover=True))
        except etree.XMLSyntaxError:
            continue
        ctx = {}
        for c in r.iter(XI + 'context'):
            p = c.find(XI + 'period')
            i = p.findtext(XI + 'instant')
            dim = [e.text for e in c.iter() if isinstance(e.tag, str) and e.tag.endswith('explicitMember')]
            ctx[c.get('id')] = {'a': (i or p.findtext(XI + 'endDate') or '').strip()[:10], 'da': (p.findtext(XI + 'startDate') or '').strip()[:10] or None, 'dim': dim, 'ente': (c.findtext(f'{XI}entity/{XI}identifier') or '').strip()}
        unita = {u.get('id'): ''.join(u.itertext()).strip().split(':')[-1] for u in r.iter(XI + 'unit')}
        for e in r.iter(IX + 'nonFraction', IX + 'nonNumeric'):
            n = (e.get('name') or '').split(':')[-1]
            prop = e.get('name') or ''
            if n not in VOCI and not re.search(r'employee|personnel|personale|dipendent|headcount|workforce', n, re.I):
                continue
            c = ctx.get(e.get('contextRef'), {})
            if c.get('dim'):
                continue
            t = ''.join(e.itertext()).strip()
            if e.tag.endswith('nonNumeric'):
                if len(t) < 120:
                    fatti.append({'voce': prop, 'testo': t, 'a': c.get('a')})
                continue
            try:
                v = numero(t, e.get('format')) * 10 ** int(e.get('scale') or 0) * (-1 if e.get('sign') == '-' else 1)
            except ValueError:
                v = None
            fatti.append({'voce': prop, 'valore': v, 'scritto': t, 'scala': e.get('scale'), 'segno': e.get('sign'), 'unita': unita.get(e.get('unitRef')), **{k: c.get(k) for k in ('a', 'da', 'ente')}})
    visti, out = set(), []
    for f in fatti:
        k = json.dumps(f, sort_keys=True)
        if k not in visti:
            visti.add(k)
            out.append(f)
    return out


ETICHETTE = re.compile(r'ricavi|risultato netto|risultato (?:del|dell.)\s?(?:esercizio|periodo)|risultato di pertinenza|utile|perdita|totale patrimonio netto|patrimonio netto|person+ale|costo (?:del )?lavoro|organico|dipendenti|addetti|numero medio|headcount|employees|revenue|net (?:profit|income|result)|profit for|total equity|personnel|\bfte\b|full.time|interess|commissioni|proventi operativi|premi|margine|sales', re.I)
CIFRA = re.compile(r'\(?-?\d{1,3}(?:[.,]\d{3})+(?:[.,]\d+)?\)?|\(?-?\d+(?:[.,]\d+)?\)?')


FUOCO = [('personale', re.compile(r'(?:salari|retribuzioni|stipendi|wages|salaries)', re.I), re.compile(r'(?:oneri sociali|contributi|contributions|social)', re.I)),
         ('organico', re.compile(r'(?:organico|numero|consistenza|average|headcount|forza)[^\n]{0,60}(?:medi[oa]|dipendenti|personale|employees|organico|puntuale|FTE)', re.I), re.compile(r'\d{1,3}[.,]\d{3}'))]


def pdf(percorso, fuoco=False):
    testo = subprocess.run(['pdftotext', '-layout', percorso, '-'], capture_output=True).stdout.decode('utf8', 'replace')
    righe, pagine = [], []
    for p, pagina in enumerate(testo.split('\f'), 1):
        ll = pagina.split('\n')
        testata = ' / '.join(x.strip() for x in ll[:6] if x.strip())[:160]
        if fuoco:
            for nome, a, b in FUOCO:
                if a.search(pagina) and b.search(pagina):
                    pagine.append([p, nome, '\n'.join(re.sub(r'\s{4,}', '    ', r.rstrip()) for r in ll if r.strip())[:7000]])
            continue
        for i, r in enumerate(ll):
            if ETICHETTE.search(r) and len(CIFRA.findall(r)) >= 2 and len(r.strip()) < 330:
                righe.append([p, i, re.sub(r'\s{3,}', '  ', r.strip())[:240], testata])
    return {'pagine': pagine} if fuoco else {'pagine': testo.count('\f'), 'righe': righe}


if __name__ == '__main__':
    print(json.dumps(esef(sys.argv[2]) if sys.argv[1] == 'esef' else pdf(sys.argv[2], sys.argv[1] == 'fuoco'), ensure_ascii=False))
