# Lavori qualificati — Fase A: lettore e classificazione (17 dicembre 2026)

**In breve.** Il lettore perdeva poco: su 300 annunci qualificati scartati per "RAL assente", **26 avevano una cifra che non riconoscevamo**. Ho corretto tutti i formati trovati, più quelli della tua lista, con un test per ciascuno. Sull'intero archivio questo recupera **circa 120 annunci qualificati**, molti dei quali sono stage con rimborso spese.

Il dato più importante è un altro. Ogni notte leggiamo circa **6.000 annunci qualificati con la RAL**, ma ne pubblichiamo circa **2.000**. La differenza non è il lettore: è il **tetto alle agenzie**. Delle circa 4.300 offerte qualificate con RAL delle agenzie, ne entrano 218. La leva che sposta davvero i settori qualificati è il tetto per settore (leva 4), che aspetta il tuo ok.

## Tabella degli obiettivi

| Settore | Oggi (giro del 17/12) | Dopo la fase A (stima, giro di stanotte) | Obiettivo |
|---|---|---|---|
| Tech e IT | 579 | ~590 | ≥ 1.500 |
| Ingegneria e R&D | 447 | ~470 | ≥ 1.000 |
| Finanza e amministrazione | 310 | ~320 | ≥ 800 |
| Consulenza e progetti | 137 | ~137 | ≥ 500 |
| Vendite e business (B2B) | 224 | ~255 | ≥ 400 |
| Marketing e design | 106 | ~118 | ≥ 300 |
| HR, legale e uffici | 168 | ~180 | ≥ 300 |
| **Quota qualificati sul totale** | **43,9%** (1.971 su 4.485) | ~45% | ≥ 50% |

Le stime sommano i recuperati del lettore e gli spostamenti della nuova classificazione (circa 25 annunci). Una parte dei recuperati viene dalle agenzie e passa dal tetto: il numero vero lo dà il giro di stanotte.

## Leva 1 — I 300 annunci scartati

Campione casuale (seme fisso) tra 1.639 annunci qualificati scartati per "RAL assente". Provengono da: siti delle agenzie (135), bacheca Workable (94), siti aziendali SuccessFactors (42) e ATS vari (29). Li ho guardati uno per uno attraverso le frasi dove compaiono numeri vicino a parole come RAL, stipendio, salary, € o "k".

| Categoria | Annunci | % |
|---|---|---|
| Nessuna cifra (scarto corretto) | 256 | 85% |
| **Cifra presente ma non riconosciuta (errore del lettore)** | **26** | 9% |
| Cifra presente ma giustamente scartata | 18 | 6% |

**I 26 errori del lettore.**
- 9 sono RAL in formati che non riconoscevamo:
  - "Ticket Restaurant RAL 28/30K": la parola "ticket" faceva scartare la cifra;
  - "RAL: da 22 000 a 50 000" e "25 000€ - 35 000€": migliaia separate da spazio;
  - "20 - 23.5K": decimale con la K;
  - "RAL 28.0000 - 32.0000 €": refuso;
  - "retribuzione commisurata… (23-26K)": parola chiave troppo lontana;
  - "RAL di € 40.000 anno": "anno" scambiato per durata;
  - "EUR €39 000,00 - €59 800,00", su due annunci.
- 17 sono **stage con rimborso spese mensile** ("rimborso spese di 800 € lordi/mese"), che il lettore escludeva come rimborso.

**Le 18 giustamente scartate.**
- solo netto ("800 € netti/mese");
- provvigioni ("anticipo provvigionale 2000€");
- dollari ("$5 per hour", "budgets from $5k/mo");
- importi che non sono stipendio: ticket da 8 €, "€50 million" di valore del contratto, "€ 0,00 - € 0,00";
- compensi orari troncati di lavori freelance globali.

**Formati aggiunti (tutti con test in `test/analyzer.test.js`).**
- migliaia con lo spazio: "22 000", "39 000,00";
- K con decimali: "23.5K";
- "30 e 35 mila euro" e "tra i 40 e i 50K";
- "45K + variabile", "package 50K", "budget RAL 40k". "Budget 40k" da solo resta escluso, perché può essere un budget di progetto;
- RAL subito dopo "ticket" o "buoni pasto";
- parola chiave fino a 75 caratteri prima, solo per cifre in K;
- "RAL di € 40.000 anno";
- refuso "28.0000";
- "salaire" (francese) tra le parole chiave;
- **stage**: il "rimborso spese" mensile vale come compenso, ma solo se l'annuncio è uno stage o tirocinio e se non si tratta di rimborsi per trasferte o chilometri. Il netto resta escluso.

Erano già riconosciuti e ora hanno un test: "35-45k", "35/45K", "35k–45k", "range 40/50K", "fino a 50k", "da 40k", "RAL: 45.000 + bonus", "2.800 € lordi mensili x 14", "salary 40,000–50,000 EUR", "€45k–55k", "compensation range", cifre dopo "Cosa offriamo"/"What we offer" e negli elenchi puntati.

**La soglia di sicurezza non scende.** Restano esclusi netto, valute estere senza cifra in euro, bonus, provvigioni, budget di progetto, ticket e rimborsi per trasferte. Ho riletto 60 annunci recuperati a caso e ho trovato un errore ("tra i 40 e i 50K" letto come 50K), corretto con un test.

**Una scelta da confermare.** Gli stage ora mostrano il rimborso mensile (per esempio 800 €/mese). Su LinkedIn è un'informazione che la gente cerca, ma non è una RAL. Se preferisci escluderli, si toglie con una riga.

**Annunci recuperati sull'archivio completo**, misurati con il lettore vecchio e quello nuovo sugli stessi testi: circa 22.700 pagine in cache più gli ATS e la bacheca Workable.

| Settore | Recuperati |
|---|---|
| Vendite e business | 40 |
| Ingegneria e R&D | 25 |
| HR, legale e uffici | 16 |
| Finanza e amministrazione | 15 |
| Marketing e design | 14 |
| Tech e IT | 12 |
| Consulenza e progetti | 0 |
| **Totale** | **122** |

## Classificazione dei settori (sezione 3)

Ho letto 100 annunci qualificati a caso. **9 erano nel settore sbagliato**, altri 4 erano dubbi:
- "Impiegato/a tecnico - progettazione meccanica" era in HR → ora Ingegneria;
- "Legal Counsel – Commercial Contracts" era in Vendite → ora HR, legale e uffici;
- "Venditore/Venditrice - Porte e Finestre" (in negozio, 2 annunci) era in Vendite → ora Negozi;
- "Recruiting Day Meccanici Auto" era in HR → ora Tecnici;
- "Functional Training Coordinator" era in Finanza → ora HR;
- "junior impiegato ufficio tecnico" era in HR → ora Ingegneria;
- "ICQA Area Manager, Inventory Control" (Amazon) era in Vendite → ora Logistica;
- "IT Sales Manager" e "Venditore B2B settore ICT" erano in Tech → ora Vendite: il ruolo è commerciale;
- le sigle "IT" e "AI" ora contano solo nel titolo. Nel testo facevano finire in Tech gli stage di OVS (per esempio "Style Specialist").

Restano come prima (13 casi in `test/settori.test.js`):
- Software Engineer in banca → Tech;
- Controller in un'azienda di produzione → Finanza;
- Key Account Manager → Vendite;
- Addetto vendita → Negozi.

Sui dati di oggi la nuova classificazione sposta circa 25 annunci.

## Già fatto per la fase B (senza accendere nulla)

- **Remoto (leva 2).** Il lettore accetta un annuncio da remoto in tre casi:
  - il luogo dice Italia, oppure fuso CET/Europa centrale;
  - il luogo è EU/EMEA/Europa e il testo mette l'Italia tra i paesi ammessi;
  - il testo non chiede di vivere altrove ("must be based in Germany" → scartato).

  La scheda mostra "Italia (remoto)" e "Da remoto". Lo stipendio deve essere in euro: senza cifra in euro l'annuncio non entra, e le valute non vengono mai convertite. Ci sono i test.
- **Copertura degli annunci italiani (leva 5).**
  - Workable, SmartRecruiters e Oracle leggevano solo i primi 60–200 annunci con dettaglio. Ora prendono prima quelli in Italia o da remoto, e i tetti sono più alti (300–400).
  - SmartRecruiters ora segue la paginazione: prima si fermava a 100.
- In corso su GitHub:
  - censimento di 180 aziende internazionali sugli ATS con API pubblica (leva 2);
  - siti carriere "vetrina" di 32 aziende bloccate su Workday (leva 3), leggendo solo sitemap e pagine del loro dominio e mai myworkdayjobs.com.

## Leva 4 e 6: preparato, non acceso

- **Tetto per settore.** Il codice è pronto e spento: si accende con `"tettoPer": "settore"` in `sources/regole.json`. Da stanotte il giro salva i conteggi aziende/agenzie per settore, così ti do il numero esatto prima di accenderlo. Stima con i dati di oggi: nei settori qualificati le agenzie potrebbero salire da 218 a circa 580 annunci, sempre al massimo il 25% di ogni settore.
- **Adzuna.** Le condizioni dell'API permettono di pubblicare gli annunci, ma a due condizioni:
  - su ogni annuncio va mostrata l'attribuzione Adzuna (almeno 116×23 pixel, con link ad Adzuna);
  - per un'organizzazione commerciale c'è solo una prova di 14 giorni, poi serve una licenza.

  Il robots.txt di api.adzuna.com vieta comunque la lettura. È un dubbio legale: decidi tu (dettagli nel report della fase C).
