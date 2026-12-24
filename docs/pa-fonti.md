# Pubblica amministrazione: fonti (studio del 22/12/2026)

**Ferma.** Christian ha detto sì il 22/12 alle 14:46, con un limite: più di 2 errori su 60 annunci controllati alla cieca e ci si ferma. Ne abbiamo trovati 4 (vedi "Controllo alla cieca"). Condizioni d'uso, robots.txt e pagine lette stanno nel repository privato (`pa/2026-12-22/`).

## In breve

- **inPA** è la fonte che conta: 1.559 avvisi aperti in una lista pubblica, riuso permesso citando la fonte (CC-BY 3.0). Di questi, **537** diventano annunci completi di cifra, luogo, ente e scadenza (557 nella prima misura, prima delle correzioni descritte sotto; le tabelle per ente sono di quella misura).
- **Gazzetta Ufficiale concorsi**: riuso permesso citando la fonte, elenco RSS ufficiale il martedì e il venerdì. Non dice quasi mai lo stipendio: utile come controllo, non come fonte.
- **ASL, università ed enti di ricerca**: chi pubblica su inPA è già dentro. I portali comuni (MUR, Euraxess) bloccano il nostro lettore: fuori.

## Fonti

| Fonte | Condizioni d'uso | robots.txt | Elenco | Esito |
|---|---|---|---|---|
| inPA, pagine dei bandi (www.inpa.gov.it) | CC-BY 3.0 salvo diversa indicazione: riuso libero citando la fonte e, dove possibile, l'indirizzo della pagina | permesse | sitemap aggiornata ogni giorno | **pronta da collegare** |
| inPA, servizio dati e allegati PDF (portale.inpa.gov.it) | come sopra | **tutto vietato** | API | non si legge; bozza di email già pronta per chiedere un accesso |
| Gazzetta Ufficiale, 4ª serie | riproduzione permessa citando la fonte e il carattere "non autentico e gratuito" | nessun file, quindi nessun divieto | RSS ufficiale: 74 voci nel numero 97, 60 concorsi | solo controllo |
| MUR (bandi.mur.gov.it) | non lette | risponde vuoto (protezione) | – | bloccata |
| Euraxess | non lette | permesso | – | bloccata (403) |
| dati.gov.it | – | 403 | – | bloccata |
| CNR (selezionionline.cnr.it), INFN | nessun divieto trovato nelle pagine lette | nessun file | solo pagine | non serve: i loro bandi sono già su inPA |
| INAF, Istituto superiore di sanità | – | il server non risponde al nostro lettore | – | si passa da inPA |
| Banca d'Italia | riuso libero con citazione | elenco dei bandi vietato | RSS vietato da robots.txt | fuori per ora |
| Istat | nessun divieto in robots.txt | permesso | pagine | già su inPA quando assume |

## I 1.559 avvisi di inPA

| | Avvisi |
|---|---|
| **Diventano annunci** | **557** |
| Mobilità (solo per chi è già dipendente pubblico) | 372 |
| Scuola: classi di concorso, supplenze, commissioni | 135 |
| Riservati a personale interno o da stabilizzare | 101 |
| Incarichi professionali e collaborazioni | 96 |
| Concorsi senza cifra sicura (dirigenti di enti locali, aree miste, regioni con contratti propri) | 137 |
| Altro: idonei, borse, militari, nomine, annullati, chiusi, senza luogo | 161 |

I 557 per tipo di ente:

| Ente | Annunci | Al Sud | Qualificati |
|---|---|---|---|
| Comuni, province, unioni | 318 | 95 | 136 |
| Sanità (31 enti) | 103 | 27 | 69 |
| Enti di ricerca | 54 | 19 | 42 |
| Università | 33 | 8 | 20 |
| Altri | 49 | 9 | 23 |
| **Totale** | **557** | **158 (28%)** | **290 (52%)** |

"Qualificati" = area dei funzionari o superiore, medici e dirigenti sanitari, ricercatori e tecnologi. 330 dei 557 sono usciti negli ultimi 14 giorni: il ricambio c'è. 181 scadono entro il 31/12.

## La cifra

- **60 dal bando**: inPA ha i campi "Corrispettivo minimo/massimo annuo", ma li compila solo un ente su dieci.
- **497 dalla tabella del contratto pubblico**: stipendio base dell'area scritta nel bando, tredicesima compresa. È sempre un minimo ("da"), perché le indennità restano fuori.
- Tabelle in `src/contratti-pubblici.js`: Funzioni locali 2025-2027, Funzioni centrali 2025-2027, Istruzione e ricerca 2025-2027, Sanità 2022-2024 (il rinnovo 2025-2027 non è ancora firmato), dirigenti della sanità 2022-2024. Sanità, dirigenti sanitari e Istruzione e ricerca sono controllati sul testo firmato. Per Funzioni locali e centrali il sito dell'ARAN rifiuta il nostro lettore: valori controllati su due fonti ciascuno e, per le locali, sulle cifre scritte dagli enti.
- **Controllo**: in 24 bandi abbiamo sia la cifra dell'ente sia la nostra. In 23 combaciano (differenze dal -8% al +4%, dovute a tredicesima, anno della tabella o indennità); nell'altro l'ente indica la paga del part-time.
- Niente cifra dove il contratto nazionale non vale: Trento, Bolzano, enti locali di Friuli Venezia Giulia e Valle d'Aosta, Regione Siciliana e Regione Sardegna.

### Perché la cifra dell'ente e la nostra sono diverse

Quando sono diverse, quasi sempre l'ente scrive **meno** di noi (fino all'8%), non di più. La paga vera non è più bassa: cambia che cosa si conta.

| Cosa scrive l'ente | Esempio | Differenza |
|---|---|---|
| Stipendio base senza la tredicesima | Pandino 21.560 €, Perugia 21.945 €, Pavia 26.776 € | da -6% a -8% |
| Part-time in proporzione | Val di Bisenzio 26.107 € = 90% di 29.008 € | -8% |
| Valori del 2027, più alti dei nostri del 2026 | Bernareggio 29.008 €, Portogruaro 26.726 € | +2% |
| Base più indennità | Provincia di Macerata 24.176 € | +4% |

Correzioni fatte: se l'ente scrive una cifra vale quella, con "tredicesima esclusa" quando la riconosciamo; per un part-time la tabella si riduce alle ore scritte, e senza ore non c'è cifra; la tabella si usa solo quando il contratto è certo. Errore trovato nella prima versione, mai andata online: per circa 60 posti part-time c'era la cifra del tempo pieno.

### Confronto delle tabelle (Funzioni locali e centrali)

Valori annui per 12 mensilità, dal 1/1/2026 e dal 1/1/2027. Tutte le fonti coincidono al centesimo o, dove la fonte dà il valore mensile, all'arrotondamento.

| Contratto | Area | 2026 | 2027 | Fonti |
|---|---|---|---|---|
| Funzioni locali | Funzionari ed EQ | 26.304,27 | 26.776,35 | Ticonsiglio, LeggeInChiaro, CISL FP (2027), bandi degli enti |
| | Istruttori | 24.235,55 | 24.670,31 | come sopra, più il bando del Comune di Como, che cita la Tabella B del contratto |
| | Operatori esperti | 21.559,19 | 21.945,59 | come sopra |
| | Operatori | 20.690,51 | 21.060,47 | Ticonsiglio, LeggeInChiaro, CISL FP (2027) |
| Funzioni centrali | Elevate professionalità | 36.508,89 | 37.286,49 | CISL FP, FISCOeTASSE, Sindacato.it, LeggeInChiaro |
| | Funzionari | 26.735,93 | 27.304,73 | come sopra |
| | Assistenti | 22.014,77 | 22.482,77 | come sopra |
| | Operatori | 20.921,64 | 21.366,84 | come sopra |

Pagine: [CISL FP, funzioni locali](https://cislfp.it/2026/10/28/ccnl-enti-locali-2025-2027-firma-definitiva/), [Ticonsiglio](https://www.ticonsiglio.com/ccnl-funzioni-locali-2025-2027/), [LeggeInChiaro, locali](https://leggeinchiaro.it/ccnl-funzioni-locali-stipendio-tabellare-indennita/), [CISL FP, funzioni centrali](https://cislfp.it/2026/08/06/guida-al-ccnl-funzioni-centrali-2025-2027-aumenti-arretrati-fondi-e-nuovi-diritti/), [FISCOeTASSE](https://www.fiscoetasse.com/new-rassegna-stampa/4109-ccnl-aran-ecco-il-rinnovo-per-ministeri-agenzie-ed-enti-pubblici.html), [Sindacato.it](https://www.sindacato.it/ccnl/pubblico-funzioni-centrali), [LeggeInChiaro, centrali](https://leggeinchiaro.it/ccnl-funzioni-centrali-stipendio-tabellare-2026/).

**Sanità:** contratto del comparto 2022-2024, firmato il 27/10/2025; per medici e dirigenti sanitari area Sanità 2022-2024, firmata il 27/2/2026. Il rinnovo del comparto 2025-2027 è un'ipotesi: la tabella si aggiorna alla firma.

## Controllo alla cieca (22/12, 60 annunci mai visti)

57 enti, 7 tipi di contratto, 26 annunci al Sud, 5 part-time. Etichette scritte leggendo solo la pagina originale riletta quel pomeriggio, prima di guardare il nostro risultato.

| Campo | Errori | Quali |
|---|---|---|
| Cifra | 1 | Asp Azalea: presa per azienda sanitaria, contratto sbagliato |
| Luogo | 3 | Provincia di Sondrio (il posto è a Valdisotto), ASST di Pavia (Vigevano), Navigazione Laghi (tre sedi, mostravamo solo Como) |
| Scadenza | 0 | due orari delle 23:00 non mostrati, giorno giusto |
| Tipo di contratto | 0 | uno non mostrato (ASL Alessandria), il bando lo scrive |

**4 annunci con un errore su 60 (6,7%), limite 2: accensione fermata.** Le cause sono corrette e ogni errore è una prova in test/pa.test.js. Con le correzioni gli stessi 60 non hanno più errori, ma non vale come conferma: serve un nuovo campione mai visto.

Regole nuove sul luogo: vale la sede scritta nel bando; se manca, per province e aziende sanitarie si dice "provincia di…" e non il capoluogo; con più sedi in regioni diverse l'annuncio non esce.

## Secondo controllo alla cieca (22/12, 15:30)

60 annunci di 60 enti mai controllati, 14 part-time e 24 al Sud, più 9 avvisi di altro tipo (mobilità, elenchi di idonei) usati solo per provare la regola della sede: tra gli annunci pubblicabili di enti nuovi i casi con più sedi o sede diversa erano 11, sotto i 15 richiesti. Con questi avvisi si supera quota 15. Regole congelate prima del sorteggio, etichette scritte prima del confronto.

**Esito sui 60: 3 annunci con un errore, nessuno sulla cifra. Limite 2: resta spenta.**

| Annuncio | Errore | Causa | Correzione |
|---|---|---|---|
| Comune di Padova, educatore | "Sempre aperto" invece di 31/7/2029 | oltre un anno la scadenza non si mostrava | si mostra sempre la data scritta, anche il 2040; un anno impossibile (2926) diventa "Scadenza da bando" |
| Provincia di Lodi, funzionario tecnico | "Sede da bando" invece di Casalmaiocco | titolo scritto con i trattini bassi | i trattini bassi diventano spazi |
| Residenza Sterni, operatori socio sanitari | "Sede da bando" invece di Auronzo di Cadore | "presso la residenza… di" non era tra le forme lette | aggiunte residenze, ospedali, presìdi e simili |

Negli altri 9 avvisi: 5 errori di sede (Parabiago, che assume per 9 Comuni; Casalecchio; Cardano al Campo; Marciano della Chiana; AFOL Monza Brianza, dove il nome della provincia era letto come il Comune), uno di contratto (Montieri) e un bando con cifra di tabella non riconosciuto (Monzuno, "istruttore direttivo"). Tutti corretti.

Quindi le sedi sbagliate erano 7 su 69 avvisi, tutte nei casi difficili (più sedi, sede diversa dall'ente, nome dell'ente che inganna): è lì che il prossimo controllo deve guardare di più.

Le correzioni toccano anche la cifra: ora si legge lo stipendio scritto nel testo del bando, se è quello di tabella della stessa area. Il prossimo controllo deve comprenderne qualcuno.

Regola sul luogo dal 22/12, 15:28: tutte le sedi scritte nel bando; se la sede non è chiara "Sede da bando", con la regione o la provincia indicata, mai il capoluogo.

## Terzo controllo (23/12): come si fa

Il metro è in docs/decisioni-operative.md, "Concorsi pubblici". Qui le scelte pratiche, scritte il 22/12 prima del sorteggio.

- **Mai visti**: fuori ogni annuncio dei campioni e ogni annuncio stampato mentre si scrivevano le regole, con tutti gli altri annunci dello stesso ente. Il 22/12 ne restano circa 150 di 130 enti: 24 part-time, 33 al Sud, 12 con la cifra scritta dall'ente, 7 di enti che non sono un Comune.
- **Sede difficile**: ente che non è un Comune (la sede va cercata nel testo o manca) oppure Comune che nomina altre sedi. Quelli mai visti sono pochi: si aggiungono i bandi usciti tra il 22 e il 23/12.
- **Cifra letta dal testo**: la cifra scritta dall'ente sulla pagina, nel campo "Corrispettivo" o nella descrizione. Nella descrizione oggi ce n'è una sola su un ente mai controllato, che entra di diritto.
- **Corrispettivo**: vale come paga solo se sta vicino allo stipendio base dell'area (nei bandi veri da 0,92 a 1,04 volte) e il bando non parla di lavoro autonomo, compensi totali o orari. Senza tabella serve un contratto da dipendente di almeno un anno. Se l'ente scrive meno dello stipendio base l'annuncio non esce, perché la tabella mostrerebbe più della paga vera (Aci Sant'Antonio, 22/12: 15.997 € contro 18.997).
- **Mancante** si conta solo se la pagina riporta l'informazione. Il nome dell'ente non è una sede di lavoro.
- **Gruppi** per l'accensione parziale, uno solo per annuncio, assegnati dal programma (`gruppoConcorso`): Comune che assume per sé; altro ente con una sede scritta; più sedi; sede da bando. Non si inventano altri gruppi dopo aver visto gli errori.
- Regole congelate prima del sorteggio, etichette scritte dalle pagine originali prima del confronto.

**Esito**: 3 annunci con un'informazione falsa su 60, limite 2; cifra 0 errori; 1 mancante. Non passa, nemmeno per gruppi. Il confronto automatico ne vedeva 1: gli altri due sono usciti guardando la scheda come la vede chi legge, quindi da ora le schede si guardano sempre tutte. Titoli da migliorare, non contati: "Operatore sociale" (era operatore sociale, psicologo), "Architetto" (architetto o ingegnere).

## Quarto controllo (24/12): non passa, fermi fino a dopo il lancio

60 bandi mai visti di 60 enti, 42 mai controllati. Regole e sorteggio salvati prima di leggere i bandi di oggi, etichette salvate prima del confronto. Quote: 16 sedi difficili, 14 part-time, 20 al Sud; cifra scritta dall'ente 8 su 10, tutte quelle disponibili.

| Bando | Informazione falsa | Causa | Correzione |
|---|---|---|---|
| Arpa Molise, operatore tecnico | 23.340 € invece di 11.670 €; sede "Molise" | "PART – TIME" con gli spazi non era letto; il nome della regione preso per il comune di Molise | lette tutte le forme; Molise è un comune solo con la sigla accanto |
| Comune di Belpasso, funzionario contabile | 28.496 € per un part-time senza ore | "PART- TIME" non era letto | senza ore scritte non esce |
| RIPAM, funzionari economici Lazio | sembra aperto a tutti, ma è la scelta della sede per chi ha già vinto | tipo di avviso non previsto | "scelta amministrazione" e "scelta sede" fuori |

**3 annunci sbagliati su 60, 2 sulla cifra. Limiti: 2 e zero.** Informazioni mancanti: 1, limite 6 (la casa per anziani di Arzignano: la sede è nel testo, la scheda dice "Sede da bando"). Le 8 cifre scritte dagli enti erano tutte giuste, e così i tipi di contratto e le scadenze. Con le correzioni i tre annunci non sbagliano più, ma non vale come conferma. I concorsi restano spenti fino a dopo il lancio (decisione di Christian, 23/12).

## Cosa manca per accendere

1. Un controllo alla cieca passato. I primi quattro no: il prossimo dopo il lancio, se Christian lo decide.
2. L'ok di Christian.
3. Voce nel registro delle fonti e `attiva: true` in sources/pa/concorsi.json.
4. In note-legali.html, sotto "Da dove vengono i dati", questo paragrafo (tolto finché i concorsi non sono online):

```html
  <p>I concorsi pubblici vengono dalle pagine dei bandi di <a href="https://www.inpa.gov.it">inPA</a>, il Portale del reclutamento della pubblica amministrazione, che pubblica i suoi contenuti con licenza <a href="https://creativecommons.org/licenses/by/3.0/it/">CC-BY 3.0</a>. Li rielaboriamo e colleghiamo sempre il bando originale. Quando il bando non scrive lo stipendio, la cifra è il minimo della tabella del contratto pubblico indicato, senza indennità, e lo scriviamo sotto la cifra.</p>
```

Già pronti e provati: lettura della notte (scripts/pa/aggiorna-concorsi.mjs), scheda, filtro, uscita alla scadenza, conteggi separati.

## Punti legali da tenere d'occhio

- inPA vieta ai programmi il servizio dati, ma pubblica gli stessi bandi su pagine permesse e in una lista fatta per i motori di ricerca. Leggiamo solo quelle.
- La Gazzetta chiede di indicare il carattere "gratuito" dei testi: da rivedere prima di qualsiasi guadagno, insieme alla regola sulle fonti.
