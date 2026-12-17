# Stato dei lavori: dove ripartire (aggiornato il 17/12/2026 alle 23:59)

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
