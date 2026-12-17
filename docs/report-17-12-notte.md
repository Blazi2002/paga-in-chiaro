# Mini-report del 17/12/2026, sera (dalle 20:52 alle 21:45)

**Cosa è stato fatto:**
- aziende dalla 61 alla 90, lette dai file;
- i due blocchi di permessi;
- aziende dalla 91 alla 111.

L'elenco di Common Crawl con RAL finisce alla 111, non alla 150: le aziende confermate con cifra sono 184 in tutto. Il registro non è stato più toccato dopo le 21:45, quindi molto prima delle 00:30. Il giro notturno delle 3:07 parte da un registro pulito: `controlla-registro` dice "nessuna fonte spenta risulta accesa", e i test sono 118 su 118.

## Accese stasera: 20 aziende, 231 annunci con RAL

Nessuna è in modalità solo_fatti e nessuna è un'agenzia. I numeri vengono dal lettore notturno, provato su GitHub alle 21:30.

| Azienda | Annunci con RAL | Condizioni d'uso | Identità |
|---|---:|---|---|
| Club del Sole | 73 | solo condizioni di vendita e privacy | P.IVA 04205530407, campeggi |
| Praesidium | 59 | nessuna pagina di condizioni d'uso (letta dalla chat) | Praesidium S.p.A., P.IVA 12326710154, Milano; assume promoter |
| Target Italia | 41 | nessuna pagina di condizioni d'uso (letta dalla chat) | Milano, via della Giustizia 10/B; assume merchandiser |
| Obicà | 17 | solo privacy | P.IVA 04878770967 |
| Il Gabbiano | 11 | la pagina "termini d'uso" contiene solo privacy | coop. sociale, P.IVA 00722770989 |
| Equalis | 5 | solo privacy | coop. sociale, P.I. 10526040968 |
| Lipari Consulting | 4 | "Termini e Condizioni" porta alla privacy | P.IVA 05594830969 |
| Colnago | 3 | termini letti, nessun divieto | Cambiago (MI) |
| FAAC Technologies | 3 | solo privacy e cookie | FAAC S.p.A., P.IVA 03820731200 |
| Legora | 3 | solo accordi per i clienti | Milano, cifre dal campo ufficiale Ashby in EUR |
| Nieddittas | 2 | "Sono consentite citazioni… con l'indicazione della fonte" | P.IVA 00043460955 |
| Nearform | 2 | pagina Legal senza divieti | |
| IMC | 1 | solo privacy | sede Roma, sede operativa Latina |
| Wemolo | 1 | impressum senza divieti | annuncio a Milano |
| CBC (Europe) | 1 | solo privacy | P.IVA 07867200961, Grassobbio |
| Easyfairs Italia | 1 | condizioni per espositori, imprint senza divieti | |
| Zscaler | 1 | solo contratti per i clienti | fascia ufficiale "Base Pay Range" |
| OLIVER | 1 | nessuna condizione d'uso | part-time 50%, scritto nel titolo |
| RTB House | 1 | nessuna pagina di condizioni d'uso | |
| OneStream | 1 | solo privacy e cookie | fascia ufficiale "Gross annual base salary" |

**Attenzione al tipo di annunci.** Circa 190 dei 231 sono lavori non qualificati: Club del Sole, Praesidium, Target Italia e Obicà sono campeggi, promoter, merchandiser e ristoranti. Quelli qualificati sono circa 25. Promoter e merchandiser ora finiscono in "Negozi e supermercati", non più in Vendite B2B o Marketing. Così non gonfiano la quota dei qualificati.

## Spente stasera con l'estratto (vietata_tos, decisione manuale registrata)

| Azienda | Clausola | Pagina |
|---|---|---|
| Spring Health | "use any robot, spider, search/retrieval application… to retrieve, index, 'scrape,' 'data mine'" | springhealth.com/terms-of-service |
| Sticker Mule | "Frame, mirror, in-line link to, harvest, spider, crawl, scrape, or index" | stickermule.com/legal/terms |
| CentralReach | "use any robot, spider, site search/retrieval application, or other automated device… to access, retrieve, scrape, or index" | centralreach.com/legal/website-terms-of-use |
| Hudl | "Use any automated means, including bots, scrapers, crawlers" (vale anche per chi visita) | hudl.com/terms §3.2.8 |
| AniCura | "spambot, bot net o bot di altro tipo, scraper… o qualsiasi mezzo automatico per accedere ai Siti Mars" | mars.com/legal-italy |
| ZURU | "any robot, spider or other similar automatic technology… to access or use the Website" | zuru.com/terms-of-use |
| AutoScout24 | "accedere alla Banca di dati… tramite programmi applicativi di terzi o comunque diversi da quelli di AutoScout24" | autoscout24.it/azienda/condizioni-generali art. 5.1 |
| SentinelOne | "access or search the Websites by any means other than SentinelOne's publicly supported interfaces (for example, 'scraping')" | sentinelone.com/legal/terms-of-use §5.1 |
| Flexport | "Access, search, or otherwise use any portion of the Services through automated means"; "Scrape, harvest, extract…" | flexport.com/terms-and-conditions/terms-of-use |
| Planet | "Crawls," "scrapes," "spiders"… "or otherwise collect information" | planet.com/terms-of-use |
| OpenTable | "any deep-link, robot, spider, scraper… to access, copy, search, or monitor" | opentable.com/legal/terms-and-conditions §13 |
| Fever | "accessing, monitoring or copying any content from the Website using any 'robot,' 'spider,' 'scraper'" | feverup.com/legal/terms_en.html §8.1 |
| Flipp | "Download, copy, capture, scrape or otherwise obtain the Application Content" | corp.flipp.com/terms-of-use §2.2 |

## Casi dubbi: decidi tu

| Azienda | Annunci | Clausola | Proposta |
|---|---:|---|---|
| Yepoda | 2 | "every form of utilizing, reproducing or processing works… requires the prior consent" (yepoda.com/pages/imprint-legal-disclosure) | accendere con solo_fatti (come Enpal) |
| InterSystems | 4 | "The copying, use, export, and disposition of the contents of this website is prohibited except…" (intersystems.com/notices-terms-conditions) | spegnere |
| G-P | 4 | "for your information and personal, non-commercial use only"; "access… Content through any technology or means other than through this Site" (globalization-partners.com/terms-conditions) | spegnere |
| WSP | 3 | "You may only use or reproduce the information… for your own personal, non-commercial or educational use" (wsp.com/en-gl/legal/terms-of-use) | spegnere |
| Appian | 2 | "the Documents may be used solely for personal, informational, non-commercial purposes" (appian.com/legal/terms-of-use) | spegnere |
| ePackPro | 1 | "Any reproduction, representation, use, or adaptation… without prior written consent… is prohibited" (epackpro.com/legal-notices) | spegnere |
| Netskope | 1 | "solely for personal, non-commercial and informational use" (netskope.com/terms-of-use) | spegnere |
| Hourglass | 1 | "a limited license to access and use the Site for your own personal and non-commercial use" (hourglasscosmetics.com/pages/terms-of-service) | spegnere |
| Lovable | 1 | "è severamente vietato ogni altro utilizzo… per fini diretti al pubblico e/o commerciali" (lovable.it/pages/termini-e-condizioni-duso) | spegnere |
| winid (Actual Talent) | 2 | società di selezione ("Confidential … - Italy") | lasciare spenta: sarebbe una nuova agenzia |
| IRFID | 8 | il sito rimanda a un portale e-learning; gli annunci sono per cliniche diverse | lasciare spenta |

**Restano spente perché non verificabili** (le pagine legali non si leggono, nemmeno dalla chat): TransPerfect, Reedsy, Catawiki, WeTravel, Aspria, Landor, Ebury.

**Scartate** (annunci esteri, freelance o cifre non RAL):
- Sondermind, IMT, Horace Mann, Epsor, Gruppo Peppe, Districom, Pépite Emploi, Hansavest, DMF, Hydrite, Curaleaf, Veterinary Practice Partners: annunci all'estero.
- Luminovo: annuncio in Germania.
- Let'uelezioni, Foxelli: freelance.
- Chainalysis: la cifra era un numero in un link.
- Harvey, PubMatic: solo OTE.
- Global Fishing Watch: la cifra era in dollari.

## Correzioni al lettore, con i test

| Difetto | Effetto sul pubblicato |
|---|---|
| Stati USA con la sigla di una provincia ("Fort Morgan, CO", "Bethel, ME") | 0 nel pubblicato. Fermati 3 casi nella scoperta |
| Luoghi tutti esteri con vie o sigle "italiane" ("Paris, 66 Rue de Rome", "Albany, OR") | 0 nel pubblicato |
| Altri omonimi: Augusta, Alès, Albi, Châtillon, Saint-Denis, Salo | 0 nel pubblicato |
| Titolo che dice estero ("Spain (Remote)", "Zona Suroeste España") con l'ATS che dice Italia | **3 annunci tolti** (OVS Siviglia, 2 PriceLabs) |
| OTE (fisso + variabile a obiettivo) preso come RAL, nel testo e nei campi Ashby e Greenhouse | **2 annunci corretti**: MioDottore Bari da 40–60k a 24.500; Trustfull esce |
| "USD 90-105k" letto come euro | evitato su una nuova azienda |
| Numeri dentro i link ("…/rs/503-FAP-074/…") | evitato su una nuova azienda |
| Migliaia con l'apostrofo ("RAL EUR 35'000-45'000" letto come 35 €/ora) | CBC Europe ora corretta |
| Luogo Teamtailor con i tag XML ("…Italy \| <tt:location>") | **253 annunci pubblicati ripuliti** |
| Promoter e merchandiser contati come Vendite B2B o Marketing | ora in Negozi |

**Giro Common Crawl della domenica.** Workable, Personio e Recruitee si riprovano azienda per azienda, con 30 secondi tra l'una e l'altra. Al primo 429 o 403 il giro si ferma su tutto l'ATS fino alla domenica dopo.

## Domattina

1. Riepilogo del giro delle 3:07: controllo che non ci sia ⚠️, poi la tabella vera dei settori e la quota di agenzie per settore.
2. Le tue decisioni sui casi dubbi qui sopra.
3. L'elenco di Common Crawl è finito. Le prossime aziende arrivano dal giro di domenica 20/12 e da nuove liste.
