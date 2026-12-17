# Lavori qualificati — Fase D: concorsi pubblici (analisi) e "Pubblica gratis il tuo annuncio" (progetto)

Niente di questa fase è collegato o pubblicato. Le fonti sono state consultate il 17 dicembre 2026, a mano, senza nessuna lettura automatica.

## Leva 7 — Concorsi pubblici qualificati

| Portale | Feed o dati pubblici | Condizioni d'uso | Stipendio ricavabile? |
|---|---|---|---|
| **inPA** (Funzione Pubblica) | Nessuna API o dataset documentato trovato. La ricerca pubblica ha filtri per categoria, regione, settore, date e **Salario (Minimo-Massimo)**. Il robots.txt blocca solo l'area tecnica (`/wp-admin/`, `/wp-json/`, `/admin-area/`) e dichiara un `sitemap.xml` | Le note legali mettono i contenuti sotto licenza **CC-BY 3.0**, salvo dove indicato diversamente: riuso libero citando la fonte | **Sì, spesso**: il bando ha un campo salario usato anche dal filtro. Va verificato bando per bando |
| **Gazzetta Ufficiale, 4ª serie speciale "Concorsi ed esami"** | Elenco pubblico per numero e data, con link permanenti (ELI) a ogni atto. Non ho trovato un feed | Da leggere prima di qualsiasi uso | Raramente nel sommario: serve il testo del bando |
| **Banca d'Italia** | Pagina "Concorsi aperti" con **feed RSS** ufficiale e avvisi via email | Da leggere (note legali del sito) | Il bando indica profilo e livello. La cifra si ricava dal contratto interno: va presa dal bando, non stimata |
| **Consob** | Pagina pubblica dei concorsi aperti (per esempio "Milano cod. 207/26"). Non ho trovato un feed | Da leggere | Dal bando, a volte |
| **IVASS** | Bandi sul sito e in Gazzetta. Nessun feed trovato | Da leggere | Il bando indica il "livello retributivo": la cifra va presa da una tabella ufficiale, non dal bando |
| **Istat** | Sezione "Bandi di concorso" in Amministrazione trasparente | Contenuti sotto licenza **CC-BY 4.0** | Dal bando, a volte |
| **Agenzia delle Entrate** | Non analizzata in dettaglio: i bandi passano da inPA | — | — |
| **Sogei** | È una società (in house), non un ente con concorsi. Nel censimento il sito carriere risulta **bloccato** (403 o anti-bot) | — | — |

**La mia proposta, da approvare.**
1. inPA è il canale migliore: unico, con licenza aperta, robots.txt permissivo e salario strutturato. Prima di qualsiasi collegamento:
   - chiedere alla Funzione Pubblica (inpa@funzionepubblica.it) se esiste un feed o un'esportazione dei bandi aperti;
   - se non c'è, valutare la lettura del `sitemap.xml` e delle pagine dei bandi: 1 al secondo, solo bandi aperti, solo profili qualificati, con il campo salario.
2. Banca d'Italia: il feed RSS ufficiale è il modo più pulito per sapere quando esce un bando. La cifra va presa solo se il bando la scrive.
3. Nella scheda serve un'etichetta propria ("Concorso pubblico") e la data di scadenza ben visibile: un concorso non è un annuncio.

Dubbi da valutare (non tecnici): se i bandi con solo il "livello retributivo" possano mostrare una cifra presa da una tabella, e come citare la fonte, che le licenze CC-BY richiedono.

## Leva 8 — Pagina "Pubblica gratis il tuo annuncio" (solo progetto)

**A chi serve.** Alle aziende che vogliono comparire su Paga in chiaro senza passare da un ATS che leggiamo. È anche il modo più pulito per avere più annunci qualificati con RAL.

### Due modi per inviare

1. **Modulo**, per poche posizioni. Un annuncio alla volta, con un campo obbligatorio: il link all'annuncio sul sito ufficiale dell'azienda.
2. **Feed**, per chi ne ha molte: un indirizzo XML o JSON che leggiamo una volta a notte. Formato: lo standard **schema.org JobPosting** (lo stesso che Google chiede per gli annunci), con `baseSalary` obbligatorio.

### Campi

| Campo | Obbligatorio | Note |
|---|---|---|
| Ruolo | sì | |
| Azienda (ragione sociale) e P. IVA | sì | La P. IVA non viene mostrata e serve solo alla verifica |
| RAL o fascia (da–a), lorda | **sì** | Annua o mensile con numero di mensilità. Fascia al massimo ×1,5, come il nostro bollino |
| CCNL e livello | sì | "Nessun CCNL" ammesso, ma va dichiarato |
| Contratto | sì | Indeterminato, determinato, apprendistato, stage (con rimborso) |
| Luogo | sì | Comune; oppure "Da remoto – Italia" |
| Modalità | sì | In sede, ibrido, da remoto |
| Link all'annuncio ufficiale | **sì** | Sul dominio dell'azienda o del suo ATS: è dove porta "Candidati" |
| Benefit | no | Da una lista chiusa (buoni pasto, welfare, auto…) |
| Scadenza | no | Se manca, l'annuncio vale 30 giorni e poi va riconfermato |

Non chiediamo né mostriamo nomi o contatti di persone. L'unico contatto è l'email aziendale di chi invia, che non viene pubblicata.

### Come verifichiamo chi invia

- **Email con il dominio dell'azienda** (per esempio @azienda.it): link di conferma con scadenza. Non accettiamo Gmail, Outlook e simili.
- Il **dominio dell'email** deve coincidere con quello del sito ufficiale o del link all'annuncio. Se non coincide, verifica a mano.
- **Per i feed**: un record TXT sul dominio (come fa Google Search Console), oppure un file `paga-in-chiaro.txt` sul sito con un codice.
- **Primo annuncio di ogni azienda**: controllo a mano. Dopo, se tutto torna, pubblicazione automatica con controllo a campione.
- **Agenzie per il lavoro**: possono inviare solo dichiarando il cliente, e restano dentro il tetto del 25%.
- **Controlli sulla cifra**: gli stessi degli annunci letti (sotto 10K annui non part-time, sopra 150K non di vertice, fascia troppo larga…). Le cifre sospette si guardano a mano.

### Rischi da far vedere all'avvocato

1. **Dati personali (GDPR)**: email e nome di chi invia, log di accesso. Servono un'informativa, la base giuridica, quanto teniamo i dati e chi è il titolare. Il progetto oggi non ha una persona giuridica.
2. **Responsabilità sul contenuto**: chi risponde se un'azienda pubblica una RAL falsa o un annuncio discriminatorio? Servono condizioni d'uso per chi pubblica, una procedura per le segnalazioni e la rimozione, e una clausola di manleva.
3. **Pubblicità ingannevole e concorrenza**: un annuncio con una RAL "civetta" danneggia i candidati. Serve una regola sulla RAL minima garantita e sulla rimozione.
4. **Divieti di legge negli annunci**: niente requisiti discriminatori (età, sesso, nazionalità…, D.Lgs. 198/2006 e 215/2003). Serve un controllo automatico di parole a rischio più un controllo a mano.
5. **Trasparenza retributiva (D.Lgs. 96/2026)**: la cifra che pubblichiamo deve essere quella dell'azienda. Ci assumiamo una responsabilità se la "normalizziamo" (per esempio da mensile ad annua)?
6. **Marchi e loghi**: chi invia ci autorizza a mostrare nome e logo dell'azienda.
7. **Gratuità**: se un giorno diventasse a pagamento, servono condizioni diverse (contratto, fatturazione, IVA).

### Prima versione possibile (quando decidi)

Un modulo statico che crea una segnalazione privata (per esempio un form verso un servizio email, o una issue privata), più il controllo a mano. Il sito resta statico su GitHub Pages: niente server, niente database. Il feed JobPosting si aggiunge dopo, con il lettore sitemap e JSON-LD che abbiamo già.
