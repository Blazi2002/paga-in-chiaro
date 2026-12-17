set +e
node scripts/cc-candidati.mjs 80
echo "=== VERIFICA"
node scripts/verifica.mjs sources/prova-cc.json
