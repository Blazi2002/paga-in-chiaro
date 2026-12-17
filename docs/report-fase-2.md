# Fase 2 — Connettori e fonti accese (17 dicembre 2026, notte)

**In breve.** Ho acceso 41 fonti dirette nuove, tutte lecite secondo il censimento: robots.txt permette i percorsi letti, le condizioni d'uso non vietano la lettura automatica e la richiesta di prova non ha avuto blocchi. Non ho scritto connettori nuovi per ATS diversi. Ho usato i lettori esistenti (Greenhouse, Teamtailor, Oracle, SuccessFactors) e il lettore **sitemap**, che legge le pagine degli annunci dai sitemap dichiarati in robots.txt. Prima di accendere ogni fonte ho controllato 10 cifre a caso (5 se c'erano meno annunci) sulla pagina originale.

## Come ho verificato

Per ogni fonte, `scripts/verifica.mjs` (lettori ATS) e `scripts/prova-sitemap.mjs` (lettore sitemap) fanno questi passi:
1. leggono gli annunci;
2. ne scelgono 10 a caso tra quelli con cifra;
3. riaprono la pagina originale dell'annuncio;
4. controllano che **gli stessi numeri** compaiano nella pagina.

Quando la pagina è fatta in JavaScript (Oracle), il confronto avviene con il testo fornito dall'ATS. Ho guardato io stesso gli errori segnalati e un esempio corretto per fonte.

**Errori veri trovati: 2**, corretti prima di accendere, con un test ciascuno in `test/analyzer.test.js`:
- **Brembo**: "Performance Bonus €6,000" era letto come stipendio mensile. Ora bonus, premi, incentivi e provvigioni non sono più presi per stipendio.
- **Tetra Pak**: il refuso della fonte "Eur 34.000,200 - 48.855,00" faceva perdere la cifra massima. Ora la fascia si legge 34.000–48.855.

Falsi allarmi del controllo automatico, ricontrollati a mano: AGSM AIM (2 su 2 giusti, pagina Oracle in JavaScript).

## Fonti accese

### Lettori ATS esistenti (14)

| Fonte | ATS | Annunci in Italia | Con RAL | Cifre controllate |
|---|---|---|---|---|
| Old Wild West (Cigierre) | Teamtailor | 100 | 75 | 10/10 |
| Var Group | Teamtailor | 72 | 71 | 10/10 |
| Brico Center | Teamtailor | 39 | 35 | 10/10 |
| Brembo | Oracle | 35 | 1–2 | corretta 1, l'altra era il bonus (sistemato) |
| Groupama Assicurazioni | Oracle | 10 | 9 | 5/5 |
| INWIT | Oracle | 8 | 6 | 5/5 |
| Tetra Pak Italia | SuccessFactors | 7 | 7 | 4/5, l'errore era il refuso (sistemato) |
| Databricks | Greenhouse | 6 | 2 | 2/2 |
| Datadog | Greenhouse | 6 | 1 | 1/1 |
| AGSM AIM | Oracle | 4 | 2 | 2/2 (a mano) |
| MongoDB | Greenhouse | 3 | 1 | 1/1 |
| Retelit | Teamtailor | 3 | 2 | 2/2 |
| Adyen | Greenhouse | 2 | 1 | 1/1 |
| Axpo Italia | Teamtailor | 1 | 1 | 1/1 |

Per Databricks, Datadog, Adyen e MongoDB l'indirizzo Greenhouse è stato trovato provando il nome: ho controllato che fossero le aziende giuste. Gli annunci italiani hanno la fascia per la trasparenza retributiva.

### Lettore sitemap (27)

Il campione è di 40 pagine per fonte; "URL italiani" è quanti annunci del sitemap risultano in Italia.

| Fonte | Tipo di sito | URL italiani | Con RAL nel campione | Cifre controllate |
|---|---|---|---|---|
| Aldi Italia | SuccessFactors | 129 | 38 su 40 | 10/10 |
| BCG | Phenom | 66 | 37 su 39 | 10/10 |
| CNH | SuccessFactors | 78 | 34 su 40 | 10/10 |
| Technoprobe | SuccessFactors | 36 | 32 su 36 | 10/10 |
| Burger King Italia | SuccessFactors | 96 | 26 su 40 | 10/10 |
| Engie Italia | SuccessFactors | 20 | 19 su 20 | 10/10 |
| Moncler | iCIMS (sito proprio) | circa 130 | 18 su 40 | 10/10 |
| Rina | SuccessFactors | 20 | 18 su 20 | 10/10 |
| Alfasigma | SuccessFactors | 21 | 14 su 21 | 10/10 |
| Finiper (Iper) | SuccessFactors | 13 | 12 su 13 | 10/10 |
| OTB | SuccessFactors | 11 | 11 su 11 | 10/10 |
| Marsh McLennan (Marsh, Mercer, Oliver Wyman) | Phenom | 20 | 10 su 12 | 10/10 |
| Dolce & Gabbana | SuccessFactors | 10 | 9 su 10 | 5/5 |
| Cassa Centrale Banca | SuccessFactors | 10 | 8 su 10 | 5/5 |
| Siemens Healthineers Italia | Phenom | 13 | 8 su 13 | 5/5 |
| Anas | SuccessFactors | 8 | 8 su 8 | 5/5 |
| Accor Italia | sito proprio | 114 | 8 su 40 | 5/5 |
| IMA | SuccessFactors | 5 | 4 su 5 | 4/4 |
| Tod's | SuccessFactors | 7 | 4 su 7 | 4/4 |
| Diasorin | SuccessFactors | 4 | 4 | 4/4 |
| Itinera | sito proprio | 6 | 4 su 6 | 4/4 |
| Gardaland | iCIMS | 5 | 2 su 5 | 2/2 |
| Indra Group (Indra, Minsait) | SuccessFactors | 3 | 1 | 1/1 |
| Boehringer Ingelheim Italia | SuccessFactors | 3 | 1 | 1/1 |
| Ariston Group | SuccessFactors | 1 | 1 | 1/1 |
| Carrefour Italia | sito proprio | 40 nel campione | 0 | collegata perché ha almeno 10 annunci italiani |
| L'Oréal Italia | Radancy | 17 | 0 | collegata perché ha almeno 10 annunci italiani |

Note sulle fonti:
- **Carrefour** era tra le "già note come bloccate", ma il nuovo canale lavoraconnoi.carrefour.it risponde regolarmente: è il canale lecito diverso che chiedevi di ricontrollare.
- Su molti siti SuccessFactors il feed RSS è vietato dal robots.txt, mentre il sitemap e le pagine degli annunci sono permessi: per questo li leggo dal sitemap.

## Non accese, con il motivo

- **Doppioni** di fonti già attive:
  - Publiacqua: stesso sito carriere di Acea;
  - Mundys: stesso feed di Aeroporti di Roma;
  - Minsait: dentro Indra Group.
- **Willis Towers Watson**: 1 cifra su 3 non ritrovata sulla pagina. Resta `da_fare` finché non la ricontrollo a mano.
- **Fresenius**: 16 annunci italiani e 0 con RAL, ma il sitemap è globale (3.000 pagine). La metto `in_attesa`, così non pesa sul loro sito ogni notte.
- **Open Fiber**: 6 annunci, 0 con RAL → `in_attesa`.
- **Glovo**: il sitemap si legge, ma dalle pagine non esce nessun annuncio → `da_fare`.
- **Danfoss, DSV, B. Braun, Kedrion, Intercos, Kuehne+Nagel, Schneider, GE HealthCare, Aon, Atlassian, Snowflake, Just Eat Takeaway, Crowe, Marriott**: 0 annunci italiani con RAL nel campione.
- **Uber, Johnson & Johnson, Takeda**: 403 o 429 → `bloccata`.

## Effetto atteso

Circa **850 annunci diretti con RAL in più**: circa 650 dal lettore sitemap e circa 215 dai lettori ATS. Il numero vero arriva col giro notturno, che legge tutto e non solo il campione (vedi report della fase 3).
