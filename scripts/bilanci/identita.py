#!/usr/bin/env python3
"""Chi è la società del documento: ragione sociale e comune della sede, letti nelle prime pagine (schema del Registro imprese o bilancio sociale).
Non indovina: se il comune non è scritto accanto alla sede, resta vuoto. Uso: identita.py elenco.json -> tra @@INIZIO@@ e @@FINE@@ {indirizzo: {ente, citta, sigla}}"""
import base64, gzip, json, re, subprocess, sys, unicodedata
from conferma import file_di

C = json.load(open('data/netto/comuni.json')); C = C.get('comuni', C)
def piano(s): return re.sub(r'[^a-z0-9]+', ' ', unicodedata.normalize('NFD', str(s)).encode('ascii', 'ignore').decode().lower()).strip()
def coppie():
    for x in (C if isinstance(C, list) else C.values()):
        n, p = (x[0], x[1]) if isinstance(x, list) else (x.get('nome') or x.get('n') or x.get('comune'), x.get('sigla') or x.get('p') or x.get('provincia'))
        if n and p: yield n, p
COM = {}
for n, p in coppie(): COM.setdefault(piano(n), []).append((n, p))
SIG = {p for l in COM.values() for _, p in l}
STOP = re.compile(r'^(bilancio|esercizio|stato patrimoniale|v\.|pag|relazione|al 31|sommario|indice|nota|registro|www|informazioni generali)', re.I)


def ente(t):
    m = re.search(r'Denominazione:\s*(.+(?:\n(?!\s*(?:Sede|Codice|Partita))\s*\S.*)?)', t)
    if m: return re.sub(r'\s+', ' ', m.group(1)).strip()
    r = [x.strip() for x in t.split('\n')]
    for i, x in enumerate(r[:500]):
        m = re.match(r'(.*?)\s*dati anagrafici\s*$', x, re.I)
        if not m: continue
        if m.group(1):  # stampa del Registro imprese: il nome è a sinistra e può continuare nella riga dopo
            giu = next((y for y in r[i + 1:i + 4] if y), ''); return re.sub(r'\s+', ' ', m.group(1) + ('' if re.match(r'indirizzo|forma|codice', giu, re.I) else ' ' + re.split(r'\s{3,}', giu)[0])).strip()
        su = []
        for y in r[max(0, i - 8):i][::-1]:
            if not y and su: break
            if y and STOP.match(y): break
            if y: su.append(y)
        if su: return re.sub(r'\s+', ' ', ' '.join(su[:3][::-1])).strip()
    m = re.search(r"Nome dell.ente\s+(.+(?:\n(?!\s*(?:Codice|Partita|Forma))\s{8,}\S.*)?)", t)
    return re.sub(r'\s+', ' ', m.group(1)).strip() if m else ''


def sede(t):
    for m in sorted(list(re.finditer(r'\bsede(?: legale)?(?: in)?\b\s*:?', t, re.I))[:12], key=lambda x: not re.search(r'legale|\bin\s*$', x.group(0), re.I)):
        a = t[max(0, m.start() - 130):m.start()] if re.search(r'\bin\s*$', m.group(0), re.I) else ''; b = t[m.end():m.end() + 170]
        # nel modello del Registro imprese la via può stare sopra «Sede in»: si guardano le due parti insieme
        for blocco in (b.split('Codice')[0], a + ' ' + b.split('Codice')[0]):
            grezzo = re.sub(r'\s+', ' ', blocco); w = piano(blocco).split(); sig = [x for x in re.findall(r'\b[A-Z]{2}\b', grezzo) if x in SIG]
            for k in range(5, 0, -1):
                for i in range(len(w) - k + 1):
                    n = ' '.join(w[i:i + k]); c = COM.get(n)
                    if not c: continue
                    if i and w[i - 1] in ('via', 'viale', 'piazza', 'corso', 'largo', 'strada', 'san', 'santa'): continue
                    ok = [x for x in c if x[1] in sig] or ([c[0]] if len(c) == 1 and not sig and len(n) > 3 else [])
                    if ok: return ok[0]
    return '', ''


if __name__ == '__main__':
    out = {}
    for u in json.load(open(sys.argv[1])):
        try: t = subprocess.run(['pdftotext', '-layout', '-l', '14', file_di(u), '-'], capture_output=True, timeout=60).stdout.decode('utf8', 'ignore')
        except Exception as e: out[u] = {'errore': str(e)[:60]}; continue
        c = sede(t); out[u] = {'ente': ente(t)[:140], 'citta': c[0], 'sigla': c[1]}
    print('@@INIZIO@@'); print(base64.b64encode(gzip.compress(json.dumps(out, ensure_ascii=False).encode())).decode()); print('@@FINE@@')
