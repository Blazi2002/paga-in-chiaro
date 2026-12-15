# Paga in chiaro

Incolla un annuncio di lavoro: ti diciamo se dice quanto paga e se la cifra rispetta il minimo del contratto collettivo.

Funziona tutto nel browser. Niente account, niente server, niente dati inviati.

## Perché

Dal 7 giugno 2026 il D.Lgs. 96/2026 (recepimento della direttiva UE 2023/970 sulla trasparenza retributiva) chiede a ogni datore di lavoro di indicare la retribuzione iniziale o la fascia prevista, nell'annuncio o comunque prima del primo colloquio. Molti annunci però non lo fanno ancora, o usano formule come “commisurata all'esperienza”.

Paga in chiaro legge l'annuncio e dà un bollino:

| Bollino | Quando |
|---|---|
| Verde | C'è la cifra o una fascia ragionevole |
| Giallo | Fascia molto larga, solo un tetto massimo, cifra netta, oppure solo contratto e livello senza cifra |
| Rosso | Nessuna cifra, oppure cifra sotto il minimo del contratto indicato |

Se l'annuncio indica contratto collettivo e livello, confronta la cifra con il minimo tabellare (anche per part-time con le ore indicate). Se la cifra manca, prepara un messaggio cortese per chiederla.

## Cosa sa fare oggi

- Riconosce RAL, fasce, cifre mensili e orarie, formati come `30/35k`, `22 K`, `1.646,17 € per 13`, `fino a 55.000€`.
- Distingue lordo e netto, annuale, mensile e orario.
- Tabelle dei minimi: **Commercio/Terziario Confcommercio** (dal 1 novembre 2026) e **Metalmeccanico industria** (dal 1 giugno 2026). Riconosce per nome altri 20 contratti.
- Segnala apprendistato, tirocinio, partita IVA, compenso a provvigione e raccolte di curriculum per il futuro.

## Avviso sulle tabelle

I minimi in `src/ccnl.js` vengono da fonti secondarie pubbliche, citate nel file. **Vanno verificati sul testo ufficiale del contratto** (Archivio nazionale dei contratti del CNEL) prima di un lancio pubblico. Dove due fonti differiscono usiamo la cifra più bassa, così il controllo dice “sotto il minimo” solo quando lo è davvero.

Lo strumento è informativo, non è una consulenza legale.

## Avvio

Serve Node 20 o più recente, nessuna dipendenza.

```bash
npm test          # test del motore di analisi
npm start         # server locale su http://localhost:3000
npm run build     # crea dist/index.html, un file unico apribile anche offline
```

Si può pubblicare così com'è su GitHub Pages: è un sito statico.

## Struttura

```
index.html          pagina e stili
src/analyzer.js     motore: legge il testo e calcola bollino e confronto
src/ccnl.js         tabelle dei minimi e contratti riconosciuti
src/app.js          interfaccia
test/               test del motore (node:test)
scripts/build.mjs   versione a file unico
```

## Come contribuire

Il contributo più utile adesso: **aggiungere un contratto collettivo** in `src/ccnl.js`, con livelli, minimi mensili, mensilità, divisore orario, data di validità e fonti. Poi un test in `test/analyzer.test.js` con un annuncio di esempio.

Anche gli annunci che il motore legge male sono preziosi: apri una issue con il testo (togli i dati personali).

## Licenza

[AGPL-3.0-or-later](LICENSE). Chi usa questo codice per offrire un servizio online deve rendere pubbliche le sue modifiche.
