# Common Crawl, primo lotto (prime 60 aziende dell'elenco): mini-report del 17/12/2026

**Metodo.** Il workflow `scarica-tos` ha salvato come testo, in `data/tos/<ats>-<slug>/`, la pagina dell'azienda sull'ATS, la home, la pagina carriere, le pagine legali e 10 annunci con RAL. Le decisioni le ho prese leggendo i file, senza aprire siti dalla chat.

L'elenco è `sources/cc-ordine.json`.
- **Già collegate prima di oggi:** Satispay, Prima, Deliveroo e MioDottore.
- **Senza annunci italiani validi con RAL:** Alan e The Flex. Le loro cifre sono per altri paesi o non lorde.
- **In cima all'elenco:** Enpal, Objectway, Jensen Hughes, poi le altre in ordine di annunci qualificati con RAL. Le aziende con annunci poco qualificati sono in fondo.

## Accese stasera: 12 aziende, 35 annunci con RAL, nessuna con solo_fatti

| Azienda | ATS | Annunci con RAL | Identità | Condizioni d'uso |
|---|---|---:|---|---|
| IMESA | Teamtailor | 7 | IMESA S.p.A., P.IVA 00155630429, Jesi | nessuna pagina di condizioni d'uso, solo privacy |
| Kong | Ashby | 8 | Kong Inc., konghq.com | terms of use letti: vietano accessi non autorizzati e interferenze, nessun divieto di lettura o di riproduzione |
| Axelera AI | Ashby | 4 | axelera.ai, sede di Firenze | sul sito solo condizioni di vendita |
| Méthode | Breezy | 3 | Méthode Srl, P.IVA 03893910269, San Vendemiano | nessuna pagina di condizioni d'uso |
| Gruppo Montenegro | Teamtailor | 3 | P.IVA 12654600159 | nessuna pagina di condizioni d'uso |
| Everai | Ashby | 3 | everai.ai | nessuna pagina di condizioni d'uso |
| Ashby | Ashby | 2 | Ashby Inc. | termini per i clienti, nessun divieto per chi visita il sito |
| Plancraft | Ashby | 1 | plancraft GmbH, Amburgo | termini per i clienti e note legali |
| LemFi | Ashby | 1 | lemfi.com | termini: vietano il reverse engineering, non la lettura |
| Netgear | Ashby | 1 | NETGEAR Inc. | condizioni di prodotto |
| One Express Italia | Teamtailor | 1 | P.IVA 01631450473, Bentivoglio | nessuna pagina di condizioni d'uso |
| WellD | Breezy | 1 | WellD Sagl, welld.ch, annuncio a Milano | nessuna pagina di condizioni d'uso |

**Verifica delle cifre.**
- Pagine normali: le cifre sono state controllate sulla pagina originale.
- Pagine Ashby, fatte in JavaScript: le cifre vengono dal campo retribuzione ufficiale dell'API Ashby, o dalla frase del testo ufficiale.

**Fuori dal conteggio:** Compri ed Eoliann, già collegate con lo stesso slug.

**Accese oggi pomeriggio, su tua decisione, in modalità solo_fatti:** Amplifon (43 annunci con RAL) e Nebuly (6).

## Spente con l'estratto

| Azienda | Clausola | Pagina |
|---|---|---|
| Dandy | "You agree not to engage in… copying, distributing, or disclosing any part of the Site in any medium, including without limitation by any automated or non-automated scraping; using any automated system…" | meetdandy.com/terms-of-use |

**Scartate per falso abbinamento o tipo di fonte:**
- **Curri:** gli annunci erano a "Ne", un comune ligure omonimo.
- **Plasmidsaurus:** gli annunci sono a Colonia, in Germania, scambiata per il comune di Cologne (BS).
- **Metaline:** identità incerta.
- **Birn Partners:** è una società di selezione, quindi va trattata come agenzia.

**Correzione al lettore da fare:** i nomi di comuni che coincidono con città estere ("Ne", "Cologne") vanno trattati come Nicosia. Serve un elenco di omonimi. È nel piano per domani.

## Casi dubbi: decidi tu

Nessuno vieta la lettura automatica. La mia proposta segue i tuoi precedenti:
- clausola solo sulla riproduzione (come Amplifon): accendere con solo_fatti;
- clausola che vieta anche l'uso, o l'uso commerciale (come Mainstreaming, Primark, Indra): spegnere.

| Azienda | Annunci con RAL | Clausola | Pagina | Proposta |
|---|---:|---|---|---|
| enpal | 8 | "Any reproduction of information or data, in particular the use of texts, parts of texts, images or other content, requires the prior consent of the provider" | https://www.enpal.com/imprint | **accendere con solo_fatti (come Amplifon: vieta la riproduzione, non la lettura)** |
| objectway | 10 | "It is, therefore, forbidden to copy, reproduce, edit, update, mail, transmit or duplicate such Objectway Content in any way, shape or form" | https://objectway.com/terms-of-use/ | **accendere con solo_fatti (riproduzione)** |
| eightsleep | 2 | "You may not: (a) copy, modify, adapt, or create derivative works of the Services or any software" | https://www.eightsleep.com/terms (termini del servizio) | **accendere con solo_fatti (riguarda servizi e software, non i contenuti del sito)** |
| ingeteam | 1 | "Se prohíbe la reproducción total o parcial del contenido de esta web sin autorización expresa de Ingeteam" | https://www.ingeteam.com (aviso legal) | **accendere con solo_fatti (riproduzione)** |
| camunda | 1 | "…including reproduction, redistribution, modification and publication for any purpose other than that mentioned above – is prohibited" | https://camunda.com (imprint) | **accendere con solo_fatti (riproduzione)** |
| sibill | 12 | "tutti i contenuti presenti nelle pagine del sito internet sono coperti da diritto d’autore e ne è vietata la riproduzione, modifica od utilizzazione senza il preventivo consenso di Sibill S.r.l." | https://sibill.com/note-legali/ | **spegnere (vieta anche l'utilizzo, come Mainstreaming)** |
| tsgitalia | 33 | "…solely for your own private and non‑commercial use. Any other use of the site or its content is strictly prohibited" | https://www.tsg-solutions.com/legal-notice/ | **spegnere (uso non commerciale, come Primark e Indra)** |
| unobravointernational | 9 | "L’Utente non può… utilizzare, copiare, riprodurre, distribuire, pubblicare o in qualsivoglia modo sfruttare qualsiasi caratteristica, funzionalità, strumento o contenuto della Piattaforma" | https://www.unobravo.com/terms-conditions | **spegnere (vieta l'uso, come Mainstreaming)** |
| cirrus | 6 | "these Materials may not be reproduced, modified, displayed or distributed in any form… Unauthorized use of any of these Materials is expressly prohibited" | https://www.cirrus.com/legal/terms | **spegnere (vieta l'uso non autorizzato)** |
| brumbrumspa | 4 | "È pertanto vietata la riproduzione dei contenuti del Sito a uso commerciale o comunque al fine di trarne una qualsiasi utilità" | https://www.brumbrum.it/condizioni-utilizzo | **spegnere (uso commerciale)** |
| hawkeyeinnovations | 2 | "Access to and use of this site, including viewing, downloading, reproducing… is prohibited unless specifically permitted… permission… does not include resale or commercial use" | https://www.hawkeyeinnovations.com (terms of use, punto 5) | **spegnere (uso commerciale)** |
| illumio | 1 | "You agree not to use the Site for any commercial or business purposes" | https://www.illumio.com (terms of use) | **spegnere (uso commerciale)** |
| delinea | 1 | "…(3) no modifications of any Material are made. Use for any other purpose is expressly prohibited by law" (uso consentito: solo informativo e non commerciale) | https://delinea.com/terms-of-use | **spegnere (uso non commerciale)** |
| candidhealth | 1 | "You agree not to (i) use, copy, reproduce, modify, translate…" i contenuti dei Servizi | https://candidhealth.com/terms-of-use | **spegnere (vieta l'uso)** |
| belenergiaspa-1732013934 | 2 | "Ogni utilizzo non autorizzato è vietato ed è perseguibile civilmente e penalmente"; "È vietato il framing e il mirroring delle pagine del Sito" | https://www.belenergia.com/it/legal-notice | **spegnere (vieta ogni uso non autorizzato, come Mainstreaming)** |
## Permessi da chiederti tutti insieme (25 aziende, circa 180 annunci con RAL)

Per queste il workflow non ha trovato le pagine legali: menu in JavaScript, sito non dichiarato sull'ATS, oppure sito che blocca il bot. Le cifre sono già verificate dai file. Manca solo la lettura delle condizioni d'uso, da fare aprendo i siti dalla chat.

| Azienda | ATS | Annunci con RAL | Sito | Motivo |
|---|---|---:|---|---|
| tailorfox | teamtailor | 68 | da trovare | sito dell'azienda non trovato dalla pagina dell'ATS |
| studiosantagostino-1746448557 | teamtailor | 27 | sastudiosantagostino.com | pagine legali non trovate (menu in JavaScript o non collegate) |
| Jensen Hughes | greenhouse | 12 | da trovare | sito dell'azienda non trovato dalla pagina dell'ATS |
| Kodland | recruitee | 9 | da trovare | sito dell'azienda non trovato dalla pagina dell'ATS |
| Capco | greenhouse | 7 | da trovare | sito dell'azienda non trovato dalla pagina dell'ATS |
| Deerns Groep BV | recruitee | 7 | deerns.com | il sito www.deerns.com blocca il bot (bloccata: www.deerns.com (HTTP 403)) |
| Wrike | greenhouse | 6 | da trovare | sito dell'azienda non trovato dalla pagina dell'ATS |
| Shopfully | greenhouse | 6 | da trovare | sito dell'azienda non trovato dalla pagina dell'ATS |
| lipariconsulting | teamtailor | 4 | lipariconsulting.com | pagine legali non trovate (menu in JavaScript o non collegate) |
| InterSystems | greenhouse | 4 | da trovare | sito dell'azienda non trovato dalla pagina dell'ATS |
| G-P | greenhouse | 4 | da trovare | sito dell'azienda non trovato dalla pagina dell'ATS |
| FAAC Technologies | breezy | 3 | faactechnologies.com | pagine legali non trovate (menu in JavaScript o non collegate) |
| foxelligroup | ashby | 3 | www.foxelligroup.com | pagine legali non trovate (menu in JavaScript o non collegate) |
| CentralReach | greenhouse | 3 | da trovare | sito dell'azienda non trovato dalla pagina dell'ATS |
| legora | ashby | 3 | legora.com | pagine legali non trovate (menu in JavaScript o non collegate) |
| wspitaly | teamtailor | 3 | beruf.wsp.com | pagine legali non trovate (menu in JavaScript o non collegate) |
| TransPerfect | recruitee | 2 | transperfect.com | pagine legali non trovate (menu in JavaScript o non collegate) |
| winid | teamtailor | 2 | da trovare | sito dell'azienda non trovato dalla pagina dell'ATS |
| reedsy | ashby | 2 | reedsy.com | il sito reedsy.com blocca il bot (bloccata: reedsy.com (HTTP 403)) |
| Catawiki | greenhouse | 2 | catawiki.com | il sito www.catawiki.com blocca il bot (bloccata: www.catawiki.com (HTTP 403)) |
| harvey | ashby | 1 | www.harvey.ai | pagine legali non trovate (menu in JavaScript o non collegate) |
| chainalysis-careers | ashby | 1 | da trovare | sito dell'azienda non trovato dalla pagina dell'ATS |
| wetravel | ashby | 1 | www.wetravel.com | il sito www.wetravel.com blocca il bot (bloccata: www.wetravel.com (HTTP 403)) |
| cbceuropesrl | teamtailor | 1 | cbceurope.it | pagine legali non trovate (menu in JavaScript o non collegate) |
| easyfairsitaly | teamtailor | 1 | jobs.easyfairs.com | pagine legali non trovate (menu in JavaScript o non collegate) |
## Tabella dei settori

"Dopo" è una stima che aggiunge le fonti accese oggi:
- le 22 aziende del pomeriggio;
- le 12 di stasera;
- Amplifon e Nebuly.

Toglie invece KPMG, WeRoad e TheFork. Il dato vero arriva dal riepilogo del giro notturno, che applica anche il tetto alle agenzie per settore e separa gli stage.

| Settore | Stamattina | Dopo (stima) | Obiettivo |
|---|---:|---:|---:|
| Tech e IT | 518 | 510 | ≥ 1.500 |
| Ingegneria e R&D | 472 | 497 | ≥ 1.000 |
| Finanza e amministrazione | 308 | 272 | ≥ 800 |
| Consulenza e progetti | 130 | 108 | ≥ 500 |
| Vendite e business (B2B) | 210 | 239 | ≥ 400 |
| Marketing e design | 105 | 119 | ≥ 300 |
| HR, legale e uffici | 201 | 206 | ≥ 300 |
| **Totale qualificati** | **1.944** | **~1.950** | |
| **% qualificati sul totale** | **43,3%** | **~42,6%** | ≥ 50% |

## Quota agenzie per settore

Dati pubblicati stamattina, con il tetto del 25% calcolato sul totale. Da stanotte il tetto vale dentro ogni settore: il riepilogo notturno avrà la tabella nuova.

| Settore | Annunci | Di agenzia | Quota |
|---|---:|---:|---:|
| Tech e IT | 518 | 11 | 2% |
| Ingegneria e R&D | 472 | 43 | 9% |
| Finanza e amministrazione | 308 | 56 | 18% |
| Consulenza e progetti | 130 | 3 | 2% |
| Vendite e business | 210 | 27 | 13% |
| Marketing e design | 105 | 9 | 9% |
| HR, legale e uffici | 201 | 67 | 33% ⚠️ |
| Negozi e supermercati | 781 | 213 | 27% |
| Produzione e operai | 496 | 347 | 70% ⚠️ |
| Logistica e magazzino | 287 | 125 | 44% ⚠️ |
| Tecnici ed edilizia | 248 | 75 | 30% |
| Pulizie e servizi | 98 | 46 | 47% ⚠️ |
| Sanità e assistenza | 100 | 38 | 38% ⚠️ |
| Ristorazione e turismo | 385 | 47 | 12% |
| Assistenza clienti | 39 | 7 | 18% |

Con il tetto per settore, stanotte le quote sopra il 25% scenderanno al 25%.

## Domani

1. Le 30 aziende rimanenti dell'elenco (dalla 61 alla 90) con lo stesso metodo: `scarica-tos` e poi lettura dei file.
2. Le tue decisioni sui 15 dubbi.
3. I permessi per le 25 aziende, chiesti tutti insieme.
4. La correzione dei comuni omonimi di città estere.
