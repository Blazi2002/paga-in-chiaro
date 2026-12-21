# Email da mandare (le mandi tu, io non ho contattato nessuno)

Mittente e indirizzo per le risposte: pagainchiaro.contatti@gmail.com (deciso il 21/12).

## 1. Adzuna: licenza o partnership

**A:** info@adzuna.com (l'indirizzo indicato nelle condizioni dell'API). In alternativa, il modulo contatti di developer.adzuna.com.
**Oggetto:** Paga in chiaro – API licence / partnership request (Italy, salary-transparent jobs)

> Hello Adzuna team,
>
> I'm Christian, founder of Paga in chiaro (https://blazi2002.github.io/paga-in-chiaro/), a job search site for Italy that only lists jobs with a stated gross salary. It's open source and free today. We plan to monetise it in the future, so we treat our use as commercial.
>
> We would like to show Adzuna listings for Italy that include an advertised salary (not predicted salaries), with full attribution as required by your API terms. That means the Adzuna logo on every listing, linked to adzuna.it, and the "Apply" button going to the Adzuna redirect URL.
>
> Before using the API again we would like to clarify two points:
> 1. Which licence do you offer after the 14-day trial for a small, early-stage site? What are the costs and the call limits?
> 2. The robots.txt on api.adzuna.com disallows automated access. Is API access with our app_id/app_key considered permitted under the API terms, or should we use a different host or endpoint?
>
> We are also open to a partnership: for example, sending traffic to Adzuna Italy in exchange for a feed of salary-transparent jobs.
>
> Thank you,
> Christian – Paga in chiaro
> pagainchiaro.contatti@gmail.com

Prima di mandarla: **rigenera la chiave API** (quella vecchia è finita in un commit pubblico il 17/12).

## 2. Jooble: abilitazione dell'Italia

**A:** il contatto per i partner API indicato su jooble.org/api/about (o il supporto Jooble).
**Oggetto:** API key – enable Italy (it.jooble.org) for Paga in chiaro

> Hello Jooble team,
>
> We have a Jooble API key for Paga in chiaro (https://blazi2002.github.io/paga-in-chiaro/), a free, open-source job search site for Italy that only lists jobs with a stated salary. Our requests to the Italian endpoint (it.jooble.org) currently return HTTP 403.
>
> Could you enable our key for Italy? We would show only listings with a salary, link every "Apply" to the Jooble URL, and credit Jooble as the source on every listing. We make at most one request per second and about 80 calls per night.
>
> Could you also confirm the attribution and usage rules for showing Jooble listings on our site?
>
> Thank you,
> Christian – Paga in chiaro
> pagainchiaro.contatti@gmail.com

## 3. Funzione Pubblica: feed dei bandi inPA

**A:** inpa@funzionepubblica.it
**Oggetto:** Richiesta di accesso ai dati dei bandi inPA (feed o esportazione)

> Gentile Dipartimento della Funzione Pubblica,
>
> sono Christian e curo Paga in chiaro (https://blazi2002.github.io/paga-in-chiaro/), un motore di ricerca di lavoro gratuito e open source che mostra solo offerte con la retribuzione indicata.
>
> Vorremmo segnalare anche i concorsi e gli avvisi pubblicati su inPA, in particolare i profili tecnici, economici e giuridici, con il salario indicato nel bando. Il link porterebbe sempre alla pagina ufficiale del bando su inPA e la fonte sarebbe citata, come prevedono le note legali del portale.
>
> Vi chiedo se esiste, o se è prevista, una modalità ufficiale per ricevere i bandi aperti: un feed (RSS o Atom), un'API, un'esportazione in formato aperto o un dataset su dati.gov.it. Ci interessano titolo, ente, sede, profilo, scadenza, salario minimo e massimo e link al bando.
>
> In assenza di un canale dedicato, vi chiedo se la consultazione automatica delle pagine pubbliche dei bandi è consentita. La faremmo con una richiesta al secondo, un bot dichiarato e il rispetto del robots.txt.
>
> Grazie per l'attenzione,
> Christian – Paga in chiaro
> pagainchiaro.contatti@gmail.com

## 4. (Facoltativa) PwC Italia: permesso o feed

Le condizioni d'uso di pwc.com, che valgono anche per il sito carriere, vietano robot ed estrazione di dati. Per questo PwC è spenta. Pubblica la RAL su circa l'85% degli annunci italiani, quindi vale la pena chiedere.

**A:** l'ufficio Talent Acquisition o Employer Branding, tramite il modulo di contatto di jobs-it.pwc.com.
**Oggetto:** Richiesta di permesso / feed annunci – Paga in chiaro

> Buongiorno,
>
> sono Christian e curo Paga in chiaro (https://blazi2002.github.io/paga-in-chiaro/), un sito gratuito che mostra solo annunci di lavoro con la retribuzione scritta. I vostri annunci italiani indicano quasi sempre la RAL e sarebbero un ottimo esempio per chi cerca lavoro.
>
> Le vostre condizioni d'uso non permettono la lettura automatica del sito, quindi vi chiedo se potete darci un feed degli annunci aperti in Italia oppure un permesso scritto. Mostreremmo solo ruolo, sede, RAL e la frase dove è indicata, con il link "Candidati" al vostro sito.
>
> Grazie,
> Christian – Paga in chiaro
> pagainchiaro.contatti@gmail.com

---

## 5. Workable: accesso alla bacheca pubblica (jobs.workable.com)

**A:** partnerships@workable.com (in alternativa, il modulo contatti su workable.com)
**Oggetto:** Richiesta di accesso alla Job Board per un motore di ricerca di annunci con retribuzione (Italia)

Buongiorno,

sono Christian, e gestisco Paga in chiaro (https://blazi2002.github.io/paga-in-chiaro/): un motore di ricerca gratuito che in Italia mostra solo gli annunci con la retribuzione scritta, come chiede il D.Lgs. 96/2026 sulla trasparenza retributiva. Il codice è pubblico: https://github.com/Blazi2002/paga-in-chiaro

Molte aziende italiane che usano Workable indicano la RAL nei loro annunci. Il pulsante "Candidati" di ogni scheda porterebbe sempre all'annuncio originale su Workable: per voi e per le aziende sarebbe traffico qualificato, non un'alternativa.

Le vostre Job Board Terms (§15.2) limitano l'uso del sito alla ricerca di lavoro. Per questo non leggiamo la bacheca. Vi chiediamo:
- un permesso scritto per leggere gli annunci in Italia dall'API della bacheca, a un ritmo che decidete voi (noi proponiamo una richiesta ogni 2 secondi, una volta al giorno, con User-Agent dichiarato), oppure
- un feed o un programma partner già previsto per gli aggregatori.

Mostreremmo solo titolo, azienda, luogo, cifra e link, senza copiare il testo degli annunci.

Grazie per l'attenzione,
Christian
Paga in chiaro
pagainchiaro.contatti@gmail.com

## Da contattare dopo il lancio (decisione del 17/12/2026)

Queste aziende pubblicano annunci con la RAL, ma le loro condizioni d'uso non permettono di usarli senza consenso. Sono **spente** nel registro con una `decisione_manuale`: si riaccendono solo con un permesso scritto, tramite `scripts/decisione.mjs`.

| Azienda | Annunci con RAL (17/12) | Clausola | Pagina |
|---|---:|---|---|
| Primark | 39 | "You must not modify, amend, distribute or copy (including making digital copies of) any materials" e "You must not use or access any part of the materials on our Site for commercial purposes" | https://www.primark.com/en/terms-of-use (il sito carriere careers.primark.com rimanda qui) |
| Mainstreaming | 3 | "You may not use, reproduce, distribute, or create derivative works of any content from this Website" senza consenso scritto | https://mainstreaming.com/term-of-use |
| Indra | 1 | "Se prohíbe expresamente su utilización con fines comerciales o para su distribución" | https://careers.indragroup.com/content/Aviso-legal_ES/?locale=es_ES |


### Aggiunte il 17/12 sera (aziende trovate con Common Crawl)

| Azienda | Annunci con RAL (17/12) | Clausola | Pagina |
|---|---:|---|---|
| TSG Italia | 33 | "…solely for your own private and non‑commercial use. Any other use of the site or its content is strictly prohibited" | https://www.tsg-solutions.com/legal-notice/ |
| Sibill | 12 | "tutti i contenuti presenti nelle pagine del sito internet sono coperti da diritto d’autore e ne è vietata la riproduzione, modifica od utilizzazione senza il preventivo consenso di Sibill S.r.l." | https://sibill.com/note-legali/ |
| Unobravo | 9 | "L’Utente non può… utilizzare, copiare, riprodurre, distribuire, pubblicare o in qualsivoglia modo sfruttare qualsiasi caratteristica, funzionalità, strumento o contenuto della Piattaforma" | https://www.unobravo.com/terms-conditions |
| Cirrus Logic | 6 | "these Materials may not be reproduced, modified, displayed or distributed in any form… Unauthorized use of any of these Materials is expressly prohibited" | https://www.cirrus.com/legal/terms |
| brumbrum | 4 | "È pertanto vietata la riproduzione dei contenuti del Sito a uso commerciale o comunque al fine di trarne una qualsiasi utilità" | https://www.brumbrum.it/condizioni-utilizzo |
| Hawk-Eye Innovations | 2 | "Access to and use of this site, including viewing, downloading, reproducing… is prohibited unless specifically permitted… permission… does not include resale or commercial use" | https://www.hawkeyeinnovations.com (terms of use, punto 5) |
| Belenergia | 2 | "Ogni utilizzo non autorizzato è vietato ed è perseguibile civilmente e penalmente"; "È vietato il framing e il mirroring delle pagine del Sito" | https://www.belenergia.com/it/legal-notice |
| Illumio | 1 | "You agree not to use the Site for any commercial or business purposes" | https://www.illumio.com (terms of use) |
| Delinea | 1 | "…(3) no modifications of any Material are made. Use for any other purpose is expressly prohibited by law" (uso consentito: solo informativo e non commerciale) | https://delinea.com/terms-of-use |
| Candid Health | 1 | "You agree not to (i) use, copy, reproduce, modify, translate…" i contenuti dei Servizi | https://candidhealth.com/terms-of-use |
| Capco | 7 | "Any reproduction, modification, or other use is expressly prohibited"; visualizzazione, download e stampa consentiti solo per "your personal, non-commercial home use" | https://www.capco.com/Terms-of-use |

### Aggiunte il 21/12 (grandi aziende)

Verificate il 21/12 sulle pagine ufficiali (copie nel repository privato, aziende/). Il numero di annunci con RAL non è noto: non li abbiamo letti.

| Azienda | Perché è spenta | Clausola | Pagina |
|---|---|---|---|
| BIP | vieta crawler e bot | "using automated systems (including… web scraping tools, crawlers, bots)" (2.2 d) | https://www.bip-group.com/terms-conditions |
| Eni | vieta riproduzione, banche dati e link diretti | "riprodurre, pubblicare, distribuire, costituire in banca dati… deep linking" | https://www.eni.com/it-IT/termini-e-condizioni.html |
| TIM (e TIM Retail) | vieta la riproduzione senza permesso | "cannot be copied, reproduced, transferred, uploaded, published or distributed in any way" | https://www.gruppotim.it/en/footer/legal-notes.html |
| Reply | robots.txt vieta l'elenco degli annunci | Disallow: /*/about/careers/*/job-search | https://www.reply.com/robots.txt |
| Lindt | vieta uso commerciale e link diretti; annunci su Workday | "Reproduction, sale or use for commercial purpose is not permitted" | https://www.lindt-spruengli.com/terms-of-use/ |
| Howden | vieta l'uso commerciale; annunci su Workday | "for commercial purposes without obtaining a licence" | https://www.howdengroup.com/it-it/terms-and-conditions |
| Ayvens | vieta riproduzione e diffusione; annunci su Workday | "Qualunque riproduzione, rappresentazione, diffusione o ri-diffusione" | https://www.ayvens.com/it-it/termini-e-condizioni/ |
| Primadonna | vieta la riproduzione, anche con un link | "vietata la riproduzione totale o parziale del Sito, anche tramite link ipertestuale" | https://www.primadonnacollection.com/terms.html |
| ISS Italia | solo uso personale, niente link diretti | "solo per uso personale e non commerciale" | https://www.it.issworld.com/disclaimer |
| Rocco Forte Hotels | il sito risponde 403 al nostro bot (un solo tentativo) | – | https://www.roccofortehotels.com |
| Banco BPM (spenta il 21/12, decisione di Christian; 8 annunci con RAL) | niente uso commerciale senza autorizzazione | "It is also forbidden to reproduce, use, copy or publish even only part of the contents for commercial purposes" | https://gruppo.bancobpm.it/en/disclaimer/ |
| Leonardo | bloccata: annunci solo su Workday, che non si legge | – | registro |
| NTT Data | bloccata: robots.txt vieta la lettura | – | registro |
| Iliad | bloccata: robots.txt vieta la lettura | – | registro |

**Bozza (da adattare per ognuna):**

> **Oggetto:** Richiesta di permesso: i vostri annunci di lavoro su Paga in chiaro
>
> Buongiorno,
>
> sono Christian e curo **Paga in chiaro** (https://blazi2002.github.io/paga-in-chiaro/), un motore di ricerca che mostra solo annunci di lavoro in Italia con la retribuzione lorda scritta.
>
> I vostri annunci pubblicano la RAL, come chiede la legge sulla trasparenza retributiva, e ci piacerebbe includerli. Mostreremmo solo dati di fatto (ruolo, sede, cifra, tipo di contratto) e il link all'annuncio sul vostro sito, dove le persone si candidano. Non copieremmo testi, loghi o immagini.
>
> Le vostre condizioni d'uso chiedono un consenso scritto, quindi vi scriviamo prima di farlo. Ci autorizzate? Se preferite, possiamo usare un vostro feed ufficiale (XML, JSON o RSS).
>
> Grazie,
> Christian, Paga in chiaro
> pagainchiaro.contatti@gmail.com

### Aggiunte il 21/12 (gruppo 3 delle grandi aziende e doppioni di aziende già spente)

| Azienda | Clausola in breve | Pagina |
|---|---|---|
| FinecoBank | vietati riproduzione e web scraping senza consenso scritto | https://it.finecobank.com/note-legali/ |
| Zurich Italia | vietato riprodurre, copiare, pubblicare; solo uso personale | https://www.zurich.it/copyright |
| Sopra Steria | solo uso privato non commerciale; link solo con consenso | https://www.soprasteria.it/footer/termini-di-utilizzo |
| GE Vernova | solo uso personale e non commerciale | https://www.gevernova.com/terms |
| BNL BNP Paribas | sito che risponde 403 al nostro lettore | https://group.bnpparibas/ |
| ALTEN | sito che risponde 403 al nostro lettore | https://www.alten.it/ |

Indra Group e Unobravo erano ancora accese sotto un secondo nome: spente il 21/12, valgono le righe del 17/12.

### Aggiunte il 22/12 (decisione di Christian)

| Azienda | Annunci con stipendio (21/12) | Clausola in breve | Pagina |
|---|---:|---|---|
| Randstad | 175 | vietati estrazione e riutilizzo di parti sostanziali del sito, anche con un link | https://www.randstad.it/termini-e-condizioni/ |
| Manpower | 172 | vietati riproduzione e link da siti di terzi senza autorizzazione scritta | https://www.manpower.it/terms-of-use |
