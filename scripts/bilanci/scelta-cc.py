"""Dall'elenco di Common Crawl ai documenti da leggere: al massimo 2 per sito, divisi in gruppi per dominio (un dominio sta in un gruppo solo)"""
import json, re, sys, glob
from urllib.parse import urlparse,unquote
l=json.load(open(sys.argv[1])); NG=int(sys.argv[2])
R='/home/claude/paga-in-chiaro/'; vis=set()
for f in glob.glob(R+'sources/aziende/siti-*.json'):
    for x in json.load(open(f)): vis.add(re.sub(r'^www\.','',urlparse(x['u'] if '//' in x['u'] else 'http://'+x['u']).netloc.lower()))
L = R + 'data/scoperta/siti-letti-cc.json'; letti = set() if 'tutti' in sys.argv else set(json.load(open(L)))  # siti già letti nei giri passati: non si rileggono
on=set()
for f in ('data/bilanci-brevi.json','data/bilanci.json'):
    for b in json.load(open(R+f))['aziende'].values():
        for d in b['documenti'].values(): on.add(re.sub(r'^www\.','',urlparse(d['pdf']).netloc.lower()))
NO=re.compile(r'comune|provincia|regione\.|cittametropolitana|unione|\.gov\.it|\.edu\.it|asl|ausl|asst|aosp|ospedaliera|camcom|camera-?commercio|ordine|collegio|parco|scuola|liceo|istituto|univ|arpa|consorziobonifica|bonifica|ente|albo|autorita|port|cnr|infn|inaf|ministero|agenziaentrate|anci|partito|trasparenza-?pa|halley|portaleamministrazione|consiglio|diocesi|parrocchia|condominio|fitp|federazion|coni\.|pro-?loco',re.I)
NF=re.compile(r'preventiv|prevision|budget|semestr|trimestr|verbale|delibera|determin|bando|slide|present|abc|guida|manual|corso|dispens|tesi|articol|rassegna|circolar|partecipativ|gener|ambiental|energetic|arboreo|idric|competenz|di-?genere|catalog',re.I)
G={}
for u in l:
    p=urlparse(u); h=re.sub(r'^www\.','',p.netloc.lower()); f=unquote(p.path.split('/')[-1]); 
    if h in vis or h in on or h in letti or NO.search(h) or NF.search(f): continue
    a=max([int(y) for y in re.findall(r'20(?:1\d|2[0-6])',f)] or [0]) or 0
    if a and a<2024: continue
    if not re.search(r'bilanc|nota.?integrativa|fascicolo|annual|relazione.{0,12}(finanz|annual)',f,re.I): continue
    s=(a if a<2026 else 2025, 2*bool(re.search(r'esercizio|consolidat|fascicolo|cee|xbrl|integrativa|ordinario',f,re.I))+bool(re.search('sociale',f,re.I)), -len(f)); G.setdefault(h,[]).append((s,u))
base = lambda h: '.'.join(h.split('.')[-2:]); civ = [[] for _ in range(NG)]; soc = [[] for _ in range(NG)]; dom = {}; SO = re.compile('social', re.I)
for h, x in sorted(G.items(), key=lambda z: base(z[0])):  # per sito: il bilancio più nuovo e il bilancio sociale più nuovo
    x.sort(reverse=True); k = dom.setdefault(base(h), len(dom) % NG)
    for dove, l2 in ((civ, [u for _, u in x if not SO.search(unquote(u.split('/')[-1]))]), (soc, [u for _, u in x if SO.search(unquote(u.split('/')[-1]))])): dove[k] += l2[1:4] if 'secondi' in sys.argv else l2[:1]  # secondi: i documenti che la prima scelta ha lasciato fuori
print(len(l), 'indirizzi,', len(G), 'siti, bilanci', [len(o) for o in civ], 'sociali', [len(o) for o in soc])
for i in range(NG): json.dump(civ[i], open(f'/tmp/az2/cc-c{i}.json', 'w')); json.dump(soc[i], open(f'/tmp/az2/cc-s{i}.json', 'w'))
if 'segna' in sys.argv: json.dump(sorted(letti | set(G)), open(L, 'w'), indent=0)
