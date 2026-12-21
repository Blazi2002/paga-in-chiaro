# Fase 4 — Controlli notturni

Da stanotte ogni giro produce `data/controlli.json` e un riepilogo nella pagina del giro su GitHub (Actions → "Aggiorna annunci e pubblica" → Summary). Contiene cinque sezioni.

**1. Fonti bloccate stanotte.** Se una fonte risponde 403 o 429, oppure con una verifica anti-bot (Cloudflare, Akamai, DataDome, PerimeterX, Incapsula), succede questo:
- il dominio non viene più toccato per tutto il giro;
- i suoi annunci non entrano;
- la fonte passa **da sola** a `bloccata` in `data/registro_fonti.yaml`, con data e motivo nelle note;
- la fonte compare nel riepilogo.

Le notti successive non la riprova. Per riaccenderla serve una decisione a mano.

**2. robots.txt.** Prima di ogni dominio il giro legge il robots.txt (gruppo `PagaInChiaroBot`, altrimenti `*`) e salta i percorsi vietati. Inoltre:
- se un percorso che leggevamo diventa vietato, la fonte viene segnata `robots_ok: false` e il giro dopo non la legge più;
- ogni notte salvo un'impronta del robots.txt di ogni dominio letto (`data/robots-impronte.json`). Se cambia rispetto alla notte prima, il dominio finisce nella lista **"robots.txt cambiati da ieri"**.

**3. Fonti crollate.** Segnalo le fonti con almeno 20 annunci letti la notte prima e meno della metà stanotte, con l'eventuale errore. Questo controllo si aggiunge a quello che c'era già sulle aziende in calo forte.

**4. Cifre sospette.** I controlli di prima restano:
- sopra 120K senza ruolo di vertice;
- sotto 10K annui per un lavoro né part-time né stage;
- fascia oltre 2,5 volte;
- oltre 35 €/h.

Sopra i 150K (salvo ruoli di vertice) e sopra i 50 €/h l'annuncio è scartato prima ancora di arrivare qui.

**5. Da dove vengono gli annunci.** Divido gli annunci pubblicati in tre gruppi, con la percentuale di ciascuno:
- **azienda**: siti carriere ufficiali;
- **aggregatore**: Adzuna e Jooble, quando l'azienda non è un'agenzia;
- **agenzia**: siti delle agenzie, più gli annunci di aggregatori e della bacheca Workable pubblicati da agenzie.

Lo stesso dato è in `data/stats.json` (`quote`, `quotePercento`, `tettoAgenzie`).

## Regole fisse dentro il codice

`scripts/rete.mjs` è l'unico punto da cui passano tutte le richieste:
- User-Agent fisso: `PagaInChiaroBot/1.0 (+https://blazi2002.github.io/paga-in-chiaro/; contatto: https://github.com/Blazi2002/paga-in-chiaro/issues)`. Come contatto ho messo la pagina delle segnalazioni del progetto e non la tua email personale. Se preferisci un indirizzo dedicato (per esempio una casella del progetto), cambio una riga;
- al massimo **1 richiesta al secondo per dominio** e mai due insieme sullo stesso dominio;
- su errori di rete o 5xx riprova al massimo 2 volte, con attese crescenti (2 s, poi 4 s);
- con 403, 429 o verifica anti-bot la fonte risulta **bloccata** e non viene ritentata. Non usiamo proxy, browser automatici, CAPTCHA, cookie o login.

Altre regole:
- **GDPR**: dal testo degli annunci tolgo email, numeri di telefono e nomi dopo "Referente", "Recruiter", "Contattare" e simili. Il test è in `test/ingest.test.js`.
- **Un gruppo escluso per conflitto di interessi**: escluso in ogni fonte, anche quando un'agenzia lo nomina.
- **Testi**: il link "Candidati" porta sempre all'annuncio originale. La scheda mostra cifra, ruolo, luogo, benefit e la sola frase dove abbiamo letto la cifra.

## Cosa resta fuori (non tecnico)

- Cache tra una notte e l'altra: per le pagine lette dai sitemap uso la data `lastmod` del sitemap al posto di ETag/Last-Modified. Una pagina già letta non si rilegge finché quella data non cambia. Per le interfacce degli ATS faccio poche chiamate per azienda a notte, quindi non ho aggiunto ETag. Si può fare se serve.
- Un ATS può rispondere 429 per un momento di traffico: la regola lo tratta comunque come un blocco. Se una fonte buona finisce `bloccata` per un 429 isolato, la vedi nel riepilogo e decidi tu se riaccenderla.
