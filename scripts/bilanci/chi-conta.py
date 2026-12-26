#!/usr/bin/env python3
"""Il totale dei dipendenti può contenere chi dipendente non è: volontari, soci che non lavorano, collaboratori, tirocinanti, interinali (Socioculturale,
26/12: 3.222 con 10 volontari e 80 soci non lavoratori, i dipendenti sono 3.131). Per ogni scheda guarda le righe sopra il totale e segnala quelle parole.
Uso: chi-conta.py elenco.json, con {scheda: [indirizzo, [[anno, voce, numero, pagina]]]} (documenti già in AZ_CACHE)"""
import json, re, subprocess, sys
from conferma import file_di, ha

ESTRANEI = re.compile(r'volontar|soci non lavorator|collaborator|libero.?professionist|liberi.?professionist|partit[ae] iva|stagist|\bstage\b|tirocin|interinal|somministrat|amministrator|autonom|servizio civile|borsist|co\.?co\.?', re.I)
if __name__ == '__main__':
    for s, (u, l) in json.load(open(sys.argv[1])).items():
        for y, v, n, p in l:
            try: r = [re.sub(r'\s+', ' ', x).strip() for x in subprocess.run(['pdftotext', '-layout', '-f', str(p), '-l', str(p), file_di(u), '-'], capture_output=True, timeout=60).stdout.decode('utf8', 'ignore').split('\n')]
            except Exception as e: print('CONTA non letto', s, str(e)[:50]); continue
            r = [x for x in r if x]; i = next((k for k, x in enumerate(r) if ha(x, n) and re.search(r'total|dipend|organico|numero medio', x, re.I)), next((k for k, x in enumerate(r) if ha(x, n)), None))
            if i is None: print('CONTA riga non trovata', s, n, 'p', p); continue
            sopra = [x for x in r[max(0, i - 14):i + 1] if ESTRANEI.search(x) and re.search(r'\s[1-9]\d*(?:[.,]\d+)?\b', x) and len(x) < 110]
            if sopra: print('CONTA', s, n, 'p', p, '|', r[i][:70], '|', ' ; '.join(sopra[:4])[:260])
