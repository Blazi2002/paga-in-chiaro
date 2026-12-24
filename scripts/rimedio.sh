#!/usr/bin/env bash
# Quando il giro della notte (o un push) fallisce: ripubblica il sito con i dati che ci sono già, togliendo gli annunci
# delle fonti spente. Non legge nessuna fonte e non scrive nel repository.
# - Se i test di main passano, si usa main.
# - Se non passano, si usa il codice dell'ultima pubblicazione riuscita, ma con il registro e le decisioni di oggi:
#   una fonte spenta esce comunque e il codice rotto non va online.
# Uso: bash scripts/rimedio.sh <cartella del sito>
set -euo pipefail
{ # tutto in un blocco: bash lo legge per intero prima che il checkout cambi questo file
OUT="${1:-_site}"
REGISTRO="data/registro_fonti.yaml data/decisioni_manuali.json"
ALTRI="sources/esclusioni.json sources/ritirati.json" # chi ha chiesto di uscire e gli annunci sbagliati
if npm test > /tmp/rimedio-test.txt 2>&1; then
  echo "Test di main passati: si pubblica main."
else
  echo "Test di main non passati: si cerca l'ultima pubblicazione riuscita."
  mkdir -p /tmp/registro-oggi && for f in $REGISTRO $ALTRI; do mkdir -p "/tmp/registro-oggi/$(dirname "$f")"; cp "$f" "/tmp/registro-oggi/$f"; done
  BUONO="${ULTIMO_BUONO:-}"
  if [ -z "$BUONO" ]; then
    for riga in $(gh api "repos/$GITHUB_REPOSITORY/deployments?environment=github-pages&per_page=30" --jq '.[] | "\(.id):\(.sha)"'); do
      if [ "$(gh api "repos/$GITHUB_REPOSITORY/deployments/${riga%%:*}/statuses" --jq '[.[].state] | any(. == "success")')" = "true" ]; then BUONO="${riga##*:}"; break; fi
    done
  fi
  [ -n "$BUONO" ] || { echo "Nessuna pubblicazione riuscita trovata"; exit 1; }
  echo "Codice di $BUONO, registro di oggi."
  git checkout -q --force "$BUONO"
  for f in $REGISTRO $ALTRI; do cp "/tmp/registro-oggi/$f" "$f"; done
fi
node scripts/prepara-sito.mjs "$OUT"
exit 0
}
