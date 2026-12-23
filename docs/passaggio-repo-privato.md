# Passaggio al repo privato: cosa cambia

Da fare insieme a Cloudflare Pages **il 29/12 mattina** (anticipato da Christian il 23/12, 19:21; prima era il 12/1). I passaggi uno per uno e come tornare indietro: docs/passaggio-29-12.md. Richiesta di Christian del 22/12/2026, 20:23. Niente di questo elenco va fatto prima.

## Testi e link del sito

| Dove | Oggi | Dopo |
|---|---|---|
| index.html, blocco per le aziende | "Segnala la tua azienda" apre un modulo su GitHub | apre un'email a pagainchiaro.contatti@gmail.com con oggetto "Aggiungi la mia azienda" e tre righe da riempire: nome, pagina carriere, link a un annuncio con lo stipendio. Accanto, l'indirizzo scritto per chi non ha un programma di posta |
| index.html, piè di pagina | "Open source, licenza AGPL-3.0. Codice su GitHub." | si toglie |
| privacy.html e note-legali.html, piè di pagina | "Codice su GitHub" | si toglie |
| privacy.html e note-legali.html, Contatti | "aprire una segnalazione su GitHub (è pubblica)" | si toglie: resta l'email |
| note-legali.html, Chi gestisce il sito | "su GitHub: Blazi2002" e "Il codice è pubblico, con licenza AGPL-3.0" | si tolgono |
| privacy.html, settori con l'AI | risultato "conservato nel codice pubblico del progetto" | "conservato nei nostri archivi" |
| privacy.html, primo punto | "ospitato su GitHub Pages" | "ospitato su Cloudflare" |
| src/cerca.js | costante `REPO` e link `data-repo` | si tolgono |

## Fuori dal sito

- **Nome del bot** (scripts/rete.mjs): il contatto è la pagina delle segnalazioni su GitHub, che darebbe errore. Diventa https://pagainchiaro.it/note-legali.html, con il test.
- **.github/ISSUE_TEMPLATE/aggiungi-azienda.yml**: si toglie.
- **README.md, LICENSE, package.json**: licenza proprietaria. Il codice già pubblicato con AGPL resta AGPL per chi lo ha preso.
- **Email da mandare** (docs/email-da-mandare.md, docs/partnership-community.md): togliere "open source" e "il codice è pubblico".
- **Vecchi indirizzi github.io**: rinvio con scripts/prepara-rinvio.mjs, già pronto.
- **Minuti di Actions, segreti, token, cron-job.org**: vedi docs/piano-traffico-e-statistiche.md e docs/decisioni-operative.md.

## Cloudflare: cosa spegnere quando si accende

Deciso da Christian il 22/12, 20:50: solo le statistiche del server, nessuno script. Fino all'attivazione il proxy è spento e Cloudflare non tocca il sito (controllato il 22/12: risponde GitHub, nessuno script).

| Funzione | Stato di partenza | Cosa fare |
|---|---|---|
| Web Analytics (script beacon.min.js) | accesa da sola sui domini gratuiti con il proxy; di solito esclude i visitatori UE | Web Analytics → Manage site → **Disable**. Nel progetto Pages, scheda Metrics: non premere mai Enable |
| Network Error Logging (il browser manda a Cloudflare gli errori di rete) | accesa nei piani gratuiti | Network → Network Error Logging → spento |
| Email Address Obfuscation (script email-decode) | accesa da sola | Security → Settings → spento |
| Bot Fight Mode (script di rilevamento, non disattivabile se la funzione è accesa) | spento | lasciarlo spento |
| Rocket Loader, Zaraz | spenti | lasciarli spenti |

I nomi dei menu si ricontrollano quel giorno.

**Difese già attive** (22/12): ogni pagina ha una regola (Content-Security-Policy) con cui il browser rifiuta tutto ciò che non sta sul sito, anche uno script aggiunto da Cloudflare. Un test controlla ogni pagina pubblicata.

**Controllo subito dopo l'accensione e il giorno dopo**: workflow "Sonda fonti", comando `node scripts/controlla-cloudflare.mjs`. Confronta la pagina servita con quella pubblicata, la apre in Chrome e segnala script inseriti, errori di rete e cookie. Finché non dice "tutto pulito" il passaggio non è finito. Parte dagli Stati Uniti, dove lo script verrebbe inserito.

**Da verificare con Cloudflare Pages:** /privacy.html e /note-legali.html potrebbero rimandare agli indirizzi senza ".html": in quel caso si aggiornano canonical, sitemap e link.

## Statistiche: cosa si vede nel piano gratuito

- **Pannello**: richieste, traffico, visitatori unici, primi cinque paesi. Contano anche bot e minacce.
- **Pagine più visitate**: non nel pannello. Con l'API di Cloudflare i percorsi risultano leggibili anche nel piano gratuito, per 30 giorni (da confermare all'attivazione).
- **Siti di provenienza**: no. Il campo è rifiutato nel piano gratuito.

**Provenienza: un indirizzo breve per canale** (sì di Christian, 22/12, 21:25). Online dal 22/12: pagainchiaro.it/da/reddit, /da/linkedin, /da/whatsapp.

- **Uno nuovo** (per esempio un giornale): una riga in `sources/arrivi.json`. La pagina si crea alla pubblicazione.
- Stesso titolo, descrizione e immagine della home, canonical verso la home, fuori dalla sitemap, rinvio immediato anche senza JavaScript. C'è un test.
- È uguale per tutti quelli che arrivano da quel canale: nessun codice personale, nessun cookie.
- **Il conteggio parte con Cloudflare**: oggi GitHub Pages non dà numeri. Si contano le richieste a quell'indirizzo, togliendo i bot che si dichiarano (aprono il link per l'anteprima). È una stima.

## Token di Cloudflare per leggere le statistiche (lo crea Christian al passaggio)

1. dash.cloudflare.com → icona del profilo → **My Profile → API Tokens → Create Token → Create Custom Token**.
2. Nome `paga-in-chiaro statistiche`. Permesso uno solo: **Zone → Analytics → Read**. Zone Resources: **Include → Specific zone → pagainchiaro.it**.
3. **Continue to summary → Create Token** e copia il codice: si vede una volta sola.
4. GitHub → repo paga-in-chiaro → **Settings → Secrets and variables → Actions → New repository secret**. Nome `CLOUDFLARE_ANALYTICS_TOKEN`, valore il codice → **Add secret**.

Il token non va mai in chat né nel codice. I nomi dei menu si ricontrollano quel giorno. Poi Claude prova la lettura, conferma se i percorsi si vedono nel piano gratuito e aggiunge una riga al report.

## Testo per la pagina privacy (si pubblica nel momento in cui si accende Cloudflare, non prima)

Oggi il sito sta su GitHub Pages e non ha statistiche: la pagina attuale è vera e resta così. All'accensione il primo punto diventa:

> **Niente account, niente tracciamento**
> Per usare Paga in chiaro non serve registrarsi. Il sito non usa cookie e non mette strumenti di statistica nelle pagine: non caricano nulla da altri servizi.
>
> **Conteggio delle visite.** Il sito è distribuito da Cloudflare, che per consegnare le pagine e proteggerle riceve, come ogni server, l'indirizzo IP, la pagina richiesta, l'ora e il tipo di browser. Noi usiamo solo i totali: quante richieste e quanti visitatori, da quali paesi e quali pagine. Alcuni link che pubblichiamo (per esempio pagainchiaro.it/da/reddit) servono a contare quante persone arrivano da un canale: sono uguali per tutti e non identificano nessuno. Cloudflare conserva questi dati per circa 31 giorni. Nella parte dedicata alla sicurezza può mostrarci anche l'indirizzo IP di una richiesta: lo guardiamo solo in caso di attacco, non lo salviamo e non lo colleghiamo ad altro.

Prima di pubblicare si confronta il testo con quello che il pannello mostra davvero.

## Controllo finale

Nel sito pubblicato non deve restare nessun "github", "AGPL" o "open source".
