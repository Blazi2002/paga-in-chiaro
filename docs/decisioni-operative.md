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

**Regola sulle fonti (versione finale: Christian, 22/12, 08:00; sostituisce quelle delle 01:03, 01:24 e 01:40). Non cambia più fino al lancio.**

- **DENTRO, sempre e solo fatti e link, mai i loro testi** (modalità solo_fatti), le aziende:
  - senza condizioni d'uso trovate, o con condizioni non chiare;
  - con solo clausole generiche sui contenuti. Per esempio: "non possono essere pubblicati, distribuiti o riprodotti senza consenso", uso personale, uso commerciale. **Non sono un divieto espresso**, nemmeno se le offerte stanno sullo stesso sito.
- **FUORI**:
  - chi vieta espressamente bot, estrazione, banche dati o link;
  - chi ha un avviso scritto apposta per il sito delle offerte (come Indra);
  - chi ci blocca con robots.txt, 403 o verifiche anti-bot. Nessun aggiramento, nessuna strada alternativa;
  - portali e agenzie già spenti.
- Ogni fonte che entra o rientra passa dal cancello di qualità (punto 4).
- **Chi ci scrive** esce entro 48 ore e non rientra.
- **Riaperte** con questa versione, dopo il cancello: Intesa Sanpaolo, ATM, Pirelli, OTB, Siemens Healthineers, Kampaay, Acea, TIM e Zurich. **Chiesi e Tetra Pak** (43 annunci): accese dal giro del 23/12 con l'ok di Christian delle 09:06, dopo una seconda lettura con zero errori. Le email di permesso a queste aziende restano in bozza: Christian per ora non le manda.
- **Workday**: si legge dove il robots.txt permette e non c'è un divieto espresso, comprese le "non chiaro" e le clausole generiche. Ci si ferma al primo 429.
- La regola vale anche per gli annunci di **TheirStack**, che resta fermo (vedi 07:13).
- Un divieto scritto su un sito diverso da quello delle offerte non basta a spegnere la fonte: restano accese con solo fatti e link Accor, Groupama, Cassa Centrale Banca, Dolce & Gabbana, WPP Media, Moneyfarm, Nebuly, Lavazza, Netgear, AXA, Airbnb, ESW, Sanofi Italia e Objectway.
- Rocco Forte Hotels, AstraZeneca, Mastercard, Lungarno Collection e Goodman restano fuori: niente strade alternative.
- Tuidi resta chiusa finché Christian non ha letto le condizioni.
- Si applica così anche ai casi nuovi, senza chiedere uno per uno. Il report della sera elenca chi è entrato, chi è uscito e perché.
- Il parere legale si fa dopo il lancio.
- **⚠️ Prima di qualsiasi guadagno** (pubblicità, abbonamenti, affiliazioni, annunci a pagamento, vendita di dati) **questa regola va rivista con Christian.** Vale come blocco: niente che porti soldi si costruisce o si accende prima.

**Decisioni di Christian del 22/12, 07:13:**

- **TheirStack:** per ora non si compra. I nomi del campione non si usano, nemmeno per cercare aziende da collegare. Se ne riparla il 28/12 con i numeri delle strade gratuite.
- **Precedenza:** pubblica amministrazione, poi subito le piattaforme in blocco (tutte le aziende con annunci in Italia trovate con Common Crawl, partendo da tech, ingegneria, finanza, difesa ed energia), poi il resto.
- **Annunci nuovi dalle piattaforme:** nessuno va online senza cifra, luogo e azienda verificati sulla pagina originale.
- **Sospesi:** si pubblicano tre casi, mostrando solo il fisso con "+ variabile" quando c'è: fisso scritto e variabile a parte; "fino a" riferito a un'altra voce; campo e testo con la stessa paga in periodi diversi. Resta sospeso ciò che comprende il variabile, è solo un massimo o si contraddice.
- **Fonte spenta da noi:** i suoi annunci escono dal sito anche quando il giro fallisce (job "rimedio" di aggiorna.yml).
- **Settori (08:00):** se il modello è incerto si usa comunque la sua risposta, non "Altro" (dal giro del 23/12). "Il titolo vale più del reparto" si applica solo se la misura alla cieca su almeno 50 casi migliora e non crea errori nuovi.
- **28/12:** tabella con annunci di oggi, aggiunti da pubblica amministrazione, da piattaforme e da aziende singole, e proiezione al 18/1.

**Stage e internship (decisione di Christian del 22/12, 01:03; pronta entro il 10/1):**

- Sezione separata, solo settori qualificati e solo con rimborso scritto, mostrato com'è ("800 € al mese"), mai convertito in RAL.
- L'apprendistato resta tra i lavori.
- Gli stage restano fuori dalla ricerca normale, dalle statistiche e dall'obiettivo dei 4.000.

**Velocità (decisione di Christian del 22/12, 01:03; entro il 5/1):**

- Si misura su un telefono medio in 4G: annunci visibili entro 2 secondi, filtri sotto 0,2 secondi.
- Prova in locale con 10.000 annunci finti, mai pubblicati. I limiti stanno nei test.
- Mai pop-up, banner o richieste di email.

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

**Data: lunedì 18 gennaio 2027, al mattino** (decisa il 21/12 alle 20:34). Si lancia solo se tutti i criteri sono veri insieme; altrimenti il lancio slitta di una settimana, e così via. La data non vale più della qualità.

**Calendario:**

| Quando | Cosa |
|---|---|
| 29/12 mattina | Cloudflare Pages, statistiche, repo privato con codice proprietario (anticipato il 23/12; docs/passaggio-29-12.md) |
| dal 15/1 | solo correzioni, niente novità |
| 15–16/1 | controllo indipendente su 30 annunci e giro da utente di Christian |
| 17/1 | dati aggiornati per il post di lancio |

**Criteri, tutti veri insieme:**

- qualità sotto le soglie (punto 4);
- almeno **4.000 annunci verificati**;
- Cloudflare Pages, dominio e statistiche attivi;
- controllo indipendente su 30 annunci fatto;
- giro da utente di Christian fatto.

Il report tiene una checklist del lancio con lo stato di ogni criterio. Il report della sera ha il conto alla rovescia.
- **Prima di qualsiasi guadagno**: rivedere con Christian la regola definitiva sulle fonti (punto 3). Promemoria programmato per l'11/1/2027.

## Modello

Deciso il 21/12 alle 20:34.

- Niente account, niente dati personali, niente a pagamento per gli utenti.
- L'obiettivo di adesso è solo traffico e notorietà.
- Eventuali entrate future vengono solo dal traffico o dal B2B, e solo quando ci sarà traffico.

## Dominio

**https://pagainchiaro.it** è l'indirizzo definitivo per canonical, sitemap, robots.txt, dati strutturati e pagine SEO (21/12).

**Correzione del 21/12 alle 20:43.** Finché il dominio non risponde, canonical, sitemap e dati strutturati restano sull'indirizzo attuale (https://blazi2002.github.io/paga-in-chiaro): un canonical verso un dominio irraggiungibile può far togliere le pagine da Google.

Il robots.txt resta com'è.

Il passaggio è pronto e si fa con un solo comando, il giorno in cui il dominio funziona: il workflow "Passa al dominio" (oppure `npm run passa-al-dominio`).

1. Controlla che il DNS punti a GitHub Pages.
2. Imposta il dominio nelle impostazioni Pages, se il token può farlo.
3. Aspetta che https://pagainchiaro.it serva il sito.
4. Solo a quel punto cambia canonical, og:url, dati strutturati, sitemap e CNAME, e ripubblica.

Se un controllo non passa, non cambia niente.

Il redirect 301 da blazi2002.github.io lo fa GitHub Pages da solo. A Christian restano Search Console (proprietà Dominio con verifica TXT su Cloudflare) e l'invio della sitemap.

**Aggiunte del 21/12 alle 21:00:**

- **HTTPS.** Per GitHub Pages i record su Cloudflare si creano in "DNS only" (nuvola grigia), finché GitHub non ha emesso il certificato ed "Enforce HTTPS" è attivo. Solo dopo si valuta il proxy, con SSL "Full (strict)".
  - Il workflow si ferma se trova il proxy acceso prima del certificato.
  - Aspetta il certificato (fino a 60 minuti) e attiva Enforce HTTPS.
  - Controlla che http porti a https e che non ci siano rinvii infiniti (tipici di SSL "Flexible").
- **Rinvio dopo Cloudflare Pages e repo privato.** GitHub Pages del progetto si spegne e i vecchi indirizzi blazi2002.github.io/paga-in-chiaro/… darebbero 404.
  - Pronto `scripts/prepara-rinvio.mjs`. Genera un piccolo sito pubblico solo di pagine di rinvio (nessun codice né dati) per il repository del sito utente Blazi2002/blazi2002.github.io, nella cartella paga-in-chiaro/.
  - Ogni pagina pubblicata ha il suo file con rinvio immediato e canonical verso la stessa pagina su pagainchiaro.it. Tutti gli altri indirizzi passano dalla pagina 404, che mantiene percorso, parametri e ancora.
  - Si attiva nello stesso momento in cui il repository principale diventa privato. Il repository principale non cambia nome, così i lavori di cron-job.org restano validi.
  - **Approvato il 21/12 alle 21:04.** Il repository Blazi2002/blazi2002.github.io non è usato per altro: si usa con la cartella paga-in-chiaro/.
  - Il giorno del passaggio:
    1. Christian crea il repository pubblico (se non esiste) con GitHub Pages dal ramo principale;
    2. Claude genera il contenuto con `node scripts/prepara-rinvio.mjs` dopo l'ultima pubblicazione (così comprende anche le pagine per Google) e lo carica;
    3. il repository principale diventa privato.

- Lo ha comprato Christian su Aruba. **Attivo dal 22/12**, nameserver Cloudflare impostati, DNSSEC spento. Passi per GitHub Pages anticipati al 23/12: docs/dominio-collegamento.md. **Passaggio fatto il 22/12 alle 19:48**: canonical, sitemap e dati strutturati su https://pagainchiaro.it, Enforce HTTPS attivo.
- È già su Cloudflare (piano Free, stato Pending), con nameserver asa.ns.cloudflare.com e wesley.ns.cloudflare.com. Christian li imposta su Aruba appena il dominio è attivo.
- Bot su Cloudflare: ricerca e agenti consentiti, bot di addestramento AI bloccati.
- **Entro il 5/1** Claude prepara la lista esatta dei passi, con cosa deve fare Christian:
  - collegamento del dominio: prima GitHub Pages se conviene, poi Cloudflare Pages il 29/12, con i record DNS;
  - redirect da blazi2002.github.io/paga-in-chiaro senza perdere nulla su Google;
  - Cloudflare Web Analytics senza cookie e Google Search Console;
  - repo privato e licenza proprietaria: impatto su workflow, segreti, cron-job.org, token e minuti di Actions.

## 6. Obiettivi al 15 gennaio 2027

Aggiornati il 21/12 alle 18:00. **Tutti gli obiettivi si contano sugli annunci con il tetto nuovo alle agenzie.**

- annunci verificati:
  - **base: 6.000**;
  - **ambizioso: 10.000**, raggiungibile solo con fonti grandi nuove (inPA o una licenza aggregatore). Il report mostra la distanza da entrambi;
- Sud e isole al 15% degli annunci;
- settori qualificati al 50% degli annunci.

## Fonti bloccate

Deciso il 21/12 alle 21:00. Una fonte che risponde 403 dopo il tentativo unico resta bloccata: niente altri tentativi e niente strade alternative. Va nella lista "Da contattare dopo il lancio" di docs/email-da-mandare.md (vale per Capgemini dal 22/12).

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
     - cifre: 98 annunci, più 46 casi di minimi, massimi e fasce (dal 22/12). Un minimo o un massimo mostrato come cifra esatta è un errore (Christian, 22/12, 09:06);
     - settori: 576 annunci;
     - luoghi: 300 annunci;
     - modalità: 96 annunci;
     - contratto: 250 annunci (dal 22/12, quinto indicatore: indeterminato, determinato, apprendistato, stage, partita IVA, non indicato);
     - orario: 178 annunci (dal 22/12, sesto indicatore: part-time o tempo pieno; obiettivo di lancio sotto il 5%, Christian 08:27). Gli stessi 178 si aggiungono alla modalità, che ora ne ha 274.
   - Un annuncio del set che quella notte non è pubblicato tiene il suo ultimo esito, così il set resta fisso.
   - Se un tasso supera la sua soglia, il giro si pubblica lo stesso ma senza gli annunci sbagliati noti (Christian, 24/12, 22:35, dopo due notti bloccate su due). Il tasso si misura e si scrive prima di sospenderli, così la misura resta vera. Le soglie non cambiano.
   - Blocco totale, il sito resta quello del giorno prima, solo se il tasso peggiorato supera il limite del lancio (cifre 2%, gli altri 5%), se peggiorano le cifre, o se una fonte porta gli annunci di un'altra azienda. Si apre una segnalazione con gli annunci peggiorati.
   - Se nessun tasso supera la soglia, le soglie scendono ai tassi della notte.
   - Ogni modifica al codice passa da qui prima di arrivare al sito: è la misura prima della produzione. Le modifiche all'AI e alle definizioni si misurano anche prima, con i confronti sui set di riferimento.
2. **Soglie** in `data/qualita/soglie.json`.
   - Le scrive solo il giro, e solo verso il basso.
   - Punto di partenza, il pubblicato del 21/12 (tasso grezzo):
     - cifre 14,3%;
     - settori 17,4%;
     - luoghi 8,7%;
     - modalità 0%.
   - Contratto (22/12): soglia di partenza 5%, poi scende al primo tasso misurato. Prima delle correzioni il pubblicato sbagliava il 16% (40 su 250); dopo, 3 errori su 110 annunci mai visti (2,7%).
   - Le soglie del lancio (cifre 2%, settori, luoghi e contratto 5%) restano gli obiettivi da raggiungere. Il cricchetto impedisce di tornare indietro.
3. **Test che bloccano ogni passo indietro** (`test/cricchetto.test.js`):
   - un aumento di una soglia nella cronologia;
   - un calo del numero di test o di controlli sotto `test/minimi.json` (che a sua volta può solo salire);
   - la logica del cricchetto stessa.

Il giro notturno parte solo se tutti i test passano.

**Robustezza al rumore** (decisa il 21/12 alle 20:34, senza abbassare la qualità):

- **Margine.** Un indicatore blocca solo con almeno 2 annunci sbagliati in più rispetto a quelli ammessi dalla soglia (soglia × annunci misurati). Con 1 annuncio in più c'è un ⚠️, ma non blocca, e la soglia non sale.
- **Annunci cambiati alla fonte.** Se titolo, luogo o descrizione di un annuncio del set cambiano rispetto alla notte prima, l'annuncio esce dalla misura e viene segnalato. Resta fuori finché non si rietichetta sulla pagina nuova: un'etichetta vecchia non deve contare né a favore né contro.
- **Blocco prolungato.** Dopo due notti di fila di blocco, il report della sera apre con un avviso, gli annunci colpevoli e una proposta di correzione.
- **Campione nuovo ogni mese.** Una volta al mese, per ogni indicatore, almeno 100 annunci mai visti, etichettati alla cieca: misurano la qualità vera ed evitano che le regole si adattino solo al set fisso.
- **Settori con l'AI stabili.** Stesse risposte per lo stesso titolo: cache per titolo e azienda o cliente, e temperatura 0 nelle richieste.

**Eccezione: le rimozioni su richiesta** (`rimuovi.yml`) si pubblicano sempre, per l'impegno delle 48 ore. Togliere un annuncio non peggiora i tassi, perché l'annuncio tiene il suo ultimo esito.

## 7. Budget

Fino a **100 € al mese** in tutto, tra licenze, AI e dominio. Ogni spesa nuova la approva Christian prima.
Il dominio lo compra Christian prima del lancio (21/12).

## Piano di crescita

**Ordine nuovo deciso il 21/12 alle 20:34** (sostituisce quello sotto):

1. **Pubblica amministrazione per prima.**
   - Ordine: inPA, Gazzetta Ufficiale concorsi, poi ASL e aziende ospedaliere, università ed enti di ricerca.
   - Per ognuna si verificano condizioni d'uso, robots.txt e feed.
   - Dove il riuso citando la fonte è consentito, si collega passando dal cancello di qualità. Lo stipendio viene dal bando o dalla tabella del contratto pubblico, e la scheda lo dichiara.
   - Report entro il 24/12.
2. **Aziende "da_fare" e "in_attesa".** Prima quelle con più annunci con RAL stimati, poi il Sud, poi i settori qualificati.
3. **Pagine per Google (SEO).**
   - Corretto il 21/12 alle 20:43: si fanno in parallelo ai punti 1 e 2, non dopo.
   - Le prime (città o regione × settore, e "Stipendi") devono essere pronte entro il 3/1, per pubblicarle appena il dominio è attivo e dare a Google almeno due settimane prima del lancio.
   - Si aggiornano da sole a ogni giro con i nuovi annunci.
   - Pubblicazione (21/12, 21:00): sul dominio, se è attivo. Se il 3/1 non lo è ancora, si pubblicano sull'indirizzo attuale senza aspettare.
   - Una pagina per ogni combinazione di città o regione e settore con abbastanza annunci (es. "Lavoro con RAL a Milano – Tech e IT").
   - Pagine "Stipendi" per settore e città.
   - Ogni pagina ha titolo, descrizione, dati strutturati JobPosting, sitemap e link interni.
   - Solo pagine con contenuto vero, sopra una soglia minima di annunci: niente pagine vuote né duplicate.
4. **Mappa delle fonti**: dopo i punti 1 e 2.
5. Sospesi e scoperta restano come sotto.

Ordine precedente (21/12, mattina):

a) **Aziende in attesa.** Lavorare le 827 aziende "da_fare" e le 211 "in_attesa" del registro.
   - Ordine: prima Sud e isole, poi settori qualificati, poi annunci con RAL.
   - Usare i file già scaricati da GitHub.
   - Raccogliere le richieste di permesso in un unico blocco.

b) **Pubblica amministrazione: inPA e Gazzetta Ufficiale concorsi.**
   - Verificare condizioni d'uso, robots.txt e feed.
   - Se il riuso citando la fonte è consentito, collegarli.
   - Lo stipendio viene dal bando o dalla tabella del contratto pubblico, e la scheda dice da dove viene.

c) **Sospesi.** Dopo il controllo dei 50 del 22/12, proporre le correzioni e misurare quanti annunci giusti tornano.
   - Precisato il 21/12 alle 21:00: dire quanti erano annunci buoni bloccati per errore, e per quale regola.
   - Se una regola blocca soprattutto annunci buoni, proporre come renderla più precisa senza far passare nessun caso ambiguo.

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

## Concorsi pubblici (Christian, 22/12/2026, 14:46)

- inPA: solo pagine pubbliche permesse. Prima della pubblicazione 60 annunci controllati alla cieca, enti e contratti diversi, almeno 20 al Sud: con più di 2 errori ci si ferma e si avvisa. **22/12: 4 errori, ferma.**
- Scheda: "Concorso pubblico", ente, scadenza ben visibile, posti, fonte inPA con link. Sotto la cifra "dal bando" oppure "dalla tabella del contratto pubblico, minimo senza indennità". Alla scadenza l'annuncio esce da solo.
- Filtro "Concorsi pubblici" con la possibilità di escluderli; nella ricerca normale stanno dopo i lavori delle aziende.
- Il minimo non supera mai la paga vera. Per la sanità si scrive quale contratto si usa; la tabella si aggiorna alla firma del rinnovo.
- Le cifre da tabella restano fuori dalle RAL mediane e dalle pagine "Stipendi" (i concorsi stanno in data/concorsi.json, mai in data/jobs.json).
- Report: tre numeri separati, aziende, concorsi con cifra dal bando, concorsi con cifra da tabella (data/concorsi-stats.json).
- Workday: un solo tentativo il 23/12 alle 10:17. Con un altro 429, fermi fino a dopo il lancio.
- **Secondo controllo** (22/12, 15:28): massimo 2 errori in tutto e nessuno sulla cifra; almeno 15 casi con più sedi o sede diversa e 10 part-time. Con più sedi si mostrano tutte; se la sede non è chiara "sede da bando", mai il capoluogo. **Esito: 3 errori su 60, nessuno sulla cifra: resta spenta.**
- **Terzo controllo, 23/12** (Christian, 22/12, 15:54). 60 annunci mai visti, di enti mai controllati, solo pubblicabili. Metro fissato prima del sorteggio:
  - **Errore** = informazione falsa: cifra, sede, scadenza, ente o contratto sbagliati. Cifra: zero errori. Altri campi: al massimo 2 annunci con un'informazione falsa.
  - **Informazione mancante** = "sede da bando", scadenza o contratto non indicati quando la pagina li riporta. Non è un errore, ma al massimo 6 annunci su 60: oltre, resta spenta.
  - "Sempre aperto" su un bando che ha una scadenza è un errore.
  - Campione: almeno 15 con sede difficile, 10 part-time, 10 con cifra letta dal testo, 20 al Sud.
  - (17:00) Tra le 10 cifre vale anche il campo "Corrispettivo", se è una paga annua o mensile da dipendente e non il compenso totale o orario di un incarico: si verifica annuncio per annuncio.
  - (17:00) Se i casi di sede difficile sono meno di 15 si usano tutti, si va avanti e si scrive quanti erano. Il metro sugli errori non cambia.
  - (17:00) Dopo il controllo si procede senza chiedere conferma: accendere tutto, solo i gruppi puliti o niente.
  - Se passa: inPA si accende dal giro del 24/12. Se non passa: si accendono solo i gruppi che nel controllo hanno zero errori e almeno 20 annunci; gli altri restano fuori, con le cause a Christian.
  - Dopo l'accensione, per la prima settimana 20 concorsi nuovi al giorno controllati alla cieca.
  - **Esito (23/12, sera): non passa.** 60 annunci di 60 enti mai visti, 20 al Sud, 11 part-time, 10 cifre scritte dall'ente; i casi di sede difficile erano 12 e sono stati usati tutti. Cifra: 0 errori. Annunci con un'informazione falsa: 3, limite 2 (Varazze, scadenza un giorno dopo; Camera di Commercio di Catanzaro, Crotone e Vibo, "provincia di Catanzaro"; Budoni, provincia SS invece di OT). Mancanti: 1, limite 6. Gruppi: "comune" 48 annunci con 2 errori, "sede da bando" 11 con 1, "sede scritta" 1: nessuno ha zero errori e almeno 20 annunci. **Resta tutto spento**; cause corrette con prove.

## Sito, cifre e tetto: decisioni del 22/12, 19:09

- **Conteggi.** Un criterio solo ovunque (src/filtri.js): totale = lavori visibili + aperti da più di 3 mesi (nascosti in partenza) + stage. Il sito dice cosa resta fuori e come vederlo. Il 22/12: 2.737 = 2.147 + 443 + 147. Nessun raggruppamento di annunci simili.
- **Categorie protette (L. 68/99).** Filtro "Tutti / Solo categorie protette / Escludi". Nell'ordine normale vengono dopo gli altri annunci dello stesso giorno e non sono mai tra le prime schede in apertura, se c'è altro. L'etichetta resta.
- **Cifre, due misure separate nei report**: "cifra sbagliata" (numero, periodo, minimo o massimo, variabile compreso) ed "etichetta lordo sbagliata". Il limite del 2% vale sulle due insieme.
- **Variabile dentro la cifra.** Ogni notte tutti i testi passano un controllo che elenca le cifre che potrebbero comprendere premi, bonus, variabile o indennità (data/variabile-da-leggere.json); si leggono a mano.
- **Tetto alle agenzie** calcolato sul settore che va online e ricontrollato dopo l'ultima correzione dei settori.

## Decisioni del 22/12, 19:33

- **Annunci aperti da più di 3 mesi**: non si nascondono più. Vengono dopo tutti gli altri, con l'etichetta "Aperto da più di 3 mesi", e solo se nel giro della notte la pagina risulta ancora aperta (se non si riesce a verificare, quella notte non si mostrano). Un filtro li esclude. Sostituisce la regola delle 19:09.
- **Obiettivo dei 4.000**: conta solo i lavori, senza stage. Nei report: lavori totali, qualificati, concorsi, stage.
- **Cifra "complessiva", "globale" o "a pacchetto"** che non dice se comprende il variabile: annuncio sospeso.
- **Stesso posto in più lingue** (CNH, IMA): si conta e si mostra una volta, in italiano se c'è, poi in inglese.

### Regola sulle fonti allargata, per i 7 settori qualificati

**Decisione e rischio di Christian** ("Il rischio lo prendo io"). Vale sopra la regola delle 08:00 del 22/12, solo per i settori qualificati: dalle fonti che entrano grazie a questo allargamento si pubblicano solo annunci dei settori qualificati. Sempre solo fatti e link.

**Entrano:**
- condizioni non chiare, non trovate o non leggibili in automatico;
- divieto scritto solo sul sito aziendale, quando le offerte sono su un'altra piattaforma che non lo riporta;
- sito aziendale che ci blocca, se la piattaforma ufficiale degli annunci è pubblica e il suo robots.txt permette la lettura (per esempio AstraZeneca, Mastercard, Goodman, Tuidi);
- clausole generiche su riproduzione, uso personale o commerciale.

**Restano fuori, senza eccezioni:**
- divieto espresso di bot, estrazione, banche dati, link o pubblicazione degli annunci, che vale per il sito delle offerte;
- sito delle offerte che ci blocca con robots.txt, 403, 429 ripetuti o verifiche anti-bot;
- portali, agenzie già spente e gruppo escluso.

**Come si lavora:**
- subito le escluse e le "in attesa" con annunci qualificati; dal 23/12 le "da fare", almeno 150 al giorno: prima settori qualificati e quelle con più annunci, poi Sud. Non si chiede azienda per azienda;
- ogni fonte passa la verifica a mano di cifra, luogo, settore, contratto e modalità prima di andare online;
- chi ci scrive esce entro 48 ore e non rientra; risposta pronta in docs/risposta-a-chi-chiede-di-uscire.md;
- report della sera: una riga sola sulla crescita (data/crescita.json).

**Precisazioni di Christian del 22/12, 20:23:**
- **KPMG** resta fuori: il sito delle offerte collega la pagina legale. Si chiede il permesso (bozza in docs/email-da-mandare.md).
- **WeRoad, ZURU e Dandy** accese dal giro del 23/12, dopo la seconda lettura con zero errori.
- **Dompé, Valentino, Dana ed Engie** (feed vietato da robots.txt): si leggono le pagine normali solo se robots.txt le permette, e senza ricostruire in altro modo l'elenco vietato. In pratica: solo le pagine che vede un visitatore, seguendo i loro link; niente numeri provati a caso, chiamate interne, indici di altri. Se non basta, restano fuori.

**Ordine**: dominio, inPA, rivalutazione delle escluse, piattaforme, aziende "da fare". Le misure di qualità restano quelle già programmate, senza aggiungerne altre.

## Sito: decisioni del 22/12, 20:23

- **Nessuna richiesta verso server esterni.** Carattere, lettore PDF e icone stanno sul sito. C'è un test che lo controlla.
- **Icona e immagine per le condivisioni** nello stile del sito (`scripts/immagini/genera.py`).
- **Repo privato**: l'elenco di cosa cambia è in docs/passaggio-repo-privato.md. "Segnala la tua azienda" passa all'email.
- **Statistiche** (22/12, 20:50): solo quelle del server di Cloudflare, senza script. All'accensione del proxy si spengono gli script che Cloudflare inserisce da solo e si controlla il sito servito. La pagina privacy cambia in quel momento, con quello che si raccoglie davvero.
- **Google Search Console** verificata e sitemap inviata il 22/12: il passaggio al dominio è chiuso.

## Report, soglie e concorsi: decisioni del 22/12, 21:02

- **Report della sera di una pagina**: lavori, entrati e usciti per causa, qualità, cosa è bloccato, cosa aspetta Christian. L'avanzamento sta in un file a parte, senza le voci superate.
- **Un solo numero per indicatore**, quello del cancello: errori su ciò che è andato online.
- **Niente proiezioni** finché non ci sono 7 giorni di dati stabili: solo lavori oggi, quanti ne mancano, quanti al giorno servono.
- **Soglie del cancello**: valore misurato nell'ultimo giro riuscito, più il margine di 2 annunci. Vale anche per la modalità, con soglia 0.
- **Concorsi inPA**: la decisione è già presa. Il 23/12 alle 17:23 si applica il metro fissato: si accende tutto, solo i gruppi puliti o niente. Non serve un altro ok.
- **Indirizzi brevi** (22/12, 21:25): pagainchiaro.it/da/<canale>, stessa anteprima della home, canonical verso la home, fuori dalla sitemap, rinvio senza JavaScript. Dettagli in docs/passaggio-repo-privato.md.

## Quanto paga, Stipendio netto, HR e Legal: decisioni del 23/12

- 00:16. "Quanto paga" e "Stipendio netto" si fanno adesso, non a gennaio. Ogni pezzo va online da solo quando supera tutte le sue regole; se una regola non passa, non si pubblica. Ordine: aspetto e ricerca, Quanto paga, Stipendio netto. Ogni pezzo si annulla con un comando (`npm run sezione -- quanto-paga spegni`).
- Regole di "Quanto paga": solo RAL lorda annua, a tempo pieno, senza stage e doppioni; almeno 5 annunci di 3 aziende, altrimenti si allarga alla regione, poi all'Italia, e si scrive; se non basta "dati insufficienti"; errore massimo 1% nel controllo a mano su 30 mestieri; stipendi offerti (annunci) e pagati (ISTAT, INPS) mai mescolati. Nella verifica settimanale: `node scripts/nuovi-mestieri.mjs` e lettura a mano dei titoli nuovi.
- 00:18. Aliquote dei Comuni e delle Regioni dal sito del Dipartimento delle Finanze: sì, con fonte e link. Confronto con calcolatori noti: sì, solo dove è permesso; se ne resta uno solo si pubblica lo stesso e si segnala.
- 00:48. Aumentare le posizioni **HR** e **Legal**, stage compresi. Punto di partenza: 44 HR (16 stage) e 22 Legal (1 stage).

## Decisioni del 23/12, 07:59

- Sezioni e aspetto approvati.
- Cancello: le soglie non si alzano. Da oggi il cancello elenca anche gli errori degli annunci misurati per la prima volta, non solo quelli peggiorati.
- "Quanto paga", regola 4 cambiata: contano anche le cifre annue con "lordo o netto non indicato", se l'annuncio non dice "netto" e l'importo è plausibile per quel ruolo. Nella pagina: "X annunci su Y non scrivono 'lordo': li contiamo come lordi, come si usa in Italia". Sull'annuncio resta "non indicato". Prima di pubblicare si confrontano le mediane dei due gruppi per ruolo; se differiscono molto, controllo a mano. Restano 5 annunci e 3 aziende come minimo.
- "Quanto paga": le città senza dati non si elencano. Se per un ruolo i dati non bastano si propone il ruolo più vicino che li ha e il link agli annunci aperti.
- Poi HR e Legal, stage compresi.

### Regole aggiunte il 23/12 leggendo le fonti nuove (non cambiano le decisioni)

- **Due livelli nello stesso annuncio** (Deloitte, Zucchetti, Exprivia): la fascia va dal minimo del primo livello al massimo dell'ultimo.
- **RAL che arriva solo dopo lo stage**: non è lo stipendio del posto, l'annuncio non entra.
- **Sito che non risponde**: una sola riprova a fine letture. Un rifiuto (403, 429, verifica anti-bot) resta senza riprove. robots.txt che non risponde vale come vietato.
- **InRecruiting**: vedi la decisione delle 10:32.

## Decisioni del 23/12, 10:32

- **InRecruiting**: elenco intero sì. Prima sitemap o feed pubblici, se lo danno; altrimenti la richiesta di "avanti" col codice dato a ogni visitatore, solo se robots.txt permette quell'indirizzo e le condizioni non lo vietano. Una al secondo, col nostro nome. A 403, 429 o captcha ci si ferma.
- **Agenzie che assumono per sé** (Synergie e le altre): fuori dal tetto, solo se il testo dice chiaramente che il datore è l'agenzia. Lo stesso annuncio in più città conta una volta sola, con le città elencate.
- **Workday**: fermo fino a dopo il lancio.
- **Cifre estreme**: si leggono sulla pagina originale il 2% più basso e il 2% più alto di ogni settore. Poi, in automatico, una cifra molto lontana dal suo ruolo resta sospesa finché non è letta.
- **Annunci nuovi**: controllo alla cieca su 30 Deloitte e 30 tra Cigierre, Club del Sole e Axpo. La RAL dopo lo stage non è la paga dello stage.
- **Elenchi tagliati**: chi ha esattamente 10, 15, 20, 50 o 100 annunci letti è sospetto; avviso automatico.
- **Settori**: per "business analyst" e "analista funzionale" decide il contenuto, non il titolo. Sistemi, software, SAP, SQL → Tech e IT; contabilità, controllo di gestione, rischio, credito → Finanza; processi → Consulenza.
- **Competenze**: mai lette dai link.
- **Stage**: il rimborso si scrive una volta sola nella scheda.
- **Nome**: "Christian" e il link a GitHub non compaiono nelle note legali e nei file del sito, con un test. Contatto: pagainchiaro.contatti@gmail.com.

## Decisioni del 23/12, 12:55

- **Schede raggruppate**, per tutte le aziende: stessa azienda, ruolo, paga, contratto e orario = una scheda sola, con le città e un link per ognuna. Chi cerca una città trova la scheda con quella città per prima. Il contatore conta i **posti** (ognuno ha la sua candidatura); nei report si danno sempre posti e schede. In "Quanto paga" un gruppo conta una volta sola. Pagina iniziale: massimo 2 schede per azienda in ogni settore.
- **Variabile compreso**: se il testo dice che la cifra comprende il variabile, si pubblica con "variabile compreso" ben visibile e resta fuori da "Quanto paga". Prima si controlla che la cifra cambi da ruolo a ruolo (Lutech: sì, da 23.000 a 130.000 €). OTE, provvigioni dentro la cifra, solo massimi e "retribuzione complessiva" che non dice cosa contiene restano sospesi.
- **Note legali**: restano come sono; il titolare si decide prima del lancio.
- **HR e Legal, priorità fissa**: obiettivo per il 18/1/2027 150 HR e 80 Legal, stage compresi. Non è un motivo per abbassare la qualità.
- **Settori**: "HR, legale e uffici" diventa "HR e paghe", "Legale e compliance", "Segreteria e uffici". "Compliance" contabile o fiscale va in Finanza.
- **Tetto agenzie**: 20% per HR e paghe e per Legale e compliance, 5% per Segreteria e uffici; solo cifra e ruolo chiari, con "tramite agenzia" scritto. Prima si dice a Christian quanti ne entrano. **Attivo dal 23/12, 14:38** (HR da 2 a circa 21, Legal da 0 a 5).
- **Ricerca per ruolo**: aziende nuove a partire dai titoli HR e Legal; società di paghe e consulenza HR, banche e assicurazioni, farmaceutiche, energia, studi internazionali, grandi catene già collegate. Studi legali solo se scrivono la cifra.
- **Concorsi**: se inPA passa, i profili giuridici e del personale vanno in queste due voci.
- **Controllo**: 30 HR e 20 Legal alla cieca su cifra e settore.
- **Report della sera**, riga fissa (`node scripts/riga-fissa.mjs`): posti, schede, HR, Legal, nuovi oggi, persi oggi.

## Decisioni del 23/12, 14:38

- **Un solo giro completo al giorno.** I rilanci rifanno i conti sui dati già letti e aprono solo le fonti nuove (`data-cache/letture.json.gz`, scripts/rilancio.mjs). Mai letture a mano mentre il giro è in corso: i flussi "Sonda" ed "Esplora" si fermano da soli.
- **Workable**: nessuna altra lettura il 23/12; dal 24/12 una richiesta ogni 3 secondi (sources/regole.json, intervalliPerHost).
- **Tetto agenzie 20%** per HR e paghe e per Legale e compliance: attivo, con "tramite agenzia" scritto.
- **GPI, Kineton, Bolton Group, Gruppo Barchetti**: accese dopo il controllo di tutti i 97 annunci sulla pagina originale con zero errori sulle cifre. Fino al 6/1/2027 si leggono a mano i loro primi 10 annunci nuovi (`node scripts/osservate.mjs`).
- **Una cifra HR o Legal non verificata resta sospesa** finché non è letta. Le 3 del 23/12 (due EY, una Alfasigma) sono state lette alle 14:41: giuste.
- **Conta il tipo, non il numero**: stop a nuove catene di negozi e ristorazione. Si lavora solo su settori qualificati, HR e Legal, e sul Sud. Ogni sera la quota dei qualificati (nella riga fissa).

## Decisioni del 23/12, 19:21

- **Concorsi**: quarto controllo il 24/12, 60 bandi mai visti, stesso metro. La scheda mostra solo quello che il bando scrive: luogo e scadenza come nel testo, ora compresa. Provincia e regione ricavate da noi servono solo ai filtri. Se passa si accende; se non passa ci si ferma fino a dopo il lancio.
- **nCore**: sì a solo fatti e link, con prova su 100 annunci. **Esito: chiusa.** Dopo 6 pagine la piattaforma ha risposto con una verifica anti-bot: nessun altro tentativo. L'interruttore unico per piattaforma è in sources/regole.json (piattaformeSpente).
- **Sirti, Whitelab, Orion**: si accendono solo con zero errori su tutti i 29 annunci riletti sull'originale, poi i primi 10 nuovi di ciascuna a mano. **Esito: Sirti accesa (16 su 16). Whitelab (2 settori sbagliati, più una sola sede mostrata su più scritte) e Orion (1 contratto) restano ferme**: errori corretti con regola e test, ma la regola era zero.
- **Cronologia**: non si riscrive.
- **Cloudflare Pages e repo privato**: anticipati al 29/12 mattina. Prima il sito funziona su Cloudflare, solo dopo il repo diventa privato. Passaggi e ritorno indietro: docs/passaggio-29-12.md.

## Decisioni del 23/12, 21:23

- **Spesa GitHub**: carta e tetto di 30 $ al mese con il blocco, creati prima di rendere privato il repo. Il giro della notte ha la precedenza; a 15 $ si fermano esplorazioni, sonde e prove; a 22 $ avviso. Una riga nel report della sera. Lavori pesanti entro il 28/12, sempre con un solo giro completo al giorno. Macchine ARM se funzionano; il giro si accorcia senza leggere più in fretta.
- **Blocchi**: nCore resta chiusa. Al primo segno di blocco nessun lettore manda altre richieste (test/blocchi.test.js li prova tutti).
- **Concorsi**: se il controllo del 24/12 passa, prima di accendere si leggono a mano **tutti** quelli con la cifra scritta dall'ente.
- **Whitelab e Orion**: ferme, se ne riparla dopo il lancio.
- **Settori e luoghi**: si correggono le regole che producono gli errori del cancello, cercandole in tutti gli annunci, mai solo quelli del campione.
- **Legal** ha la precedenza su HR finché non arriva a 80.

## Decisioni del 23/12, 22:54

- **Ritmo per piattaforma**: una richiesta al secondo in tutto per ogni piattaforma condivisa (Teamtailor, Intervieweb, Oracle, Breezy, Recruitee, Greenhouse, Lever, Workable, SuccessFactors e simili) e per ogni dominio base, robots.txt compresi, anche quando l'azienda usa un dominio proprio. Un 429 o un blocco su un indirizzo ferma tutta la piattaforma per quel giro. Meglio un giro di 90 minuti che un blocco. Codice: scripts/piattaforme.mjs, scripts/rete.mjs; prova con 30 aziende: test/ritmo-piattaforme.test.js; ritmo tenuto ogni notte in data/ritmo.json.
- **BDO Italia, CRIF, Telepass**: come Sirti. Si rileggono tutti i 57 annunci sull'originale, zero errori per accenderle, poi i primi 10 nuovi di ciascuna a mano.
- **Legal**: obiettivo 50 con le sole aziende, 80 se passano i concorsi. Nessuna forzatura per arrivarci.

## Decisioni del 24/12, 01:47

- **Notte in autonomia**: il sì vale per quello che c'è scritto nel messaggio. Se compare una richiesta di autorizzazione si salta, si segnala in "Aspetta te" e si passa al punto dopo. Nel dubbio la strada più prudente e reversibile, scritta nel report.
- **Giro delle 03:07**: mentre gira niente letture dai siti e niente unioni su main. Se fallisce, un solo rilancio con i dati già letti. Se il cancello blocca si corregge la regola, mai la soglia.
- **Sezione "Aziende"**, su un ramo separato e solo con dati che abbiamo già: una pagina per ogni azienda con almeno 3 annunci (annunci aperti, stipendio tipico offerto con le regole di "Quanto paga" oppure "dati insufficienti", ruoli, città, stage, benefit, da quando la seguiamo); ricerca per nome e link dal nome nelle schede; niente voti, giudizi, loghi o nomi di persone; "pagina non ufficiale, dati dagli annunci pubblici" e contatto per le correzioni; nomi scritti in modi diversi = una sola azienda; agenzie segnate come agenzie; gruppo escluso fuori; titolo "Lavorare in X: stipendi e annunci aperti". Non si pubblica finché non ha visto le immagini.
- **Settori**: si riclassificano solo i titoli in cui l'AI aveva letto cookie o presentazione al posto delle mansioni. Spesa massima 1 $.
- **Cifre, 10:13**: almeno metà del campione dalle aziende accese il 23/12; risultato separato per aziende vecchie e nuove; una fascia mostrata come cifra unica è un errore di cifra. Se non passa si correggono le cause, senza ripetere il controllo sugli stessi annunci.
- **Concorsi**: quarto controllo dopo le 10:13; se passa, prima si leggono a mano tutti quelli con la cifra scritta dall'ente; se non passa, fermi fino a dopo il lancio. **Esito: non passa** (3 annunci sbagliati su 60, 2 sulla cifra). Fermi fino a dopo il lancio.
- **Senza di lui non si fa**: spese oltre quella dei settori, email, moduli, account, repo privato, Cloudflare, DNS, cancellazioni o riscritture.

## Decisioni del 24/12, 13:42

- **Annunci sbagliati**: un annuncio che sappiamo sbagliato non resta mai online fino al giro dopo. Si toglie appena lo si scopre: `npm run ritira -- CAMPO "motivo" ID` (sources/ritirati.json). Rientra da solo quando il dato sbagliato è cambiato. Primi tre: Croce Rossa, progetto FAMI.
- **Sezione Aziende e pagine per Google**: pubblicate in due passi separati, ognuno annullabile con un comando (`npm run sezione -- aziende spegni`, `npm run sezione -- pagine-google spegni`).
  - Aziende con meno di 5 annunci **e** "dati insufficienti": visibili sul sito, ma noindex e fuori dalla sitemap.
  - Azienda o combinazione che scende sotto il minimo: la pagina resta per 60 giorni con "nessun annuncio al momento" e noindex, poi sparisce.
- **Blocchi, regola generale**: 3 pagine di fila di una fonte senza quello che ci aspettiamo (titolo e testo dell'annuncio) fermano quella piattaforma per tutto il giro. Vale per qualsiasi pagina di blocco, anche mai vista.
- **Credito AI**: tetto di 0,30 $ a notte. Se il credito finisce il giro va avanti con le sole regole e i titoli dubbi restano sospesi: non si blocca mai per questo.
- **Cifre**: un controllo su 100 annunci mai letti il 4/1 e uno il 15/1. Il limite del 2% vale sul conteggio semplice, non solo su quello pesato.
- **Concorsi**: fermi fino a dopo il lancio.
- **25 e 26 dicembre**: solo giro della notte e correzioni di errori. Niente novità.

## Decisioni del 24/12, 14:56

- **25 e 26 dicembre: non si tocca niente.** Si riparte il 27. Il giro della notte e il report della sera vanno da soli.
- **Sezione Aziende da rifare**: da elenco di annunci a dashboard sulla solidità dell'azienda e su come ci si lavora. Quella attuale resta online finché la nuova non è pronta, poi la sostituisce agli stessi indirizzi. Richiesta completa, fonti e tappe in docs/aziende-dashboard.md.
  - Niente voti di solidità, solo numeri spiegati. Zero cifre sbagliate su 40 aziende controllate a mano per pubblicare.
  - Se il 10/1 non è pronta si lancia senza: il lancio non si sposta.
- **GitHub Pro** al posto della carta con 30 $: l'abbonamento lo fa Christian entro il 28/12, budget extra a 0 $, si usano solo i 18 $ compresi. A 13 $ si fermano esplorazioni e prove, a 15 $ avviso, il giro della notte ha sempre la precedenza.
- **Repo privato** il 29/12, dopo che il sito funziona su Cloudflare. Da privato: licenza "tutti i diritti riservati", tranne quelle delle librerie di altri.

## Decisioni del 24/12, 15:28

- **GitHub Pro** attivo dal 24/12, pagato tramite Apple. Il budget Actions a 0 $ lo controlla Christian entro il 28/12, insieme ai passaggi di Cloudflare.
- **Ricerca del lunedì**: l'ultima il 28/12, finché è gratis, poi spenta.
- **Scoperta della domenica**: il 27/12 come previsto, da gennaio una domenica sì e una no (dal 10/1). Obiettivo: sotto i 15 $ in un mese normale.
- **Se a fine mese mancano soldi** saltano nell'ordine: scoperta, prove, pubblicazioni non urgenti. Il giro della notte e le rimozioni mai.
- **Dal 15/1 al 31/1**: niente lavori pesanti, il margine serve al lancio.

## Decisioni del 24/12, 15:54

- **Cloudflare il 29/12, repo privato il 2/1/2027**: GitHub dice che l'uso dei repo pubblici non consuma i 18 $ compresi, ma non dice cosa succede se il repo cambia a metà mese. Nel dubbio si aspetta il contatore a zero.
- **Copia di prova su pages.dev** il 27/12, nascosta ai motori di ricerca. Il sito vero non si tocca.
- **Stesso annuncio sotto due aziende**: il cancello ferma la pubblicazione se lo stesso annuncio (indirizzo o testo) compare sotto due aziende diverse, o se una fonte nuova porta annunci uguali a quelli di un'altra. Si guarda tutto quello che si è letto, prima di togliere i doppioni (scripts/stesso-annuncio.mjs). Le eccezioni si scrivono a mano in sources/aziende-nomi.json.

## Decisioni del 24/12, 16:12: annunci doppi

- **Uno o due annunci uguali sotto due aziende**: si sospendono solo quelli, il giro va avanti, e finiscono nel report della sera.
- **Blocco totale** solo quando una fonte ne porta almeno 3 e almeno metà dei suoi, come nel caso di Amazon.
- **Stesso gruppo** (elenco `gruppi` in sources/aziende-nomi.json): resta l'annuncio dell'azienda scritta nel testo; se non è chiaro, sospeso.
- Sostituisce il blocco per un solo annuncio deciso alle 15:54.

## Decisioni del 24/12, 16:12: nuova sezione Aziende

- La sezione Aziende si lavora anche il 25 e 26/12, e va online appena passa le regole sulle cifre. Per il resto del sito, fino al 27, solo giro della notte e correzioni.
- Livelli A e B, fonti ammesse e vietate, regole a-q sulle cifre, aggiornamento e ordine dei lavori: docs/aziende-dashboard.md.
- Prime 15 aziende, poi tutte le quotate a gruppi di 25, poi le altre grandi da quelle con più dipendenti.
- Dalle 03:07 alla fine del giro niente letture dai siti e niente unioni su main. Gli annunci hanno la precedenza e il lancio del 18/1 non si sposta.
