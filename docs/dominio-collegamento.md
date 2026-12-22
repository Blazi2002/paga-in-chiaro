# Collegare pagainchiaro.it a GitHub Pages

**Fatto il 22/12/2026 alle 19:48**, passi 1-3. Il primo lancio di "Passa al dominio" si era fermato per una prova automatica che valeva solo con il vecchio indirizzo; corretta e rilanciato. Passo 4 (Google Search Console) fatto il 22/12: proprietà verificata, sitemap inviata.

Richiesta di Christian del 22/12/2026, 17:10. Un passo alla volta: si va avanti quando il controllo del passo è verde. Cloudflare Pages e repo privato restano per dopo, entro il 12/1.

Controllo di sola lettura dopo ogni passo (lo lancia Claude): workflow "Sonda fonti", comando `node scripts/controlla-dominio.mjs`. Dice il primo passo che manca.

**Stato il 22/12 alle 18:35.** Cloudflare "Active" (confermato da Christian). Nameserver giusti, DNSSEC spento, nessun record pubblicato: i vecchi record di Aruba visti alle 17:15 non rispondono più. Si parte dal passo 1.

## Passo 0. Conferma di Cloudflare

dash.cloudflare.com → pagainchiaro.it: lo stato deve essere "Active". Arriva anche una email.

## Passo 1. Verifica del dominio su GitHub

1. GitHub → foto in alto a destra → **Settings** (dell'account, non del repo) → a sinistra **Pages** → **Add a domain**.
2. Scrivi `pagainchiaro.it` → **Add domain**. GitHub mostra un record TXT: nome `_github-pages-challenge-Blazi2002.pagainchiaro.it` e un codice.
3. Cloudflare → pagainchiaro.it → **DNS → Records → Add record**: Type `TXT`, Name `_github-pages-challenge-Blazi2002`, Content il codice di GitHub, TTL Auto → **Save**.
4. Torna su GitHub → **Verify**. Se non riesce subito, riprova dopo qualche minuto; può servire fino a un giorno. Se hai chiuso la pagina: Settings → Pages → i tre puntini accanto al dominio → **Continue verifying**.

Il record TXT resta per sempre: se si toglie, il dominio non è più verificato.

## Passo 2. Record DNS su Cloudflare

Solo dopo il passo 1. In **DNS → Records**:

1. Se nell'elenco ci sono ancora record `A`, `AAAA` o `CNAME` con nome `@`, `pagainchiaro.it` o `www`, **eliminali** (sono i vecchi di Aruba). Non toccare TXT e MX.
2. **Aggiungi** questi cinque, tutti con **Proxy status: DNS only** (nuvola grigia) e TTL Auto:

| Type | Name | Contenuto |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | blazi2002.github.io |

Il CNAME è senza `/paga-in-chiaro`. Niente record con `*`. Cloudflare propone la nuvola arancione: va spenta su ognuno, altrimenti GitHub non emette il certificato.

GitHub consiglia di impostare prima il dominio nel repo e poi il DNS, per evitare che qualcuno se lo prenda. Con il dominio già verificato al passo 1 il rischio non c'è, e così il sito resta irraggiungibile per meno tempo.

## Passo 3. Dominio nel repo, HTTPS e "Passa al dominio"

1. Repo paga-in-chiaro → **Settings → Pages → Custom domain**: `pagainchiaro.it` → **Save**. Aspetta "DNS check successful".
   Da questo momento il vecchio indirizzo rimanda al nuovo. Finché non c'è il certificato il browser può mostrare un avviso: di solito dura poco, al massimo un giorno.
2. Nella stessa pagina, quando si può cliccare, accendi **Enforce HTTPS**.
3. Apri https://pagainchiaro.it: si deve vedere il sito, con il lucchetto. Provalo anche con www: deve portare all'indirizzo senza www.
4. Solo allora: repo → **Actions → Passa al dominio → Run workflow → Run workflow**. Mai tra le 2:45 e le 8:00, quando c'è il giro della notte.

**È andato bene se** i due lavori "dominio" e "pubblica" hanno la spunta verde e https://pagainchiaro.it/sitemap.xml contiene solo indirizzi pagainchiaro.it. Se è rosso non ha cambiato canonical e sitemap: il messaggio dice cosa manca. Fa eccezione un errore nel solo lavoro "pubblica": gli indirizzi sono cambiati nel repo ma non online, e basta rilanciare "Aggiorna annunci e pubblica".

Il workflow non può fare da solo i punti 1 e 2: serve il permesso di amministratore, che il suo token non ha.

## Passo 4. Google Search Console

Dopo il passo 3.

1. search.google.com/search-console → **Aggiungi proprietà** → tipo **Dominio** → `pagainchiaro.it` → **Continua**.
2. Copia il codice `google-site-verification=…`. Su Cloudflare: Add record, Type `TXT`, Name `@`, Content il codice → **Save**. Anche questo resta per sempre.
3. Torna su Google → **Verifica**. Se non riesce, riprova più tardi.
4. Menu **Sitemap** → `https://pagainchiaro.it/sitemap.xml` → **Invia**. Lo stato giusto è "Riuscita"; può volerci qualche giorno.

## Regole

- Canonical, sitemap e dati strutturati cambiano solo con "Passa al dominio", che prima controlla che il dominio mostri il sito in HTTPS.
- Il proxy di Cloudflare (nuvola arancione) resta spento.

Fonti: documentazione GitHub Pages (verifica del dominio, gestione del dominio, API Pages), Cloudflare DNS, Guida di Search Console. Lette il 22/12/2026.
