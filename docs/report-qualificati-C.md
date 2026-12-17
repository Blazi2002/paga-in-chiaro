# Lavori qualificati — Fase C e decisioni del 17 dicembre 2026

## Fatto, come deciso

- **Tetto alle agenzie: 25% dentro ogni settore**, acceso da stanotte (`sources/regole.json`).
  - Le schede continuano a dire in nero "Annuncio tramite agenzia: X".
  - Il riepilogo notturno ha una tabella "Agenzie per settore": aziende, agenzie, quota e agenzie lette prima del tetto. Segna con ⚠️ ogni settore sopra il 30%.
- **Adzuna: resta spenta.** La bozza della mail per chiedere licenza o partnership è in `docs/email-da-mandare.md`. Va mandata dopo aver rigenerato la chiave.
- **Jooble e inPA**: anche queste bozze sono in `docs/email-da-mandare.md`. Le mandi tu.
- **Stage separati dai lavori.**
  - In cima ai filtri c'è l'interruttore "Lavoro / Stage e tirocini". Gli stage compaiono solo scegliendo "Stage e tirocini" (indirizzo `?tipo=stage`).
  - La scheda dice "Stage – rimborso 800 €/mese" e, sotto la cifra, "rimborso al mese (stage)". Non compare mai la parola RAL.
  - Le mediane dei settori nella vista "Lavoro" non contano gli stage. Nella vista "Stage" la mediana è "rimborso mediano al mese".
  - Il confronto con i minimi regionali dei tirocini resta da fare: servono le delibere ufficiali, regione per regione.
- **Giro notturno.** Il workflow è sul ramo principale (`main`) e gli orari sono in UTC: 2:07 UTC corrisponde alle 3:07 italiane d'inverno. Ho separato le code e messo 5 orari di riserva. Se salta di nuovo, la soluzione è un servizio esterno che avvia il giro (workflow_dispatch) con un token salvato nei secret.

## Condizioni d'uso: cosa ho trovato rileggendole

Hai chiesto di ricontrollare PwC ed Engineering. Avevi ragione, ed entrambe vietano la lettura automatica, quindi **sono spente**:

- **PwC.** I Termini di pwc.com valgono "per ogni altro sito web di PwC accessibile tramite www.pwc.com", quindi anche per il sito carriere. Vietano di "scaricare e archiviare sistematicamente il contenuto" e di usare "qualsiasi robot, spider… per recuperare, indicizzare, raschiare, estrarre dati". Il censimento non l'aveva visto perché il menu legale del sito è fatto in JavaScript.
- **Engineering.** "È vietata qualsiasi forma di riproduzione… estrazione o riutilizzazione sistematica… dei Contenuti del Sito senza preventiva autorizzazione scritta". Aveva comunque 0 annunci con RAL.

Ho poi riletto le condizioni d'uso delle **70 fonti accese** di cui il censimento non aveva trovato la pagina legale:

- **KPMG: spenta.** Le condizioni di kpmg.com vietano "any scraper, robot, bot, spider, data-mining tool… to access, acquire, copy, index, monitor, or harvest any portion of the Site". KPMG è una società di consulenza e oggi ha 164 annunci pubblicati con RAL: anche qui la strada è chiedere un feed.
- **WeRoad: spenta per prudenza.** Le condizioni di weroad.it vietano robot e crawler, salvo i motori di ricerca. Noi leggevamo il loro sito su Teamtailor, ma l'azienda è la stessa.
- **31 fonti**: le condizioni sono state lette e non contengono divieti di lettura automatica.
- **39 fonti**: **la pagina legale non era raggiungibile dal bot**. Spesso la home del sito principale blocca i bot, mentre il sito carriere li lascia passare. Per queste le condizioni d'uso **non sono verificate**. Nel registro sono segnate "da controllare a mano": Ferrari, IKEA, McDonald's, Ducati, Moncler, Barilla, Intesa Sanpaolo, Randstad, Manpower, Brembo, Pirelli e le altre elencate nel registro.

Ho anche migliorato il riconoscimento automatico: ora coglie la formula "estrazione o riutilizzazione sistematica" (il diritto sulle banche dati), che prima sfuggiva.

## Agenzie specializzate (solo censimento, nessuna accesa)

| Agenzia | Esito |
|---|---|
| **Michael Page** | **Pronta, ma non accesa.** 84 annunci italiani; nel campione 39 su 39 con RAL e 34 nei settori qualificati; 10/10 cifre verificate; non dichiara il cliente. Prima di accenderla vanno rilette a mano le condizioni d'uso, che hanno una clausola sulla memorizzazione su server |
| Page Executive | Sitemap globale, 5 annunci con RAL su 28 nel campione |
| Robert Half | Sitemap leggibile, 24 annunci italiani, 0 con RAL |
| Key2People | 8 annunci, 0 con RAL |
| Hays, Kelly Services, Gi Group Professionals | **robots.txt vieta** |
| Robert Walters | 403 / verifica anti-bot |
| Mercuri Urval | condizioni d'uso: vietato |
| Adecco, Page Personnel, Walters People, Spring Professional, Wyser | sitemap non leggibile dal bot |
| Experis, Antal, Badenoch + Clark, Talent Garden | nessun annuncio nel sitemap |
| Randstad Professionals | già compresa nella fonte Randstad (stesso sito) |
| Hudson | 0 annunci in Italia |

Nessuna dichiara il cliente nel campione. Michael Page è l'unica che vale la pena accendere: lo faccio solo con il tuo ok e dopo aver riletto le sue condizioni d'uso.

## Effetto atteso stanotte

- Spegnere PwC, KPMG ed Engineering toglie circa 360 annunci diretti qualificati: circa 200 di PwC (accesa stamattina e mai pubblicata) e i 164 di KPMG già sul sito.
- Il tetto per settore aggiunge circa 360 annunci di agenzie nei settori qualificati.
- Il saldo resta positivo per i qualificati, ma la quota del 50% diventa più difficile. È il prezzo delle regole, e lo vedremo nel riepilogo di stanotte.
