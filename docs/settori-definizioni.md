# Settori di Paga in chiaro: cosa va dove

Versione del 23/12/2026. Questo file è il riferimento unico per i settori: lo usa chi etichetta a mano il set di prova,
lo legge il modello AI come istruzione (src/settori-ai.js), e le regole e la mappa dei reparti ATS vi si devono adeguare.

Il settore descrive **il lavoro che la persona fa**, non il settore dell'azienda. Un contabile in una catena di hotel
è "Finanza e amministrazione", non "Ristorazione e turismo"; un informatico in banca è "Tech e IT".

La base è **ESCO**, la classificazione europea delle professioni (https://esco.ec.europa.eu/it/classification/occupation_main),
che usa come struttura **ISCO-08** e ha le etichette in italiano. Per ogni settore sotto ci sono i gruppi ISCO-08
che vi rientrano e qualche professione ESCO tipica. Quando un gruppo ISCO si divide tra due settori, decide la regola
"Casi di confine".

I settori sono 17, più "Altro". I primi nove della tabella sono i **settori qualificati** (sources/regole.json).

| Settore | Il lavoro è… | Gruppi ISCO-08 (ESCO) | Esempi ESCO / annunci |
|---|---|---|---|
| **Tech e IT** | progettare, scrivere, gestire o proteggere software, dati, reti e sistemi informatici | 25 (specialisti ICT), 35 (tecnici ICT), 1330 (dirigenti ICT), 2166 per il web | sviluppatore software, ingegnere del software, amministratore di sistemi, data scientist, analista di dati, specialista sicurezza informatica, consulente SAP/ERP, tecnico help desk IT, product engineer di software |
| **Ingegneria e R&D** | progettare prodotti, impianti, processi; ricerca e sviluppo; qualità, sicurezza e ambiente in senso tecnico | 214 (ingegneri non ICT), 211–213 (fisici, chimici, biologi), 2161–2165 (architetti, progettisti), 311 (tecnici di ingegneria, quando progettano), 1223 (dirigenti R&D), 3115–3119 | ingegnere meccanico/elettrico/elettronico, progettista, ingegnere di processo, ricercatore, chimico di laboratorio, specialista qualità (QA/QC), HSE, ingegnere di produzione, ingegnere dei materiali, specialista regolatorio di prodotto |
| **Finanza e amministrazione** | contabilità, bilancio, controllo di gestione, tesoreria, fisco, revisione, banca, assicurazioni, investimenti | 241 (specialisti finanziari), 331 (professioni intermedie finanziarie), 4311–4312 (impiegati contabili), 1211 (dirigenti finanziari), 3321 (agenti assicurativi quando non vendono porta a porta) | contabile, controller, analista finanziario, revisore (audit, assurance), tesoriere, credit analyst, risk manager, attuario, liquidatore sinistri, sottoscrittore (underwriter), consulente finanziario di banca, trader e sales di mercati finanziari |
| **Consulenza e progetti** | consulenza di direzione e strategia; gestione di progetti e programmi come mestiere principale; affari pubblici | 2421 (analisti di gestione e organizzazione), 1219 (dirigenti di servizi alle imprese), project manager trasversali | consulente di direzione, consulente strategico, project manager, PMO, program manager, business consultant, analista di organizzazione, consulente di affari pubblici |
| **Vendite e business** | vendere a clienti aziende o privati fuori dal negozio, sviluppare il business, gestire clienti e account | 243 (professioni di vendita e marketing quando vendono), 332–333 (rappresentanti, agenti, broker), 1221 (dirigenti vendite), 5243 (venditori porta a porta), 5244 (televendite) | key account manager, area manager commerciale, business developer, BDR/SDR, agente di commercio, tecnico commerciale, rappresentante, telesales, agente immobiliare, export manager, inside sales |
| **Marketing e design** | marketing, comunicazione, pubblicità, social, contenuti, grafica, UX/UI, prodotto (product manager non tecnico), eventi | 2431–2432 (marketing, pubbliche relazioni), 2163–2166 (designer), 264 (autori, giornalisti), 1222 (dirigenti pubblicità e PR) | marketing manager, brand manager, digital marketing specialist, social media manager, copywriter, graphic designer, UX/UI designer, product manager di prodotto, trade marketing, CRM marketing, event manager, affiliate manager |
| **HR e paghe** | scegliere, pagare, formare e gestire le persone che lavorano in azienda | 2423–2424 (HR e formazione), 1212 (dirigenti HR), 4313 (impiegati paghe), 4416 (impiegati del personale) | HR business partner, recruiter, talent acquisition, payroll specialist, addetto paghe e contributi, consulente del lavoro, compensation & benefits, formatore aziendale, relazioni industriali, amministrazione del personale, employer branding |
| **Legale e compliance** | diritto e regole: contratti, contenzioso, affari societari, conformità alle norme, privacy, antiriciclaggio | 261 (giuristi), 3411 (professioni intermedie del diritto) | legal counsel, giurista d'impresa, avvocato, praticante, paralegal, legal specialist, compliance officer, privacy specialist e DPO, contract manager, segreteria societaria, specialista antiriciclaggio |
| **Segreteria e uffici** | far funzionare l'ufficio: segreteria, reception, back office non contabile, servizi generali e facility, acquisti d'ufficio | 41 (impiegati d'ufficio generici), 334 (segretari), 4226 (receptionist d'ufficio) | segretaria, assistente di direzione, executive assistant, receptionist d'ufficio, office manager, facility manager, impiegato back office, data entry, addetto ufficio gare |
| **Assistenza clienti** | rispondere ai clienti per telefono, chat, email o sportello, assistenza post-vendita senza intervento tecnico sul posto | 422 (impiegati addetti all'informazione della clientela), 4222 (operatori di call center) | operatore di call center, customer service, customer care, addetto sportello, help desk non IT, customer operations, assistenza post-vendita in ufficio |
| **Negozi e supermercati** | vendere e servire nel punto vendita, cassa, scaffali, gestione del negozio, promoter in store | 522 (commessi e venditori nei negozi), 5230 (cassieri), 5242 (dimostratori, promoter), 1420 (dirigenti del commercio al dettaglio) | addetto vendita, commesso, cassiere, store manager, capo reparto, visual merchandiser, addetto scaffali, promoter, consulente d'arredo in negozio, ottico al banco, farmacia: commesso (non farmacista) |
| **Ristorazione e turismo** | cucinare e servire cibo e bevande, alberghi, accoglienza turistica, viaggi, eventi di intrattenimento | 512–513 (cuochi, camerieri, baristi), 4224 (receptionist d'albergo), 5113 (guide), 1411–1412 (direttori di albergo e ristorante), 9411–9412 (aiuti di cucina) | cuoco, aiuto cuoco, cameriere, barista, lavapiatti, addetto fast food, receptionist d'albergo, night auditor, governante d'albergo, animatore turistico, agente di viaggio |
| **Sanità e assistenza** | curare e assistere persone: medici, infermieri, professioni sanitarie, farmacisti, assistenza sociale ed educativa | 22 (professioni sanitarie), 32 (tecnici sanitari), 53 (assistenti alla persona), 2634–2635 (psicologi, assistenti sociali), 2342 (educatori della prima infanzia) | medico, infermiere, OSS, ASA, fisioterapista, tecnico di radiologia, farmacista, educatore professionale, psicologo, assistente sociale, igienista dentale |
| **Logistica e magazzino** | muovere, immagazzinare, trasportare e consegnare merci e persone; pianificare scorte, acquisti e trasporti | 432 (impiegati della logistica), 83 (conducenti), 9333 (facchini, magazzinieri), 1324 (dirigenti logistica) | magazziniere, carrellista, picker, autista, corriere, rider, addetto spedizioni, planner, buyer, addetto acquisti, supply chain specialist, capo stazione e regolatore della circolazione |
| **Produzione e operai** | lavorare in fabbrica alle linee e alle macchine, assemblare, confezionare, controllare a vista | 81 (conduttori di impianti), 82 (assemblatori), 93 (manovali dell'industria), 75 (artigiani dell'alimentare, del tessile) quando in fabbrica, 1321 (dirigenti di produzione) | operaio, addetto di linea, operatore macchine, montatore in fabbrica, assemblatore, confezionatore, saldatore di produzione, operaio tessile, capoturno, plant manager |
| **Tecnici ed edilizia** | installare, manutenere e riparare impianti, macchine e veicoli; costruire e gestire cantieri | 71 (edilizia), 72 (meccanici e metalmeccanici di manutenzione), 74 (elettricisti, elettronici), 311–313 (tecnici sul campo), 3123 (capi cantiere) | manutentore, elettricista, idraulico, tecnico installatore, tecnico di assistenza sul campo (field service), meccanico, carpentiere, muratore, geometra, capo cantiere, tecnico frigorista, addetto impianti di risalita |
| **Pulizie e servizi** | pulizie, vigilanza e portineria, servizi alla persona (estetica, parrucchiere), lavanderia, giardinaggio | 911 (addetti alle pulizie), 5414 (guardie giurate), 514 (parrucchieri, estetisti), 9613 (raccolta rifiuti), 6113 (giardinieri) | addetto pulizie, collaboratrice domestica, portiere di condominio, guardia giurata, steward, estetista, parrucchiere, addetto lavanderia, giardiniere |
| **Altro** | tutto ciò che non sta chiaramente in un settore sopra, o un titolo che non dice il lavoro | 23 (insegnanti), 26 (arte, spettacolo, sport) quando non marketing, 0 (forze armate), 6 (agricoltura) | insegnante, istruttore sportivo, artista, agricoltore, "candidatura spontanea", "recruiting day" senza ruolo |

## Casi di confine (in quest'ordine)

1. **Il lavoro, non l'azienda.** Si guarda cosa fa la persona. Il settore dell'azienda conta solo per scegliere tra due letture dello stesso titolo ("Engineer" in un'azienda di software → Tech e IT; in un'azienda di impianti → Ingegneria e R&D).
2. **"Engineer"**: software, dati, cloud, rete, sicurezza, DevOps, AI/ML, "product engineer" di un prodotto software → Tech e IT. Meccanico, elettrico, elettronico, hardware, processo, materiali, civile, energia → Ingegneria e R&D.
3. **"Tecnico"**: chi progetta o fa prove in laboratorio → Ingegneria e R&D; chi installa, ripara, manutiene → Tecnici ed edilizia; tecnico IT/help desk → Tech e IT; tecnico sanitario → Sanità.
4. **"Consulente"**: decide la materia. Di direzione/strategia → Consulenza e progetti; SAP, applicativo, software → Tech e IT; d'arredo, d'immagine in negozio → Negozi; commerciale, energetico, immobiliare → Vendite; finanziario o assicurativo → Finanza; del lavoro → HR e paghe.
5. **"Project manager"**: se il progetto è il mestiere (PMO, program manager, project manager generico) → Consulenza e progetti; se il titolo dice la tecnica ("Project Engineer", "Project Manager software") → quel settore tecnico.
6. **"Sales"**: vendita di prodotti finanziari a investitori istituzionali (FICC sales, sales di mercati) → Finanza; vendita nel negozio → Negozi; ogni altra vendita → Vendite e business.
7. **"Product manager"**: di un prodotto software o digitale con taglio tecnico → Tech e IT; di prodotto commerciale/marketing → Marketing e design.
8. **Customer service con intervento tecnico sul posto** (field service, tecnico di assistenza) → Tecnici ed edilizia; customer service in ufficio o al telefono → Assistenza clienti.
9. **Acquisti, pianificazione, supply chain** → Logistica e magazzino. **Controlling, reporting, audit** → Finanza. **Facility, servizi generali d'ufficio** → Segreteria e uffici.
10. **Stage e tirocini** prendono il settore del lavoro ("Internship Trade Marketing" → Marketing e design).
11. **Recruiting day, open day, candidatura spontanea, categorie protette** senza ruolo: si guarda la descrizione; se non dice il lavoro → Altro.
12. **Dubbio vero** tra due settori: si sceglie quello che una persona in cerca di quel lavoro filtrerebbe per primo; se non si riesce, Altro (e va nella lista da guardare a mano).

## Casi che si confondono, con esempi (aggiunti il 21/12 dagli errori misurati)

**Negozio, vendita o ristorazione?**
- *Negozi e supermercati*: chi vende, serve o tiene in ordine **dentro un punto vendita aperto al pubblico**. "Addetto/a alla Vendita Full Time - Modena" (Esselunga) → Negozi. "Addetti/e Vendita Milano Carugate" (MediaWorld) → Negozi. "Sales Assistant OVS (Pescara) – categorie protette" → Negozi. "Capo reparto salumi", "banco gastronomia/pescheria del supermercato" → Negozi. "Retail Merchandiser" che lavora in sede sull'assortimento → Marketing e design; il merchandiser che allestisce gli scaffali nei negozi → Negozi.
- *Vendite e business*: chi vende **fuori dal negozio**: ad aziende, enti, rivenditori, porta a porta, al telefono. "Sales Advisor Public Sector" → Vendite. "Field Account" che visita i punti vendita per un marchio → Vendite. "Operatore telesales" → Vendite.
- *Ristorazione e turismo*: chi **prepara o serve cibo e bevande**, anche dentro un supermercato o un centro commerciale: bar, pizzeria, gelateria, yogurteria, ristorante, fast food, mensa. "Banconista La Yogurteria" → Ristorazione. "Addetto/a Pizza/Banco - Rom'Antica" → Ristorazione. "Barista Bar Atlantic" (Esselunga) → Ristorazione.
- La **sorveglianza** in un negozio ("Addetto/a al Servizio Sorveglianza - Esselunga") → Pulizie e servizi, non Negozi.

**Autisti.** Chi guida per lavoro, merci o persone, è *Logistica e magazzino*: "Conducenti con patente D e CQC" (autobus ATM) → Logistica. Autisti di camion, furgoni, autobus, tram, corrieri, rider: sempre Logistica, mai Altro.

**"Engineer": software o meccanico?**
- *Tech e IT*: software, dati, cloud, reti e sistemi informatici. "Senior Infrastructure Engineer" (Var Group) → Tech. "Design Engineer" in un'azienda di software (interfacce) → Tech. Site Reliability, DevOps, Middleware, Network/System Engineer di sistemi IT → Tech.
- *Ingegneria e R&D*: prodotti fisici, macchine, elettronica, impianti, processi. "Product Engineer Automatic Assembly Machine" → Ingegneria. "Board Developer" (schede elettroniche) → Ingegneria. "Junior Engineer" di un gestore di rete elettrica (Terna) → Ingegneria.
- *Tecnici ed edilizia* è per chi installa, manutiene e ripara sul campo, non per gli ingegneri che progettano.

**Sicurezza: di che tipo?**
- Salute e sicurezza sul lavoro (HSE, EHS, RSPP, "Workplace Health & Safety Specialist", "Specialista in Salute e Sicurezza sul Lavoro") → *Ingegneria e R&D*, mai Sanità.
- Vigilanza, sorveglianza, controlli di sicurezza in aeroporto → *Pulizie e servizi*.
- Sicurezza informatica (cyber, SOC, identity security) → *Tech e IT*.

**Altri casi ricorrenti.**
- "Categorie protette (L. 68/99)", "stage", "recruiting day" nel titolo non dicono il lavoro: si guarda il resto del titolo. "Junior Engineer - Categorie Protette" → il settore di "Junior Engineer".
- "Addetti amministrativi" generici → *Segreteria e uffici*; contabilità, fatture, bilancio → *Finanza e amministrazione*.
- "Customer service specialist" → *Assistenza clienti*, anche in un'azienda di logistica.
- Programmi per laureati in un'azienda farmaceutica ("Medical Graduate") → *Ingegneria e R&D* (area scientifica).
- "Addetto Hospitality" in un ufficio (accoglienza, sale riunioni) → *Segreteria e uffici*.

**Compliance, privacy, antiriciclaggio: diritto, conti o tecnica?**
- *Legale e compliance*: conformità alle norme in generale, etica e anticorruzione, privacy, antiriciclaggio. "Compliance Specialist" (Zucchetti) → Legale. "Ethics & Compliance Specialist Life Sciences" (Deloitte) → Legale. "AML Specialist" → Legale.
- *Finanza e amministrazione*: compliance **contabile o fiscale**. "International and Compliance Tax Manager" (Carel), "Senior Accountant - Accounting Compliance & Reporting" (EY) → Finanza. Anche "Internal Audit Specialist - AML" → Finanza: è revisione.
- Compliance di qualità, prodotto, impianti → *Ingegneria e R&D*; compliance informatica (ICT, sicurezza) → *Tech e IT*.

**HR, Legale o Segreteria?**
- Chi scrive e gestisce contratti ("Contract Manager", "Contract Administrator") → *Legale e compliance*.
- La reception o l'assistente in uno studio legale o in un team HR → *Segreteria e uffici*: conta il lavoro, non il reparto.
- "HR Controller", "HR Controlling" → *Finanza e amministrazione*. Chi configura software HR → *Tech e IT*.
