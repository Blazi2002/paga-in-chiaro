## Avanzamento dei punti (aggiornato a mano da Claude)

1. **Cancello di qualità robusto** (21/12): margine di 2 annunci, ⚠️ per 1; annunci cambiati alla fonte fuori dalla misura; avviso dopo due notti di blocco; settori AI a temperatura 0 con cache. Campione nuovo alla cieca ogni mese: programmato (primo il 4/1).
2. **Lancio 18/1/2027**: in decisioni, checklist e conto alla rovescia.
3. **Modello** (niente account, dati personali, pagamenti; solo traffico e notorietà): scritto nelle decisioni.
4. **Crescita**:
   - a) Pubblica amministrazione: report entro il 24/12 (inPA, Gazzetta Ufficiale, poi ASL, aziende ospedaliere, università, enti di ricerca).
   - b) Aziende "da fare" e "in attesa" ordinate per annunci con RAL stimati, poi Sud, poi qualificati: da fare dopo il punto a).
   - c) Pagine per Google, in parallelo ad a) e b): le prime pronte entro il 3/1, aggiornate a ogni giro, pubblicate appena il dominio è attivo.
   - d) Mappa delle fonti: dopo a) e b).
5. **Dominio pagainchiaro.it**: per ora canonical e sitemap sull'indirizzo attuale; passaggio pronto con un solo comando (workflow "Passa al dominio"); lista dei passi per Christian entro il 5/1.
6. **Report della sera** (21/12, 20:50): riga fissa "Usciti oggi, per causa" (il giro registra le cause da stanotte: data/usciti.json); proiezione al 18/1 (ritmo netto e, da domani, ritmo organico) e annunci al giorno che servono per 4.000; dominio "in corso" nella checklist.
7. **Rimisura del 22/12 sera** sul pubblicato del primo giro con Sonnet, etichetta "lordo" e correzioni dei luoghi: programmata alle 18:37, confronto con le misure del 21/12.
8. **Dominio, aggiunte del 21/12 alle 21:00**: il workflow "Passa al dominio" controlla anche HTTPS (record in "DNS only" finché GitHub non emette il certificato, Enforce HTTPS, niente rinvii infiniti); sito di rinvio dei vecchi indirizzi pronto (scripts/prepara-rinvio.mjs) nel repository Blazi2002/blazi2002.github.io, cartella paga-in-chiaro/ (approvato il 21/12 alle 21:04), da attivare quando il repo principale diventa privato.
9. **Capgemini**: se domattina risponde ancora 403 resta bloccata, senza altri tentativi, e va nella lista "Da contattare dopo il lancio".
10. **Sospesi**: nel controllo dei 50 di domattina, quanti annunci buoni erano bloccati per errore e da quale regola; correzioni solo senza far passare casi ambigui.
11. **Grandi aziende** (richiesta del 21/12, 21:29): 27 aziende confrontate. Collegate 9 nuove dal giro del 22/12 (Enel, JYSK, Bauli, S2E, Schnell, Croce Rossa Italiana, Apleona Italy, Sintesia e KanbanBOX, Base.com); lettore migliorato per Banco BPM, Avio e Ferrari; 10 spente (più Leonardo, NTT Data e Iliad già bloccate) nella lista "Da contattare dopo il lancio"; Menarini e BayWa r.e. in attesa. Banco BPM spenta (decisione di Christian, 21/12 22:21). Esiti: sources/lotti/grandi-esiti-2026-12-21.json.
12. **Grandi aziende, gruppo 3** (richiesta del 21/12, 22:21): fuori da Workday nessuna fonte nuova collegabile (FinecoBank, Zurich, Sopra Steria e GE Vernova vietano l'uso; BNL e ALTEN rispondono 403; Credem ha le note legali dietro una verifica anti-bot; Reale, Recordati, Acea e Terna erano già collegate). Le 18 aziende su Workday aspettano la decisione di Christian.
13. **Workday** (superato dal punto 22): risposta data il 21/12 (non chiaro); seconda lettura dei robots.txt programmata per il 22/12 alle 14:41, poi decide Christian. La regola non cambia fino ad allora.
14. **Ricontrollo delle condizioni d'uso**: elenco mandato a Christian il 21/12 (foglio privato); decide lui fonte per fonte. Spente solo Indra Group e Unobravo, doppioni di aziende già spente il 17/12.
15. **Schede**: "da" per le cifre minime, minimo del contratto collettivo dichiarato, solo la fascia per l'Italia negli annunci con più paesi, etichetta per le categorie protette. Dal giro del 22/12.
16. **TheirStack** (22/12, solo prova interna): conteggi fatti (3.034 annunci aperti, 843 aziende), campione di 134 annunci in corso; report entro la sera del 22/12.
17. **Randstad e Manpower** spente dal giro del 22/12; i loro annunci sono fuori dai set di riferimento, a parità di errori ammessi.
18. **Condizioni d'uso** (superato dal punto 22): 43 fonti con soli limiti a uso commerciale o riproduzione in solo_fatti; lista delle fonti con divieto di robot, estrazione o link mandata a Christian.
19. **Difesa e aerospazio**: collegate OHB Italia e D-Orbit; MBDA, Fincantieri, ELT Group, Thales Alenia Space e Sitael bloccate; Argotec non permessa; Iveco Defence Vehicles senza portale; Rheinmetall Italia da finire entro il 24/12.
20. **Email di permesso**: bozze pronte per OVS, Aldi, Intesa Sanpaolo, Burger King, Webuild e MediaWorld (docs/email-da-mandare.md).
21. **Piattaforme in blocco**: primo passaggio fatto sulle aziende già trovate con Common Crawl; collegata Omnishopper. Resto entro il 28/12.
22. **Regola definitiva sulle fonti** (22/12, 01:03): scritta nelle decisioni. Spente le 9 fonti con divieto espresso sul sito delle offerte e Burger King. Rientrate dopo il cancello: Banco BPM, Sibill, Cirrus Logic, Capco, InterSystems, Mainstreaming, brumbrum. Zurich Italia, TIM, Indra Group e Meat Crew erano rientrate ma sono state spente alle 01:25, prima di andare online (divieti di pubblicazione o di link). Restano fuori per un divieto espresso, soprattutto sui link: Primark, Lindt, Howden, Primadonna, Argotec, Ebury, Lovable, TSG Italia e altre. Ogni fonte mostra solo fatti e link. Workday: lettura del 22/12 alle 14:41 con la regola nuova.
23. **Contratto "Stage" sbagliato** (22/12): un annuncio di lavoro che citava gli stage nel testo risultava "Stage". Corretto con una regola e quattro prove: 227 pagine su 1.827 salvate cambiano, tutte verso il contratto giusto o vuoto.
24. **Stage e internship**: oggi 85 annunci in settori qualificati con rimborso scritto (120 in tutti i settori). Sezione separata entro il 10/1.
25. **Velocità**: misura e limiti nei test entro il 5/1.
26. **Contratto, quinto indicatore** (22/12): 250 annunci etichettati alla cieca (test/dati/contratto-riferimento.json). Prima 40 sbagliati (16%); dopo le correzioni 3 su 110 mai visti (2,7%). Soglia nel cancello 5%, poi scende. La misura vera arriva con il giro del 22/12.
27. **Lavori nascosti tra gli stage** (22/12): 4 recuperati (candidature EY con RAL annua); un quinto, in Francia, si scarta. Nessun annuncio veniva scartato per il contratto "Stage"; dal giro del 22/12 gli annunci con parole da stage scartati per la cifra sono elencati in data/stats.json (scartiStage).
28. **Clausole di pubblicazione nelle fonti già accese**: aspetta Christian (Intesa Sanpaolo, Chiesi, ATM, Pirelli, OTB, Siemens Healthineers, Tetra Pak, Kampaay, Acea; più Objectway per la raccolta automatica).
