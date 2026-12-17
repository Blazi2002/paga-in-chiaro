#!/usr/bin/env python3
"""Scoperta delle aziende sugli ATS dall'indice colonnare (Parquet) di Common Crawl.

Common Crawl serve SOLO a sapere quali aziende esistono su un ATS: gli annunci si leggono poi
dalle API ufficiali degli ATS (scripts/cc-scoperta.mjs conferma), con la metodologia del registro.

Regole:
- robots.txt di data.commoncrawl.org dice "Disallow: /" per i crawler, ma nello stesso file:
  "of course you are welcome to download our data via https". Controlliamo la frase a ogni esecuzione:
  se sparisce, ci fermiamo.
- Poche richieste, una alla volta (DuckDB con un solo thread), con pause tra un file e l'altro.
- Leggiamo solo le colonne e i blocchi (row group) degli host degli ATS: l'indice è ordinato per SURT,
  quindi per ogni host bastano pochi blocchi di uno o due file.

Uscita: data/scoperta/slug-cc.json (stesso formato di cc-scoperta.mjs) e un riepilogo per ATS.
Uso: python3 scripts/cc-parquet.py [numero_raccolte=4] [minuti=150]
"""
import gzip, io, json, os, re, sys, time, urllib.request, urllib.parse
import duckdb

UA = 'PagaInChiaroBot/1.0 (+https://blazi2002.github.io/paga-in-chiaro/; contatto: https://github.com/Blazi2002/paga-in-chiaro/issues)'
DATI = 'https://data.commoncrawl.org'
INDICE = 'https://index.commoncrawl.org'
FRASE_DATI = "welcome to download our data via https"
PAUSA = 2.0
N_RACCOLTE = int(sys.argv[1]) if len(sys.argv) > 1 else 4
FINE = time.time() + 60 * (int(sys.argv[2]) if len(sys.argv) > 2 else 150)
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
FILE_SLUG = os.path.join(ROOT, 'data/scoperta/slug-cc.json')
os.makedirs(os.path.dirname(FILE_SLUG), exist_ok=True)

def scarica(url, tentativi=5):
    for t in range(tentativi):
        time.sleep(PAUSA)
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=120) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code in (403, 429):
                sys.exit(f'Common Crawl risponde {e.code} su {url}: mi fermo e non insisto.')
            if e.code == 404:
                return None
            attesa = min(300, 20 * 2 ** t)
            print(f'  {url}: HTTP {e.code}, riprovo tra {attesa}s', flush=True)
            time.sleep(attesa)
        except Exception as e:  # rete lenta
            attesa = min(300, 20 * 2 ** t)
            print(f'  {url}: {e}, riprovo tra {attesa}s', flush=True)
            time.sleep(attesa)
    raise RuntimeError(f'{url}: troppi errori')

# 1) permesso esplicito nel robots.txt (a ogni esecuzione)
robots = (scarica(f'{DATI}/robots.txt') or b'').decode('utf8', 'replace')
if FRASE_DATI not in robots:
    sys.exit('robots.txt di data.commoncrawl.org: la frase che permette di scaricare i dati non c\'è più. Mi fermo.')
print('robots.txt di data.commoncrawl.org: permesso esplicito presente ("%s")' % FRASE_DATI, flush=True)

# 2) ultime raccolte (collinfo.json è esplicitamente permesso dal robots.txt dell'indice)
raccolte = [c['id'] for c in json.loads(scarica(f'{INDICE}/collinfo.json'))][:N_RACCOLTE]
print('raccolte:', ', '.join(raccolte), flush=True)

# 3) schemi: prefisso SURT dell'host -> come ricavare lo slug
def primo(u):
    p = [x for x in u.path.split('/') if x]
    return urllib.parse.unquote(p[0]) if p else ''
def sotto(dominio):
    def f(u):
        h = u.hostname or ''
        if not h.endswith('.' + dominio):
            return ''
        resto = h[: -len(dominio) - 1].split('.')
        return resto[-1] if resto else ''
    return f
def gh(u):
    q = urllib.parse.parse_qs(u.query).get('for')
    return q[0] if q else primo(u)
def join_(u):
    p = [x for x in u.path.split('/') if x]
    return urllib.parse.unquote(p[1]) if len(p) > 1 and p[0] == 'companies' else ''

SCHEMI = [
    dict(ats='greenhouse', surt='io,greenhouse,boards)', slug=gh),
    dict(ats='greenhouse', surt='io,greenhouse,job-boards)', slug=gh),
    dict(ats='greenhouse', eu=True, surt='io,greenhouse,eu,job-boards)', slug=gh),
    dict(ats='lever', surt='co,lever,jobs)', slug=primo),
    dict(ats='lever', eu=True, surt='co,lever,eu,jobs)', slug=primo),
    dict(ats='ashby', surt='com,ashbyhq,jobs)', slug=primo),
    dict(ats='workable', surt='com,workable,apply)', slug=primo),
    dict(ats='smartrecruiters', surt='com,smartrecruiters,jobs)', slug=primo),
    dict(ats='smartrecruiters', surt='com,smartrecruiters,careers)', slug=primo),
    dict(ats='recruitee', surt='com,recruitee,', slug=sotto('recruitee.com')),
    dict(ats='personio', dominio='de', surt='de,personio,jobs,', slug=sotto('jobs.personio.de')),
    dict(ats='personio', dominio='com', surt='com,personio,jobs,', slug=sotto('jobs.personio.com')),
    dict(ats='teamtailor', surt='com,teamtailor,', slug=sotto('teamtailor.com')),
    dict(ats='bamboohr', surt='com,bamboohr,', slug=sotto('bamboohr.com'), filtro='/careers'),
    dict(ats='join', surt='com,join)/companies', slug=join_),
    dict(ats='breezy', surt='hr,breezy,', slug=sotto('breezy.hr')),
    dict(ats='inrecruiting', surt='it,intervieweb,', slug=sotto('intervieweb.it')),
    dict(ats='factorial', surt='com,factorialhr,', slug=sotto('factorialhr.com')),
    dict(ats='zoho', surt='eu,zohorecruit,', slug=sotto('zohorecruit.eu')),
]
NO = {'', 'embed', 'v1', 'api', 'j', 'jobs', 'www', 'app', 'careers', 'career', 'static', 'assets', 'login', 'signin', 'robots.txt',
      'favicon.ico', 'sitemap.xml', 'privacy', 'terms', 'help', 'support', 'blog', 'status', 'cdn', 'images', 'search', 'oauth', 'auth',
      'admin', 'en', 'de', 'it', 'fr', 'es', 'zinrec', 'inrecruiting'}
ITALIA = re.compile(r'\b(ital(y|ia|ian[oa]?|ien)|milan[oe]?|rom[ae]|turin|torino|bologna|firenze|florence|napoli|naples|padova|padua|verona|bergamo|brescia|genova|genoa|bari|catania|palermo|venezia|venice|trieste|modena|parma|pisa|cagliari|lecce|ancona|perugia|trento|bolzano|vicenza|treviso|udine|monza|como|varese|pescara|salerno|remote[-_ ]?(eu|emea|europe)|emea|europe|srl|spa|italiana|lavoro|stage|tirocinio|sviluppatore|ingegnere|commerciale|impiegat[oa]|addett[oa]|responsabile)\b', re.I)

def fine_range(surt):
    # fine esclusa del prefisso: ")" -> "*", "," -> "-", "/xxx" -> "/xxy"
    return surt[:-1] + chr(ord(surt[-1]) + 1)

stato = json.load(open(FILE_SLUG)) if os.path.exists(FILE_SLUG) else {'fatti': {}, 'slug': {}}
stato.setdefault('parquet', {})
con = duckdb.connect()
con.execute("INSTALL httpfs; LOAD httpfs; SET threads=1; SET http_retries=3; SET http_keep_alive=false;")
try:
    con.execute(f"SET custom_user_agent='{UA}'")
except Exception:
    pass

def statistiche(url):
    """min/max di url_surtkey per ogni row group (solo il footer del file)."""
    time.sleep(PAUSA)
    righe = con.execute("""SELECT row_group_id, stats_min_value, stats_max_value FROM parquet_metadata(?) WHERE path_in_schema = 'url_surtkey'""", [url]).fetchall()
    return [(r[0], r[1], r[2]) for r in righe]

def registra(sc, url):
    try:
        u = urllib.parse.urlsplit(url)
    except Exception:
        return
    if sc.get('filtro') and sc['filtro'] not in u.path:
        return
    slug = (sc['slug'](u) or '').split('?')[0].split('#')[0].strip()
    if slug.lower() in NO or len(slug) > 80 or re.search(r'\s{2}|[<>"]', slug):
        return
    ck = f"{sc['ats']}{'-eu' if sc.get('eu') else ''}{'-' + sc['dominio'] if sc.get('dominio') else ''}:{slug.lower()}"
    v = stato['slug'].get(ck)
    if not v:
        v = stato['slug'][ck] = dict(ats=sc['ats'], slug=slug, url=0, italia=0, esempi=[])
        if sc.get('eu'): v['eu'] = True
        if sc.get('dominio'): v['dominio'] = sc['dominio']
    v['url'] += 1
    testo = urllib.parse.unquote(u.path + ' ' + u.query).replace('-', ' ').replace('_', ' ').replace('+', ' ').replace('/', ' ')
    if ITALIA.search(testo) or ITALIA.search(slug):
        v['italia'] += 1
        if len(v['esempi']) < 3:
            v['esempi'].append(url[:200])

RANGES = [(sc['surt'], fine_range(sc['surt']), sc) for sc in SCHEMI]
for crawl in raccolte:
    chiave_c = f'parquet|{crawl}'
    st = stato['parquet'].setdefault(chiave_c, {'statistiche': {}, 'letti': [], 'url': {}})
    if st.get('finito'):
        continue
    elenco = scarica(f'{DATI}/crawl-data/{crawl}/cc-index-table.paths.gz')
    if not elenco:
        print(f'{crawl}: elenco dei file Parquet non trovato', flush=True)
        continue
    file = [f'{DATI}/{p}' for p in gzip.decompress(elenco).decode().split('\n') if '/subset=warc/' in p and p.endswith('.parquet')]
    print(f'{crawl}: {len(file)} file Parquet (subset=warc)', flush=True)
    finito = True
    for f in file:
        if time.time() > FINE:
            finito = False
            break
        if f in st['letti']:
            continue
        # 1 lettura del footer: min/max di url_surtkey del file
        if f not in st['statistiche']:
            s = statistiche(f)
            st['statistiche'][f] = [min(x[1] for x in s), max(x[2] for x in s)]
        mn, mx = st['statistiche'][f]
        toccati = [(lo, hi, sc) for (lo, hi, sc) in RANGES if not (mx < lo or mn >= hi)]
        if toccati:
            cond = ' OR '.join(['(url_surtkey >= ? AND url_surtkey < ?)'] * len(toccati))
            par = [f] + [x for (lo, hi, _) in toccati for x in (lo, hi)]
            time.sleep(PAUSA)
            righe = con.execute(f"SELECT url_surtkey, url FROM read_parquet(?) WHERE fetch_status = 200 AND ({cond})", par).fetchall()
            for (surt, url) in righe:
                for (lo, hi, sc) in toccati:
                    if lo <= surt < hi:
                        registra(sc, url)
                        st['url'][sc['ats']] = st['url'].get(sc['ats'], 0) + 1
                        break
            print(f'  {f.rsplit("/", 1)[-1]}: {len(righe)} indirizzi di ATS, slug totali {len(stato["slug"])}', flush=True)
        st['letti'].append(f)
        json.dump(stato, open(FILE_SLUG, 'w'))
    st['finito'] = finito
    if finito:
        st.pop('statistiche', None)
        print(f'FATTO {crawl}: indirizzi per ATS {json.dumps(st["url"])}', flush=True)
    json.dump(stato, open(FILE_SLUG, 'w'))
    if not finito:
        print('tempo finito: riprendo alla prossima esecuzione', flush=True)
        break

per_ats = {}
for v in stato['slug'].values():
    r = per_ats.setdefault(v['ats'], {'slug': 0, 'conIndiziItalia': 0})
    r['slug'] += 1
    r['conIndiziItalia'] += 1 if v['italia'] > 0 else 0
print('RIEPILOGO_PARQUET ' + json.dumps({'raccolte': raccolte, 'perAts': per_ats, 'slugTotali': len(stato['slug'])}), flush=True)
