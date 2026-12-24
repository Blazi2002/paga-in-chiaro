#!/usr/bin/env python3
"""Righe di un bilancio già scaricato intorno a un'espressione. Uso: intorno.py <azienda> <anno> <espressione> <prima> <dopo> <massimo>"""
import json, re, subprocess, sys, hashlib, os
from urllib.parse import urlparse
a, y, rx, pr, po, m = sys.argv[1:7]
d = json.load(open('sources/aziende/documenti.json'))
for u in d[a][y]:
    h = hashlib.sha1(u.encode()).hexdigest()[:20]; e = re.search(r'\.(\w{2,5})$', urlparse(u).path); f = f"az-cache/{urlparse(u).netloc}/{h}{e.group(0) if e else ''}"
    if not os.path.exists(f) or open(f, 'rb').read(4) != b'%PDF': continue
    t = subprocess.run(['pdftotext', '-layout', f, '-'], capture_output=True).stdout.decode('utf8', 'replace'); n = 0
    for p, x in enumerate(t.split('\f'), 1):
        l = x.split('\n'); fatto = -1
        for i, r in enumerate(l):
            if i > fatto and re.search(rx, r) and n < int(m):
                n += 1; fatto = i + int(po); print(f'== p{p}'); print('\n'.join('  ' + re.sub(r'\s{2,}', '  ', z.strip())[:170] for z in l[max(0, i - int(pr)):fatto + 1] if z.strip()))
