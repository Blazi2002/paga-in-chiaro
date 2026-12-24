#!/bin/sh
# Sul runner: cerca nell'ultimo bilancio delle aziende indicate chi è entrato nel gruppo quell'anno. Uso: sh scripts/bilanci/acquisizioni.sh anno azienda azienda...
sudo apt-get install -y -qq poppler-utils > /dev/null 2>&1; A=$1; shift
python3 -c "
import json,sys;D=json.load(open('sources/aziende/documenti.json'));json.dump({k:{'$A':D[k]['$A'][:1]} for k in sys.argv[1:] if '$A' in D.get(k,{})},open('/tmp/doc.json','w'))" "$@"
pip install -q lxml; env DOCUMENTI=/tmp/doc.json NODE_OPTIONS=--max-http-header-size=131072 node scripts/bilanci/racco?li.mjs > /dev/null 2>&1
for a in "$@"; do echo "### $a"; python3 scripts/bilanci/intorno.py $a $A '(contributo|variazion|effetto|crescita|entrata|ingresso|inclusione).{0,70}(acquisizion|perimetro|area di consolidamento|consolidamento di|scope)' 0 1 6 | cut -c1-230; done
