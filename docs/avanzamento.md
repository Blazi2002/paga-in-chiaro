# Avanzamento

Aggiornato a mano da Claude il 23/12/2026, 15:20. Solo voci ancora valide: quelle superate sono state tolte (restano nella cronologia di git). Non entra nel report della sera. Le cose aperte che bloccano o aspettano Christian stanno in docs/in-sospeso.md.

## Con una data

| Quando | Cosa |
|---|---|
| 23/12, 03:07 | Giro con tutte le correzioni del 22/12: settori, modalità, orario, cifre minime, tetto alle agenzie, traduzioni, annunci oltre 3 mesi |
| fino al 6/1 | Primi 10 annunci nuovi di Bolton, BDO, CRIF e Telepass letti a mano (`node scripts/osservate.mjs`) |
| dopo il lancio | Workday: il 23/12 alle 10:26 di nuovo 429 alla prima richiesta (robots.txt di Menarini). Nessun altro tentativo fino ad allora |
| entro il 28/12 | Lavori pesanti finché i minuti di GitHub sono gratis: aziende per Legal, scoperta Common Crawl (27/12), verifiche alla cieca |
| 27/12 | Velocità del sito (scadenza 5/1); preparazione del passaggio a Cloudflare |
| 28/12 | Settori su 100 annunci nuovi; tabella per canale; si riparla di TheirStack |
| 3/1 | Sezione stage (scadenza 10/1) |
| 3/1 | Prime pagine per Google pronte |
| 4/1 | Primo campione nuovo alla cieca del mese |
| 27/12 | Copia di prova su pages.dev; inizio della nuova sezione Aziende (bozza entro il 30/12) |
| 29/12 mattina | Il sito passa a Cloudflare Pages (docs/passaggio-29-12.md) |
| 2/1 | Repo privato, a contatore di GitHub azzerato |
| 15/1 | Da qui solo correzioni |
| 18/1 | Lancio, se tutti i criteri sono veri |

## Sito

- **Dominio** attivo dal 22/12: pagainchiaro.it in HTTPS, vecchio indirizzo rimandato, Search Console verificata, sitemap inviata.
- **Nessuna richiesta esterna**: carattere, lettore PDF e icone sul sito; il browser rifiuta il resto; test su ogni pagina.
- **Statistiche**: solo quelle del server di Cloudflare. Pronti il controllo dopo l'accensione, il testo per la privacy e i passi per il token.
- **Indirizzi brevi** per contare gli arrivi: /da/reddit, /da/linkedin, /da/whatsapp. Uno nuovo è una riga in sources/arrivi.json. Il conteggio parte con Cloudflare.
- **Annunci oltre 3 mesi**: in fondo, con etichetta e filtro, solo se la pagina risulta aperta nella notte.
- **Categorie protette**: etichetta, filtro e ordine. Le schede scrivono "da" per le cifre minime e "+ variabile" quando c'è.
- **Icona e immagine per le condivisioni** online.

## Priorità dal 23/12, 14:38

- **Conta il tipo, non il numero**: niente nuove catene di negozi e ristorazione. Solo qualificati, HR e Legal, e Sud. Obiettivi del 18/1: 150 HR, 80 Legal.
- **Un giro completo al giorno**: i rilanci usano i dati già letti (scripts/rilancio.mjs). Le letture a mano si fermano da sole durante il giro.
- **Schede raggruppate, tre settori (HR, Legale, Segreteria), "variabile compreso", tetto agenzie 20% per HR e Legale**: online dal 23/12, 15:00.
- **Allibo**: lettore nuovo per una piattaforma usata da molte aziende italiane (GPI, Kineton, Barchetti, Human Company). Sicuritalia era in manutenzione, da riprovare.
- **Settori**: circa 1.800 titoli aspettano la rilettura dell'AI con le definizioni nuove (tetto di 1 $ a giro); intanto vale la risposta di prima.

## Fonti (23/12)

- **Aziende "da fare" ripassate tutte**: 658 su piattaforme note e 157 con sito proprio. Con lo stipendio scritto sono poche decine: 23 lette a mano e accese (elenco in sources/lotti/accese-2026-12-23.json).
- **Elenchi letti solo in parte, corretto**: Teamtailor (Cigierre, Club del Sole, Axpo), Deloitte, tutte le aziende InRecruiting, McDonald's (10 annunci su 351), JYSK (40 su 160), Workable oltre 100. Ora ogni lettore dice quando si ferma prima della fine e un numero tondo dà un avviso (sources/elenchi-verificati.json per quelli controllati). Resta tagliata Apleona: 8 su 42, gli altri arrivano solo da un servizio esterno con chiave.
- **InRecruiting**: tutte le pagine, con la richiesta del pulsante "avanti". Niente sitemap né feed, robots.txt assente su 21 siti su 21. Da valutare con la prova di qualità: Despar (162 annunci), Consorzio Blu (113), Gemelli (31), Nova Coop (27), quasi tutti non qualificati.
- **Agenzie che assumono per sé**: contano come aziende se il testo lo dice (src/per-se.js); lo stesso annuncio in più città è una scheda sola.
- **Siti che non rispondono**: il 23/12 Ferrero, Acea, Tetra Pak, AXA e Moncler erano a zero. Ora c'è una riprova a fine letture.
- **Studi legali**: su 20 letti, solo LCA, Gruppo Pirola e Portolano Cavallo (un programma di stage) scrivono una cifra.

## Qualità

- **Cancello**: sei indicatori. La soglia è il valore misurato nell'ultimo giro; bloccano 2 annunci sbagliati in più.
- **Settori**: 8,1% sul sito del 22/12. Dal 23/12 valgono le due modifiche approvate; sugli stessi annunci restano 8 errori su 416 (1,9%). Conferma su annunci nuovi il 28/12.
- **Modalità e orario**: 178 annunci etichettati in più. Sul sito del 22/12 erano sbagliate 22 modalità su 253 e 25 orari su 178; corretti dal giro del 23/12.
- **Cifre minime e massime**: 167 annunci corretti dal giro del 23/12. Un minimo o un massimo mostrato come cifra esatta è un errore.
- **Cifre lontane dal ruolo**: dal 23/12 l'annuncio resta sospeso finché la pagina non è letta (src/lontane.js, data/cifre-controllate.json). Lette a mano le 156 cifre estreme del 23/12: 7 forme sbagliate, corrette.
- **Controllo alla cieca del 23/12** su 30 Deloitte e 30 tra Cigierre, Club del Sole e Axpo: cifre 60 su 60, contratti 60 su 60, 2 settori e 1 città da correggere, corretti. Le Deloitte con più città ora le mostrano tutte.
- **Business analyst**: il settore lo decide il testo (src/analisti.js).
- **Competenze**: mai da indirizzi, codice della pagina o presentazione dell'azienda.
- **Cifra con dentro il variabile**: online con "variabile compreso", fuori da Quanto paga. A pacchetto, OTE o scritta male: sospesa.
- **Tetto alle agenzie** calcolato sul settore definitivo, dal 23/12.
- **Stesso posto in più lingue** (CNH, IMA): conta una volta, dal 23/12.
- **Fonti spente**: i loro annunci escono anche se il giro fallisce.

## Fonti

- **Regola**: quella finale del 22/12 (08:00), allargata alle 19:33 per i settori qualificati. In docs/decisioni-operative.md.
- **Dal giro del 23/12**: le nove riaperte (Intesa Sanpaolo, ATM, Pirelli, OTB, Siemens Healthineers, Kampaay, Acea, TIM, Zurich), Chiesi, Tetra Pak e le 17 rientrate con la regola allargata (65 lavori qualificati).
- **Fuori**: KPMG (si chiede il permesso), Capgemini (non risponde), le aziende con divieto sul sito delle offerte. JOIN e Welcome to the Jungle fuori.
- **Da provare**: Dompé, Valentino, Dana ed Engie, solo dalle pagine normali.
- **Da fare**: 816 aziende, almeno 150 al giorno dal 23/12.
- **Concorsi inPA**: quattro controlli non passati, spenti fino a dopo il lancio (docs/pa-fonti.md).
- **TheirStack**: niente comprato, niente pubblicato.
- **Email di permesso**: bozze in docs/email-da-mandare.md.
- **BDO Italia, CRIF, Telepass**: accese il 23/12 sera, 57 annunci riletti; online dal giro del 24/12. Primi 10 nuovi di ciascuna a mano.
- **Notte del 24/12**: giro delle 03:07 durato 67 minuti e bloccato dal cancello (settori 11 errori sulla metà del set rimasta: l'impronta degli annunci cambiava per una mia modifica); corrette le cause, un solo rilancio sui dati già letti, 05:09 online. Settori 9 errori su 470, luoghi 3 su 236. Un solo rallentamento: Workable, 429 dopo 194 richieste.
- **Allibo**: mostra un CAPTCHA al posto degli annunci. Bloccate per regola Human Company, GPI, Kineton, Gruppo Barchetti, Gifrab Italia e Sirti (99 annunci in meno). Il CAPTCHA con codice 200 ora si riconosce alla prima pagina.
- **Settori letti male**: 1.716 titoli, 860 rifatti (0,71 $), 145 cambi guardati a mano, 62 applicati. Restano 856 titoli, quasi tutti con risposta già sicura dal titolo.
- **AI dei settori**: di notte si chiedono solo i titoli mai classificati (tetto 0,5 $); una modifica alle definizioni non rifà più gli altri.
- **Rheinmetall Italia**: letti il 24/12 i 1.439 annunci permessi da robots.txt, nessuno in Italia. Si ricontrolla dopo il lancio.
- **Workable**: a 3 secondi il 24/12 ha risposto "troppe richieste" dopo 194 letture (manca Ali Professional). Dal 25/12 una ogni 6 secondi.
- **Cifre, controllo alla cieca del 24/12** su 93 annunci mai letti: aziende accese il 23/12, 0 errori su 48; tutte le altre, 1 su 45 (1,84% pesato, limite 2%). Nessuna fascia mostrata come cifra unica. L'errore: Croce Rossa, compenso per 21 mesi mostrato come annuo. Regola aggiunta: il compenso per tutta la durata del contratto resta sospeso. Sugli stessi annunci non si ripete.
- **Blocchi**: 3 pagine di fila senza titolo e testo dell'annuncio fermano la piattaforma per tutto il giro (scripts/attese.mjs). Simulata su 32.598 pagine già lette: nessuna fonte buona fermata.
- **Credito AI**: tetto di 0,30 $ a notte; una notte normale costa circa 0,20 $. Senza credito decidono le regole e i titoli dubbi aspettano fuori dal sito.
- **Cancello, stesso annuncio sotto due aziende**: attivo dal giro del 25/12. Prova generale del 24/12 sulle letture di oggi: 8.089 annunci guardati, nessun caso.
- **Ricerca del lunedì corretta**: il 21/12 aveva dato gli annunci di Amazon a 202 altre aziende; niente è andato online perché il salvataggio era fallito. Ora scrive solo un elenco da guardare. Ultima volta il 28/12.
- **Sezione Aziende, seconda versione**: online dal 24/12. 30 aziende con il bilancio verificato (654 cifre), 153 senza. Le altre quotate dal 25/12, a gruppi. Si torna alla versione di prima con `npm run sezione -- aziende-nuove spegni`.
- **Sezione Aziende**: online dal 24/12, 164 pagine (129 per Google). Si toglie con `npm run sezione -- aziende spegni`.
- **Pagine per Google**: online dal 24/12, 125 per posto e settore e 44 di stipendi. Si tolgono con `npm run sezione -- pagine-google spegni`.
