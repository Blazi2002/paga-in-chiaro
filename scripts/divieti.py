import sys, re, os, glob
TOS = os.path.join(os.environ.get('PRIVATO_DIR', 'privato'), 'tos')  # repository privato (21/12)
DIV = re.compile(r"(you may not|you must not|you shall not|you agree not to|you will not|may not be|not permitted|prohibited|forbidden|è vietat\w*|sono vietat\w*|vietat[oa]|non è consentit\w*|non sono consentit\w*|è fatto divieto|se proh[ií]be|interdit\w*|untersagt|nicht gestattet)", re.I)
for slug in sys.argv[1].split(','):
    d = [x for x in os.listdir(TOS) if x.lower().endswith('-' + slug.lower())]
    if not d: print('??', slug); continue
    print(f'######## {slug}')
    for f in sorted(glob.glob(f'{TOS}/{d[0]}/legale-*.txt')):
        t = open(f, encoding='utf8').read(); url = t.split('\n', 1)[0][5:]
        if re.search(r'privacy|cookie|data-processing|sub-processor|security', url, re.I): continue
        corpo = re.sub(r'\s+', ' ', t.split('-' * 60, 1)[-1])
        hits = []
        for m in DIV.finditer(corpo):
            w = corpo[max(0, m.start() - 120): m.end() + 260]
            if not any(w[100:180] in h for h in hits): hits.append(w)
            if len(hits) >= 5: break
        print(f'== {url} ({len(corpo)} car.)')
        for h in hits: print('   ·', h)
