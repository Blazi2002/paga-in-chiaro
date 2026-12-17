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

## 2. Aziende accese oggi

Ogni azienda accesa ha le condizioni d'uso lette, robots.txt rispettato e cifre controllate sulla pagina originale. I numeri vengono dalla lettura di oggi pomeriggio: tutti gli annunci letti, quelli in Italia e quelli con RAL.

| Azienda | Canale | Letti | In Italia | Con RAL | Condizioni d'uso |
|---|---|---:|---:|---:|---|
| Lexroom | Ashby | 60 | 37 | 35 | sul sito nessuna pagina di condizioni d'uso, solo privacy e cookie (letto a mano) |
| Octopus Energy Italia | Lever | 165 | 39 | 33 | note legali lette: nessun divieto |
| Dpway | Teamtailor | 25 | 25 | 24 | nessuna pagina di condizioni d'uso (a mano) |
| Digital Pills | Teamtailor | 17 | 17 | 13 | nessuna pagina di condizioni d'uso (a mano) |
| Agile Lab | Teamtailor | 12 | 12 | 11 | nessuna pagina di condizioni d'uso, né sul sito né sul sito carriere (a mano) |
| Leaf Space | Teamtailor | 10 | 10 | 10 | nessuna pagina di condizioni d'uso (a mano) |
| WPP Media | Greenhouse | 826 | 11 | 8 | terms of use letti: nessun divieto |
| Club Med | sitemap JobPosting | 14 | 14 | 7 | informazioni legali lette: nessun divieto |
| Centro Cardiologico Monzino | sitemap | 6 | 6 | 6 | nessuna pagina di condizioni d'uso (a mano) |
| Kampaay | Teamtailor | 6 | 6 | 5 | termini e condizioni letti: nessun divieto |
| Strategic Management Partners | Teamtailor | 6 | 5 | 5 | nessuna pagina di condizioni d'uso (a mano) |
| Mia-Platform | Recruitee | 5 | 5 | 5 | nessuna pagina di condizioni d'uso (a mano); 4 cifre sono "Total Package", variabile compreso |
| Banco BPM | InRecruiting | 6 | 6 | 3 | disclaimer letto: nessun divieto |
| Dos Design | Teamtailor | 3 | 3 | 3 | nessuna pagina di condizioni d'uso (a mano) |
| Sanofi Italia | sitemap JobPosting | 11 | 11 | 2 | terms of use letti: nessun divieto |
| Irideos | Teamtailor | 7 | 3 | 2 | note legali del gruppo Retelit lette: nessun divieto |
| Digitouch | Teamtailor | 6 | 5 | 2 | nessuna pagina di condizioni d'uso (a mano) |
| Revolv Space | Teamtailor | 2 | 2 | 2 | nessuna pagina di condizioni d'uso (a mano) |
| Nexi | sitemap | 4 | 4 | 1 | note legali lette: nessun divieto |
| TrueLayer | Ashby | 4 | 2 | 1 | nessuna condizione d'uso del sito, solo termini del servizio (a mano) |
| Eoliann | Teamtailor | 2 | 2 | 1 | nessuna pagina di condizioni d'uso (a mano) |
| Compri | Teamtailor | 2 | 2 | 1 | nessuna pagina di condizioni d'uso (a mano) |
| **Totale: 22 aziende** | | | **227** | **180** | |

## 3. Aziende scartate per condizioni d'uso

| Azienda | Clausola | Pagina |
|---|---|---|
| KPMG | "You may not use any scraper, robot, bot, spider, data-mining tool, automated script or other automated means to access, acquire, copy, index, monitor, or harvest any portion of the Site…" | kpmg.com/xx/en/misc/legal.html |
| PwC | vietato "Scaricare e archiviare sistematicamente il contenuto" e usare "qualsiasi robot, spider … per recuperare, indicizzare, raschiare, estrarre dati" | pwc.com/it/it/legal-privacy/termini-condizioni.html |
| Engineering | "È vietata qualsiasi forma di … estrazione o riutilizzazione sistematica … dei Contenuti del Sito" | eng.it/it/legal/termini-di-utilizzo-del-sito |
| WeRoad | "L'utilizzo di robot, spider, crawler o altri strumenti automatizzati per accedere o raccogliere contenuti del Sito è vietato…" | weroad.it/legal/termini-e-condizioni |
| TheFork | punto 6.2 "Azioni vietate": vietato "Utilizzare, monitorare, estrarre o copiare l'architettura, il contenuto o i dati della Piattaforma TheFork" con robot, spider o scraper | thefork.it/legal |
| Expedia, Mercuri Urval | divieto di lettura automatica, trovato dal censimento | estratti nel registro |

**Casi dubbi, accesi solo se lo decidi tu:**
- **Amplifon** (43 annunci con RAL): "La riproduzione dei materiali contenuti all'interno del sito, con qualsiasi mezzo analogico o digitale, non è consentita".
- **Primark** (39): "You must not … copy (including making digital copies of) any materials"; "…for commercial purposes".
- **Mainstreaming** (3): "You may not use, reproduce, distribute, or create derivative works of any content from this Website".
- **Indra** (1): "Se prohíbe expresamente su utilización con fines comerciales o para su distribución".
- **Nebuly** (6): "(iv) extract, replicate or derive Nebuly's software". Sembra una clausola sulla licenza del software.

**Non verificabili oggi, restano spente:**
- Tuidi: le condizioni sono su iubenda, che vieta la lettura automatica;
- Méthode e Reportaid: siti irraggiungibili;
- Exelab: risponde 403;
- Boston Scientific e Cortilia: pagina legale illeggibile.

**Scartate per qualità:**
- Sorgenia: le "offerte" sono tariffe;
- Duferco: il link porta a una pagina generica;
- Alma: identità incerta.

## 4. Common Crawl: prima esecuzione (17/12, 16:58–19:30)

- **Condizioni d'uso di Common Crawl** (commoncrawl.org/terms-of-use), salvate nel registro alla voce "Common Crawl (scoperta)":
  - licenza limitata (sezione 1);
  - vietato "interfering with or disrupting the Service and/or the servers" (sezione 2f);
  - rispetto dei diritti di terzi (sezione 3).
- **robots.txt:** la frase "of course you are welcome to download our data via https" c'era, e la scoperta è partita.
- **Metodo.** Solo l'indice **Parquet**, cioè i file di dati pubblici: la CDX API non è servita.
  - Letti i dati delle ultime 4 raccolte (CC-MAIN-2026-47, 43, 39, 34): di ogni file Parquet solo il footer e, per i file che contengono gli indirizzi degli ATS, una sola lettura filtrata.
  - DuckDB con un solo thread e 2 secondi di pausa tra una richiesta e l'altra.

| ATS | Slug trovati | Con indizi italiani nell'indirizzo | Provati sull'API ufficiale | Con annunci in Italia oggi | Di cui con RAL | Annunci in Italia | Annunci con RAL |
|---|---:|---:|---:|---:|---:|---:|---:|
| Greenhouse | 5.466 | 7 | 5.466 | 249 | 50 | 1.573 | 221 |
| Ashby | 3.878 | 8 | 3.878 | 271 | 77 | 1.272 | 350 |
| Teamtailor | 1.512 | 71 | 1.512 | 90 | 40 | 797 | 483 |
| Breezy | 1.865 | 27 | 1.865 | 95 | 8 | 828 | 34 |
| Lever | 73 | 0 | 73 | 11 | 3 | 119 | 52 |
| Recruitee | 1.149 | 65 | 406 (fermato da un 403) | 19 | 6 | 85 | 32 |
| Personio | 4.021 | 22 | 371 (fermato da un 429) | 15 | 0 | 63 | 0 |
| Workable | 6.295 | 17 | 33 (fermato da un 429) | 4 | 0 | 19 | 0 |
| SmartRecruiters | 1.421 | 64 | 1.421 | 0 | 0 | 0 | 0 |
| JOIN, Factorial, Zoho | 2.911 | 36 | 0 (nessun lettore) | – | – | – | – |
| **Totale** | **28.591** | **317** | **15.025** | **754** | **184** | **4.756** | **1.172** |

- **707 aziende nuove** sono entrate nel registro come `da_fare`, nella categoria "Scoperta Common Crawl". Le altre 47 erano già note: Satispay, Prima, Lexroom, WPP Media, Docker, WeRoad (resta vietata), Nebuly…
- **Nessuna è stata accesa.** Prima servono condizioni d'uso, campione e verifica a mano.
- **Molte con RAL sono lavori poco qualificati:** Club del Sole (100 annunci, chef e pizzaioli), Praesidium (promoter), Le Tue Lezioni (babysitter), SumUp (agenti a provvigione, già esclusi dal filtro).
- **Tra le qualificate:** Satispay (47 con RAL), Prima (35), Alan (24), Deliveroo (15), The Flex (15), Enpal (12), MioDottore (12), Objectway (11), Jensen Hughes (11), vCluster (9), Kong (8), RevenueCat (8), Capco (7), Doctolib (7), Shopfully (7), Cirrus Logic (6).

**Correzioni per la prossima esecuzione (domenica):**
- Un 403 o un 429 su un sottodominio (Personio, Recruitee, Teamtailor, Breezy) ora ferma solo quell'azienda, non tutto l'ATS. Personio e Recruitee riprendono dagli slug non ancora provati.
- **Workable resta fuori dalla conferma in massa:** ha un indirizzo unico e ha risposto 429. Lo usa anche il giro notturno, e con le nuove protezioni una fonte bloccata si riaccende solo a mano.

## 5. Tabella dei settori

Stima con le fonti di stasera: annunci pubblicati stamattina, meno quelli delle fonti spente (KPMG, WeRoad, TheFork), più gli annunci con RAL delle 22 aziende accese, stage esclusi.

Non conta due effetti di stanotte:
- il tetto alle agenzie per settore, che dovrebbe aggiungerne;
- gli stage che passano nella loro sezione, che ne tolgono.

Il dato vero arriva dal riepilogo di domattina.

| Settore | Prima (stamattina) | Dopo (stima) | Obiettivo |
|---|---:|---:|---:|
| Tech e IT | 518 | 491 | ≥ 1.500 |
| Ingegneria e R&D | 472 | 489 | ≥ 1.000 |
| Finanza e amministrazione | 308 | 269 | ≥ 800 |
| Consulenza e progetti | 130 | 108 | ≥ 500 |
| Vendite e business (B2B) | 210 | 234 | ≥ 400 |
| Marketing e design | 105 | 119 | ≥ 300 |
| HR, legale e uffici | 201 | 205 | ≥ 300 |
| **Totale qualificati** | **1.944** | **1.915** | |
| **% qualificati sul totale** | **43,3%** (su 4.485) | **42,6%** (su 4.497) | ≥ 50% |

- **Registro:** 2.749 voci; 134 collegate, 880 da fare (707 da Common Crawl), 40 vietate per condizioni d'uso, 209 bloccate.
- **Prossimo passo con il potenziale più alto:** collegare le aziende qualificate scoperte con Common Crawl (circa 180 con annunci con RAL, 1.172 annunci), con la metodologia completa e partendo da quelle con più annunci qualificati.
