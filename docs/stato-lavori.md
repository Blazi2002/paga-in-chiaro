# Stato dei lavori: dove ripartire (aggiornato il 21/12/2026)

## 22/12 pomeriggio: pubblica amministrazione

- **File**: src/pa.js (dalla pagina di inPA all'annuncio), src/contratti-pubblici.js (stipendi base), scripts/pa/ e .github/workflows/pa.yml (letture di studio, salvate solo nel privato), test/pa.test.js.
- **Mai** portale.inpa.gov.it (API e PDF): robots.txt vieta tutto. Solo le pagine di www.inpa.gov.it elencate in sitemap-bandi.xml.
- **Da fare dopo l'ok**: lettura di ogni notte dei soli bandi nuovi, etichetta e scadenza sulla scheda, fonte con licenza. Aggiornare la tabella della Sanità quando il contratto 2025-2027 è firmato; dal 1/1/2027 le altre tabelle passano da sole ai valori nuovi.

## 22/12 notte: TheirStack, condizioni, difesa

- **TheirStack**: workflow theirstack.yml, script scripts/theirstack.mjs, piani in sources/theirstack/. Dati solo nel repository privato (theirstack/): le condizioni del piano gratuito permettono solo la valutazione interna. Niente nomi di selezionatori, email o telefoni.
- **Fonti spente e cancello**: scripts/escludi-dal-riferimento.mjs toglie dai set gli annunci di una fonte spenta (data/qualita/esclusi.json); la soglia non cambia e gli errori ammessi sugli altri restano gli stessi. Da rilanciare ogni volta che si spegne una fonte presente nei set.
- **Campo "condizioni"** nel registro (limiti, nessun_limite, non_trovate): lo scrive scripts/condizioni.mjs, lo usa il report della sera per "sicuri", "a rischio" e "da verificare".
- **Lettori**: luogo scritto come parola sola nei dati strutturati (OHB Italia), link con apostrofi (Factorial, D-Orbit), "not a fully remote position" non è da remoto.
- **accendi-lotto**: non accende più un'azienda già spenta sotto un'altra voce (Rocco Forte Hotels).

## 22/12, ore 01: regola definitiva sulle fonti

- **Riletture** in privato/ricontrollo/rivalutate, prove di lettura in privato/prove; elenco in sources/lotti/rivalutate-2026-12-22.json, accese con sources/lotti/riaccese-2026-12-22.json (nuova sezione "riaccese" di accendi-lotto: passa da decisione.mjs).
- **Solo fatti per tutti**: soloFatti() in scripts/registro.mjs vale sempre vero; anche ripubblica.mjs svuota la frase.
- **Regole nuove con test** (test/stage.test.js, test/cancello-22-12.test.js): stage o lavoro, fascia dichiarata OTE, "(Remote)" nel luogo, progettisti di circuiti.
- **In attesa di Christian**: Sanofi Italia (chiede il consenso per i link, 2 annunci), Lungarno Collection e Goodman, AstraZeneca e Mastercard (sito aziendale 403, annunci su un'altra piattaforma), Tuidi (condizioni da leggere a mano).
- **Permesse ma senza annunci utili oggi**: Netskope (OTE), Belenergia (luoghi sbagliati alla fonte), Delinea, Candid Health, Appian.

## 21/12 notte: gruppo 3, Workday, condizioni d'uso

- **Banco BPM, Indra Group, Unobravo** spente (le ultime due erano accese sotto un secondo nome; ora un test lo impedisce).
- **robots.txt che risponde 429**: prima valeva come "nessun robots", ora per quel giro il sito non si legge (test in test/rete.test.js).
- **Workday**: scripts/ricontrollo-tos.mjs con il gruppo "workday-lento" legge un robots.txt al minuto e si ferma al primo 429. Le aziende in attesa hanno la nota nel registro.
- **Regole nuove con test** (test/grandi-aziende.test.js): "da X" è un minimo; minimo del contratto collettivo; fascia per l'Italia quando ce n'è una per paese, valute estere escluse; categorie protette. Prima e dopo su 1.827 pagine salvate: 43 cifre da fisse a "da", 32 minimi di contratto, 96 categorie protette, nessun altro campo cambiato.
- Da fare: il cancello di qualità confronta le cifre ma non distingue "30.000" da "da 30.000": proposta da portare a Christian.

## 21/12 sera: priorità grandi aziende

Richiesta di Christian (21:29). 27 aziende, esiti in sources/lotti/grandi-esiti-2026-12-21.json, letture salvate nel repository privato (aziende/ e prove/).

**Collegate** (leggono dal giro del 22/12): Enel, JYSK, Bauli, S2E, Schnell, Croce Rossa Italiana, Apleona Italy, Sintesia e KanbanBOX, Base.com. Tutti gli annunci con cifra controllati a mano sulla pagina originale; i settori li assegna l'AI nel giro notturno e vanno ricontrollati il 22/12.

**Lettori**
- Intervieweb: molti annunci non hanno i dati strutturati e il lettore li saltava (Banco BPM 5 letti su 10). Ora legge i campi della pagina: retribuzione, sede, modalità, testo completo. Avio passa da 0 a 10 annunci con cifra.
- Avature (Enel): elenco a pagine "JobOpenings", perché il feed non esiste più.
- Siti SuccessFactors: gli indirizzi con un comune che non è capoluogo ("/job/Maranello-…") non venivano letti. Vale per tutte le fonti di quel tipo: stanotte più pagine da leggere.
- robots.txt ora si controlla anche sulla pagina d'arrivo di ogni rinvio (prova su 309 indirizzi: nessuna fonte collegata persa). Crawl-delay rispettato.

**Regole nuove, ognuna con un test** (test/grandi-aziende.test.js): pacchetto totale con variabile sospeso; cifra "al mese" impossibile sospesa se la pagina non dice che è annua; campo stipendio a 0 ignorato; part-time e cifre "da riproporzionare"; apprendista che parte da una percentuale; "entro 3 settimane" non è una data; esperienza in stage e partita IVA dell'azienda non sono il contratto. Confronto prima/dopo su 1.827 pagine salvate: cambiano 103 campi, controllati, nessun peggioramento trovato.

**Gruppo escluso**: src/gruppo-escluso.js. I nomi non sono più scritti nel codice pubblico (ci sono solo le impronte); si controllano nome, titolo, indirizzo e tutto il testo, e il lettore Intervieweb non apre nemmeno le sue pagine. Aggiunta una controllata del gruppo che mancava. Nella cronologia di git i nomi restano.

## 21/12 pomeriggio (4): copie di pagine di terzi fuori dal repository pubblico, email, hosting

Decisioni di Christian (14:39).

**Copie di pagine di terzi**
- data/verifica/<cartelle> (pagine degli annunci salvate per le verifiche, 8 cartelle) e data/tos (pagine legali e di carriera scaricate, 111 cartelle) sono stati tolti dal repository pubblico.
- Cronologia riscritta con git filter-repo e push forzato.
- Verifica su un clone nuovo: 0 percorsi vietati e 0 file con l'intestazione delle pagine salvate in tutti i 303 commit.
- Restano pubblici i file nostri di data/verifica: misure, risposte dell'AI sul campione, audit.
- Nuovo posto delle copie: il repository PRIVATO Blazi2002/paga-in-chiaro-privato, creato da Christian il 21/12. Il token PRIVATO_TOKEN scade a dicembre 2027 ed è nel promemoria di novembre 2027.
  - Copie caricate il 21/12: 2.870 file, verifica/ e tos/.
  - Prova dei workflow il 21/12: scarica-tos.yml (nessuna pagina nuova) e verifica.yml (3 pagine riprovate, commit a037507 nel privato) sono riusciti, e il repo pubblico non ha ricevuto niente.
  - I workflow verifica.yml e scarica-tos.yml lo scaricano in ./privato con il secret PRIVATO_TOKEN e ci salvano le pagine.
  - Gli script leggono da privato/ (scripts/privato.mjs).
- Copia di sicurezza: archivio inviato a Christian (paga-in-chiaro-privato-copie-2026-12-21.tar.gz) e cartella privato/ nel clone di lavoro (ignorata da git).
- Blocchi contro il ritorno delle copie:
  - .gitignore;
  - test (test/copie.test.js);
  - hook pre-commit (.githooks, attivo con `git config core.hooksPath .githooks`);
  - passo del workflow aggiorna.yml su ogni push (dal 23/12; prima un workflow a parte).
- Come per la chiave Adzuna: GitHub può tenere i vecchi commit raggiungibili per indirizzo diretto finché non li pulisce. La pulizia completa si chiede al supporto di GitHub.

**Email**
- pagainchiaro.contatti@gmail.com in note legali e privacy.
- Nelle pagine l'indirizzo è composto dal browser (nell'HTML non c'è in chiaro; senza JavaScript si legge "[chiocciola]").
- La segnalazione su GitHub resta come alternativa.
- L'indirizzo è anche nelle firme delle bozze in docs/email-da-mandare.md.
- Come gestore: "Christian" e l'account GitHub.

**Hosting**: Cloudflare Pages e Cloudflare Web Analytics approvati, da attivare prima del lancio (piano in docs/piano-traffico-e-statistiche.md).

## 21/12 pomeriggio (3): pre-lancio

Decisioni di Christian (14:12):
- ok all'AI sui luoghi se la metà prova resta sopra il 5% (tetto 1 $; promemoria del 22/12 aggiornato);
- note legali;
- esclusioni;
- frasi solo fattuali;
- piani per traffico e statistiche, da non attivare.

Fatto:
- **Note legali e rimozione** (note-legali.html), linkata nel piè di pagina di tutte le pagine. Manca l'indirizzo email: lo deve dare Christian. Per ora c'è il contatto tramite segnalazione su GitHub.
- **Esclusioni** in sources/esclusioni.json (azienda o annuncio, motivo, data):
  - le rispettano il giro notturno (prima del tetto agenzie) e scripts/ripubblica.mjs;
  - per una rimozione immediata: workflow "Rimuovi (su richiesta)" (rimuovi.yml) oppure `node scripts/escludi.mjs`. Toglie dai dati pubblicati senza rileggere le fonti, fa girare i test e ripubblica.
- **Frasi**:
  - "Paga sotto il minimo" → "Cifra sotto il minimo della tabella";
  - "l'offerta non può essere più bassa" → tolta;
  - "rispetta il minimo" → "sopra o sotto il minimo della tabella";
  - provvigioni e raccolta di candidature riscritte come fatti;
  - meta description "Oltre 15.000 annunci" corretta.
  - Un test blocca parole di giudizio: non conforme, illegale, viola la legge, irregolare…
- **Sito pubblicato**: solo pagine, codice e dati pubblici (scripts/prepara-sito.mjs). Prima conteneva tutto il repository, comprese data/verifica (copie delle pagine degli annunci) e data/tos (condizioni d'uso scaricate).
  - Domanda legale aperta per Christian: quelle copie restano comunque nel repository pubblico.
- **Piano per traffico e statistiche**: docs/piano-traffico-e-statistiche.md. Proposta: Cloudflare Pages e Cloudflare Web Analytics. Niente attivato.

## 21/12 pomeriggio (2): spesa AI, chiave della cache, riclassificazioni mirate, luoghi

Decisioni di Christian (13:38): contatore della spesa con avviso, chiave per agenzie e titoli generici, riclassificazioni solo dei settori toccati, priorità ai luoghi.

**Spesa AI**
- Contatore dai token in data/settori-ai-uso.json.
- Riepilogo notturno: sezione "Spesa AI (settori)".
- Sopra 7 $ su 10 (sources/regole.json → creditoAI): ⚠️ nel riepilogo e una segnalazione su GitHub (etichetta credito-ai), che manda una notifica a Christian.
- Credito finito (errore "credit balance"): il giro si ferma senza bloccarsi. Valgono le risposte in cache; i titoli nuovi prendono il settore dalle regole. Haiku usa lo stesso credito, quindi non è un ripiego in quel caso.
- Errore definitivo di Sonnet per altri motivi: ripiego su Haiku.
- Spesa finora: 0,83 $.

**Chiave della cache**
- Agenzie: titolo + azienda cliente, oppure titolo + settore del cliente, oppure titolo + annuncio.
- Titoli generici: titolo + azienda.
- 701 annunci hanno la chiave nuova. Finché non è classificata vale la risposta vecchia per titolo.

**Riclassificazioni mirate**
- Le definizioni sono divise in blocchi. Si rifanno solo i titoli dei settori nominati dai blocchi cambiati, più Altro e le risposte a confidenza bassa.
- Un blocco cambiato che non nomina settori fa rifare tutto.
- Regola di scrittura: un esempio di confine nomina sempre tutti e due i settori.

**Luoghi**
- Set nuovo di 300 annunci (sources/verifica/campione-luoghi-2026-12-21.json), etichettato alla cieca dalle pagine originali (test/dati/luoghi-riferimento.json).
- Etichette: 264 comune, 11 più sedi, 14 provincia, 4 regione, 6 remoto, 1 Italia.
- Parte sviluppo = n dispari (si guardano gli errori), parte prova = n pari (alla cieca).
- Prima (pubblicato del 21/12): tutto 8,7% grezzo / 8,9% pesato; prova 6,0% / 6,3%; sviluppo 11,3% / 11,7%.
- Tipi d'errore su 300: comune sbagliato 10, area presa come comune 7, vuoto 5, meno preciso 4. Nessun estero, nessun omonimo.
- Correzioni (regola + test):
  - "provincia di X" = provincia;
  - comune in fondo al titolo quando il campo è il capoluogo;
  - "Sede:" come etichetta forte;
  - 3 o più province della stessa regione nel campo = regione;
  - JSON-LD di Manpower (comune in streetAddress), con le pagine in cache rilette una volta;
  - città dall'indirizzo SuccessFactors (EY);
  - "in provincia di X" nel testo;
  - refuso "Zola Pedrosa".
- Ordine delle fonti: campo → indirizzo → titolo → testo. Eccezione mantenuta: il posto di lavoro dichiarato con un'etichetta forte vince sul campo (errori del 20/12). Domani si misura anche l'ordine rigido.
- Ingressi della scelta del luogo salvati dal giro nella cache privata (data-cache/luoghi-ingressi.json): rimisura senza rileggere le fonti (workflow misura-luoghi.yml).
- Domani 22/12 alle 8:41: misura dopo il giro, report a Christian.

## 21/12 sera: metodo "reparto + AI + regole" in produzione, confronto dei modelli

- Decisione di Christian (12:31): in produzione da stanotte il metodo misto; il 5% resta l'obiettivo per il lancio.
- 2a fatto: esempi espliciti nelle definizioni (negozio/vendita/ristorazione, autisti, Engineer, sicurezza).
- 2b fatto: il reparto ATS non vale per le agenzie (repartoUtile).
- 2d fatto: set NUOVO di 299 annunci (uno strato non ne aveva abbastanza), etichettato alla cieca e committato prima del confronto (test/dati/settori-riferimento-2.json).
- 2c fatto: errori pesati sul set nuovo, stesse regole e reparto, cambia solo il modello:

| Modello | Etichette alla cieca | Dopo la revisione di 6 etichette | Costo per 225 titoli |
|---|---|---|---|
| Haiku 5.5 | 6,9% | 5,2% | 0,011 $ |
| Sonnet 5.5 | 4,1% | 2,7% | 0,206 $ |
| Opus 5.5 | 4,2% | 2,8% | 0,529 $ |
| solo regole | 10,7% | 10,7% | — |

- Revisione: 6 etichette corrette leggendo la pagina, guardando tutti i disaccordi di tutti i metodi (motivo scritto nel file, campo `corretto`). Il numero alla cieca è quello prudente.
- Scelto **Sonnet**: sbaglia 2,8 punti meno di Haiku; Opus non fa meglio (differenza sotto 1 punto, costa 2,5 volte).
- Sonnet e Opus rifiutano lo strumento obbligato (errore 400): per loro tool_choice "auto".
- Tetto di spesa: 1 $ a notte (`--spesa 1`). Prima i titoli mai classificati; quelli vecchi tengono la risposta di Haiku finché non vengono rifatti.
- Costi con Sonnet: arretrato intero (2.054 titoli) circa 1,9 $, in due notti; titoli nuovi circa 2 $ al mese; ogni modifica alle definizioni rifà tutto (circa 1,9 $).
- Credito: 10 $ prepagati, spesi finora circa 0,83 $.
- Errori residui di Sonnet sul set nuovo (8, dopo revisione): 1 dal reparto (Objectway "BPO Security Services" → Pulizie), 3 confidenza bassa → Altro, 4 AI sbagliata (Store manager di un negozio di moda messo in Ristorazione perché lo stesso titolo è classificato una volta sola; Style Specialist OVS → Negozi; Workforce Planning Analyst → Assistenza clienti; IT Supply Chain Manager Barilla → Logistica).
- Da guardare nel controllo settimanale: titoli uguali con lavori diversi nelle agenzie (44 annunci); il segmento "Security" nel reparto di Objectway.

## 21/12 pomeriggio: misura dei tre metodi con l'AI (chiave attiva)

- Chiave ANTHROPIC_API_KEY nei secret dal 21/12, credito prepagato 10 $ senza ricarica, scade a dicembre 2027 (aggiunta al promemoria del 3/11/2027).
- Arretrato classificato: 2.032 titoli, 102 chiamate, costo reale 0,0878 $ (491.587 token in ingresso, 65.022 in uscita, 546.511 letti dalla cache, 5.411 scritti) — data/settori-ai-uso.json. Confidenza: alta 1.271, media 640, bassa 121.
- Set di riferimento (277 ancora pubblicati), regole ricalcolate col codice di oggi (comprese le 17 regole del controllo settimanale): regole 20,2% (19,1% pesato); reparto + regole 18,1% (16,6%); reparto + AI + regole 9,7% (8,9%). Nessuno sotto il 5%: metodoSettori resta "regole".
- Errori residui del metodo con l'AI (27): 14 risposte AI sbagliate con confidenza media/alta (negozio vs vendita vs ristorazione, autisti, "engineer" software/hardware, HSE), 8 confidenza bassa → Altro, 4 reparto ATS che è il team del selezionatore e non il lavoro (agenzie), 1 regola forzata ("Sterility Assurance" → Finanza, corretta con test).
- Calo 3.318 → 3.022 (21/12): Capgemini bloccata (HTTP 403, 183 annunci), sospesi dal controllo cifre 152, agenzie fuori dal tetto o chiuse 32, chiusi alla fonte 28, nuovi +99 (Ferrero tornata con 24).

## 21/12 9:41: rimisura su 100 annunci nuovi (96 ancora pubblicati)

- Decisioni a mano prima del confronto (sources/verifica/decisioni-cieco-2026-12-21.json); 4 corrette dopo, con motivo scritto dalla pagina.
- **Luoghi 7/96 = 7,3%** → ancora sopra il 5%. Cause corrette con test (valgono dal giro di stanotte): frazioni turistiche (Lido di Pomposa, Lido di Spina → Comacchio, e simili), "Hinterland Nord Milano (area Novate Milanese)", "Zone limitrofe a Palazzolo" letto come il comune di Zone (BS), "provincia di Lecco" pubblicata come Lecco, "Club Med in Italy or France" pubblicato come Milano (sede dell'ufficio), "sedi di Venezia" non letto.
- **Modalità 0/96** (3 segnalate, tutte mie letture sbagliate).
- **Settori 22/96, 14,4% pesato** (niente regole aggiunte: decisione sull'approccio in corso).
- Niente lancio: luoghi e settori ancora sopra il 5%.

## 21/12 8:13: misura dei metodi dei settori

- Chiave ANTHROPIC_API_KEY non ancora nei secret: il passo AI del giro si è fermato ("chiave mancante"), costo 0. Metodo 3 non misurabile.
- Reparto ATS letto su 778 annunci su 3.022; decide il settore in 344 (434 ambigui: "Engineering", "Operations", nomi di marchi come "Old wild west", "Pizzikotto").
- Sul set di riferimento (277 dei 298 ancora pubblicati): regole attuali 22,4% (21,4% pesato); reparto + regole 20,2% (18,9% pesato). Nessuno sotto il 5%: metodoSettori resta "regole", niente cambiato. Etichette ricontrollate sulle definizioni: nessuna correzione.

## 21/12 mattina: primo giro con avvio esterno e controllo cifre

- Giro partito da workflow_dispatch alle 03:07:11 (0 minuti di coda), pubblicato alle 03:55: 3.022 annunci.
- Controllo cifre: 2.696 sospesi (2.484 per "campo e testo diversi", soprattutto Randstad 1.663 e Synergie 844; ⚠️ su Randstad 18%, Synergie 22% e diverse fonti piccole). 254 pubblicati con "+ bonus/variabile"; i 20 a caso sono nel riepilogo.
- Falsi allarmi corretti con test (tornano dal giro di stanotte, nessuno sbloccato a mano): stessi numeri con periodo letto diverso (383, causa: "Orario di lavoro" dopo la cifra letto come paga oraria, corretto nell'analizzatore) e cifra del testo dentro la fascia del campo (826).
- Ferrero (400 letti) e Tetra Pak (217) tornate. Moncler ancora a 0: "fetch failed" sul sitemap 3 volte; il lettore gestiva l'errore da sé e la causa non arrivava al riepilogo: corretto (AVVISI_LETTURA).

## 20/12 notte: settori, sistema misto (decisione di Christian)

- Definizioni dei 15 settori + Altro su base ESCO/ISCO-08: docs/settori-definizioni.md (usate per etichettare e come istruzioni per l'AI).
- Set di riferimento: test/dati/settori-riferimento.json, 298 annunci etichettati a mano senza guardare la classificazione (270 a caso stratificati + 28 del CSV ancora pubblicati; 2 del CSV non più pubblicati). 78 titoli ambigui con alternative accettate.
- Misura (scripts/verifica/misura-settori.mjs): **regole attuali 21,5% di errori (20,7% pesato)**. Reparto + regole e reparto + AI + regole si misurano dopo il giro del 21/12 (il reparto ATS si legge da stanotte; l'AI serve la chiave ANTHROPIC_API_KEY nei secret).
- Pronti: lettura del reparto dagli ATS (Greenhouse, Lever, Ashby, Teamtailor, Personio, Recruitee, SmartRecruiters, Workable, Breezy, SuccessFactors, JobPosting), mappa reparto → settore (src/reparti.js), modulo AI (src/settori-ai.js: Haiku 5.5, risposta vincolata ai 16 settori + confidenza, cache per titolo in data/settori-ai.json, email/telefoni/link/referenti tolti), descrizioni solo nella cache privata del giro, interruttore sources/regole.json → metodoSettori (oggi "regole"), lista data/settori-da-guardare.json.
- Costo stimato AI: ~0,00006 $ a titolo con cache del prompt (0,0002 senza); arretrato ~3.000 titoli < 1 $; 1,8–7 $ al mese anche con 1.000 titoli nuovi a notte.
- Live solo con un metodo sotto il 5% pesato. Misura programmata il 21/12 alle 8:13.
- Pagina privacy (privacy.html) con la classificazione AI; nel piè di pagina tolte Workable e Adzuna dalle fonti (non più usate).
- Scoperta del 20/12: Pomelo Care e Tabel GmbH spente (lavori all'estero). Le altre 56 "da fare" restano da lavorare col metodo solito, prima le qualificate (Yokohama, Coros, Tuidi, Omnishopper, Bondora, Dtact, Agentify, N2JSoft, Cattaneo Zanetto Pomposo, Goodman): bassa priorità.

## 20/12 sera: verifica completa dopo il controllo di Christian su 30 annunci

- Cause corrette con regola e test (162 test): nomi di regione con comuni dentro (Friuli Venezia Giulia → Venezia), comuni bilingui e senza apostrofo, frazioni note, luogo da indirizzo, sede unica (Monzino → Milano), posto di lavoro dichiarato nel testo prima del campo; "Da remoto" solo se il testo lo dice come modalità (mai per sedi fisiche); ristoranti e negozi non ibridi per frasi aziendali; settori: parole dentro altre parole, assurance, night auditor, consulente d'arredo/del lavoro/applicativo/immobiliare, brand expert, aviazione; date passate = scaduto; part-time (etichetta, ore, campo, "riferita al tempo pieno"); bonus trimestrale non è stipendio (Target).
- Ripubblicato offline (pagine già salvate dalle verifiche, nessuna lettura nuova): 3.327 → 3.318. Comune vuoto 228 → 114; provincia vuota 157 → 61; "Da remoto" 299 → 154 (60 in sede, 84 ibrido); part-time 52 tolti e 25 aggiunti; 13 cifre "riferite al tempo pieno"; tolti 3 scaduti, 2 Target (cifra = bonus), 4 di agenzia per il tetto.
- Controllo a mano su 100 annunci nuovi (decisioni registrate prima del confronto, sources/verifica/decisioni-cieco-2026-12-20.json): **settori 23/100, pesato 20,5%** → sopra il 5%: niente altre regole, Christian decide un approccio diverso. **Luoghi 6/100** (cause corrette, da rimisurare su un campione nuovo dopo il giro di stanotte). **Modalità 1/100**.
- **Niente lancio** finché luoghi e settori non sono sotto il 5%.
- Il giro di stanotte applica tutte le regole sul testo completo (anche controllo di coerenza sulle cifre).

## Avvio esterno (attivo dal 20/12)

- **Giro notturno**: cron-job.org chiama workflow_dispatch su `aggiorna.yml` ogni giorno alle 03:07 Europe/Rome. Test del 20/12: risposta 204, actions=write; il giro di prova si è fermato con "Dati già aggiornati oggi".
- Gli orari di GitHub restano di riserva, spostati DOPO le 3:07 (4:13, 5:41, 7:23 d'inverno): se i dati di oggi ci sono già si fermano subito.
- Il riepilogo notturno dice come è partito il giro (evento, ora della richiesta, minuti di coda) e mette ⚠️ se non è partito dall'avvio esterno.
- **Scoperta della domenica (Common Crawl)**: workflow `scoperta-cc.yml`. Secondo lavoro su cron-job.org **creato e attivo dal 20/12**: "Paga in chiaro - scoperta domenica", POST su scoperta-cc.yml/dispatches, ogni domenica alle 10:17 Europe/Rome, stesso token e header. Non testato il 20/12 (la scoperta era già stata avviata a mano alle 14:59); **prima esecuzione 27/12**, da controllare nel riepilogo (avvio da workflow_dispatch alle 10:17). Riserva GitHub alle 12:17 d'inverno; se un giro è già partito oggi, si ferma subito (`forza` per ripartire a mano).
- **Token fine-grained**: solo questo repo, solo Actions: write. **Scade il 18/12/2027.** Non deve mai finire nel repo.
- **Versione API GitHub** usata nell'intestazione: `2022-11-28`. GitHub ne ha segnalato la dismissione il **10/03/2028**.
- **Promemoria il 3/11/2027 alle 10:41** (attività programmata): rinnovare il token e aggiornare X-GitHub-Api-Version su entrambi i lavori di cron-job.org (giro notturno e "Paga in chiaro - scoperta domenica").
- Il riepilogo della scoperta ora dice come è partita (evento, ora della richiesta e di partenza) e mette ⚠️ se non è partita dall'avvio esterno.

## 20/12 pomeriggio: controllo di coerenza sulle cifre (ogni notte, tutte le fonti)

- Regola (opzione A scelta da Christian): l'annuncio NON si pubblica e va in `data/da-guardare.json` se vicino alla cifra c'è OTE, on target, commissioni, provvigioni, "fino a"/"up to" + cifra (non le date di scadenza), o se campo strutturato e testo hanno cifre diverse (oltre il 3%).
- Variabile/bonus: sospeso solo se la cifra non è dichiarata come RAL/fisso/base o se il bonus è dentro la cifra; altrimenti si pubblica con l'etichetta **"+ bonus/variabile"** sulla scheda.
- Si sblocca a mano in `data/cifre-controllate.json` (`{"<id>": {"esito": "pubblica"|"scarta", "firma": "da-a-periodo", "nota", "data"}}`); se la cifra cambia la decisione non vale più.
- Riepilogo notturno: sospesi per fonte, ⚠️ sopra il 10% della fonte. Fino al 27/12: 20 annunci a caso tra quelli passati con "+ bonus/variabile", da controllare per vedere se la regola sbaglia.
- Stima sul campione stratificato del 19/12: 3,5% sospesi, 11% con "+ bonus/variabile".
- Gli errori di rete nel riepilogo ora riportano la causa (codice e messaggio), non solo "fetch failed".
- Nexi: tolto il sitemap dello shop (pubblicava una pagina prodotto, "SmartPOS Cassa", come annuncio).

## 20/12: fatto (controlli chiesti il 19/12)

- Giro notturno del 20/12 pubblicato (3.385 annunci, nessun ⚠️). Bloccate Baker Hughes (challenge anti-bot) e Italgas (403). Crollate a 0 per errori di rete: Ferrero, Tetra Pak, Moncler (da guardare stanotte).
- Controllo settori su 100 annunci nuovi (seme 20261220): 22 errori, **11,0% pesato** (era 20,2% il 19/12). 21 regole + test.
- Controllo completo delle sei fonti (153 annunci, pagine in data/verifica/2026-12-20):
  - **Engie Italia spenta** (in_attesa): 10/10 titoli ancora segnaposto. Causa: Engie passa dal lettore sitemap, la correzione era solo nel lettore RSS. Ora il segnaposto si corregge in normalizza() per tutte le fonti (test).
  - **Lexroom spenta** (in_attesa): 17/31 fasce OTE pubblicate come RAL. Il campo Ashby non dice OTE, il testo sì. Ora "cifra + OTE" nel testo annulla il campo (test).
  - Cigierre, Octopus, Il Gabbiano: nessun errore di cifra, titolo, luogo, azienda o link. Il Gabbiano: 4 settori sbagliati (RSA, ASA, ASACOM, C.S.S.) → regola Sanità + test.
  - Digital Pills: 0 annunci pubblicati (agenzia, fuori dal tetto).
  - Engie e Lexroom tornano solo dopo un nuovo controllo completo, su decisione di Christian.
- Ripubblicato offline: 3.385 → 3.327 (41 Engie/Lexroom; 17 di agenzia per riapplicare il tetto dopo i cambi di settore). ripubblica.mjs ora toglie le fonti spente e riapplica il tetto.
- Common Crawl della domenica (09:17 UTC): alle 10:15 UTC GitHub non l'aveva ancora avviato (ritardi frequenti).

## 19/12: fatto

- **Riepilogo dei giri del 18 e del 19:** nessun ⚠️. Tetto agenzie al 15% nei settori qualificati. 3.591 annunci, 48,5% qualificati (51,7% tra i diretti).
- **Verifica indipendente su 200 annunci:** report in `docs/verifica-2026-12-19.md`.
  - Errori: settore 19,5%; altri 4,6%. Corretti tutti, ogni errore con un test.
  - Irideos spenta (doppione di Retelit). Old Wild West rinominata Cigierre. Digital Pills è un'agenzia.
  - Restano da decidere (Christian): le 6 fonti sopra il 5% nel campione, che dopo le correzioni risultano giuste. Sono Cigierre, Engie, Digital Pills, Octopus, Lexroom, Il Gabbiano.
- **Ripubblicazione del 19/12 alle 14:20,** dai dati già raccolti, senza leggere le fonti (`scripts/ripubblica.mjs`): 3.591 → 3.576 annunci.
  - Tolti 12 annunci Octopus in Francia, 1 Lexroom a Barcellona, 2 Kampaay con solo OTE.
  - 10 titoli Engie corretti; 74 settori riclassificati dal titolo.
- **Domenica 20/12, promemoria delle 11:07:**
  - ricontrollare tutti gli annunci di Cigierre, Engie, Digital Pills, Octopus, Lexroom e Il Gabbiano, e spegnere chi ha ancora errori;
  - controllare i settori su 100 annunci nuovi;
  - report.
- **Ogni lunedì alle 10:43:** controllo dei settori su 100 annunci a caso (attività programmata, sessione nuova).
- **Prossimi passi:**
  - controllare l'effetto delle correzioni sul giro di stanotte (settori, Octopus senza annunci francesi, titoli Engie);
  - ogni settimana 100 titoli a caso per i settori.



Questo file serve a riprendere senza perdere il filo. Prima di tutto leggi qui, poi `docs/report-17-12-notte.md`.

## Fatto il 17/12 sera, su decisione di Christian

**Ali Professional**
- Segnata come agenzia: `agenzia:true` in `sources/aziende.json` e `tipo_fonte: agenzia` nel registro. Da stanotte gli annunci compaiono "tramite agenzia" ed entrano nel tetto del 25% per settore.
- Condizioni d'uso lette e salvate nel registro, da alilavoro.it/condizioni-di-utilizzo-della-piattaforma. L'art. 14 vieta la riproduzione, non la lettura, quindi la fonte è in **solo_fatti**.

**Gli 11 casi dubbi**
- Yepoda: accesa in solo_fatti.
- Spente con vietata_tos: InterSystems, G-P, WSP, Appian, ePackPro, Netskope, Hourglass, Lovable.
- Escluse: winid e IRFID.

Ogni decisione è registrata in `data/decisioni_manuali.json`.

**Chiave Adzuna tolta dalla cronologia**
- Fatto con `git filter-repo --replace-text`. Push forzato su main: il nuovo commit di testa è 788beee.
- Un clone nuovo non contiene più né la chiave né l'app_id, in nessun commit.
- Log dei workflow: scaricati tutti i 331 giri. In 0 compare la chiave o l'id, perché GitHub maschera i segreti.

Resta un punto che si sistema solo da GitHub. Il vecchio commit 46379b4 è ancora raggiungibile se si conosce il suo SHA, perché è nella cache di GitHub. Per farlo sparire Christian deve chiedere la rimozione a GitHub Support ("Remove sensitive data / cached views"). La chiave è comunque già rigenerata.

Chi ha un clone vecchio del repository deve rifarlo da zero.

## Da fare alla ripresa (sabato 19/12), in quest'ordine

1. **`git pull` e riepilogo dei giri notturni.**
   - Leggi `data/stats.json`, `data/controlli.json` e il riepilogo dell'Action "Aggiorna annunci e pubblica".
   - Controlla che non ci sia ⚠️ e che il giro abbia pubblicato.
   - Effetti da controllare:
     - 65 aziende nuove entrate;
     - KPMG, WeRoad e TheFork uscite;
     - Ali Professional ridotta dal tetto;
     - luoghi Teamtailor senza `<tt:location>`;
     - OVS Siviglia e 2 PriceLabs fuori;
     - MioDottore Bari a 24.500;
     - Trustfull fuori;
     - fasce OTE escluse.
2. **Tabella vera dei settori per Christian.**
   - Per ogni settore: 17/12, oggi e obiettivo. Obiettivi: Tech ≥1500, Ingegneria ≥1000, Finanza ≥800, Consulenza ≥500, Vendite ≥400, Marketing ≥300, HR ≥300.
   - % di qualificati (obiettivo ≥50%).
   - Quota di agenzie per settore (tetto 25%).
3. **Verifica indipendente su 200 annunci del pubblicato, chiesta da Christian.**
   - Campione a caso, stratificato per settore e per fonte.
   - Ogni annuncio si confronta con la pagina originale salvata: scaricarla con un workflow, come `scarica-tos`, e leggerla dai file.
   - Punti da controllare: cifra (valore, periodo, lordo/netto, OTE), luogo in Italia, azienda, settore, link che porta all'annuncio giusto, annuncio ancora aperto.
   - Risultato: tasso di errore per tipo e per fonte.
   - Ogni errore diventa un test.
   - **Spegni le fonti con più del 5% di errori**, con `scripts/decisione.mjs` e il motivo.
   - Meglio che la verifica la faccia un agente separato che non ha scritto il codice.
4. **Domenica 20/12, giro Common Crawl** (automatico, alle 10:17).
   - Workable, Personio e Recruitee si riprovano un'azienda alla volta, con 30 secondi di pausa, e il giro si ferma al primo 429/403.
   - Le confermate entrano nel registro come da_fare. Poi il solito metodo: `scarica-tos`, lettura dei file, permessi chiesti a Christian in un blocco solo.
5. **Nuove fonti per i settori qualificati.** Divario totale: 2.829 annunci. Per settore: Tech 921, Ingegneria 553, Finanza 490, Consulenza 363, Marketing 194, Vendite 176, HR 132.

## Restano in sospeso (decide Christian)

- **Email ad Adzuna, Jooble, inPA e PwC:** pronte in `docs/email-da-mandare.md`. Christian le manda dopo il lancio, quando avrà traffico.
- **Lista "Da contattare dopo il lancio":** è nello stesso file. TSG e Sibill sono in cima.
- **Non verificabili, restano spente:** TransPerfect, Reedsy, Catawiki, WeTravel, Aspria, Landor, Ebury.

## Regole di sempre

- Niente scritture sul registro mentre gira il giro notturno: parte alle 2:37, con orari di riserva fino alle 7:23.
- Solo `scripts/decisione.mjs` cambia una fonte spenta.
- robots.txt, User-Agent dichiarato, 1 richiesta al secondo per dominio. Niente aggiramenti.
- I dubbi legali vanno a Christian.

## 21/12 pomeriggio: misura delle cifre e sospesi

- **Cifre, misura alla cieca** (100 annunci nuovi, stratificati per campo/testo e periodo; 2 pagine senza testo escluse): 2 errori su 98, **2,0% grezzo, 1,7% pesato** (obiettivo 2%). Errori: campo "lordo" con testo "800 € netti" (ora: solo netto, non si pubblica) e fascia "100.000 gross and 125.000 gross" letta come 100.000. Corretti con regole e test, validi dal giro del 22/12. A parte: 12 annunci mostrano "lordo" senza che la pagina dica RAL, lordo o gross. File: test/dati/cifre-riferimento.json, data/verifica/misura-cifre-2026-12-21-tutto.json, scripts/verifica/misura-cifre.mjs.
- **Sospesi del 21/12**: 2.696, di cui 2.484 "campo e testo diversi", 126 "fino a", 58 variabile/bonus, 23 provvigioni, 5 OTE (data/verifica/sospesi-2026-12-21.json). Dopo il giro del 22/12: nuovi conteggi e controllo a mano di 50 sospesi (scripts/verifica/sospesi.mjs).
- Il gruppo escluso è citato come "un gruppo escluso per conflitto di interessi" in report, censimento, test e documenti; il nome resta solo nel filtro che lo esclude.

## 21/12 sera: decisioni operative

- Salvate in docs/decisioni-operative.md (valgono da oggi; le cambia solo Christian).
- Tetto nuovo alle agenzie (5% qualificati, 15% altri, 10% sul totale): pronto in scripts/tetto.mjs (applicaTettoConTotale) ma **spento**. Simulazione sul pubblicato del 21/12: si perdono 345 annunci su 3.022 (agenzie da 612 a 267), di cui 20 al Sud; restano solo annunci d'agenzia con cliente dichiarato (data/verifica/simula-tetto-2026-12-21.json). Si accende solo dopo l'ok di Christian.
- Report: checklist del lancio (0 criteri su 5 veri) e obiettivi al 15 gennaio (3.022/6.000 annunci, Sud 7,0%/15%, qualificati 45,5%/50%).
- Report della sera automatico alle 20:43 (python3 report/sera.py).
- 18:00: Christian approva il tetto nuovo, **attivo dal giro del 22/12** (sources/regole.json: quotaQualificati 0.05, quotaAgenzie 0.15, quotaAgenzieTotale 0.10). Dentro il tetto: prima chi dichiara l'azienda cliente, poi chi dichiara solo il settore del cliente. Obiettivi contati sugli annunci con il tetto nuovo; obiettivo ambizioso 10.000 accanto a quello base 6.000.

## 21/12 sera: la qualità può solo salire

- Regola permanente in docs/decisioni-operative.md. Cancello di qualità nel giro notturno (scripts/controlla-qualita.mjs): se un indicatore supera la sua soglia a cricchetto il giro non salva e non pubblica e apre una segnalazione. Soglie iniziali (pubblicato del 21/12, grezzo): cifre 14,3%, settori 17,4%, luoghi 8,7%, modalità 0%. Test: test/cricchetto.test.js, minimi in test/minimi.json (203 test, 770 controlli).

## 21/12 sera (20:34): cancello robusto, lancio, modello, priorità, dominio

- Cancello di qualità: blocca solo con 2+ annunci sbagliati in più della soglia (1 = ⚠️); annunci del set cambiati alla fonte esclusi finché non si rietichettano; blocchi registrati in data/qualita/blocchi.json (anche quando il giro non salva) e avviso in cima al report della sera dopo due notti; settori AI a temperatura 0 (con ripiego segnalato se il modello la rifiuta) e cache.
- Lancio lunedì 18/1/2027 (slitta di una settimana se un criterio non è vero); calendario in docs/decisioni-operative.md; conto alla rovescia nel report della sera.
- Modello: niente account, dati personali, pagamenti; solo traffico e notorietà.
- Priorità nuove: PA prima (report entro il 24/12), poi aziende per annunci con RAL stimati, pagine SEO prima del lancio, mappa delle fonti dopo.
- Dominio https://pagainchiaro.it: canonical su tutte le pagine, robots.txt (addestramento AI bloccato), sitemap.xml generata da prepara-sito. Niente CNAME finché il DNS non è attivo.
- 20:43: canonical, sitemap e dati strutturati tornano su blazi2002.github.io/paga-in-chiaro (sources/sito.json); passaggio a pagainchiaro.it pronto in scripts/passa-al-dominio.mjs e .github/workflows/dominio.yml (si ferma se DNS o HTTPS non sono pronti). Pagine per Google in parallelo, prime pronte entro il 3/1.
- 20:50: calo 3.318 → 3.022 del 21/12 spiegato (395 usciti: Capgemini bloccata 183, sospesi dalla prima notte del controllo cifre 152, agenzie tetto o scadute 32, scaduti o scartati 28; 99 nuovi). Da stanotte il giro registra la causa di ogni uscita (scripts/usciti.mjs → data/usciti.json); report della sera con "Usciti oggi" e proiezione al 18/1.
- 21:00: passaggio al dominio con controllo HTTPS (DNS only fino al certificato, Enforce HTTPS, niente rinvii infiniti); sito di rinvio dei vecchi indirizzi (scripts/prepara-rinvio.mjs) per il repo Blazi2002/blazi2002.github.io; pagine per Google sull'indirizzo attuale se il 3/1 il dominio non è attivo; Capgemini bloccata senza altri tentativi se ancora 403.

## 22/12 mattina: regola finale sulle fonti

Vedi docs/avanzamento.md, punti 38-41. Lotto: sources/lotti/riaperte-2026-12-22.json. Rientro nei set di riferimento: scripts/riammetti-nel-riferimento.mjs.

## 22/12 sera: rimisura alla cieca sul pubblicato di oggi

Il giro del 22/12 era stato pubblicato: 2.737 annunci. Due misure separate per le cifre (Christian, 22/12, 09:06).

| Indicatore | 21/12 | 22/12 | Limite del lancio |
|---|---|---|---|
| Cifre, gruppo di riferimento | 14 su 98 (14,3%; pesato 9,9%) | 2 su 70 (2,9%; pesato 1,3%) | 2% |
| Cifre, 68 annunci mai visti di 68 aziende | – | 5 su 68 (7,4%; pesato 8,2%) | 2% |
| Settori (cancello) | 100 su 576 (17,4%) | 37 su 456 (8,1%) | 5% |
| Luoghi | 8,7% (pesato 8,9%) | 5 su 217 (2,3%; pesato 3,2%) | 5% |
| Luoghi, parte di prova | 6,0% (pesato 6,3%) | 2 su 100 (2,0%; pesato 3,1%) | 5% |
| Modalità (cancello) | – | 0 su 75 | – |
| Contratto (cancello) | – | 4 su 214 (1,9%) | – |

**Il campione nuovo va molto peggio del gruppo di riferimento:** probabilmente le regole si sono adattate agli annunci già visti. Pesa anche il metodo: qui ogni azienda conta una volta sola. Per il lancio conta il campione nuovo.

I 5 errori: Deliveroo (mostrato l'OTE 35.200–44.000 invece della base 17.200–26.000), OHB e McDonald's ("lordo" scritto lontano dalla cifra, non mostrato), MainStreaming ("lordo" mostrato ma non scritto), Amazon (un minimo mostrato come cifra esatta). Gli ultimi due erano già corretti dalle regole del mattino. Gli altri tre sono corretti stasera, con prove: nessun effetto indesiderato su 2.248 pagine salvate (22 cambi, tutti giusti). Tutto va online con il giro del 23/12.

Sugli stessi 68 annunci non restano errori, ma non è una misura: serve un altro campione mai visto.

Errore di metodo trovato e corretto: il nome del campione con un trattino faceva leggere le pagine di un altro campione. Ora ogni campione ha la sua cartella e vale solo la pagina con lo stesso indirizzo (prova in test).
