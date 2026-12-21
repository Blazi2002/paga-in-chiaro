# Fase 1 — Censimento delle fonti (17 dicembre 2026, notte)

**In breve.** Ho censito 481 fonti: le 61 già collegate, le 25 già note come bloccate e le 390 aziende nuove della lista (sezione 7), in un solo giro di 18 minuti. Il giro ha rispettato le regole fisse: User-Agent dichiarato, una richiesta al secondo per dominio, robots.txt letto prima di ogni dominio, e nessun nuovo tentativo dopo un 403, un 429 o una verifica anti-bot. Il risultato onesto è che le aziende dirette leggibili in modo lecito **sono molte meno di quelle che servono per 7–8 mila annunci**: il collo di bottiglia non è tecnico ma di regole. Il motivo più frequente è Workday, che risponde 429 a qualunque lettore dichiarato. Seguono i siti che bloccano i bot dichiarati e i robots.txt che vietano proprio le pagine degli annunci.

Il registro è in `data/registro_fonti.yaml`, con una voce per fonte e tutti i campi richiesti. Il dettaglio di ogni azienda (pagine visitate, ATS riconosciuto, robots, condizioni d'uso, campione) è in `data/censimento.json`. Il giro notturno legge **solo** le fonti con `stato: collegata` e `robots_ok: true`.

## Riepilogo per stato

| Stato | Fonti | Cosa vuol dire |
|---|---|---|
| collegata | 61 | fonti già attive, ricontrollate stanotte (robots, condizioni d'uso, richiesta di prova) |
| da_fare | 114 | lecite fin qui, ma serve configurare un lettore (sitemap, ATS senza connettore) o confermare l'ATS |
| in_attesa | 35 | lecite, oggi 0 annunci con RAL: ricontrollo settimanale |
| bloccata | 102 | 403/429, verifica anti-bot o robots.txt che vieta: **non le riprovo** |
| vietata_tos | 12 | le condizioni d'uso vietano la lettura automatica o il riutilizzo |
| portale_non_trovato | 157 | il crawler non ha trovato il portale (spesso siti fatti tutti in JavaScript) |

Delle 390 aziende nuove: 112 da_fare, 34 in_attesa, 80 bloccate, 11 vietata_tos, 153 portale non trovato.

## ATS riconosciuti (tutte le fonti)

SuccessFactors 63, Workday 27 (+ 6 dietro siti propri), InRecruiting 23, Oracle Recruiting 22, Greenhouse 16, Phenom 14, Avature 12, Teamtailor 11, Lever 8, Ashby 8, Recruitee 7, Workable 5, SmartRecruiters 5, iCIMS 4, Radancy 4, altri (Cornerstone, Altamira, Taleo, Jobvite, Beamery, Eightfold, Personio) 1–2 ciascuno. Per 226 fonti non è emerso nessun ATS.

## Perché 102 fonti sono bloccate

- **Workday: 33.** L'interfaccia pubblica di Workday risponde 429 alla prima richiesta di un lettore che si dichiara (Leonardo, Accenture, Thales, Telespazio, Menarini, Prysmian, Engineering, Fastweb, Sky, PwC USA, Kearney, Renantis e altre). Per regola non insisto e non aggiro.
- **Sito carriere con 403 o verifica anti-bot: 43.** Quasi tutta la grande farmaceutica (Novartis, Roche, AstraZeneca, Bayer, AbbVie, GSK, Eli Lilly, MSD, Medtronic), Nestlé, Unilever, Coca-Cola HBC, DHL, UPS, FedEx, Lidl, Decathlon, Sephora, Allianz, Hera, Calzedonia, MSC, Gruppo San Donato, MBDA.
- **robots.txt che vieta: 18.** Tra queste NTT Data, Lidl (career5.successfactors.eu), Decathlon.

## Fonti già collegate: cosa cambia (ti avviso come chiedevi)

Tre fonti che fino a ieri erano accese **passano a spente** per le regole nuove:

| Fonte | Motivo | Annunci con RAL nell'ultimo giro |
|---|---|---|
| Prada (jobs.1913group.com) | le condizioni d'uso vietano espressamente l'estrazione sistematica con "robots, spiders, or scrapers" ([legal terms](https://www.1913group.com/en/service-pages/legal-terms.html)) | vedi registro |
| Iliad (iliad.teamtailor.com) | il robots.txt del sito carriere vieta il percorso del feed | vedi registro |
| Iren (irenfutura.gruppoiren.it) | il robots.txt vieta le pagine che leggevamo | vedi registro |

Openjobmetis e Hunters Group restano spente. Hunters vieta anche lo scraping nelle condizioni d'uso.

## Ricontrollo delle 25 già note come bloccate

- Restano bloccate 18: Workday (Leonardo, Telespazio, Accenture, Thales, Menarini, Prysmian, Engineering, Fastweb, Sky, PwC), anti-bot (MBDA, Allianz, Hera, Calzedonia, MSC, San Donato), NTT Data (robots.txt), A2A (Oracle 403).
- C'è **un canale pubblico diverso** per 4 di queste:
  - **PwC Italia** ha un sito carriere Phenom (jobs-it.pwc.com) con sitemap dichiarati;
  - **Carrefour** ha lavoraconnoi.carrefour.it con `sitemap-jobs.xml`;
  - **Sky** ha careers.sky.com/it/sitemap.xml;
  - **Moncler** ha jobs.monclergroup.com/sitemap.xml.

  Li sto provando nella Fase 2.
- Eni, Plenitude, Poste e Snam: portale non trovato dal crawler.

## Condizioni d'uso

- **vietata_tos (12).** Prada, Subito, Elastic, Cloudflare, Akkodis, Fameccanica, Honeywell, Dompé, P&G, Valentino, Mondadori Retail, CBRE. Ognuna ha link ed estratto della clausola nel registro.
- **Da decidere (dubbio legale).** Mondadori vieta l'estrazione solo "per finalità di alimentazione di sistemi di Intelligenza Artificiale". Noi non addestriamo IA, ma la lascio comunque spenta finché non mi dici tu.
- **Domanda unica per te.** 77 siti hanno la classica clausola generica "è vietata la riproduzione dei contenuti senza autorizzazione", senza nessun divieto di lettura automatica. Le tratto come `silente` e le collego, perché mostriamo solo dati di fatto (cifra, ruolo, luogo, benefit) più una frase, con il link all'originale. Se preferisci escluderle, basta una riga: l'estratto è salvato per ognuna.

## Stima degli annunci con RAL ottenibili

- **Proposte pronte** (lecite, lettore esistente): 16 fonti, con 312 annunci in Italia e 229 con RAL nel campione. Due sono doppioni di fonti già attive: Publiacqua è sul sito di Acea e Mundys sullo stesso feed di Aeroporti di Roma.
- **Sitemap da configurare**: 72 candidati, tra cui SuccessFactors con feed RSS vietato ma sitemap permesso, Phenom, Arca24 e siti propri. È il bacino più grande e lo sto provando adesso.
- **Realisticamente**, con le regole attuali le dirette arriveranno a qualche migliaio di annunci con RAL, non a 7–8 mila. Il resto è dietro Workday e dietro i blocchi anti-bot: lì serve un accordo o un feed ufficiale, non un lettore.

## Gruppo escluso per conflitto di interessi

Escluso da tutte le fonti, dagli elenchi (anche `sources/grandi-aziende.json`) e da ogni annuncio, anche quando un'agenzia lo nomina come cliente. Il filtro è nel codice e ha un test.

## inPA (studio, niente collegato)

- inPA ha una ricerca pubblica con filtro per salario (minimo e massimo). Non ho trovato un'interfaccia o un dataset aperto documentati.
- La candidatura richiede SPID, ma la consultazione dei bandi è pubblica.
- **Prossimo passo, solo se mi dai l'ok:**
  - leggere robots.txt e note legali di inpa.gov.it;
  - chiedere al Dipartimento della Funzione Pubblica se esiste un feed.

  Non ho fatto nessuna richiesta automatica a inPA.

## Limiti del censimento

- 157 fonti risultano "portale non trovato": spesso il sito carriere è fatto in JavaScript e i link non compaiono nell'HTML. Non è un "no", è un "non visto".
- L'ATS trovato provando l'indirizzo (per esempio greenhouse/databricks) va confermato. Per le 4 proposte di questo tipo ho controllato i nomi: sono le aziende giuste.
- Il campione legge al massimo 25 annunci con dettaglio per fonte: i conteggi sono una stima per difetto.
