# Report del 17 dicembre 2026 (sera): protezione del registro, condizioni d'uso, Common Crawl

## 1. Protezione del registro

**Cosa ho fatto:**
- **Campo `decisione_manuale`** nel registro, nel formato "AAAA-MM-GG | spenta/accesa/esclusa | motivo".
- **Registro delle decisioni** `data/decisioni_manuali.json`: accetta solo aggiunte. Se il registro venisse sostituito da una versione vecchia, questo file vince.
- **Fonti spente bloccate.** Una fonte con stato `vietata_tos` o `bloccata`, o spenta a mano, **non cambia più stato per nessun processo automatico**: censimento, ripristini, unioni di risultati, giro notturno. Il blocco sta dentro `salvaRegistro`, che è l'unica funzione che scrive il registro. Se un processo prova a cambiare una di queste fonti, la modifica viene respinta e scritta nel log.
- **Unico modo per cambiarle:** `node scripts/decisione.mjs "<azienda>" <spenta|accesa|esclusa> <stato> "<motivo>"`, una decisione manuale esplicita.
- **Decisioni registrate:** KPMG, PwC, Engineering, WeRoad, Expedia, Mercuri Urval, TheFork (condizioni d'uso); Openjobmetis e Hunters Group (spente da te, anti-bot); Adzuna (spenta da te); Gi Group Professionals (robots.txt).
- **Giro notturno.**
  - Prima di leggere, il passo "Controllo del registro" esce con errore se trova una fonte spenta che risulta accesa. Il giro non parte.
  - Prima di pubblicare, controlla di nuovo il registro e le fonti lette nella notte. Se trova una fonte spenta accesa o letta, **non pubblica**, restano online i dati di ieri e il riepilogo si apre con "⚠️ PUBBLICAZIONE FERMATA".
  - In più, i test girano all'inizio di ogni giro notturno: se uno fallisce, il giro si ferma.

**Il test che fallisce di proposito** è `test/registro.test.js`, fatto girare sul registro finto `test/casi/registro-finto.yaml`. Nel registro finto KPMG è spenta a mano ma "collegata":

```
$ REGISTRO_FILE=test/casi/registro-finto.yaml node --test test/registro.test.js
not ok 1 - registro (casi/registro-finto.yaml): nessuna fonte spenta è accesa o viene letta
    fonti spente che risultano accese
      azienda: 'KPMG'
      motivo: "accesa, ma decisione manuale: 2026-12-17 | spenta | condizioni d'uso: vietano scraper e bot"
ok 2 - un salvataggio automatico non riaccende una fonte spenta (il caso KPMG)
# pass 1
# fail 1
```

Sul registro vero lo stesso test passa:

```
$ node --test test/registro.test.js
ok 1 - registro (data/registro_fonti.yaml): nessuna fonte spenta è accesa o viene letta
ok 2 - un salvataggio automatico non riaccende una fonte spenta (il caso KPMG)
# pass 2
# fail 0
```

Il secondo test simula il difetto di oggi: un censimento con risultati vecchi prova a riaccendere KPMG, sbloccare Hays e cancellare le voci. Tutto viene respinto. Se il file del registro torna a una versione vecchia, il registro delle decisioni lo rimette a posto. Spegnere in automatico resta possibile: con un errore 403 la fonte passa a `bloccata`. Infine, solo una decisione manuale esplicita riaccende la fonte.

Anche il controllo prima del giro, provato sul registro finto, esce con errore e scrive "⚠️ GIRO FERMATO … KPMG". Sul registro vero esce senza errori.

**Tutti i test: 96 su 96 passano.**
