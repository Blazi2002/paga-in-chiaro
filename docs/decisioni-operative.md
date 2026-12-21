# Decisioni operative

Decise da Christian il **21 dicembre 2026**. Valgono da questo giorno. Ogni cambio a queste regole lo decide Christian.

## 1. Pubblico

Professionisti di 25–35 anni, lavori qualificati, grandi città. Il sito resta aperto a tutti, ma le priorità si scelgono pensando a loro.

## 2. Promessa

> Sai quanto paga un lavoro prima di candidarti. Solo annunci con lo stipendio, verificati, dai siti ufficiali, senza account.

## 3. Fonti

- Prima i datori di lavoro diretti (aziende e pubblica amministrazione).
- **Nessuna agenzia nuova come fonte.**
- Agenzie già collegate:
  - tetto del **5%** nei settori qualificati e del **15%** negli altri;
  - massimo **10%** sul totale;
  - dentro il tetto passano prima gli annunci che dichiarano l'azienda cliente;
  - etichetta "tramite agenzia" sempre.
- **Prima di applicare il nuovo tetto** si dice a Christian quanti annunci si perdono: in totale, per settore e al Sud.
  Fatto il 21/12: sul pubblicato del 21/12 si perdono 345 annunci su 3.022, di cui 21 al Sud (data/verifica/simula-tetto-2026-12-21.json).
  **Il 21/12 alle 18:00 Christian ha approvato il tetto: attivo dal giro del 22/12.**
- Aggregatori solo con licenza. Dai loro annunci si escludono quelli d'agenzia e gli stipendi stimati.

## 4. Cancello di qualità per ogni fonte nuova

1. Identità della fonte confermata.
2. robots.txt e condizioni d'uso salvati.
3. 10 annunci verificati a mano:
   - con 1 errore si corregge e si rifà la verifica;
   - con 2 o più errori la fonte non si accende.
4. Controllo di coerenza notturno e campione settimanale.
5. Spegnimento automatico sopra il 5% di errori.

**Soglie del sito, misurate alla cieca:**
- cifre: sotto il 2%;
- settori e luoghi: sotto il 5%.

## 5. Lancio

Non c'è una data, solo criteri. Devono essere veri tutti insieme:

- qualità sotto le soglie (punto 4);
- almeno **4.000 annunci verificati**;
- Cloudflare Pages, dominio e statistiche attivi;
- controllo indipendente su 30 annunci fatto;
- giro da utente di Christian fatto.

Il report tiene una checklist del lancio con lo stato di ogni criterio.

## 6. Obiettivi al 15 gennaio 2027

Aggiornati il 21/12 alle 18:00. **Tutti gli obiettivi si contano sugli annunci con il tetto nuovo alle agenzie.**

- annunci verificati:
  - **base: 6.000**;
  - **ambizioso: 10.000**, raggiungibile solo con fonti grandi nuove (inPA o una licenza aggregatore). Il report mostra la distanza da entrambi;
- Sud e isole al 15% degli annunci;
- settori qualificati al 50% degli annunci.

## Il cancello di qualità viene prima dei numeri

Deciso il 21/12 alle 18:00. Il cancello di qualità vale più di qualsiasi obiettivo numerico. Se per avvicinarsi a un obiettivo bisognerebbe allentare un controllo, il controllo non si allenta e si avvisa Christian.

## La qualità può solo salire, mai scendere (regola permanente)

Decisa da Christian il 21/12/2026 alle 19:43.

- **Soglie a cricchetto.** L'ultimo tasso d'errore misurato alla cieca diventa la nuova soglia massima per cifre, settori, luoghi e modalità. Le soglie si possono solo stringere, mai allargare.
- **Misura prima della produzione.** Ogni modifica a lettori, regole, definizioni o modello AI si misura sui set di riferimento prima di andare in produzione. Se peggiora anche un solo indicatore, non va in produzione.
- **Test.** I test non si cancellano né si indeboliscono mai: si aggiungono soltanto.
- **Controlli spostati da Claude a GitHub.** Sono consentiti solo se il controllo resta identico o diventa più severo.

**Come è applicata (21/12):**

1. **Cancello del giro notturno** (`scripts/controlla-qualita.mjs`, passo "Cancello di qualità" di aggiorna.yml).
   - Dopo la lettura e la classificazione, e prima di salvare, il giro confronta il pubblicato con i set di riferimento etichettati alla cieca:
     - cifre: 98 annunci;
     - settori: 576 annunci;
     - luoghi: 300 annunci;
     - modalità: 96 annunci.
   - Un annuncio del set che quella notte non è pubblicato tiene il suo ultimo esito, così il set resta fisso.
   - Se un tasso supera la sua soglia, il giro non salva e non pubblica: il sito resta quello del giorno prima. Si apre una segnalazione con gli annunci peggiorati.
   - Se nessun tasso supera la soglia, le soglie scendono ai tassi della notte.
   - Ogni modifica al codice passa da qui prima di arrivare al sito: è la misura prima della produzione. Le modifiche all'AI e alle definizioni si misurano anche prima, con i confronti sui set di riferimento.
2. **Soglie** in `data/qualita/soglie.json`.
   - Le scrive solo il giro, e solo verso il basso.
   - Punto di partenza, il pubblicato del 21/12 (tasso grezzo):
     - cifre 14,3%;
     - settori 17,4%;
     - luoghi 8,7%;
     - modalità 0%.
   - Le soglie del lancio (cifre 2%, settori e luoghi 5%) restano gli obiettivi da raggiungere. Il cricchetto impedisce di tornare indietro.
3. **Test che bloccano ogni passo indietro** (`test/cricchetto.test.js`):
   - un aumento di una soglia nella cronologia;
   - un calo del numero di test o di controlli sotto `test/minimi.json` (che a sua volta può solo salire);
   - la logica del cricchetto stessa.

Il giro notturno parte solo se tutti i test passano.

**Eccezione: le rimozioni su richiesta** (`rimuovi.yml`) si pubblicano sempre, per l'impegno delle 48 ore. Togliere un annuncio non peggiora i tassi, perché l'annuncio tiene il suo ultimo esito.

## 7. Budget

Fino a **100 € al mese** in tutto, tra licenze, AI e dominio. Ogni spesa nuova la approva Christian prima.
Il dominio lo compra Christian prima del lancio (21/12).

## Piano di crescita (in quest'ordine)

a) **Aziende in attesa.** Lavorare le 827 aziende "da_fare" e le 211 "in_attesa" del registro.
   - Ordine: prima Sud e isole, poi settori qualificati, poi annunci con RAL.
   - Usare i file già scaricati da GitHub.
   - Raccogliere le richieste di permesso in un unico blocco.

b) **Pubblica amministrazione: inPA e Gazzetta Ufficiale concorsi.**
   - Verificare condizioni d'uso, robots.txt e feed.
   - Se il riuso citando la fonte è consentito, collegarli.
   - Lo stipendio viene dal bando o dalla tabella del contratto pubblico, e la scheda dice da dove viene.

c) **Sospesi.** Dopo il controllo dei 50 del 22/12, proporre le correzioni e misurare quanti annunci giusti tornano.

d) **Scoperta.**
   - Common Crawl sulle raccolte degli ultimi 12 mesi e sui sistemi di selezione italiani ed europei (Personio, Recruitee, JOIN, Factorial, InRecruiting, Altamira…), rispettando la regola 429/403.
   - JobPosting e sitemap per i siti delle PMI.

## Censimento delle fonti (docs/mappa-fonti.md, solo analisi)

Il censimento comprende tutte le fonti di annunci con stipendio in Italia, una riga per fonte:

1. siti carriere, divisi per sistema di selezione (compresi quelli non ancora coperti; Workday solo dalle pagine vetrina);
2. pubblica amministrazione:
   - inPA e Gazzetta Ufficiale concorsi;
   - ASL e aziende ospedaliere di tutte le regioni;
   - università ed enti di ricerca;
   - enti nazionali;
   - società a partecipazione pubblica;
3. servizi per l'impiego: portale nazionale del Ministero, portali delle 20 regioni, EURES;
4. aggregatori (Adzuna, Jooble, Jobrapido, Careerjet, Talent.com e altri):
   - API o programmi partner, e loro condizioni;
   - quanti annunci resterebbero togliendo agenzie e stipendi stimati;
5. bacheche istituzionali e di settore: AlmaLaurea, servizi carriere delle università, ITS Academy, ordini professionali, associazioni di categoria, community tech.

**Agenzie.** Le agenzie non si censiscono come fonti. Serve solo un elenco di agenzie per il lavoro e società di ricerca e selezione attive in Italia, da usare come filtro su tutte le fonti.

**Dati per ogni fonte:**
- annunci stimati e quanti hanno la cifra;
- quota Sud e quota qualificati;
- canale;
- robots.txt e condizioni d'uso;
- liceità;
- sforzo;
- contatto.

**In fondo al documento:**
- classifica delle prime 20 fonti;
- piano in tre gruppi:
  - "si collega subito";
  - "serve un accordo", con bozza di mail;
  - "esclusa", con il motivo.

Per le stime non si leggono fonti vietate. Se una fonte non è stimabile, si scrive.

## Ritmo

Approvato il 21/12: controlli automatici alle 5:07, un blocco di lavoro al giorno, report della sera alle 20:43.


- Si lavora a blocchi, per non esaurire il limite del piano in un giorno.
- Ogni sera c'è un report con:
  - annunci pubblicati e nuovi per fonte, regione e settore;
  - fonti accese, spente e in attesa, con il motivo;
  - tassi d'errore;
  - checklist del lancio;
  - distanza dagli obiettivi.
