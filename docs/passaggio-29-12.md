# 29/12 mattina: sito su Cloudflare, poi repo privato

Deciso da Christian il 23/12/2026, 19:21 (prima era il 12/1). **Ordine fisso: prima il sito funziona su Cloudflare, solo dopo il repo diventa privato.** La cronologia non si riscrive.

Cosa cambia nei testi del sito, cosa spegnere su Cloudflare e il testo per la privacy: docs/passaggio-repo-privato.md. I nomi dei menu si ricontrollano quel giorno.

## Copie del repo (controllate il 23/12)

- **Fork: nessuno.** Una stella, che col passaggio si perde.
- Negli ultimi 14 giorni: 4.015 copie scaricate da 717 origini diverse. Quasi certamente sono in gran parte i nostri giri automatici, ma GitHub non dice chi sono.
- Archivi esterni: Software Heritage non lascia leggere il controllo ai programmi. Lo può fare Christian aprendo https://archive.softwareheritage.org/browse/origin/directory/?origin_url=https://github.com/Blazi2002/paga-in-chiaro
- Chi ha già scaricato il codice lo tiene: il repo privato ferma solo le copie nuove.

## Il punto che costa: i minuti di GitHub

Oggi il repo è pubblico e i giri automatici sono gratis. Da privato no: il piano gratuito comprende 12 $ al mese, circa 2.000 minuti, poi 0,006 $ al minuto.

| | Minuti al mese | Costo oltre il gratuito |
|---|---|---|
| Solo il giro della notte (oggi 85-99 minuti) | circa 2.900 | circa 5 $ |
| Mese normale, con pubblicazioni e controlli | circa 3.500 | circa 9 $ |
| Mese di lavoro come questa settimana (3.900 minuti in 8 giorni) | circa 14.700 | circa 76 $ |

**Senza una carta e un tetto di spesa GitHub blocca tutto a minuti finiti: il giro della notte si ferma e il sito resta fermo ai dati vecchi.** Deciso da Christian il 23/12, 21:23: **30 $ al mese con il blocco, tetto creato prima di rendere privato il repo**. A 15 $ si fermano da soli esplorazioni, sonde e prove, a 22 $ arriva un avviso, il giro della notte ha la precedenza (scripts/minuti.mjs; riga nel report della sera).

## Cosa deve fare Christian

### Entro il 28/12 sera (circa 15 minuti, il sito non cambia)

1. **Carta e tetto su GitHub.** Foto in alto a destra → Settings → Billing and licensing → Payment information: aggiungi la carta. Poi Budgets and alerts → New budget → Actions, importo **30 $**, con l'opzione che ferma l'uso al raggiungimento del tetto.
2. **Token di Cloudflare per pubblicare.** dash.cloudflare.com → profilo → My Profile → API Tokens → Create Token → Create Custom Token. Nome `paga-in-chiaro pubblicazione`. Un solo permesso: Account → Cloudflare Pages → Edit. Continue to summary → Create Token. Copia il codice: si vede una volta sola.
3. **Metterlo nei segreti di GitHub**, mai in chat. Repo paga-in-chiaro → Settings → Secrets and variables → Actions → New repository secret:
   - `CLOUDFLARE_API_TOKEN`: il codice del passo 2;
   - `CLOUDFLARE_ACCOUNT_ID`: l'Account ID, che su Cloudflare si legge in Workers & Pages, a destra.
4. **Scrivere a Claude "token messo".** Claude pubblica una copia di prova su un indirizzo `….pages.dev`, la confronta con il sito vero e dice se è uguale. Il sito vero non si tocca.

### 29/12, dopo le 9:30 (circa 40 minuti; il giro della notte dev'essere finito)

5. **Aspettare il via di Claude**: giro della notte buono e copia di prova uguale al sito.
6. **Fotografare i record DNS.** Cloudflare → pagainchiaro.it → DNS → Records: uno screenshot, serve per tornare indietro.
7. **Togliere i cinque record di GitHub**: i quattro `A` con nome `@` (185.199.108.153, .109, .110, .111) e il `CNAME` `www`. Non toccare TXT e MX. Da qui al passo 8 il sito può non rispondere per qualche minuto: farli uno dopo l'altro.
8. **Collegare il dominio.** Workers & Pages → progetto `paga-in-chiaro` → Custom domains → Set up a custom domain → `pagainchiaro.it` → Continue → conferma. Aspetta "Active".
9. **www.** DNS → Add record: Type `A`, Name `www`, contenuto `192.0.2.1`, nuvola arancione. Poi Rules → Redirect Rules → modello "Redirect from WWW to root" → Deploy.
10. **Spegnere quello che Cloudflare aggiunge da solo**: Web Analytics, Network Error Logging, Email Address Obfuscation. Tabella con i menu in docs/passaggio-repo-privato.md.
11. **Aprire il sito dal telefono e dal computer**: home, una ricerca, "Vai all'annuncio", privacy, note legali, www.pagainchiaro.it. Scrivere a Claude com'è andata.
12. **Aspettare il via di Claude.** Controlla che tutto arrivi da Cloudflare, che niente sia stato aggiunto alle pagine, che una pubblicazione di prova arrivi online. **Se non è tutto verde, o se il tetto di 30 $ del passo 1 non c'è ancora, ci si ferma qui: il repo resta pubblico.**
13. **Repo privato.** Repo paga-in-chiaro → Settings → in fondo, Danger Zone → Change visibility → Make private → conferma scrivendo il nome. GitHub Pages si spegne da solo.
14. **Provare il giro della notte.** cron-job.org → "Paga in chiaro – giro notturno" → Test run: la risposta giusta è 204.
15. **Statistiche** (anche un altro giorno): token `CLOUDFLARE_ANALYTICS_TOKEN`, passi in docs/passaggio-repo-privato.md.

## Cosa fa Claude

- **27-28/12**: aggiunge la pubblicazione su Cloudflare accanto a quella di GitHub (spenta finché mancano i segreti); indirizzi di privacy e note legali senza ".html", che funzionano su entrambi, perché Cloudflare toglie da solo il ".html"; copia di prova nascosta ai motori di ricerca; meno minuti per ogni salvataggio.
- **29/12, dopo il passo 11**: controlli del passo 12; testi del sito (privacy, piè di pagina, "Segnala la tua azienda" per email) e licenza.
- **Dopo il passo 13**: scrive giorno e ora in sources/regole.json (spesaGitHub.privatoDal, da lì si contano i dollari), toglie la pubblicazione su GitHub Pages, lancia una pubblicazione, guarda il giro della notte del 30/12 per intero e i minuti usati.

## Come si torna indietro

| Quando | Cosa si fa | Tempo |
|---|---|---|
| Passi 1-6 | Niente: il sito è ancora su GitHub | 0 |
| Passi 7-12, qualcosa non va | Cloudflare → DNS: togli i record `@` e `www` nuovi e rimetti i cinque della foto, tutti con la nuvola grigia. GitHub Pages è ancora acceso e aggiornato | 5-10 minuti |
| Dopo il 13, una pubblicazione sbagliata | Cloudflare → Workers & Pages → progetto → Deployments → pubblicazione precedente → Rollback | 1 minuto |
| Dopo il 13, i giri non partono | Il sito resta online con gli ultimi dati. Si guardano carta, tetto e token di cron-job.org | senza fretta |
| Dopo il 13, Cloudflare non va proprio | Repo → Settings → Change visibility → Make public; Settings → Pages → Source "GitHub Actions" e Custom domain `pagainchiaro.it`; Claude rimette la pubblicazione su GitHub e la lancia; poi i cinque record DNS con la nuvola grigia. **Il codice e la cronologia tornano visibili a tutti**: è l'ultima scelta | 30-60 minuti |

I cinque record: `A` `@` 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153; `CNAME` `www` blazi2002.github.io.
