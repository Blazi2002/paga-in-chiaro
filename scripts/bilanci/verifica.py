#!/usr/bin/env python3
"""Da sources/aziende/bilanci/*.json (lettura a occhio, con pagina) a data/bilanci.json, rileggendo ogni cifra da zero nei documenti.
Lettura 2: valore marcato nel file ESEF; se non c'è, riga e colonna del PDF alla pagina indicata.
Prova incrociata: colonna dell'anno prima nel documento dell'anno dopo. Se è cambiata vale la più recente ("rivisto").
Una cifra che non passa resta fuori, con il motivo. Uso: verifica.py <letture.json>... (le stampa raccogli.mjs; non vanno nel repository)."""
import datetime, glob, json, os, re, sys

VOCI = ['ricavi', 'utile', 'personale', 'patrimonio', 'dipendenti', 'medi']
MOLT = {'mln': 1e6, 'k': 1e3, 'n': 1, 'eur': 1}
CIF = re.compile(r'\(?-?\d{1,3}(?:[.,]\d{3})+(?:[.,]\d+)?\)?|\(?-?\d+(?:[.,]\d+)?\)?')
OGGI = datetime.date.today().isoformat()


def scritture(v):
    a = f'{abs(v):,.0f}' if float(v).is_integer() else f'{abs(v):,.1f}'
    return {a, a.replace(',', 'X').replace('.', ',').replace('X', '.')}


def dal_file(q, codici, anno, chiusura):
    if not codici or 'esef' not in q: return None
    fine = anno if chiusura == '12-31' else str(int(anno) + 1)
    for c in codici.split('|'):
        for f in q['esef']['letto']:
            if f['voce'] == c and f['a'] == f'{fine}-{chiusura}' and f.get('valore') is not None: return f['valore']
    return None


def righe_di(q, pagina=None):
    """(pagina, riga) dalle tavole e dalle pagine sul personale"""
    out = [(r[0], r[2]) for r in q.get('pdf', {}).get('letto', {}).get('righe', []) if pagina in (None, r[0])]
    return out + [(z[0], r.strip()) for z in q.get('fuoco', []) if pagina in (None, z[0]) for r in z[2].split('\n')]


def nel_pdf(q, valore, etichetta, pagina=None):
    s = scritture(valore)
    for p, r in righe_di(q, pagina):
        if etichetta and re.search(etichetta, r, re.I) and any(c.strip('()-') in s for c in CIF.findall(r)): return p
    if pagina:  # etichetta su un'altra riga o in un'altra colonna della stessa pagina
        t = ' '.join(r for _, r in righe_di(q, pagina))
        if any(re.search(r'(?<![\d.,])' + re.escape(x) + r'(?!\d)', t) for x in s): return pagina
    return None


def pagina_di(q, valore, etichetta):
    """la pagina del prospetto consolidato che riporta la cifra letta nel file ESEF"""
    s = scritture(valore); c = []
    for r in q.get('pdf', {}).get('letto', {}).get('righe', []):
        if re.search(etichetta, r[2], re.I) and any(x.strip('()-') in s for x in CIF.findall(r[2])):
            t = r[3].lower(); c.append((-(3 if 'consolidat' in t else 0) - (2 if re.search(r'prospett|conto economico|situazione patrimoniale|stato patrimoniale', t) else 0) + (4 if re.search(r'separat|bilancio di esercizio', t) else 0), r[0]))
    return min(c)[1] if c else None


def azienda(slug, a, d):
    cifre, fuori = {}, []
    d = {y: {k: v for k, v in q.items() if k != 'esef' or y not in a.get('senzaEsef', {})} for y, q in d.items()}  # senzaEsef: anni in cui il file marcato è sbagliato (motivo scritto)
    for anno, voci in a['anni'].items():
        for voce, x in voci.items():
            x = list(x) + [None] * (5 - len(x)); v, pag, doc, un, modo = x; doc = doc or anno; cod = a['voci'][voce][2]; et = a['voci'][voce][1]
            m = MOLT[un or ('n' if voce in ('dipendenti', 'medi') else a['unita'])]; q = d.get(doc, {}); letture = []; no = None
            e = dal_file(q, cod, anno, a['chiusura'])
            if e is not None:
                if abs(e - v * m) < 1: letture.append('file ESEF')
                else: no = f'nel file ESEF c’è {e:.0f}'
            if pag:
                if modo == 'somma': letture.append('somma delle voci in pagina')
                elif nel_pdf(q, v, et, pag): letture.append(f'pagina {pag}')
                elif q: no = no or f'non trovata a pagina {pag}'
            if modo == 'due': letture.append('scritta in due comunicati')
            if not letture and not no:
                # nessuna pagina: vale se il documento dell'anno dopo la riporta uguale
                e = dal_file(d.get(str(int(doc) + 1), {}), cod, anno, a['chiusura'])
                if e is not None and abs(e - v * m) < 1: letture.append('file ESEF dell’anno dopo')
                else: no = 'una sola lettura'
            if no: fuori.append([anno, voce, no]); continue
            c = {'v': round(v * m, 2), 'doc': doc, **({'p': pag} if pag else {}), 'letture': ['a occhio'] + letture, 'verificata': OGGI}
            if not pag:
                pp = pagina_di(q, v, et)
                if pp: c['p'] = pp
            r = a.get('rivisti', {}).get(anno, {}).get(voce); z = d.get(str(int(doc) + 1), {}) if doc == anno else {}
            if r:
                if not nel_pdf(d.get(r[2], {}), r[0], et, r[1]): fuori.append([anno, voce, 'valore rivisto non trovato']); continue
                c.update(v=round(r[0] * (MOLT[r[3]] if len(r) > 3 else m), 2), prima=round(v * m, 2), doc=r[2], p=r[1], incrocio='rivisto')
            elif z:
                e = dal_file(z, cod, anno, a['chiusura'])
                if e is not None:
                    if abs(e - v * m) < 1: c['incrocio'] = 'uguale'
                    else: c.update(v=round(e, 2), prima=round(v * m, 2), doc=str(int(doc) + 1), incrocio='rivisto'); c.pop('p', None); pp = pagina_di(z, e / m, et); c.update({'p': pp} if pp else {})
                elif modo == 'somma': c['incrocio'] = 'il bilancio dopo non la riporta'
                else:
                    p = nel_pdf(z, v, et) or nel_pdf(z, v, r'^(Totale|Total|TOTALE)\b')
                    if not p and m == 1e3: p = nel_pdf(z, round(v / 1e3), et)  # il bilancio dopo è scritto in milioni
                    if p: c['incrocio'] = 'uguale'
                    else:
                        t = ' '.join(r for _, r in righe_di(z))
                        if any(re.search(r'(?<![\d.,])' + re.escape(s) + r'(?!\d)', t) for s in scritture(v)): c['incrocio'] = 'uguale'
                        elif voce in ('dipendenti', 'medi'): c['incrocio'] = 'il bilancio dopo non la riporta'
                        else: fuori.append([anno, voce, 'il bilancio dopo non riporta la stessa cifra']); continue
            if a.get('rilette', {}).get(anno, {}).get(voce): c['riletta'] = a['rilette'][anno][voce]
            cifre.setdefault(anno, {})[voce] = c
    return cifre, fuori


if __name__ == '__main__':
    D = {}
    for f in sys.argv[1:]:
        for a, x in json.load(open(f)).items():
            for y, z in x.items(): D.setdefault('poste-italiane' if a == 'poste' else a, {}).setdefault(y, {}).update(z)
    F = 'data/bilanci.json'; vecchio = json.load(open(F)) if os.path.exists(F) else {'aziende': {}}; tot = 0
    for f in sorted(glob.glob('sources/aziende/bilanci/*.json')):
        slug = os.path.basename(f)[:-5]; a = json.load(open(f))
        if slug not in D and slug in vecchio['aziende'] and not a.get('senzaDocumenti'): continue  # non letta questa volta: resta com'è
        cifre, fuori = azienda(slug, a, D.get(slug, {}))
        docs = a.get('documenti', {}); vd = vecchio['aziende'].get(slug, {}).get('documenti', {})
        for y, x in docs.items():
            q = D.get(slug, {}).get(y, {}).get('pdf', {}); b = q.get('byte') if q.get('url') == x['pdf'] else vd.get(y, {}).get('byte') if vd.get(y, {}).get('pdf') == x['pdf'] else None
            if b: x['byte'] = b
        vecchio['aziende'][slug] = {'ente': a['ente'], 'perimetro': a['perimetro'], 'chiusura': a['chiusura'], 'voci': {k: x[0] for k, x in a['voci'].items()}, 'documenti': {y: x for y, x in docs.items() if any(c['doc'] == y for l in cifre.values() for c in l.values())}, **{k: a[k] for k in ('soloParte', 'holding', 'cambi', 'capitalizzato') if k in a}, 'cifre': cifre}
        tot += sum(len(x) for x in cifre.values()); print(slug, sum(len(x) for x in cifre.values()), 'cifre', 'FUORI: ' + '; '.join(' '.join(x) for x in fuori) if fuori else '', 'riviste:', sum(1 for x in cifre.values() for c in x.values() if c.get('incrocio') == 'rivisto'))
    json.dump({'verificato': OGGI, 'aziende': dict(sorted(vecchio['aziende'].items()))}, open(F, 'w'), ensure_ascii=False, indent=1); print(tot, 'cifre verificate')
