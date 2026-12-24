#!/bin/sh
# Sul runner: installa quello che serve e legge i documenti delle aziende indicate. Uso: sh scripts/bilanci/leggi.sh azienda,azienda
pip install -q lxml; sudo apt-get install -y -qq poppler-utils > /dev/null 2>&1
exec env FUOCO=1 NODE_OPTIONS=--max-http-header-size=131072 node scripts/bilanci/raccogli.mjs "$@"
