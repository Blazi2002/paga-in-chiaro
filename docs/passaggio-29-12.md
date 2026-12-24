# 29/12: sito su Cloudflare. 2/1: repo privato

Deciso da Christian il 23/12/2026, 19:21, e spostato in parte il 24/12, 15:54: **Cloudflare il 29/12, repo privato il 2/1/2027**. **Ordine fisso: prima il sito funziona su Cloudflare, solo dopo il repo diventa privato.** La cronologia non si riscrive.

Cosa cambia nei testi del sito, cosa spegnere su Cloudflare e il testo per la privacy: docs/passaggio-repo-privato.md. I nomi dei menu si ricontrollano quel giorno.

## Copie del repo (controllate il 23/12)

- **Fork: nessuno.** Una stella, che col passaggio si perde.
- Negli ultimi 14 giorni: 4.015 copie scaricate da 717 origini diverse. Quasi certamente sono in gran parte i nostri giri automatici, ma GitHub non dice chi sono.
- Archivi esterni: Software Heritage non lascia leggere il controllo ai programmi. Lo può fare Christian aprendo https://archive.softwareheritage.org/browse/origin/directory/?origin_url=https://github.com/Blazi2002/paga-in-chiaro
- Chi ha già scaricato il codice lo tiene: il repo privato ferma solo le copie nuove.

## Il punto che costa: i minuti di GitHub

Da privato i giri si pagano a minuti. Deciso da Christian il 24/12, 14:56: **GitHub Pro, 3.000 minuti compresi (18 $ al mese), budget extra a 0 $**. Se i soldi non bastano saltano nell'ordine: scoperta (12 $), prove (13 $), pubblicazioni non urgenti (15 $, con un avviso). Il giro della notte e le rimozioni mai (scripts/minuti.mjs, riga nel report della sera).

**A 18 $ GitHub ferma tutto, anche il giro della notte.** Per questo ci si ferma anche prima di quelle cifre, quando quello che resta non basta alle notti che mancano.

Stima del 24/12 dai tempi veri, mese di 31 giorni. Ogni lavoro è arrotondato al minuto; i test sono compresi.

| | Quanto | $ al mese |
|---|---|---:|
| Giro della notte | 67 minuti più la pubblicazione, ogni notte | 10,4 |
| Orari di riserva | 3 al giorno, si fermano subito | 0,8 |
| Pubblicazioni | 5 al giorno, 2 minuti l'una | 1,1 |
| Controlli a campione e sonde | circa 40 lavori brevi | 0,5 |
| **Mese normale, senza scoperta** | circa 2.700 minuti | **12,8** |
| Scoperta, una domenica sì e una no | 163 minuti l'una, in media 2,2 al mese | 1,8 |
| **Mese normale con la scoperta** | circa 3.000 minuti | **14,6** |
| Mese di lavoro intenso, senza ricerche | 20 pubblicazioni al giorno | 16,0 |

La ricerca del lunedì costava 7,5 $ al mese: si fa l'ultima volta il 28/12, finché è gratis, poi è spenta. Dal 15 al 31 gennaio niente lavori pesanti (scoperta, esplorazioni, censimenti).

Se il giro della notte si allunga, ogni 10 minuti in più costano 1,6 $ al mese.

### Perché il repo diventa privato il 2/1 e non il 29/12

A dicembre risultano già 27,98 $ di uso, coperti dallo sconto dei repo pubblici.

- **Cosa dice GitHub**: l'uso dei repo pubblici è gratis e non riduce i minuti compresi nel piano (docs.github.com, How use of GitHub Actions is measured, letta il 24/12). Quindi in teoria i 18 $ sono ancora interi.
- **Cosa non dice**: come si conta un mese in cui il repo passa da pubblico a privato. Sul forum di GitHub c'è chi, facendo il passaggio contrario, dice di essersi visto scalare i minuti compresi (discussione 199421, solo il riassunto: la pagina non si è potuta leggere).
- **Se andasse male** con il budget a 0 $ il giro della notte si fermerebbe fino al 31/12. Quattro giorni in più di repo pubblico non costano niente.
- **Il 2 e non l'1**: il contatore riparte secondo l'orario di GitHub, e il giro della notte dell'1 resta gratis. Intanto il sito gira su Cloudflare e GitHub Pages resta come riserva.

## Cosa deve fare Christian

### Entro il 28/12 sera: fatto il 24/12

Pro attivo, budget Actions a 0 $ con il blocco, i due segreti di Cloudflare inseriti. Il passo 4 lo fa Claude il 27/12.

1. ~~GitHub Pro~~: attivo dal 24/12, pagato tramite Apple. **Resta il budget**: foto in alto a destra → Settings → Billing and licensing → Budgets and alerts → Actions a **0 $**, con l'opzione che ferma l'uso al raggiungimento.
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
12. **Aspettare il via di Claude.** Controlla che tutto arrivi da Cloudflare, che niente sia stato aggiunto alle pagine, che una pubblicazione di prova arrivi online. **Se non è tutto verde, o se il budget del passo 1 non è a 0 $, ci si ferma qui: il repo resta pubblico.**
### 2/1/2027, a giro della notte finito (5 minuti)

Prima Claude controlla che in GitHub → Billing l'uso di gennaio sia ripartito da zero: lo guarda Christian, a Claude quella pagina non si apre.

13. **Repo privato.** Repo paga-in-chiaro → Settings → in fondo, Danger Zone → Change visibility → Make private → conferma scrivendo il nome. GitHub Pages si spegne da solo.
14. **Provare il giro della notte.** cron-job.org → "Paga in chiaro – giro notturno" → Test run: la risposta giusta è 204.
15. **Statistiche** (anche un altro giorno): token `CLOUDFLARE_ANALYTICS_TOKEN`, passi in docs/passaggio-repo-privato.md.

## Cosa fa Claude

- **27-28/12**: aggiunge la pubblicazione su Cloudflare accanto a quella di GitHub (spenta finché mancano i segreti); indirizzi di privacy e note legali senza ".html", che funzionano su entrambi, perché Cloudflare toglie da solo il ".html"; copia di prova nascosta ai motori di ricerca; meno minuti per ogni salvataggio.
- **29/12, dopo il passo 11**: controlli del passo 12; testi del sito (privacy, piè di pagina, "Segnala la tua azienda" per email).
- **Dopo il passo 13**: licenza "tutti i diritti riservati" al posto di AGPL-3.0 (LICENSE, README, package.json), con l'elenco delle parti di altri che tengono la loro (caratteri OFL, dati dei Comuni MIT, lettore dei PDF Apache 2.0). Le copie già scaricate restano sotto AGPL: non si può togliere. scrive giorno e ora in sources/regole.json (spesaGitHub.privatoDal, da lì si contano i dollari), toglie la pubblicazione su GitHub Pages, lancia una pubblicazione, guarda il giro della notte del 3/1 per intero e i minuti usati.

## Come si torna indietro

| Quando | Cosa si fa | Tempo |
|---|---|---|
| Passi 1-6 | Niente: il sito è ancora su GitHub | 0 |
| Passi 7-12, qualcosa non va | Cloudflare → DNS: togli i record `@` e `www` nuovi e rimetti i cinque della foto, tutti con la nuvola grigia. GitHub Pages è ancora acceso e aggiornato | 5-10 minuti |
| Dopo il 13, una pubblicazione sbagliata | Cloudflare → Workers & Pages → progetto → Deployments → pubblicazione precedente → Rollback | 1 minuto |
| Dopo il 13, i giri non partono | Il sito resta online con gli ultimi dati. Si guardano piano, minuti usati e token di cron-job.org | senza fretta |
| Dopo il 13, Cloudflare non va proprio | Repo → Settings → Change visibility → Make public; Settings → Pages → Source "GitHub Actions" e Custom domain `pagainchiaro.it`; Claude rimette la pubblicazione su GitHub e la lancia; poi i cinque record DNS con la nuvola grigia. **Il codice e la cronologia tornano visibili a tutti**: è l'ultima scelta | 30-60 minuti |

I cinque record: `A` `@` 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153; `CNAME` `www` blazi2002.github.io.
