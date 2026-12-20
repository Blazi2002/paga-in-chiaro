# Avvio esterno del giro notturno (cron-job.org → GitHub)

**Perché serve.** Gli orari programmati di GitHub possono slittare di ore: il 18/12 il giro delle 2:37 è partito alle 8:09. Un servizio esterno chiama l'API di GitHub alle **2:07 UTC**, cioè alle 3:07 in Italia d'inverno e alle 4:07 d'estate, e fa partire il giro.

**Cosa resta com'è.**
- Gli orari di GitHub restano come riserva.
- Se i dati di oggi ci sono già, il giro non riparte.
- Se due giri si accavallano, il secondo aspetta in coda e poi si ferma.

**Il token si crea a mano e non va mai nel repository**, né in un file, né in un messaggio, né in un'issue.

## 1. Crea il token su GitHub

1. Apri GitHub, poi la tua foto, **Settings**, **Developer settings**, **Personal access tokens**, **Fine-grained tokens**, **Generate new token**.
2. **Token name:** `cron-job paga-in-chiaro`.
3. **Expiration:** 1 anno (o meno). Segnati la data, perché va rinnovato prima che scada.
4. **Resource owner:** `Blazi2002`.
5. **Repository access:** **Only select repositories**, poi `Blazi2002/paga-in-chiaro`.
6. **Permissions → Repository permissions:** **Actions = Read and write**. Non toccare nient'altro. GitHub aggiunge da solo "Metadata: Read-only", che è obbligatorio.
7. **Generate token** e copialo subito: GitHub lo mostra una volta sola.

## 2. Crea il lavoro su cron-job.org

1. Registrati su https://cron-job.org e scegli **Create cronjob**.
2. **Title:** `Paga in chiaro – giro notturno`.
3. **URL:** `https://api.github.com/repos/Blazi2002/paga-in-chiaro/actions/workflows/aggiorna.yml/dispatches`
4. **Orario:** ogni giorno alle **02:07** con fuso orario **UTC**. Il fuso si imposta nelle impostazioni del lavoro o dell'account: controlla che sia UTC e non Europe/Rome.
5. Nella scheda **Advanced**:
   - **Request method:** `POST`
   - **Headers** (uno per riga):
     - `Accept: application/vnd.github+json`
     - `Authorization: Bearer ` seguito dal token
     - `X-GitHub-Api-Version: 2022-11-28`
     - `Content-Type: application/json`
   - **Request body:** `{"ref":"main"}`
6. Attiva le notifiche in caso di errore e salva.

## 3. Prova

1. In cron-job.org premi **Test run**. La risposta giusta è **HTTP 204**, senza contenuto.
   - **401:** il token è sbagliato o scaduto.
   - **403:** al token manca "Actions: Read and write".
   - **404:** l'URL è sbagliato, oppure il token non ha accesso al repository.
   - **422:** il corpo è sbagliato. Deve essere `{"ref":"main"}`.
2. Su GitHub, scheda **Actions**, compare un giro "Aggiorna annunci e pubblica" con l'evento **workflow_dispatch**. Se i dati di oggi ci sono già, il giro scrive "Dati già aggiornati oggi: niente da fare." e finisce subito. È il comportamento giusto.
3. Per rifare il giro a mano anche se i dati ci sono già: **Actions**, poi **Aggiorna annunci e pubblica**, **Run workflow**, spunta **forza**.

## Se il token finisce dove non deve

Revocalo subito dalla stessa pagina dei token, poi creane uno nuovo e aggiornalo su cron-job.org.

## 4. Secondo lavoro: scoperta della domenica (Common Crawl)

Stesso token, stesse intestazioni del lavoro notturno. Cambiano solo indirizzo e orario.

- URL: `https://api.github.com/repos/Blazi2002/paga-in-chiaro/actions/workflows/scoperta-cc.yml/dispatches`
- Metodo: POST
- Orario: ogni domenica alle 10:17, fuso Europe/Rome
- Intestazioni: Accept `application/vnd.github+json`, Authorization `Bearer <token>`, X-GitHub-Api-Version `2022-11-28`, Content-Type `application/json`
- Corpo: `{"ref":"main"}`
- Risposta attesa: 204. Se oggi un giro è già partito, il workflow si ferma da solo ("Scoperta già partita oggi").

## 5. Scadenze

- Il token scade il **18/12/2027**: a novembre 2027 crearne uno nuovo con gli stessi permessi e sostituirlo in entrambi i lavori.
- La versione API `2022-11-28` è in dismissione dal **10/03/2028**: aggiornare X-GitHub-Api-Version in entrambi i lavori.
