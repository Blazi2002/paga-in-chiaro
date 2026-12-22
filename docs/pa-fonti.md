# Pubblica amministrazione: fonti (studio del 22/12/2026)

Niente è acceso. Prima di accendere serve l'ok di Christian. Condizioni d'uso, robots.txt e pagine lette stanno nel repository privato (`pa/2026-12-22/`).

## In breve

- **inPA** è la fonte che conta: 1.559 avvisi aperti in una lista pubblica, riuso permesso citando la fonte (CC-BY 3.0). Di questi, **557** diventano annunci completi di cifra, luogo, ente e scadenza.
- **Gazzetta Ufficiale concorsi**: riuso permesso citando la fonte, elenco RSS ufficiale il martedì e il venerdì. Non dice quasi mai lo stipendio: utile come controllo, non come fonte.
- **ASL, università ed enti di ricerca**: chi pubblica su inPA è già dentro. I portali comuni (MUR, Euraxess) bloccano il nostro lettore: fuori.

## Fonti

| Fonte | Condizioni d'uso | robots.txt | Elenco | Esito |
|---|---|---|---|---|
| inPA, pagine dei bandi (www.inpa.gov.it) | CC-BY 3.0 salvo diversa indicazione: riuso libero citando la fonte e, dove possibile, l'indirizzo della pagina | permesse | sitemap aggiornata ogni giorno | **pronta da collegare** |
| inPA, servizio dati e allegati PDF (portale.inpa.gov.it) | come sopra | **tutto vietato** | API | non si legge; bozza di email già pronta per chiedere un accesso |
| Gazzetta Ufficiale, 4ª serie | riproduzione permessa citando la fonte e il carattere "non autentico e gratuito" | nessun file, quindi nessun divieto | RSS ufficiale: 74 voci nel numero 97, 60 concorsi | solo controllo |
| MUR (bandi.mur.gov.it) | non lette | risponde vuoto (protezione) | – | bloccata |
| Euraxess | non lette | permesso | – | bloccata (403) |
| dati.gov.it | – | 403 | – | bloccata |
| CNR (selezionionline.cnr.it), INFN | nessun divieto trovato nelle pagine lette | nessun file | solo pagine | non serve: i loro bandi sono già su inPA |
| INAF, Istituto superiore di sanità | – | il server non risponde al nostro lettore | – | si passa da inPA |
| Banca d'Italia | riuso libero con citazione | elenco dei bandi vietato | RSS vietato da robots.txt | fuori per ora |
| Istat | nessun divieto in robots.txt | permesso | pagine | già su inPA quando assume |

## I 1.559 avvisi di inPA

| | Avvisi |
|---|---|
| **Diventano annunci** | **557** |
| Mobilità (solo per chi è già dipendente pubblico) | 372 |
| Scuola: classi di concorso, supplenze, commissioni | 135 |
| Riservati a personale interno o da stabilizzare | 101 |
| Incarichi professionali e collaborazioni | 96 |
| Concorsi senza cifra sicura (dirigenti di enti locali, aree miste, regioni con contratti propri) | 137 |
| Altro: idonei, borse, militari, nomine, annullati, chiusi, senza luogo | 161 |

I 557 per tipo di ente:

| Ente | Annunci | Al Sud | Qualificati |
|---|---|---|---|
| Comuni, province, unioni | 318 | 95 | 136 |
| Sanità (31 enti) | 103 | 27 | 69 |
| Enti di ricerca | 54 | 19 | 42 |
| Università | 33 | 8 | 20 |
| Altri | 49 | 9 | 23 |
| **Totale** | **557** | **158 (28%)** | **290 (52%)** |

"Qualificati" = area dei funzionari o superiore, medici e dirigenti sanitari, ricercatori e tecnologi. 330 dei 557 sono usciti negli ultimi 14 giorni: il ricambio c'è. 181 scadono entro il 31/12.

## La cifra

- **60 dal bando**: inPA ha i campi "Corrispettivo minimo/massimo annuo", ma li compila solo un ente su dieci.
- **497 dalla tabella del contratto pubblico**: stipendio base dell'area scritta nel bando, tredicesima compresa. È sempre un minimo ("da"), perché le indennità restano fuori.
- Tabelle in `src/contratti-pubblici.js`: Funzioni locali 2025-2027, Funzioni centrali 2025-2027, Istruzione e ricerca 2025-2027, Sanità 2022-2024 (il rinnovo 2025-2027 non è ancora firmato), dirigenti della sanità 2022-2024. Sanità, dirigenti sanitari e Istruzione e ricerca sono controllati sul testo firmato. Per Funzioni locali e centrali il sito dell'ARAN rifiuta il nostro lettore: valori controllati su due fonti ciascuno e, per le locali, sulle cifre scritte dagli enti.
- **Controllo**: in 24 bandi abbiamo sia la cifra dell'ente sia la nostra. In 23 combaciano (differenze dal -8% al +4%, dovute a tredicesima, anno della tabella o indennità); nell'altro l'ente indica la paga del part-time.
- Niente cifra dove il contratto nazionale non vale: Trento, Bolzano, enti locali di Friuli Venezia Giulia e Valle d'Aosta, Regione Siciliana e Regione Sardegna.

## Cancello di qualità

- Identità, robots.txt e condizioni salvati.
- 14 annunci sorteggiati, enti diversi, confrontati a mano con la pagina ufficiale: cifra, luogo, ente e scadenza giusti in tutti e 14.
- Un bando letto per intero sul sito dell'ente (Comune di Como) riporta la stessa tabella che usiamo.
- Errore trovato e corretto prima del sorteggio: "elevata qualificazione" della sanità è un'area a parte, con paga più alta.

## Cosa manca per accendere

1. L'ok di Christian.
2. Lettura di ogni notte: solo i bandi nuovi (circa 50 al giorno), più il controllo di quelli in scadenza.
3. Sulla scheda: etichetta "Concorso pubblico", data di scadenza, "dal bando" o "dalla tabella del contratto pubblico", fonte inPA con licenza.

## Punti legali da tenere d'occhio

- inPA vieta ai programmi il servizio dati, ma pubblica gli stessi bandi su pagine permesse e in una lista fatta per i motori di ricerca. Leggiamo solo quelle.
- La Gazzetta chiede di indicare il carattere "gratuito" dei testi: da rivedere prima di qualsiasi guadagno, insieme alla regola sulle fonti.
