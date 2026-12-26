# Sezione Aziende, seconda versione

Richiesta di Christian del 24/12/2026, 14:56, e istruzioni complete delle 16:12. Online al posto della prima versione, agli stessi indirizzi.

**Annullare tutto**: `npm run sezione -- aziende-nuove spegni` (torna la sezione di prima), `accendi` per rimetterla.

## Quali aziende

- **Livello A**: bilancio verificato. Pagina fissa, su Google, in classifiche e confronto.
- **Livello B**: senza bilancio. Con almeno 3 annunci ha una pagina fissa; se no una scheda generata da blocchi (`/aziende/scheda/?a=nome`), fuori da Google.
- Chi non ha annunci entra solo con una prova ufficiale della dimensione (`prova` in sources/aziende/anagrafica.json).
- Gruppo escluso fuori da tutto. Niente ditte individuali, persone, loghi, voti.

## File

| File | Cosa contiene |
|---|---|
| sources/aziende/anagrafica.json | nome, settore, sede, marchi per la ricerca, gruppo, prova della dimensione |
| sources/aziende/documenti.json | indirizzi dei bilanci da leggere (PDF e file ESEF) |
| sources/aziende/bilanci/NOME.json | prima lettura, a occhio: cifra, pagina, voce, valori rivisti, cifre rilette |
| data/bilanci.json | cifre pubblicate, scritte solo da scripts/bilanci/verifica.py |
| sources/aziende/contestate.json | cifre contestate: nascoste finché non sono ricontrollate |

## Le cifre

1. **Lettura 1**, a occhio sulla pagina: sources/aziende/bilanci/.
2. **Lettura 2**, da zero: valore marcato nel file ESEF; se non c'è, riga e colonna del PDF alla pagina indicata.
3. **Prova incrociata**: la colonna dell'anno prima nel bilancio dopo. Se è cambiata vale la più recente, con "dato rivisto dall'azienda".
4. **Cancello** (`motivoCifra` in src/bilanci.js): senza valore, voce, società o gruppo, link, data e due letture la cifra non esce. Migliaia o milioni, utile oltre i ricavi, costo a persona fuori da 20.000-200.000 €, variazioni oltre il 40% non rilette: fuori.
5. Ogni variazione è calcolata con due formule; i test rifanno tutti i conti con numeri interi.
6. Società e gruppo non si mescolano: classifiche e mappa usano solo i gruppi.

**Utile** = utile dell'anno compresa la parte dei soci di minoranza, come i ricavi e il patrimonio. I giornali spesso scrivono solo la parte del gruppo (Enel 2025: 5.581 e 4.225 milioni).

**Banche**: al posto dei ricavi i proventi operativi netti, scritto nella pagina.

## Aggiungere un'azienda o un anno

1. Indirizzi in sources/aziende/documenti.json.
2. Dalla macchina di GitHub: `node scripts/bilanci/raccogli.mjs azienda` (con `FUOCO=1` anche le pagine sul personale). Stampa le letture: non vanno nel repository.
3. Lettura a occhio in sources/aziende/bilanci/, anagrafica in sources/aziende/anagrafica.json.
4. `python3 scripts/bilanci/verifica.py letture.json`: scrive data/bilanci.json e dice che cosa resta fuori.
5. `npm test`, poi pubblicare.

Con i comandi, in ordine (su un ramo, sul runner; `raccogli` salva i documenti nella cache):

1. `node scripts/bilanci/trova-documenti.mjs nome=https://sito-ufficiale/investitori ...` trova i bilanci (al massimo 16 pagine per sito).
2. Gli indirizzi scelti vanno in `sources/aziende/documenti.json`; `sh scripts/bilanci/leggi.sh nome,nome` li legge.
3. `python3 scripts/bilanci/proposta.py letture.json nome` stampa le righe da guardare; la lettura a occhio va in `sources/aziende/bilanci/<nome>.json` con la pagina.
4. `python3 scripts/bilanci/verifica.py letture.json` rilegge tutto da zero e scrive `data/bilanci.json`: resta fuori quello che non torna.

Il nome della cartella è quello già usato dagli annunci (`banco-bpm`, non `bancobpm`). Campi in più: `senzaEsef` (il file marcato è sbagliato, con il motivo), `cambi` (società entrate o uscite, con documento e pagina; `stacco` se gli anni prima non si confrontano), `capitalizzato` (costo del lavoro lordo: niente striscia dei 100 euro).

### Schede brevi (due anni), come si fanno in quantità

1. **Elenco dei documenti**: `trova-trasparenza.mjs elenco-siti.json` (MODO=investitori per le quotate, MODO=grandi per private, cooperative e rapporti di sostenibilità, con la mappa del sito). Elenchi in sources/aziende/siti-*.json.
2. **Lettura in massa**: `massa.mjs documenti.json`. LETTORE=civile (schema del codice civile), LETTORE=banca (schema della Banca d'Italia, uguale per tutte le banche), LETTORE=scan (bilanci fotografati, due riconoscimenti), ANCHE=scheda (righe da leggere a occhio per i gruppi).
3. **Prove**: `breve.py` e `banche.py` accettano solo quello che torna. Una cifra letta da due programmi con la stessa regola non basta: `prove.py` cerca una somma che torna o la stessa cifra in un'altra pagina.
   - **Chi è**: `identita.py` legge ragione sociale e comune nelle prime pagine; se il comune non è scritto resta vuoto e si guarda a occhio.
   - **Chi conta come dipendente**: `chi-conta.py` segnala i totali con dentro volontari, collaboratori, amministratori, tirocinanti o somministrati. Il lettore li rifiuta (26/12, Socioculturale: 3.222 al posto di 3.131).
   - **Bilanci sociali impaginati a mano**: `vetrina.py` tiene solo quelli con ricavi, utile e dipendenti e stampa le righe; le cifre si scrivono a occhio in `sources/aziende/occhio/gruppo-N.json`, poi `conferma.py` e `anni.py`. L'ordine degli anni cambia da un bilancio all'altro: si guarda sempre l'intestazione (26/12, 4 su 22 erano al contrario).
   - **Elenco largo** (Common Crawl): `scelta-cc.py lista.json 4 tutti` per la prima scelta, `... tutti secondi` per i documenti lasciati fuori. Se Common Crawl risponde 403 ci si ferma fino al giorno dopo; quello che c'è si salva.
4. **Gruppi letti a occhio**: sources/aziende/occhio/gruppo-N.json, poi `conferma.py` (seconda lettura) e `prospetto.py`: ricavi e utile devono venire dal prospetto di bilancio, non dalla tabella riclassificata della relazione. Dove c'è, si confronta con l'etichetta messa dall'azienda nel formato europeo (`esef.mjs`).
5. `brevi.mjs fonte esito.json` scrive data/bilanci-brevi.json e sources/aziende/anagrafica-brevi.json. Settori delle società pubbliche: sources/aziende/settori-verificati.json vale più del codice ATECO.
6. **Ogni 50 aziende 10 rilette da zero**: `rilettura.mjs nome,nome`. Conti del giorno in data/aziende-lavoro.json, per il report della sera.
7. **Prima di pubblicare**: `npm test` e `node scripts/prova-grafici.mjs cartella` (gira anche nel giro di pubblicazione).

Società pubbliche locali: il tetto del 40% non vale più (25/12). Sotto i 100 dipendenti restano cercabili, fuori da classifiche e grafico. Le letture già fatte sono in sources/aziende/occhio/pausa-*.json.

Lettura a occhio: `guarda.py` stampa le righe utili di ogni documento, `pagine.mjs` le pagine intere, `anni.py` controlla che ogni cifra stia sotto il suo anno. I bilanci sociali delle cooperative (stesso modello per tutte) li legge `sociale.py`: l’utile deve tornare in due tabelle e i dipendenti devono essere la somma dei contratti.

## Aggiornamento

- **Annunci e stipendi**: ogni notte, con il giro.
- **Documenti**: .github/workflows/bilanci.yml, il 2 del mese e ogni lunedì da marzo a luglio. Link rotto o documento cambiato: cifre sospese.
- **Bilanci nuovi**: stessi giorni, a mano, con la verifica completa. Mai in automatico.
- **30 cifre a caso** rilette da zero ogni mese; una sbagliata = tutta l'azienda.
- **Oltre 18 mesi** "ultimo bilancio disponibile"; oltre 30 fuori da classifiche e confronti.
- **Cifra contestata**: `npm run contesta -- leonardo 2025 utile`; `... utile ok` quando è ricontrollata.

## Fonti: licenza e copertura (24/12/2026)

| Fonte | Licenza e condizioni | Esito |
|---|---|---|
| GLEIF | CC0; robots.txt libero | Usata: sede, codice fiscale. 266.576 soggetti italiani, ma senza dimensione. La data di nascita non è affidabile (Enel: 2012) e non si usa |
| filings.xbrl.org | API gratuita; robots.txt ammette API e indici, 1 richiesta ogni 2 secondi. Nessuna licenza scritta sulla raccolta | Usata il 24/12 per confrontare 36 quotate (indirizzo nuovo: /api/filings); poi il sito ha smesso di rispondere. Da riprendere |
| Siti ufficiali delle aziende | documenti pubblici; robots.txt controllato uno per uno | Usata per le prime 15: solo cifre e link, nessuna copia |
| emarketstorage.it | robots.txt vieta tutto | Fuori |
| MEF, partecipate | dati liberi citando la fonte, ma il sito ha una verifica anti-bot | Fuori |
| InfoCamere | CC BY 4.0, robots.txt vieta la lettura automatica; niente bilanci né dipendenti | Solo con API, se servirà |
| Ministero del Lavoro, rapporto biennale (oltre 50 dipendenti) | la legge dice che l'elenco si pubblica; non l'abbiamo trovato e il portale risponde 403 | Sarebbe la prova della dimensione per circa 29.000 aziende: si può chiedere |
| Parità di genere | elenco delle aziende su Accredia, da verificare | Da fare |
| Top Employer | sito leggibile, 144 aziende italiane, tutti i diritti riservati | Da fare: un fatto per azienda, con il link |
