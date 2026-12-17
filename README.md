# Paga in chiaro

Il motore di ricerca di lavoro che mostra **solo annunci con lo stipendio scritto**.

Ogni scheda mette la RAL in grande (“42–52K”), poi ruolo, azienda, città, modalità e benefit. Il link porta sempre all'annuncio originale sul sito dell'azienda. Niente account, niente tracciamento, codice aperto.

C'è anche **Controlla un annuncio**: incolli un testo qualsiasi e ottieni un bollino verde, giallo o rosso, più il confronto con il minimo del contratto collettivo quando l'annuncio indica contratto e livello.

## Perché

Dal 7 giugno 2026 il D.Lgs. 96/2026 (direttiva UE 2023/970) chiede a ogni datore di lavoro di indicare la retribuzione iniziale o la fascia, nell'annuncio o prima del primo colloquio. Molti annunci non lo fanno ancora. Qui premiamo chi lo fa.

## Come funziona

```
sources/aziende.json  ──>  scripts/ingest.mjs  ──>  data/jobs.json  ──>  sito statico
(aziende da seguire)       legge le API pubbliche     solo annunci in       (GitHub Pages)
                           degli ATS, estrae RAL,     Italia con RAL
                           benefit, città, CCNL
```

- **Fonti**: pagine carriere pubbliche su Greenhouse, Lever, Ashby, Workable, Recruitee e SmartRecruiters. Facoltativo: Adzuna (chiave gratuita), tenendo solo gli stipendi scritti dall'azienda, non quelli stimati.
- **Filtro**: entra solo un annuncio in Italia con una cifra lorda, dal campo stipendio dell'ATS o letta nel testo. Le cifre nette restano fuori.
- **Grandi aziende**: molte (Leonardo, Engineering, TeamSystem, Iliad...) usano Workday, che blocca le letture automatiche dai server. Le prendiamo da Adzuna, con ricerche per azienda e per città (`sources/adzuna.json`).
- **Luoghi**: ogni annuncio ha comune, provincia e regione, riconosciuti sui 7.896 comuni ISTAT (`src/geo-dati.js`, dal pacchetto MIT comuni-province-regioni). Se il campo luogo è generico, usiamo la "sede di lavoro" scritta nel testo.
- **Annunci chiusi**: quelli presi dalle pagine carriere spariscono da soli quando l'azienda li toglie, perché la lista si rifà da zero ogni notte. Quelli presi da aggregatori vengono controllati aprendo il link originale.
- **Storico**: `data/storico.json` ricorda quando abbiamo visto ogni annuncio la prima volta. Gli annunci aperti da più di 90 giorni sono segnalati e nascosti per default.
- **Aggiornamento**: una GitHub Action gira ogni notte alle 3, aggiorna `data/` e ripubblica il sito. Un'altra, ogni lunedì, prova i nomi in `sources/candidati.json` e aggiunge da sola le aziende che trova.
- **Settori**: ogni annuncio finisce in uno di 15 settori (`src/settori.js`), deciso dal titolo e, se non basta, dall'inizio del testo.
- **Match col CV**: chi visita può caricare il CV (PDF, Word o testo). Il CV si legge nel browser (pdf.js per i PDF) e non viene mai inviato: resta sul dispositivo solo il profilo ricavato, cancellabile con "Dimentica il CV". Il punteggio (`src/match.js`) unisce somiglianza del ruolo (40%), competenze chieste dall'annuncio presenti nel CV (35%, dizionario in `src/competenze.js`), settore (13%) ed esperienza (12%), e spiega sempre il perché.
- **File del sito**: il sito carica `data/elenco.json` (formato compatto, `src/formato.js`) e i dettagli lunghi da `data/dettagli/` solo quando si apre una scheda. `data/jobs.json` resta il file completo per gli script.
- **Controlli**: a fine giro `scripts/controlli.mjs` elenca le cifre da guardare a mano e le aziende che calano di colpo (`data/controlli.json` e riepilogo su GitHub).
- **Statistiche**: `data/stats.json` conta quanti annunci in Italia abbiamo letto e quanti dicevano la RAL. Non è un campione del mercato, perché seguiamo apposta aziende trasparenti: per un dato da mostrare alla stampa serve un campione più largo.

`npm run esempio` crea annunci di esempio con aziende inventate, segnalati da una banda rossa sul sito, utili per lavorare all'interfaccia senza rete.

## Comandi

Serve Node 20 o più recente. Nessuna dipendenza.

```bash
npm test                       # test del motore e dei lettori
npm start                      # sito in locale
npm run aggiorna               # legge le fonti e aggiorna data/
npm run trova -- "Nome Azienda"  # scopre quale ATS usa un'azienda
npm run scopri                 # prova tutti i nomi in sources/candidati.json
npm run esempio                # rigenera i dati di esempio
npm run build                  # versione a file unico in dist/
```

## Mettere online

1. Su GitHub: **Settings → Pages → Source: GitHub Actions**.
2. Facoltativo: in **Settings → Secrets → Actions** aggiungi `ADZUNA_APP_ID` e `ADZUNA_APP_KEY` (registrazione gratuita su developer.adzuna.com).
3. **Actions → Aggiorna annunci e pubblica → Run workflow** per il primo giro.

## Struttura

```
index.html            pagina e stili
src/analyzer.js       legge cifre, contratto e livello da un testo
src/extract.js        benefit, modalità, contratto, area
src/geo.js            comune, provincia e regione
src/normalizza.js     da annuncio grezzo a scheda del sito
src/ccnl.js           minimi contrattuali (Commercio, Metalmeccanico industria)
src/cerca.js          ricerca e filtri
src/controlla.js      sezione "Controlla un annuncio"
scripts/fonti.mjs     lettori delle API pubbliche degli ATS
scripts/ingest.mjs    aggiornamento quotidiano
sources/aziende.json  aziende seguite
```

## Come contribuire

- **Aggiungi un'azienda** che pubblica la RAL: `npm run trova -- "Nome"`, poi una riga in `sources/aziende.json`.
- **Aggiungi un contratto collettivo** in `src/ccnl.js`, con fonti e data di validità, e un test.
- **Segnala un annuncio letto male** aprendo una issue con il testo.

## Avvisi

I minimi in `src/ccnl.js` vengono da fonti secondarie pubbliche e **vanno verificati sul testo ufficiale** (Archivio CNEL) prima del lancio. La lettura automatica può sbagliare: il sito lo dice e rimanda sempre all'annuncio originale. Non è consulenza legale.

## Licenza

[AGPL-3.0-or-later](LICENSE).
