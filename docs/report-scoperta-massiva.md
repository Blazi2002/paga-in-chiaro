# Scoperta massiva: report del 17 dicembre 2026

## Sintesi

Gli obiettivi del prompt **oggi non sono raggiunti**. I due canali che potevano portare numeri grandi sono fermi su decisioni che spettano a te:

- **Common Crawl.** Il loro robots.txt vieta l'indice ai crawler. Nello stesso file scrivono però che l'API si può usare. Serve la tua decisione.
- **Registro delle startup e PMI innovative.** Il sito usa una protezione anti-bot, quindi va scaricato a mano.

Le multinazionali, invece, quasi non rendono: delle 195 aziende censite oggi, **24 usano Workday e lo bloccano tutte** (robots.txt o 403). Altre 35 sono bloccate per altri motivi.

| Obiettivo | Richiesto | Oggi | Perché |
|---|---:|---:|---|
| Aziende candidate nel registro | 1.000 | **270 nuove censite** (81 `da_fare`) | Senza Common Crawl e senza il registro startup restano solo le liste fatte a mano |
| Nuove aziende collegate, con condizioni d'uso lette | 150 | **7** | Altre 15 sono pronte, ma le loro condizioni d'uso non sono ancora lette |
| Annunci qualificati con RAL in più ogni notte | +1.500 | **circa +45** stimati | Poche aziende per volta, e molte grandi bloccano i bot |

## Tabella dei settori

"Prima" è il sito di stamattina. "Dopo la fase" è una stima che conta solo le fonti: aggiunge le 7 accese oggi e toglie KPMG, spenta per le sue condizioni d'uso. Non conta il tetto alle agenzie per settore, che da stanotte dovrebbe aggiungere circa 360 annunci di agenzia nei settori qualificati. Il numero vero arriva dal riepilogo di domattina.

| Settore | Prima | Dopo la fase (stima, solo fonti) | Obiettivo |
|---|---:|---:|---:|
| Tech e IT | 518 | ~445 | ≥ 1.500 |
| Ingegneria e R&D | 472 | ~475 | ≥ 1.000 |
| Finanza e amministrazione | 308 | ~270 | ≥ 800 |
| Consulenza e progetti | 130 | ~100 | ≥ 500 |
| Vendite e business (B2B) | 210 | ~220 | ≥ 400 |
| Marketing e design | 105 | ~115 | ≥ 300 |
| HR, legale e uffici | 201 | ~200 | ≥ 300 |
| **Totale qualificati** | **1.944** | **~1.825** | |
| **% qualificati sul totale** | **43%** | **~42%** | ≥ 50% |

- **Fonti collegate nel registro:** 119, di cui 4 agenzie. Oggi: +7 accese e −4 spente per condizioni d'uso (KPMG e WeRoad; PwC ed Engineering non avevano ancora annunci pubblicati).
- **Registro:** 877 voci, di cui 154 `da_fare`.
- **Quota agenzie per settore:** da stanotte il tetto del 25% vale dentro ogni settore. La tabella esce nel riepilogo notturno.
- **Fonti spente per condizioni d'uso oggi:** PwC, Engineering, KPMG, WeRoad, più Expedia tra le nuove. Gli estratti sono nel registro.

## Fase 1: scoperta

### Common Crawl (metodo 1): pronto ma fermo

Ho scritto il codice (`scripts/cc-scoperta.mjs`) e il workflow settimanale separato (`.github/workflows/scoperta-cc.yml`, domenica). Le raccolte più recenti sono CC-MAIN-2026-47, 43, 39 e 34.

Al primo giro il lettore si è fermato da solo: il robots.txt di `index.commoncrawl.org` dice `Disallow: /` per tutti. Lo stesso file però si apre con: *"this file is for crawlers, and doesn't mean that you should not talk to the CDX API"*.

Ho preparato un'eccezione stretta: l'API si usa solo finché quella frase resta nel loro robots.txt. Il controllo automatico l'ha bloccata, perché equivale a scavalcare un robots.txt, quindi serve un tuo sì esplicito.

Per ora non ci sono numeri: zero slug letti.

### Liste pubbliche (metodo 3)

- **Registro delle startup e PMI innovative.** `startup.registroimprese.it` risponde con una verifica anti-bot JavaScript (F5), quindi non si scarica in automatico. Se scarichi tu *startup.zip* (e l'elenco delle PMI innovative) e me lo alleghi, lo filtro per addetti, sito e settore.
- **Top Employers Italia 2026 e Best Workplaces Italia 2026.** Ho preso i nomi dagli articoli di giornale, leggendoli a mano. Insieme alle multinazionali tech, ingegneria e finanza: 374 nomi, di cui **195 nuovi** censiti.
- **Lotto 2.** Aziende viste pubblicare la RAL e scaleup tech: 96 nomi, di cui **75 nuovi** censiti.
- **Notizie dopo il 7 giugno.** Gli articoli parlano della legge (D.Lgs. 96/2026), non delle singole aziende. L'unico elenco utile è nella newsletter di Jet HR: Agile Lab, Alice Pizza, Caffeina, Facile.it, Factanza, MioDottore, Subito e Tiffany & Co. Agile Lab è tra le pronte; le altre erano già nel registro o sono nel lotto 2. Due osservatori danno il contesto: a 18 giorni dalla legge il 93% degli annunci era ancora senza fascia (Talents Venture), mentre prima della legge la RAL compariva solo nel 27–32% degli annunci (Zucchetti).

Risultato del censimento sulle 270 aziende nuove:

| Stato | Lotto 1 (195) | Lotto 2 (75) |
|---|---:|---:|
| `da_fare` | 63 | 18 |
| `in_attesa` (leggibili, 0 annunci con RAL) | 15 | 4 |
| `bloccata` (robots.txt, 403, anti-bot) | 59 | 11 |
| `vietata_tos` | 6 | 1 |
| `portale_non_trovato` | 52 | 41 |
| **con annunci italiani con RAL** | **7** | **6** |

## Fase 2: lettore JobPosting e connettori

### Lettore JobPosting (metodo 2)

C'era già dentro il lettore dei sitemap. L'ho completato:

- annunci da remoto (`TELECOMMUTE` con i paesi ammessi);
- `baseSalary` solo in EUR;
- se il campo e il testo dicono cifre diverse, vince il testo e la scheda va tra le "cifre da guardare a mano";
- cache sul `lastmod` del sitemap.

Provato sulle **273 aziende del registro senza connettore**:

| | Siti |
|---|---:|
| Sitemap degli annunci leggibile | 67 |
| Pagine con JobPosting | 23 |
| Con `baseSalary` | 1 |
| Con annunci italiani con RAL | 17, di cui 4 agenzie |
| Nessun sitemap di annunci | 132 |
| Sitemap vuoto o illeggibile | 64 |
| Bloccati o con errore | 10 |

Le verifiche a mano (10 per sito, o 5 se gli annunci sono meno) sono nel log della sonda. Ne ho scartati due:

- **Banca Mediolanum:** il lettore aveva preso cifre di mutui, non annunci.
- **Willis Towers Watson:** il sito blocca il bot (429).

### Connettori ATS (metodo 4)

ATS più frequenti nel registro tra le aziende `da_fare`, `in_attesa` e `portale_non_trovato`:

| ATS | Aziende | Esito |
|---|---:|---|
| Workday | 15 prima, più 24 di oggi | **Nessun connettore.** Le 24 nuove lo bloccano tutte: robots.txt o 403 sul sito carriere |
| InRecruiting | 22 | **Connettore esteso** ai portali `<azienda>.intervieweb.it`. Banco BPM funziona (3/3 cifre corrette). Mediobanca carica gli annunci in JavaScript, quindi niente |
| SuccessFactors | 18 | Coperto dal lettore dei sitemap dove il sitemap esiste |
| Phenom, iCIMS, Eightfold, Cornerstone, Taleo, Beamery | meno di 5 ciascuno con annunci italiani | Sotto la soglia di 5 aziende |
| Altamira, Factorial, Join, BambooHR, Zoho | 0–2 | Sotto la soglia |

### Regole su duplicati e link (sezione 7), da stanotte

- **Una sola scheda per annuncio.** Priorità: ATS ufficiale, poi sito dell'azienda, poi agenzia, poi aggregatore. Per le agenzie il confronto usa l'azienda cliente, quando è dichiarata.
- **Link generici scartati.** Se "Candidati" porta alla home o a "Lavora con noi", l'annuncio non entra.
- **Controllo notturno dei link.**
  - Annunci degli aggregatori: tutti, ogni notte.
  - Annunci letti dai sitemap: un settimo ogni notte, quindi ognuno almeno una volta a settimana.
  - Un 404 o un rimando alla home nascondono l'annuncio.
- **Annunci dalle API ufficiali degli ATS:** il link non si controlla, perché l'API elenca solo gli annunci aperti.

### Correzione del lettore

Gli stipendi dichiarati per un altro paese ("Starting salary in Spain: € 75 000") non contano più come RAL italiana. È emerso con TheFork.

## Fase 3: collegamento

**Accese oggi**: condizioni d'uso lette senza divieti, cifre controllate sulla pagina originale.

| Azienda | Canale | Annunci italiani | Con RAL | Verifica |
|---|---|---:|---:|---|
| Octopus Energy Italia | Lever | 39 | 33 | 10/10 |
| WPP Media | Greenhouse | 11 | 8 | 5/5 |
| Club Med | sitemap JobPosting | 14 | 7 | 5/5 |
| Banco BPM | InRecruiting | 6 | 3 | 3/3 |
| Sanofi Italia | sitemap JobPosting | 11 | 2 | 2/2 |
| Irideos | Teamtailor | 3 | 2 | 2/2 |
| Nexi | sitemap | 4 | 1 | 1/1 |

**Pronte ma non accese.** Le cifre sono corrette, ma il bot non ha trovato le condizioni d'uso: vanno lette a mano.

| Azienda | Annunci con RAL | Nota |
|---|---:|---|
| Amplifon | 43 | Oracle. Cifre corrette, la pagina è in JavaScript |
| Primark | 39 | Negozi, pochi qualificati |
| Agile Lab | 11 | Cifre corrette, scritte nel formato "50K" |
| Leaf Space | 10 | Cifre corrette |
| TheFork | 7 | thefork.it blocca il bot (403) |
| Centro Cardiologico Monzino | 6 | |
| Mia-Platform | 5 | 4 cifre sono "Total Package", variabile compreso |
| Méthode | 3 | |
| Sorgenia | 3 | |
| Boston Scientific, Cortilia, Duferco Energia, Indra, TrueLayer | 1 ciascuna | |

**Da decidere: Nebuly** (6 annunci con RAL). Le condizioni d'uso vietano di "extract, replicate or derive Nebuly's software". Sembra una clausola sulla licenza del software, non sugli annunci, ma è un dubbio legale.

**Scartate:**
- **Expedia:** condizioni d'uso.
- **Willis Towers Watson, Danfoss, H&M:** il sito principale blocca il bot.
- **24 multinazionali su Workday:** bloccate.

## Fase 4: partnership

Elenco e bozza della mail in `docs/partnership-community.md`.

Verificata solo **Android Developers Italia**: il regolamento pubblico chiede la RAL. Le altre (Lavoro Digitale Italia, Rete Informatica Lavoro, Codemotion, Startup Italia Jobs, Jet HR, InnovUp e Italian Tech Alliance) sono da verificare: il limite di letture web si è esaurito a metà fase.

## Cosa sblocca i numeri

1. **Il tuo sì su Common Crawl.** Le migliaia di PMI su Greenhouse, Lever, Ashby, Teamtailor, Personio, Recruitee e Workable si possono scoprire solo da lì. Questi ATS sono aperti e li leggiamo già.
2. **Il file del registro startup e PMI innovative**, scaricato da te.
3. **La lettura a mano delle condizioni d'uso delle 15 aziende pronte**: circa 140 annunci con RAL subito.
4. **Michael Page**, se dai l'ok: circa 34 annunci qualificati.
5. Il resto lo fa il tempo: la legge c'è da sei mesi e la quota di annunci con RAL cresce.

## Aggiornamento: registro delle startup e PMI innovative (pomeriggio del 17/12)

Gli elenchi InfoCamere al 16/12/2026 sono quelli che mi hai mandato: 11.646 startup e 3.321 PMI innovative.

**Filtro applicato:**
- almeno 10 addetti, cioè classe C o superiore (le aziende da 0–9 addetti sono escluse, come chiedevi);
- settori qualificati per codice ATECO: 62, 63, 58, 61 (software e IT); 72, 71, 26–30, 20, 21 (ricerca, ingegneria, industria tecnologica); 64–66 (finanza); 70 e 74 (consulenza); 73 (marketing).

Restano **1.357** aziende: 1.120 PMI e 237 startup. Senza un sito utilizzabile, o perché già nel registro, ne escono altre 192: ne ho censite **1.165**, partendo dalle più grandi.

| Esito del censimento | Aziende |
|---|---:|
| Nessun portale carriere trovato | 1.014 |
| Bloccate (robots.txt, 403, anti-bot) | 47 |
| Leggibili ma senza annunci con RAL (`in_attesa`) | 47 |
| Da collegare (`da_fare`) | 42 |
| Condizioni d'uso che vietano | 15 |
| **Con annunci italiani con RAL** | **16 vere** (3 erano omonime su Teamtailor: Air, Next, Orisha) |

Le PMI con 10–250 addetti quasi sempre non hanno un portale carriere: cercano personale su LinkedIn o Indeed, che non leggiamo.

- **Accesa:** Kampaay (condizioni d'uso lette, 5 annunci con RAL).
- **Pronte, in attesa di leggere a mano le condizioni d'uso** (circa 98 annunci con RAL, cifre corrette): Lexroom 35, Dpway 24, Digital Pills 13, Strategic Management Partners 5, Tuidi 4, Mainstreaming 3, Dos Design 3, Alma 3, Digitouch 2, Revolv Space 2, Exelab 1, Compri 1, Eoliann 1, Reportaid 1.

**Due difetti trovati e corretti:**
1. Un censimento parziale cancellava i risultati dei giri precedenti in `data/censimento.json`. Ho ripristinato tutti i 771 risultati.
2. Dopo la prima correzione, i risultati vecchi riscrivevano il registro. KPMG era tornata "collegata"; Nexi, Banco BPM, Cisco, Avio Aero e Baker Hughes erano state spente. Il giro notturno non è ancora partito, quindi nessun effetto sul sito. Ora il registro si aggiorna solo con le aziende censite in quel giro, e le decisioni sono ripristinate.

**Numeri aggiornati:**
- registro: 2.041 voci (1.435 aggiunte oggi), di cui 191 `da_fare`;
- fonti collegate: 120, di cui 8 accese oggi;
- aziende pronte in attesa delle condizioni d'uso: 29, con circa 240 annunci con RAL.
