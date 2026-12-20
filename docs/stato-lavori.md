# Stato dei lavori: dove ripartire (aggiornato il 19/12/2026)

## 20/12: fatto (controlli chiesti il 19/12)

- Giro notturno del 20/12 pubblicato (3.385 annunci, nessun ⚠️). Bloccate Baker Hughes (challenge anti-bot) e Italgas (403). Crollate a 0 per errori di rete: Ferrero, Tetra Pak, Moncler (da guardare stanotte).
- Controllo settori su 100 annunci nuovi (seme 20261220): 22 errori, **11,0% pesato** (era 20,2% il 19/12). 21 regole + test.
- Controllo completo delle sei fonti (153 annunci, pagine in data/verifica/2026-12-20):
  - **Engie Italia spenta** (in_attesa): 10/10 titoli ancora segnaposto. Causa: Engie passa dal lettore sitemap, la correzione era solo nel lettore RSS. Ora il segnaposto si corregge in normalizza() per tutte le fonti (test).
  - **Lexroom spenta** (in_attesa): 17/31 fasce OTE pubblicate come RAL. Il campo Ashby non dice OTE, il testo sì. Ora "cifra + OTE" nel testo annulla il campo (test).
  - Cigierre, Octopus, Il Gabbiano: nessun errore di cifra, titolo, luogo, azienda o link. Il Gabbiano: 4 settori sbagliati (RSA, ASA, ASACOM, C.S.S.) → regola Sanità + test.
  - Digital Pills: 0 annunci pubblicati (agenzia, fuori dal tetto).
  - Engie e Lexroom tornano solo dopo un nuovo controllo completo, su decisione di Christian.
- Ripubblicato offline: 3.385 → 3.327 (41 Engie/Lexroom; 17 di agenzia per riapplicare il tetto dopo i cambi di settore). ripubblica.mjs ora toglie le fonti spente e riapplica il tetto.
- Common Crawl della domenica (09:17 UTC): alle 10:15 UTC GitHub non l'aveva ancora avviato (ritardi frequenti).

## 19/12: fatto

- **Riepilogo dei giri del 18 e del 19:** nessun ⚠️. Tetto agenzie al 15% nei settori qualificati. 3.591 annunci, 48,5% qualificati (51,7% tra i diretti).
- **Verifica indipendente su 200 annunci:** report in `docs/verifica-2026-12-19.md`.
  - Errori: settore 19,5%; altri 4,6%. Corretti tutti, ogni errore con un test.
  - Irideos spenta (doppione di Retelit). Old Wild West rinominata Cigierre. Digital Pills è un'agenzia.
  - Restano da decidere (Christian): le 6 fonti sopra il 5% nel campione, che dopo le correzioni risultano giuste. Sono Cigierre, Engie, Digital Pills, Octopus, Lexroom, Il Gabbiano.
- **Ripubblicazione del 19/12 alle 14:20,** dai dati già raccolti, senza leggere le fonti (`scripts/ripubblica.mjs`): 3.591 → 3.576 annunci.
  - Tolti 12 annunci Octopus in Francia, 1 Lexroom a Barcellona, 2 Kampaay con solo OTE.
  - 10 titoli Engie corretti; 74 settori riclassificati dal titolo.
- **Domenica 20/12, promemoria delle 11:07:**
  - ricontrollare tutti gli annunci di Cigierre, Engie, Digital Pills, Octopus, Lexroom e Il Gabbiano, e spegnere chi ha ancora errori;
  - controllare i settori su 100 annunci nuovi;
  - report.
- **Ogni lunedì alle 10:43:** controllo dei settori su 100 annunci a caso (attività programmata, sessione nuova).
- **Prossimi passi:**
  - controllare l'effetto delle correzioni sul giro di stanotte (settori, Octopus senza annunci francesi, titoli Engie);
  - ogni settimana 100 titoli a caso per i settori.



Questo file serve a riprendere senza perdere il filo. Prima di tutto leggi qui, poi `docs/report-17-12-notte.md`.

## Fatto il 17/12 sera, su decisione di Christian

**Ali Professional**
- Segnata come agenzia: `agenzia:true` in `sources/aziende.json` e `tipo_fonte: agenzia` nel registro. Da stanotte gli annunci compaiono "tramite agenzia" ed entrano nel tetto del 25% per settore.
- Condizioni d'uso lette e salvate nel registro, da alilavoro.it/condizioni-di-utilizzo-della-piattaforma. L'art. 14 vieta la riproduzione, non la lettura, quindi la fonte è in **solo_fatti**.

**Gli 11 casi dubbi**
- Yepoda: accesa in solo_fatti.
- Spente con vietata_tos: InterSystems, G-P, WSP, Appian, ePackPro, Netskope, Hourglass, Lovable.
- Escluse: winid e IRFID.

Ogni decisione è registrata in `data/decisioni_manuali.json`.

**Chiave Adzuna tolta dalla cronologia**
- Fatto con `git filter-repo --replace-text`. Push forzato su main: il nuovo commit di testa è 788beee.
- Un clone nuovo non contiene più né la chiave né l'app_id, in nessun commit.
- Log dei workflow: scaricati tutti i 331 giri. In 0 compare la chiave o l'id, perché GitHub maschera i segreti.

Resta un punto che si sistema solo da GitHub. Il vecchio commit 46379b4 è ancora raggiungibile se si conosce il suo SHA, perché è nella cache di GitHub. Per farlo sparire Christian deve chiedere la rimozione a GitHub Support ("Remove sensitive data / cached views"). La chiave è comunque già rigenerata.

Chi ha un clone vecchio del repository deve rifarlo da zero.

## Da fare alla ripresa (sabato 19/12), in quest'ordine

1. **`git pull` e riepilogo dei giri notturni.**
   - Leggi `data/stats.json`, `data/controlli.json` e il riepilogo dell'Action "Aggiorna annunci e pubblica".
   - Controlla che non ci sia ⚠️ e che il giro abbia pubblicato.
   - Effetti da controllare:
     - 65 aziende nuove entrate;
     - KPMG, WeRoad e TheFork uscite;
     - Ali Professional ridotta dal tetto;
     - luoghi Teamtailor senza `<tt:location>`;
     - OVS Siviglia e 2 PriceLabs fuori;
     - MioDottore Bari a 24.500;
     - Trustfull fuori;
     - fasce OTE escluse.
2. **Tabella vera dei settori per Christian.**
   - Per ogni settore: 17/12, oggi e obiettivo. Obiettivi: Tech ≥1500, Ingegneria ≥1000, Finanza ≥800, Consulenza ≥500, Vendite ≥400, Marketing ≥300, HR ≥300.
   - % di qualificati (obiettivo ≥50%).
   - Quota di agenzie per settore (tetto 25%).
3. **Verifica indipendente su 200 annunci del pubblicato, chiesta da Christian.**
   - Campione a caso, stratificato per settore e per fonte.
   - Ogni annuncio si confronta con la pagina originale salvata: scaricarla con un workflow, come `scarica-tos`, e leggerla dai file.
   - Punti da controllare: cifra (valore, periodo, lordo/netto, OTE), luogo in Italia, azienda, settore, link che porta all'annuncio giusto, annuncio ancora aperto.
   - Risultato: tasso di errore per tipo e per fonte.
   - Ogni errore diventa un test.
   - **Spegni le fonti con più del 5% di errori**, con `scripts/decisione.mjs` e il motivo.
   - Meglio che la verifica la faccia un agente separato che non ha scritto il codice.
4. **Domenica 20/12, giro Common Crawl** (automatico, alle 10:17).
   - Workable, Personio e Recruitee si riprovano un'azienda alla volta, con 30 secondi di pausa, e il giro si ferma al primo 429/403.
   - Le confermate entrano nel registro come da_fare. Poi il solito metodo: `scarica-tos`, lettura dei file, permessi chiesti a Christian in un blocco solo.
5. **Nuove fonti per i settori qualificati.** Divario totale: 2.829 annunci. Per settore: Tech 921, Ingegneria 553, Finanza 490, Consulenza 363, Marketing 194, Vendite 176, HR 132.

## Restano in sospeso (decide Christian)

- **Email ad Adzuna, Jooble, inPA e PwC:** pronte in `docs/email-da-mandare.md`. Christian le manda dopo il lancio, quando avrà traffico.
- **Lista "Da contattare dopo il lancio":** è nello stesso file. TSG e Sibill sono in cima.
- **Non verificabili, restano spente:** TransPerfect, Reedsy, Catawiki, WeTravel, Aspria, Landor, Ebury.

## Regole di sempre

- Niente scritture sul registro mentre gira il giro notturno: parte alle 2:37, con orari di riserva fino alle 7:23.
- Solo `scripts/decisione.mjs` cambia una fonte spenta.
- robots.txt, User-Agent dichiarato, 1 richiesta al secondo per dominio. Niente aggiramenti.
- I dubbi legali vanno a Christian.
