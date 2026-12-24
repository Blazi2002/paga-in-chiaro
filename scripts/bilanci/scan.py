#!/usr/bin/env python3
"""Bilanci pubblicati come fotografie (scansioni senza testo): due riconoscimenti indipendenti delle cifre, con due programmi diversi.
 A) Tesseract a 300 punti: etichette e cifre;   B) RapidOCR (un altro modello, un'altra immagine): solo le cifre, rimesse accanto alle etichette.
Poi le stesse prove del lettore civile.py: letture uguali, utile uguale in due punti, personale e dipendenti uguali alle loro somme.
Uso: scan.py <file.pdf> -> una riga JSON, come civile.py"""
import csv, io, json, os, re, subprocess, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import civile as C

os.environ['OMP_THREAD_LIMIT'] = '1'; PAGINE = 140
CONTO = re.compile(r'valore della produzione|salari e stipendi|costi per il personale', re.I); STATO = re.compile(r'totale patrimonio netto|patrimonio netto', re.I)
GENTE = re.compile(r'numero medio|organico medio|dati sull.occupazione', re.I); CAT = re.compile(r'dirigent|quadri|impiegat|operai', re.I)
CIFRA = re.compile(r'^[(\[-]?\s?\d[\d.,\s]*[)\]]?-?$')


def immagine(pag, dpi, dove):
    import fitz
    f = os.path.join(dove, f'p{pag.number}-{dpi}.png'); pag.get_pixmap(dpi=dpi, colorspace=fitz.csGRAY).save(f); return f


def tess(f, psm, tsv=False):
    r = subprocess.run(['tesseract', f, '-', '-l', 'ita', '--psm', str(psm)] + (['tsv'] if tsv else []), capture_output=True, timeout=120); return r.stdout.decode('utf8', 'replace')


def numero(w):
    """1.234.567 scritto in tutti i modi in cui esce da una fotografia; None se non è una cifra sicura"""
    w = w.strip().replace('[', '(').replace(']', ')').replace('−', '-').replace('–', '-')
    if not CIFRA.match(w) or re.fullmatch(r'\d{1,2}[).]', w): return None  # «1)» è il numero della voce, non una cifra
    g = re.sub(r'\s*([.,])\s*', r'\1', w); n = re.sub(r'[()\s-]', '', g); neg = '(' in g or ')' in g or '-' in g
    if re.fullmatch(r'\d{1,3}(?:[.,]\d{3})+', n): n = n.replace(',', '.')
    elif re.fullmatch(r'\d{1,3}(?:[.,]\d{3})+[.,]\d{1,2}', n): n = re.sub(r',', '.', n[:re.search(r'[.,]\d{1,2}$', n).start()]) + ',' + re.search(r'\d{1,2}$', n).group()
    elif not re.fullmatch(r'\d{1,4}(?:,\d{1,2})?', n): return None
    return f'({n})' if neg else n


def parole_a(f, k):
    out = []
    for r in csv.DictReader(io.StringIO(tess(f, 6, True)), delimiter='\t', quoting=csv.QUOTE_NONE):
        w = (r.get('text') or '').strip()
        if not w or float(r['conf']) < 25 or not re.search(r'\w|^[-–]$', w): continue
        x, y, l, h = (int(r[c]) * k for c in ('left', 'top', 'width', 'height')); out.append([w, x, y, x + l, y + h])
    return out


MOTORE = None


def parole_b(f, k):
    global MOTORE
    if MOTORE is None:
        from rapidocr_onnxruntime import RapidOCR
        MOTORE = RapidOCR(intra_op_num_threads=1, inter_op_num_threads=1)
    r, _ = MOTORE(f, use_cls=False); out = []
    for q, t, conf in r or []:
        n = numero(t)
        if n is None or float(conf) < 0.45: continue
        xs = [p[0] * k for p in q]; ys = [p[1] * k for p in q]; out.append([n, min(xs), min(ys), max(xs), max(ys)])
    return out


def ritaglio(f, k, box):
    """le cifre corte (2, 14) il secondo programma da solo non le trova: gli si dà il ritaglio e le legge senza sapere cosa ha letto il primo"""
    import cv2
    im = RITAGLI.get(f)
    if im is None: RITAGLI.clear(); im = RITAGLI[f] = cv2.imread(f, 0)
    x0, y0, x1, y1 = (int(v / k) for v in box); q = im[max(0, y0 - 6):y1 + 6, max(0, x0 - 9):x1 + 9]
    if not q.size: return None
    r, _ = MOTORE(cv2.cvtColor(cv2.resize(q, None, fx=1.4, fy=1.4), cv2.COLOR_GRAY2BGR), use_det=False, use_cls=False); return numero(r[0][0]) if r and float(r[0][1]) >= 0.4 else None


RITAGLI = {}


def righe(p, parole):
    """le parole di una pagina, riga per riga, con la pendenza della fotografia tollerata"""
    w = sorted(parole, key=lambda x: ((x[2] + x[4]) / 2, x[1])); R = []
    for x in w:
        c = (x[2] + x[4]) / 2; r = min((r for r in R[-6:]), key=lambda r: abs(r[0] - c), default=None)
        if r and abs(r[0] - c) <= 4.2: r[1].append(x); r[0] = (r[0] * (len(r[1]) - 1) + c) / len(r[1])
        else: R.append([c, [x]])
    return [(p, C.unisci([(x[0], x[1], x[3]) for x in r[1]])) for r in sorted(R, key=lambda r: r[0])]


def bilancio(f):
    import fitz
    d = fitz.open(f)
    if sum(len(p.get_text()) for p in d) >= 1500: return {'no': 'ha già il testo'}
    if len(d) > PAGINE: return {'no': 'scansione troppo lunga', 'pagine': len(d)}
    with tempfile.TemporaryDirectory() as T:
        veloce = [tess(immagine(p, 130, T), 6) for p in d]; k = set()
        for i, t in enumerate(veloce):
            if CONTO.search(t) and len(re.findall(r'\d\.\d{3}', t)) >= 6: k |= {i - 1, i, i + 1}
            if STATO.search(t) and len(re.findall(r'\d\.\d{3}', t)) >= 8: k |= {i}
            if GENTE.search(t) or len(set(x.lower() for x in CAT.findall(t))) >= 3: k |= {i, i + 1}
        k = sorted(i for i in k if 0 <= i < len(d)); capo = '\n'.join(veloce[:3])
        if not k or not any(CONTO.search(veloce[i]) for i in k): return {'no': 'scansione senza conto economico', 'pagine': len(d)}
        if len(k) > 45: return {'no': 'scansione: troppe pagine da leggere', 'pagine': len(d)}
        A = []; B = []
        for i in k:
            wa = parole_a(immagine(d[i], 300, T), 72 / 300); nb = parole_b(immagine(d[i], 220, T), 72 / 220); pa = []; pb = []
            gente = len(set(x.lower() for x in CAT.findall(veloce[i]))) >= 2; f2 = os.path.join(T, f'p{i}-220.png')
            for x in wa:
                n = numero(x[0]); pa.append([n or x[0], *x[1:]]); cx, cy = (x[1] + x[3]) / 2, (x[2] + x[4]) / 2
                if n is None: pb.append(x)
                elif gente and not any(a[1] - 3 < cx < a[3] + 3 and a[2] - 2 < cy < a[4] + 2 for a in nb):
                    m = ritaglio(f2, 72 / 220, x[1:])
                    if m: pb.append([m, *x[1:]])
            A += righe(i + 1, pa); B += righe(i + 1, pb + nb)
    testo = capo + '\n'.join(veloce[i] for i in k); o = C.testata(capo); o['pagine'] = len(d); o['scansione'] = True; o['migliaia'] = bool(re.search(r'(?:in|importi in|valori in) (?:migliaia|/000)', testo, re.I)); return C.confronta(o, A, B, 30)


if __name__ == '__main__': print(json.dumps(bilancio(sys.argv[1]), ensure_ascii=False))
