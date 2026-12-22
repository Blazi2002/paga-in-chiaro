# Piano per il traffico e per le statistiche delle visite

Preparato il 21/12/2026. **Approvato da Christian il 21/12: Cloudflare Pages + Cloudflare Web Analytics, da attivare prima del lancio (non ora).**

## Quanto pesa una visita oggi

- Prima visita: circa 0,4–0,5 MB trasferiti.
  - Elenco degli annunci: 0,77 MB, compresso circa 0,19 MB.
  - Codice: circa 0,14 MB compresso.
  - Carattere da Google Fonts e pagina.
- Le visite successive pesano molto meno, grazie alla cache del browser.
- Con i 100 GB al mese di GitHub Pages entrano circa 200.000 prime visite al mese. Il limite più vicino non è la banda ma la regola d'uso: GitHub Pages non è pensato per un'attività commerciale (docs.github.com, "GitHub Pages limits").
- Fatto il 21/12: il sito pubblicato ora contiene solo pagine, codice e dati pubblici (scripts/prepara-sito.mjs). Prima pubblicava tutto il repository, comprese le copie delle pagine degli annunci salvate per le verifiche.

## Confronto

| | Cloudflare davanti a GitHub Pages | Cloudflare Pages | Netlify |
|---|---|---|---|
| Costo | 0 € (piano Free) + dominio | 0 € (piano Free) + dominio | 0 € fino a 300 crediti al mese, poi 9 $ al mese (Personal, 1.000 crediti) |
| Banda | La serve la cache di Cloudflare; GitHub resta l'origine | Illimitata in tutti i piani | 20 crediti per GB (da aprile 2026) |
| Pubblicazioni | Come oggi | 500 al mese nel piano Free; noi ne facciamo 1–3 al giorno | 15 crediti l'una: 30 pubblicazioni al mese sono già 450 crediti, oltre il piano Free |
| Uso commerciale | Le regole di GitHub Pages restano | Ammesso | Ammesso |
| Dominio proprio | Obbligatorio | Facoltativo (c'è un indirizzo *.pages.dev) | Facoltativo |
| Lavoro per noi | Regole di cache per i file JSON | Un passo nel workflow di pubblicazione | Un passo nel workflow e il controllo dei crediti |

**Proposta: Cloudflare Pages.**
- Banda illimitata gratis.
- Ammette l'uso commerciale.
- Le 500 pubblicazioni al mese bastano.
- GitHub Pages resta acceso come copia di riserva.
- Cloudflare davanti a GitHub Pages risolve la banda ma non la regola d'uso.
- Netlify, con i crediti, costerebbe da subito 9 $ al mese solo per le pubblicazioni notturne.

### Passi (Cloudflare Pages)
1. **Christian**:
   - crea un account Cloudflare (gratuito);
   - sceglie e compra il dominio. Un .it costa circa 10–15 € l'anno; con Cloudflare Registrar il DNS è già a posto, altrimenti ci sono 2 righe da cambiare dal registrar (i "nameserver" di Cloudflare).
2. **Christian**:
   - in Cloudflare crea un "API token" con il solo permesso *Cloudflare Pages: Edit*;
   - lo mette nei secret di GitHub come `CLOUDFLARE_API_TOKEN`, con `CLOUDFLARE_ACCOUNT_ID` (l'ID si legge nella pagina dell'account).
   - Il token non passa mai dalla chat né dal codice.
3. **Io**:
   - aggiungo ai workflow di pubblicazione (aggiorna.yml, rimuovi.yml) un passo `wrangler pages deploy _site` dopo quello di GitHub Pages;
   - creo il progetto alla prima pubblicazione;
   - controllo che il sito su *.pages.dev sia identico.
4. **Christian**: nel progetto Pages, "Custom domains", aggiunge il dominio. Con il DNS su Cloudflare il record si crea da solo.
5. **Io**:
   - aggiorno link, note legali, privacy e l'indirizzo nello User-Agent del bot (oggi punta a github.io; va cambiato e segnalato);
   - metto un avviso su GitHub Pages che porta al dominio nuovo.

## Statistiche delle visite (senza cookie, senza banner)

> **Deciso da Christian il 22/12/2026, 20:50:** solo le statistiche del server di Cloudflare, nessuno script. Questa sezione resta come storia. Vale docs/passaggio-repo-privato.md.

| | Cloudflare Web Analytics | GoatCounter | Plausible |
|---|---|---|---|
| Costo | Gratis, senza limite di traffico | Gratis per uso non commerciale e traffico "ragionevole"; uso commerciale a pagamento (prezzo da verificare sul sito al momento dell'attivazione) | Nessun piano gratuito: 9 $ al mese fino a 10.000 pagine viste, 19 $ fino a 100.000 |
| Cookie | No | No | No |
| Cosa raccoglie | Pagina, provenienza (referrer), paese, tipo di browser, sistema e dispositivo, tempi di caricamento. Cloudflare dichiara di non raccogliere dati personali dei visitatori | Pagina, provenienza, browser, sistema, dimensione dello schermo, paese (da confermare sulla sua informativa prima di attivarlo) | Pagina, provenienza, paese, browser, sistema, dispositivo. IP non salvato; i visitatori unici si contano con un codice che cambia ogni giorno |
| Dove stanno i dati | Cloudflare (USA, rete mondiale) | Server di GoatCounter, o il nostro se lo installiamo noi (è open source) | Solo UE |
| Come si attiva | Una riga di script; con il sito su Cloudflare anche senza script, dai log del server | Una riga di script | Una riga di script |
| Bloccato dagli adblock | Spesso | A volte | A volte |

**Proposta:**
- Se passiamo a Cloudflare Pages: **Cloudflare Web Analytics**. È gratis, non ha limiti ed è già nello stesso account.
- Se restiamo su GitHub Pages:
  - **GoatCounter**, se il progetto resta non commerciale;
  - **Plausible**, se Christian preferisce dati solo in UE e un servizio a pagamento con contratto.

### Testo per la pagina privacy (da mettere solo quando si attiva)
Il testo qui sotto sostituisce la frase "Il sito non usa cookie di profilazione né strumenti di statistica." Lo sto preparando ora, ma lo pubblico solo all'attivazione: finché le statistiche non sono attive, la pagina privacy deve dire che non ci sono.

> **Statistiche delle visite.** Contiamo le visite con [nome del servizio], senza cookie e senza identificare chi visita il sito: non serve nessun banner. Registriamo la pagina vista, il sito da cui arrivi, il paese, il tipo di browser e di dispositivo. L'indirizzo IP non viene salvato e i dati non vengono usati per pubblicità né incrociati con altri. Li usiamo solo per capire quali pagine servono e se il sito regge il traffico.
