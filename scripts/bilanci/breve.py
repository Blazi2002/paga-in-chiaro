#!/usr/bin/env python3
"""Dalla lettura in massa alle schede brevi: accetta solo quello che passa tutte le prove e scrive il motivo di ogni scarto.
Prove: due letture uguali (le fa il lettore); utile uguale in due punti del bilancio; personale uguale alla somma delle voci; dipendenti uguali alla
somma delle categorie; almeno 50 dipendenti; codice fiscale del documento uguale a quello dell'ente da cui viene il sito; costo a persona e ricavi a
persona possibili; niente bilanci più vecchi del 2024. Uso: breve.py <trovati.json> <letti.json> [scrivi]  (trovati: {sito: {n, cf, d:[{u}]}})"""
import datetime, json, os, re, sys, unicodedata

OGGI = datetime.date.today().isoformat(); F = 'data/bilanci-brevi.json'
PROV = json.loads(re.search(r'PROVINCE = (\{.*?\});', open('src/province.js').read(), re.S).group(1))
MINUSC = {'di', 'del', 'della', 'dei', 'delle', 'degli', 'dello', 'da', 'e', 'ed', 'per', 'il', 'la', 'lo', 'le', 'i', 'gli', 'in', 'con', 'a', 'al', 'alla', 'ai', 'su', 'sul', 'and', 'd', 'l'}
FORMA = re.compile(r"[\s,.-]*\b(?:s\.?\s?p\.?\s?a\.?|s\.?\s?r\.?\s?l\.?(?:\s?s\.?)?|s\.?\s?c\.?\s?(?:a\.?\s?)?r\.?\s?l\.?|s\.?\s?c\.?\s?p\.?\s?a\.?|soc(?:iet[aà]'?|\.)?\s?(?:coop(?:erativa|\.)?)?\s?(?:per azioni|a responsabilit[aà]'? limitata|a r\.?\s?l\.?|consortile|cooperativa|sociale|unipersonale|benefit|in house)+.*|unipersonale|con (?:unico socio|socio unico).*|a socio unico.*|in house.*|in liquidazione.*|societ[aà]'? benefit.*)\s*$", re.I)


# metà anno: sei mesi non sono un bilancio (25/12, Allcore al 30.06.2024)
MEZZO = re.compile(r'semestr|semi.?annual|half.?year|intermed|interim|(?<!\d)30[-_. ]?0?6[-_. ]?20\d\d|30[-_. ]?giugno|(?<![a-z])[1h][h1][-_ ]?20\d\d|june', re.I)


def piano(s): return re.sub(r'[^a-z0-9]+', ' ', unicodedata.normalize('NFD', str(s or '')).encode('ascii', 'ignore').decode().lower()).strip()


def nome(s):
    s = re.sub(r'\s+', ' ', re.sub(r"([aeiouAEIOU])'(?=\s|$)", lambda m: {'a': 'à', 'e': 'è', 'i': 'ì', 'o': 'ò', 'u': 'ù', 'A': 'À', 'E': 'È', 'I': 'Ì', 'O': 'Ò', 'U': 'Ù'}[m.group(1)], str(s or '').replace('’', "'")).replace('"', ' ').replace('“', ' ').replace('”', ' ')).strip(' -.,')
    for _ in range(4):
        n = FORMA.sub('', s).strip(' -.,')
        if n == s or len(n) < 2: break
        s = n
    s = re.sub(r'\s+(?:a|per)\s+(?:responsabilit.*|azioni.*)$|\s+(?:srl|spa|s\.?r\.?l\.?u?|scarl|scpa|sb|unip\.?)\b.*$', '', s, flags=re.I).strip(' -.,')
    if s.upper() == s or s.lower() == s:
        w = s.split(' '); out = []
        for i, x in enumerate(w):
            k = x.lower().strip("'’")
            if i and k in MINUSC: out.append(x.lower())
            elif re.fullmatch(r'(?:[A-Za-z]\.){2,}[A-Za-z]?\.?', x): out.append(x.upper().replace('.', ''))
            elif len(x) <= 3 and not re.search('[aeiou]', x.lower()): out.append(x.upper())
            elif len(x) <= 4 and len(w) <= 3 and i == 0 and k not in ('casa', 'area', 'nord', 'alto', 'sole', 'vita', 'acqua'): out.append(x.upper())
            elif re.match(r"(?:l|d|dell|all|nell|sull|un)['’]", x, re.I): a_, b_ = re.split("['’]", x, maxsplit=1); out.append((a_.lower() if i else a_.capitalize()) + '’' + b_.capitalize())
            else: out.append('’'.join(y[:1].upper() + y[1:].lower() if len(y) > 1 or j else y for j, y in enumerate(re.split("['’]", x))))
        s = ' '.join(out)
    s = re.sub(r'\b([Ss]ociet|[Cc]itt|[Mm]obilit|[Uu]niversit|[Qq]ualit|[Uu]tilit|[Aa]ttivit)a\b', r'\1à', s); s = re.sub(r'(?<=\s)(Dei|Del|Della|Delle|Degli|Dello|Di|E|Ed|Per|Il|La|Le|In|Con|Al|Alla|Da)(?=\s)', lambda m: m.group(1).lower(), s); s = re.sub(r"(?<=\s)(L|D|Dell|All|Nell)(?=['’])", lambda m: m.group(1).lower(), s)
    return re.sub(r"'", '’', s)


def slug(n): return re.sub(r' ', '-', piano(n))


ATECO = [(('01', '02', '03'), 'agricoltura', 'Agricoltura', 'Alimentare'), (('10', '11', '12'), 'alimentare', 'Alimentare e bevande', 'Alimentare'), (('13', '14', '15'), 'abbigliamento', 'Moda e tessile', 'Industria'), (('20', '22', '23', '24', '25', '27', '28', '32', '33', '16', '17', '18', '31'), 'industria', 'Industria', 'Industria'), (('21',), 'farmaceutica', 'Farmaceutica', 'Sanità e assistenza'), (('26',), 'elettronica', 'Elettronica', 'Industria'), (('29', '30'), 'veicoli', 'Veicoli e trasporti', 'Auto e moto'),
         (('35',), 'energia', 'Elettricità e gas', 'Energia'), (('36', '37'), 'acqua', 'Acqua', 'Acqua e rifiuti'), (('38', '39'), 'rifiuti', 'Rifiuti e igiene urbana', 'Acqua e rifiuti'), (('41', '42', '43'), 'costruzioni', 'Costruzioni', 'Costruzioni'), (('45', '46', '47'), 'commercio', 'Commercio', 'Commercio'), (('49',), 'trasporto pubblico', 'Trasporti', 'Trasporti e logistica'), (('50', '51', '52', '53'), 'logistica e scali', 'Porti, aeroporti, logistica', 'Trasporti e logistica'),
         (('55', '56'), 'ristorazione e alberghi', 'Ristorazione e alberghi', 'Turismo'), (('58', '59', '60'), 'editoria e media', 'Editoria e media', 'Media'), (('61', '62', '63'), 'informatica', 'Informatica', 'Informatica e telecomunicazioni'), (('64', '65', '66'), 'finanza', 'Finanza', 'Banche e assicurazioni'), (('68', '81'), 'servizi agli edifici', 'Servizi per edifici', 'Servizi'), (('69', '70', '71', '72', '73', '74'), 'servizi professionali', 'Servizi tecnici e professionali', 'Consulenza'),
         (('77', '78', '79', '80', '82', '84', '94', '95', '96'), 'servizi', 'Servizi', 'Servizi'), (('85',), 'formazione', 'Scuola e formazione', 'Scuola e formazione'), (('86',), 'sanità', 'Sanità', 'Sanità e assistenza'), (('87', '88'), 'assistenza', 'Assistenza sociale', 'Sanità e assistenza'), (('90', '91', '92', '93'), 'cultura e sport', 'Cultura, sport e tempo libero', 'Turismo')]
PAROLE = [(r'gestione rifiuti|ambient|igiene|ecolog|raccolta', '38'), (r'\bacqu|idric|acquedott', '36'), (r'traspor|mobilit|autoline|ferrov|\btram|bus\b', '49'), (r'aeroport|porto|interport', '52'), (r'farmac', '47'), (r'gas|energia|elettric|\bluce', '35'), (r'informatic|digital', '62'), (r'autostrad|strade', '52'), (r'fier|teatro|musei|sport|cultur|turism', '90'), (r'ospedal|sanitar|clinic|casa di cura|istituto di ricovero|poliambulator', '86'), (r'\bsociale|assistenz|anzian|\brsa\b|casa di riposo|solidale', '88'), (r'casa|edilizia|immobil', '68'), (r'parcheggi|sosta', '52'), (r'formazion|scuol|universit', '85')]


def ramo(ateco, testo):
    m = re.search(r'^\D{0,3}(\d{2})(?:[.\s]?\d)', str(ateco or '')); c = m.group(1) if m else None
    if re.search(r'casa di cura|ospedale|poliambulator|casa di riposo|\brsa\b|farmaci', piano(testo)) or not c or c in ('70', '84', '82', '96', '94'):  # il nome dice più del codice
        c = next((k for rx, k in PAROLE[::-1] if re.search(rx, piano(testo))) if re.search(r'casa di|ospedale|poliamb|\brsa\b|farmaci', piano(testo)) else (k for rx, k in PAROLE if re.search(rx, piano(testo))), c)
    return next(((r, s, f) for l, r, s, f in ATECO if c in l), None)


def luogo(sede):
    s = re.sub(r'\s+', ' ', str(sede or '')); m = re.search(r"([A-ZÀ-Ý][A-Za-zÀ-ÿ'’ ]+?)\s*[(-]?\s*\b([A-Z]{2})\)?\s*$", s)
    if not m or m.group(2) not in PROV: return None, None
    c = m.group(1).strip(); w = c.split(' ')
    return c, PROV[m.group(2)][1]


def prova(r, atteso):
    """(cifre, motivo). atteso: codice fiscale dell'ente"""
    if r.get('no'): return None, r['no']
    if 'cifre' not in r: return None, 'schema diverso: da leggere a occhio'
    if atteso and r.get('cf') and r['cf'] != atteso: return None, 'il documento è di un’altra società'
    if r.get('chiusura') and r['chiusura'] != '31-12': return None, 'esercizio che non chiude a dicembre'
    if r.get('multipli'): return None, 'più conti economici nello stesso documento'
    y = sorted(r['cifre'], reverse=True); y0 = y[0] if y else None
    if not y0 or int(y0) < 2024: return None, 'bilancio vecchio o anno non letto'
    c = r['cifre'][y0]; m = 1000 if r.get('migliaia') and r['cifre'][y0].get('ricavi', [1e9])[0] < 5e6 else 1
    if 'ricavi' not in c and 'produzione' in c: pass
    if 'ricavi' not in c or 'utile' not in c: return None, 'ricavi o utile: le due letture non coincidono'
    if not c['utile'][2]: return None, 'utile non confermato nel patrimonio'
    o = r.get('occupati')
    if not o: return None, 'dipendenti non trovati'
    if o.get('frase'): o['torna'] = [True]
    ay = [int(a) for a in o['anni']]; j = 0
    if len(o['numeri']) >= 2 and len(ay) >= 2 and ay[0] < ay[1] and int(y0) in ay: j = 1
    if j >= len(o['torna']) or not o['torna'][j]: return None, 'la somma delle categorie di dipendenti non torna'
    d = o['numeri'][j]
    if d < 50: return None, 'meno di 50 dipendenti'
    if any(v > 1.2 * d or 0.1 * d < v < 0.8 * d for v in o.get('altri', []) if v >= 30): return None, 'dipendenti: cifre diverse in punti diversi del documento'
    prod = r.get('sociale') or 'produzione' in c and c['produzione'][0] > 1.15 * c['ricavi'][0]  # trasporti, ricerca, cultura: gran parte delle entrate sono contributi
    out = {'_prod': prod}; due = ['Tesseract', 'RapidOCR'] if r.get('scansione') else ['pdftotext', 'MuPDF']  # le due letture indipendenti
    for a in y[:2]:
        k = r['cifre'][a]; z = {}
        if prod: k = {**k, 'ricavi': k.get('produzione')} if k.get('produzione') else {a_: b_ for a_, b_ in k.items() if a_ != 'ricavi'}
        for v in ('ricavi', 'utile', 'personale', 'patrimonio'):
            if v not in k or (v == 'utile' and not k[v][2]) or (v == 'personale' and not k[v][2]): continue
            z[v] = [k[v][0] * m, k[v][1], due + ({'utile': ['uguale in due tabelle' if r.get('sociale') else 'uguale nel patrimonio netto'], 'personale': ['somma delle voci']}.get(v, []))]
        out[a] = z
    if out[y0]['ricavi'][0] <= 0: return None, 'ricavi a zero'
    out[y0]['medi' if o['medio'] else 'dipendenti'] = [d, o['p'], [*due, 'scritta in più pagine' if o.get('frase') else 'somma delle categorie']]
    if len(o['numeri']) >= 2 and len(ay) >= 2 and len(o['torna']) > 1 and o['torna'][1 - j] and abs(ay[0] - ay[1]) == 1 and str(ay[1 - j]) in out and o['numeri'][1 - j] >= 1: out[str(ay[1 - j])]['medi' if o['medio'] else 'dipendenti'] = [o['numeri'][1 - j], o['p'], [*due, 'somma delle categorie']]
    p = out[y0].get('personale')
    if m == 1000 and not p: return None, 'migliaia di euro senza il costo del personale che lo confermi'  # Il Nodo e Sassuolo, 26/12: moltiplicati per mille
    if p and not 12000 <= p[0] / d <= 160000: return None, f'costo a persona impossibile: {p[0] / d:.0f}'
    if not 3000 <= out[y0]['ricavi'][0] / d <= (2e7 if p else 3e6): return None, f'ricavi a persona impossibili: {out[y0]["ricavi"][0] / d:.0f}'
    if abs(out[y0]['utile'][0]) > out[y0]['ricavi'][0]: return None, 'utile più grande dei ricavi'
    if p and p[0] > out[y0]['ricavi'][0]: return None, 'personale più grande dei ricavi'
    q = out.get(str(int(y0) - 1), {})
    for v in ('ricavi', 'personale'):
        if v in q and q[v][0] > 0 and v in out[y0] and abs(out[y0][v][0] / q[v][0] - 1) > 0.6: return None, f'{v}: salto oltre il 60%, da guardare a mano'
    return out, None


if __name__ == '__main__':
    T, L = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])); scarti = {}; buoni = {}; dove = {d['u']: (k, x) for k, x in T.items() for d in x['d']}
    for u, r in L.items():
        k, x = dove.get(u, (None, {})); c, no = prova(r, x.get('cf')) if not MEZZO.search(u) else (None, 'relazione di metà anno'); prod = (c or {}).pop('_prod', False)
        if no: scarti.setdefault(no.split(':')[0], []).append(u); continue
        n = nome(x.get('n') or r.get('nome')); g = ramo(r.get('ateco'), f"{x.get('n')} {r.get('nome')}"); citta, reg = luogo(r.get('sede')); chi = r.get('cf') or x.get('cf') or slug(n); y = max(c)
        if chi in buoni and (buoni[chi]['anno'], buoni[chi]['punti']) >= (y, len(c[y])): continue
        buoni[chi] = {'anno': y, 'punti': len(c[y]), 'nome': n, 'ente': re.sub(r'\s+', ' ', (x.get('n') or r.get('nome') or n)).strip(), 'cf': r.get('cf') or x.get('cf'), 'ramo': g, 'citta': citta, 'regione': reg, 'prod': prod, 'perimetro': 'gruppo' if r.get('consolidato') else 'societa', 'url': u, 'byte': r.get('byte'), 'cifre': c, 'sito': k}
    print(len(L), 'letti;', len(buoni), 'buoni;', json.dumps({k: len(v) for k, v in sorted(scarti.items(), key=lambda z: -len(z[1]))}, ensure_ascii=False))
    json.dump({'buoni': buoni, 'scarti': scarti}, open(sys.argv[2].replace('.json', '-esito.json'), 'w'), ensure_ascii=False, indent=1)
