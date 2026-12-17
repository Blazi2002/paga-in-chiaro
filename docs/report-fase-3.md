# Fase 3 — Riequilibrio aziende/agenzie (giro del 17 dicembre 2026)

**In breve.** Il tetto alle agenzie è attivo: **75% annunci delle aziende, 25% delle agenzie**. Il sito è passato da 15.074 a **4.485 annunci**, quasi tutti verificati come aperti oggi. Gli annunci diretti sono cresciuti da circa 2.700 a **3.364**, nonostante le fonti spente (Prada, Iliad, Iren, Adzuna).

## Numeri, prima e dopo

| | 16 dicembre | 17 dicembre |
|---|---|---|
| Annunci pubblicati | 15.074 | **4.485** |
| Delle aziende (siti carriere ufficiali) | circa 2.700 (18%) | **3.364 (75%)** |
| Delle agenzie | 12.204 (81%) | **1.121 (25%)** |
| Da aggregatori (Adzuna) | 158 (1%) | 0 (Adzuna spenta per robots.txt) |
| Annunci con RAL letti prima del tetto | — | 18.533 (di cui 15.169 di agenzie) |

Le 41 fonti accese in fase 2 hanno portato **735 annunci con RAL** già al primo giro. I principali:
- Aldi 116, Old Wild West 75, Var Group 67, CNH 64;
- Burger King 59, Moncler 44, Brico Center 34, Technoprobe 30;
- BCG 25, Brembo 21, Rina 18, Accor 16, Carrefour 15.

## Come funziona il tetto

`scripts/tetto.mjs` (con test). Gli annunci delle agenzie possono essere al massimo un terzo di quelli delle aziende, cioè il 25% del totale. Il tetto resta in percentuale: se crescono le aziende, crescono anche i posti per le agenzie. Ordine di scelta:
1. **agenzia che dichiara l'azienda cliente**: 135 annunci, tutti dentro;
2. **fascia stretta (al massimo +25%) e contratto indicato**: 986 annunci;
3. gli altri: 0 stanotte, perché lo spazio era già pieno.

Dentro ogni gruppo alterno le quattro agenzie e prendo prima i più recenti. Stanotte sono entrati: Manpower 356, Randstad 267, Synergie 251, Umana 247.

## Etichette e campo cliente

- Ogni scheda dice **"Annuncio dell'azienda"** oppure **"Annuncio tramite agenzia: Randstad"**, in nero.
- Quando l'agenzia nomina il cliente, la scheda mostra il cliente come azienda, e la ricerca per nome trova anche i clienti. Il cliente è nel campo `cliente`, l'agenzia nel campo `tramite`. I clienti più frequenti stanotte: Esselunga, Nova Coop, Coop Alleanza 3.0, Arriva Italia, Italo, Iren Ambiente.
- Il cliente lo prendo solo da formule chiare ("per conto di X", "il nostro cliente X S.p.A.", "seleziona per X S.p.A."). Ho tolto le parole generiche: stanotte erano passati "Società" e "Prestigioso", ora corretti con un test.

## Correzioni fatte dopo il giro

- **Fasce "EUR 84.000 - EUR 90.000" (BCG)**: veniva letta solo la prima cifra. Ho corretto il lettore, aggiunto un test e completato i 14 annunci già pubblicati.
- **Annunci della bacheca Workable pubblicati da un'agenzia**: dalla prossima notte contano come agenzia.

## Cosa succede adesso

Il tetto dipende dalle aziende dirette: ogni 300 annunci diretti in più entrano 100 annunci di agenzia in più. Per tornare sopra 7.000 servono circa 5.300 annunci diretti. Le strade sono tre:
- la proposta di altre 100 aziende in `docs/proposta-100-aziende.md`;
- le fonti `da_fare` del registro (Phenom, InRecruiting, Oracle senza sito configurato);
- un feed ufficiale da chi oggi ci blocca (Workday e anti-bot).
