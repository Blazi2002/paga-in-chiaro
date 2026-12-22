# Passaggio al repo privato: cosa cambia

Da fare insieme a Cloudflare Pages, entro il 12/1. Richiesta di Christian del 22/12/2026, 20:23. Niente di questo elenco va fatto prima.

## Testi e link del sito

| Dove | Oggi | Dopo |
|---|---|---|
| index.html, blocco per le aziende | "Segnala la tua azienda" apre un modulo su GitHub | apre un'email a pagainchiaro.contatti@gmail.com con oggetto "Aggiungi la mia azienda" e tre righe da riempire: nome, pagina carriere, link a un annuncio con lo stipendio. Accanto, l'indirizzo scritto per chi non ha un programma di posta |
| index.html, piè di pagina | "Open source, licenza AGPL-3.0. Codice su GitHub." | si toglie |
| privacy.html e note-legali.html, piè di pagina | "Codice su GitHub" | si toglie |
| privacy.html e note-legali.html, Contatti | "aprire una segnalazione su GitHub (è pubblica)" | si toglie: resta l'email |
| note-legali.html, Chi gestisce il sito | "su GitHub: Blazi2002" e "Il codice è pubblico, con licenza AGPL-3.0" | si tolgono |
| privacy.html, settori con l'AI | risultato "conservato nel codice pubblico del progetto" | "conservato nei nostri archivi" |
| privacy.html, primo punto | "ospitato su GitHub Pages" | "ospitato su Cloudflare" |
| src/cerca.js | costante `REPO` e link `data-repo` | si tolgono |

## Fuori dal sito

- **Nome del bot** (scripts/rete.mjs): il contatto è la pagina delle segnalazioni su GitHub, che darebbe errore. Diventa https://pagainchiaro.it/note-legali.html, con il test.
- **.github/ISSUE_TEMPLATE/aggiungi-azienda.yml**: si toglie.
- **README.md, LICENSE, package.json**: licenza proprietaria. Il codice già pubblicato con AGPL resta AGPL per chi lo ha preso.
- **Email da mandare** (docs/email-da-mandare.md, docs/partnership-community.md): togliere "open source" e "il codice è pubblico".
- **Vecchi indirizzi github.io**: rinvio con scripts/prepara-rinvio.mjs, già pronto.
- **Minuti di Actions, segreti, token, cron-job.org**: vedi docs/piano-traffico-e-statistiche.md e docs/decisioni-operative.md.

## Da decidere

- **Cloudflare Web Analytics** (approvato il 21/12) aggiunge alle pagine uno script di Cloudflare: è una richiesta verso un server esterno, contro la regola del 22/12, 20:23. Alternativa: solo le statistiche del server di Cloudflare, senza script. Decide Christian prima dell'attivazione.

## Controllo finale

Nel sito pubblicato non deve restare nessun "github", "AGPL" o "open source".
