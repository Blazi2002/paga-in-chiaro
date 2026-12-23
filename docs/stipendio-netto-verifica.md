# Stipendio netto: come è stato verificato (23/12/2026)

Regole usate: 2026. La legge di bilancio 2027 non è in Gazzetta: quando esce si aggiornano `src/netto.js`, il secondo calcolo e questo documento.

## Fonti, lette sul testo originale
| Regola | Fonte |
|---|---|
| Aliquote IRPEF 23, 33, 43% | Testo unico delle imposte sui redditi, art. 11 (Normattiva, testo vigente al 22/12/2026) |
| Detrazioni per lavoro e per familiari | artt. 12 e 13 |
| Taglio del cuneo | legge 207/2024, art. 1, commi 4-9 |
| Trattamento integrativo | decreto-legge 3/2020, art. 1 |
| Contributo pensione 9,19% | INPS, circolari 23/2007 e 88/2023 |
| Apprendisti 5,84% | INPS, circolare 91/2023 |
| 1% oltre 56.224 €, massimale 122.295 € | INPS, circolare 6/2026. Il massimale vale solo per la parte pensione: INPS, circolare 6/2021 |
| Cassa integrazione 0,30%, fondo FIS un terzo di 0,50% o 0,80%, apprendisti compresi | decreto legislativo 148/2015, artt. 23, 29, 33; INPS, circolare 76/2022 |
| Addizionali regionali, 21 pagine | Dipartimento delle Finanze, pubblicate a gennaio 2026 |
| Addizionali comunali, 7.897 comuni | Dipartimento delle Finanze, elenco 2026. 103 non si leggono con certezza: l'aliquota la scrive l'utente |
| Fondo pensione, limite 5.300 € | decreto legislativo 252/2005, art. 8 |
| Buoni pasto 10 € e 4 € | Testo unico, art. 51 |
| Premio di risultato all'1% | legge 199/2025, art. 1, comma 9; legge 208/2015, commi 182-187 |

Agenzia delle Entrate rifiuta le letture automatiche (403): non è stata usata e non si insiste.

## Due calcoli separati
`src/netto.js` (JavaScript) e `netto/secondo_calcolo.py` nel repository privato (Python, frazioni esatte, rilegge da solo le pagine regionali e l'elenco dei comuni). Uguali al centesimo su 20.343 casi: 343 scelti e 20.000 a sorte. Le aliquote dei comuni lette dai due programmi coincidono su tutti i 7.794 comuni leggibili.
Per rifarlo: `node scripts/casi-netto.mjs casi.json 20000`, poi `python3 -I privato/netto/secondo_calcolo.py privato/netto casi.json attesi.json`.

## Confronto con tre calcolatori
Money.it e CGIL Lazio rispondono con un blocco anti-robot: non usati. Provati PMI.it, TuttoCalcolato e Fiscomania, con stipendi inventati.

- **TuttoCalcolato**: uguale al centesimo in 18 regioni, quando il taglio del cuneo non c'entra (mancano Valle d'Aosta, Trento e Bolzano, che lì non si sono potute provare: per queste valgono la pagina ufficiale e i due calcoli). Sotto, la differenza è esattamente il taglio del cuneo (legge 207/2024, commi 4 e 6), che loro non applicano. A Genova e Perugia usano un'aliquota comunale diversa dall'elenco ufficiale 2026: Genova 1,2% con esenzione fino a 15.000 € (loro usano ancora 1%, 1,1% e 1,2% a scaglioni: rifacendo il conto così si arriva al loro numero), Perugia 0,8% con esenzione fino a 12.500 €.
- **PMI.it**: da 34 a 490 € al mese in più. Sottrae il 5,3% della RAL come taglio del cuneo a tutti i redditi. La legge 207/2024 prevede il 5,3% solo per redditi tra 8.500 e 15.000 € e nessuno sconto oltre 40.000 €. Non applica l'1% oltre 56.224 € né il massimale. In Lazio, Puglia ed Emilia-Romagna usa aliquote regionali diverse da quelle ufficiali 2026.
- **Fiscomania**: fino a 89 € al mese di differenza. Applica ancora lo sconto sui contributi del 6-7%, non più in vigore, non applica la legge 207/2024 e usa un'aliquota regionale unica al posto degli scaglioni. Rifacendo il suo conto si arriva al suo numero, all'euro.

## Cosa resta fuori, ed è scritto nella pagina
Disabilità, genitore solo, spese e mutui, bonus delle lavoratrici madri, rientro dall'estero, trattenute sindacali e contrattuali, fondi di settore (banche, assicurazioni, artigiani), imposta del 5% sugli aumenti da rinnovo.
