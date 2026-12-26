#!/usr/bin/env python3
"""Elenco dei bilanci in PDF pubblicati sui siti .it, dall'indice colonnare di Common Crawl: solo gli indirizzi, i documenti si leggono poi dal sito
ufficiale con la rete educata. Stesse regole di scripts/cc-parquet.py: permesso scritto nel robots.txt, un file alla volta, pause.
Uso: python3 scripts/bilanci/indice-cc.py [raccolte=3] [minuti=25] [inizio=it, fine=it-]; SALTA=3 parte dalla quarta raccolta"""
import gzip, json, os, sys, time, urllib.error, urllib.request
import duckdb

UA = 'PagaInChiaroBot/1.0 (+https://pagainchiaro.it/; contatto: pagainchiaro.contatti@gmail.com)'
DATI = 'https://data.commoncrawl.org'; N = int(sys.argv[1]) if len(sys.argv) > 1 else 3; FINE = time.time() + 60 * (int(sys.argv[2]) if len(sys.argv) > 2 else 25)
DA, A = (sys.argv[3], sys.argv[4]) if len(sys.argv) > 4 else ('it,', 'it-')
PAROLE = os.environ.get('PAROLE') or r"(bilanc|nota[-_ .%20]*integrativa|relazione[-_ .%20]*finanziaria|stato[-_ .%20]*per[-_ .%20]*stato|country[-_ .%20]*by[-_ .%20]*country|annual[-_ .%20]*report|relazione[-_ .%20]*annuale|rfa[-_ ]?20|fascicolo)"


trovati = {}


def salva(): json.dump(sorted(trovati), open('/tmp/indice.json', 'w')); print('salvati', len(trovati), flush=True)  # li stampa indice-pulito.mjs, senza chi è escluso


def scarica(url):
    for t in range(4):
        time.sleep(1.5)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=120) as r: return r.read()
        except urllib.error.HTTPError as e:
            if e.code in (403, 429): salva(); print(f'Common Crawl risponde {e.code}: mi fermo e non insisto.'); sys.exit(0)  # quello che c’è si tiene
            time.sleep(15 * 2 ** t)
        except Exception: time.sleep(15 * 2 ** t)
    sys.exit(f'{url}: troppi errori')


if 'welcome to download our data via https' not in scarica(f'{DATI}/robots.txt').decode('utf8', 'replace'): sys.exit('il permesso nel robots.txt non c’è più: mi fermo')
raccolte = [c['id'] for c in json.loads(scarica('https://index.commoncrawl.org/collinfo.json'))][int(os.environ.get('SALTA', 0)):][:N]; print('raccolte', raccolte, flush=True)
con = duckdb.connect(); con.execute("INSTALL httpfs; LOAD httpfs; SET threads=2; SET http_retries=3; SET memory_limit='10GB';")
try: con.execute(f"SET custom_user_agent='{UA}'")
except Exception: pass
for c in raccolte:
    file = [f'{DATI}/{p}' for p in gzip.decompress(scarica(f'{DATI}/crawl-data/{c}/cc-index-table.paths.gz')).decode().split('\n') if '/subset=warc/' in p]; print(c, len(file), 'file', flush=True)
    estremi = {}

    def est(i):
        if i not in estremi:
            time.sleep(2); estremi[i] = con.execute("SELECT min(stats_min_value), max(stats_max_value) FROM parquet_metadata(?) WHERE path_in_schema='url_surtkey'", [file[i]]).fetchone()
        return estremi[i]
    # i file non sono in ordine: di ognuno si legge solo il piede (da dove a dove va), poi si aprono quelli che toccano la zona cercata
    buoni = [i for i in range(len(file)) if est(i)[1] >= DA and est(i)[0] < A]; print('file da aprire', buoni, flush=True)
    for i in buoni:
        if time.time() > FINE: break
        t = time.time()
        try: r = con.execute("SELECT url FROM read_parquet(?) WHERE url_surtkey >= ? AND url_surtkey < ? AND fetch_status = 200 AND content_mime_detected = 'application/pdf' AND regexp_matches(lower(url_path), ?) AND regexp_matches(url_path, '202[4-6]')", [file[i], DA, A, PAROLE]).fetchall()
        except Exception as e:  # il 26/12 un 403 qui ha buttato via tre ore di elenco: si salva quello che c'è e ci si ferma, senza insistere
            salva(); print('Common Crawl non risponde più:', str(e)[:120].replace('\n', ' '), flush=True); sys.exit(0)
        for (u,) in r: trovati.setdefault(u, c)
        print(' ', i, len(r), 'indirizzi', round(time.time() - t), 's, in tutto', len(trovati), flush=True); time.sleep(1.5)
    salva()
    if time.time() > FINE: print('tempo finito in', c); break
salva()
