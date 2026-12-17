# Lavori qualificati — Fase B: remoto, Workday vetrina, aziende qualificate (17 dicembre 2026)

**In breve.** Ho acceso **14 fonti nuove**, tutte con le cifre controllate prima di accenderle:
- 6 da siti carriere "vetrina" di aziende su Workday: **PwC**, Kering, Cisco, Avio Aero, Baker Hughes, Engineering;
- 7 internazionali per l'Italia o da remoto: WeRoad, Airbnb, Sysdig, Neo4j, Docker, GetYourGuide, Hostinger;
- 1 banca-assicurazione: **Reale Mutua**.

Stima: **circa 300 annunci in più, quasi tutti qualificati**. Due terzi vengono da PwC, che pubblica la RAL su circa 85 annunci su 100. Il numero vero arriva col giro di stanotte.

**Gli obiettivi di settore non si raggiungono in modo lecito a breve, e preferisco dirtelo.** Le aziende internazionali che assumono in Italia o da remoto con fascia in euro sono poche: 10 su 175 ne hanno almeno una. Su Workday, i siti vetrina leggibili sono 6 su 32. La leva vera resta il tetto per settore alle agenzie (fase C), che aspetta il tuo ok.

## Tabella degli obiettivi

| Settore | Oggi (17/12) | Dopo fase A+B (stima) | Obiettivo |
|---|---|---|---|
| Tech e IT | 579 | ~640 | ≥ 1.500 |
| Ingegneria e R&D | 447 | ~520 | ≥ 1.000 |
| Finanza e amministrazione | 310 | ~380 | ≥ 800 |
| Consulenza e progetti | 137 | ~230 | ≥ 500 |
| Vendite e business (B2B) | 224 | ~275 | ≥ 400 |
| Marketing e design | 106 | ~125 | ≥ 300 |
| HR, legale e uffici | 168 | ~190 | ≥ 300 |
| **Quota qualificati** | **43,9%** | **~48%** | ≥ 50% |

Con il tetto per settore (fase C, da approvare) la stima sale di circa 360 annunci qualificati delle agenzie. La quota supererebbe il 50% senza togliere annunci agli altri settori.

## Leva 2 — Ruoli in Italia o da remoto aperti all'Italia

Ho provato **175 aziende** tech, fintech e SaaS europee e americane (`sources/remoti-candidati.txt`) sugli ATS con API pubblica documentata: Greenhouse, Lever, Ashby, SmartRecruiters, Workable, Recruitee, Personio e Teamtailor.

- **102** hanno un ATS leggibile.
- **10** hanno almeno un annuncio valido: luogo Italia, oppure remoto aperto all'Italia, con stipendio in euro.
- Le altre 92 hanno quasi solo ruoli fuori Italia. Gli annunci remoti in Europa raramente citano l'Italia tra i paesi ammessi: per esempio Wiz ne aveva 37, tutti esclusi.

**Accese (7).** Verifica: cifre trovate sulla pagina originale e frasi lette a mano.

| Azienda | ATS | Annunci validi | Cifre controllate |
|---|---|---|---|
| WeRoad | Teamtailor | 7 | 5/5 dopo la correzione (vedi sotto) |
| Airbnb | Greenhouse | 5 | 5/5 (fascia dal campo ufficiale) |
| Sysdig | Lever | 5 | 5/5 |
| Neo4j | Greenhouse | 3 | 3/3 ("Italy only: RAL range…") |
| Docker | Ashby | 2 | 2/2 ("Europe: €58.1K – €83K") |
| GetYourGuide | Ashby | 1 | 1/1 |
| Hostinger | Ashby | 1 | 1/1 |

**Non accese.**
- **SumUp**: quasi tutti agenti di commercio a provvigione con partita IVA, esclusi dal filtro di qualità. Dei 2 rimasti, 1 riportava lo stipendio della Lituania.
- **Doctrine**: la cifra era un budget di formazione.
- **Wolt**: "Nicosia" era Cipro, non la Nicosia siciliana.

**Errori di lettura trovati e corretti prima di accendere, con test.**
- "€750 annual budget for any training": un budget di formazione letto come stipendio (Doctrine).
- "€1,200/year travel discount": sconto viaggi letto come stipendio (WeRoad).
- "Lavoratore autonomo | Solo provvigioni | Potenziale guadagno fino a 100.000 €": provvigioni lette come stipendio (SumUp). Ora sono esclusi gli annunci a provvigione o con partita IVA, a meno che non dichiarino una RAL da dipendente.
- "Nicosia" senza altri indizi d'Italia non è più considerata Italia.

Ho aggiunto alla verifica un **controllo di senso**: se la frase della cifra parla di budget, sconti, bonus, ticket o provvigioni, la segna come da guardare a mano anche quando il numero è giusto.

**Nota tecnica.** Durante la prova degli indirizzi, apply.workable.com ha risposto 429. Per regola non ho insistito, quindi le aziende su Workable non sono state provate. Le due fonti Workable già accese (Ali Professional e Moneyfarm) leggono poche pagine a notte. Se stanotte rispondono 429, il giro le segna "bloccate" e te lo segnala.

## Leva 3 — Siti vetrina delle aziende su Workday

Ho controllato 32 aziende bloccate su Workday. Ho letto solo robots.txt, sitemap e pagine degli annunci **sul dominio aziendale**: mai myworkdayjobs.com, nessun servizio di terzi.

| Esito | Aziende |
|---|---|
| **Accese** (6) | PwC (jobs-it.pwc.com: 236 annunci italiani, 85% con RAL, 10/10 verificate), Kering (Gucci, Saint Laurent, Pomellato…: 23 italiani, 18 con RAL, 10/10), Cisco (2 con RAL, 2/2), Avio Aero (careers.geaerospace.com: 1/1), Baker Hughes (4 con RAL nel campione, 4/4), Engineering (20 italiani, 0 con RAL, accesa per la regola "almeno 10 annunci italiani") |
| **In attesa** (11): vetrina lecita, oggi 0 RAL o quasi | MSD, GSK, Roche, Electrolux, UPS, Telespazio, Menarini, Red Hat, Accenture, Novartis, FedEx |
| **Restano bloccate** (15): nessuna sitemap degli annunci sul dominio aziendale | Leonardo, Thales Alenia Space, Sky, Prysmian, Snam, Fastweb, Kyndryl, TeamSystem, Santander Consumer, Sammontana, JLL, illimity, Iliad, Protiviti, Bracco |

Nel registro queste aziende hanno `ats: workday` e `endpoint` sul dominio vetrina. PwC legge i sitemap italiani dal robots.txt del sito: se ne aggiungono di nuovi, li prende da sola.

## Leva 5 — Aziende qualificate della lista

Stato delle 74 aziende della lista (molte già censite stanotte):
- **già accese**: Var Group, Satispay, Docebo, Ferrari, Brembo, IMA, Avio, Rina, Technoprobe, Deloitte, BCG, Marsh McLennan (Oliver Wyman);
- **accesa ora**: Reale Mutua (Oracle, 21 annunci italiani, 17 con RAL, 10/10 verificate);
- **in attesa**: BPER (1 annuncio, 0 RAL), Expleo (2 italiani su 874), Reply, Grant Thornton, Forvis Mazars e Crowe (0 RAL);
- **da configurare a mano**: Exprivia, Lutech, Mediobanca, Banco BPM e Ansaldo Energia usano InRecruiting, ma l'indirizzo dell'elenco annunci non è quello standard. Marelli usa Jobvite, Banca Mediolanum Cornerstone, Banca Ifis Altamira: senza connettore. Un connettore nuovo ha senso solo se l'ATS copre almeno 3 aziende, e qui non succede;
- **bloccate o vietate**:
  - Workday: TeamSystem, illimity, Protiviti;
  - anti-bot: Sesa, Dedagroup, Alten, Immobiliare.it, Banca Generali;
  - robots.txt: Sopra Steria, Bosch, Alstom, Kyndryl, Avanade;
  - condizioni d'uso: Akkodis, Subito;
- **portale non trovato dal crawler** (siti in JavaScript): Zucchetti, Almaviva, BIP, Fincons, Bending Spoons, Translated, Nexi, Fabrick, Facile.it, Lamborghini, Maserati, Dallara, Comau, Coesia, Maire, Saipem, Hitachi Rail, ABB, STMicroelectronics, Credem, FinecoBank, Generali, Zurich. Per queste serve un'occhiata a mano al sito carriere: posso farla nei prossimi giorni.

**Leggiamo tutti gli annunci italiani delle aziende già collegate?** Non sempre: ho trovato e corretto tre limiti.
- Workable leggeva il dettaglio solo dei primi 150 annunci del mondo. Ora legge prima quelli in Italia o da remoto, fino a 300.
- SmartRecruiters si fermava a 100 annunci e a 60 dettagli. Ora pagina tutto e arriva a 300 dettagli.
- Oracle leggeva il dettaglio dei primi 200 in ordine qualsiasi. Ora prima gli italiani, fino a 400.

Greenhouse, Lever, Ashby, Recruitee e Teamtailor restituiscono già tutto in una chiamata. I sitemap si leggono per intero, con la cache tra una notte e l'altra.

## Altre cose fatte stamattina

- **Match col CV, calibrato sugli annunci veri.** Su 4.277 annunci con competenze, i 4 CV di prova trovano in cima lavori giusti (Data Analyst, contabile, magazziniere, infermiere). Ho tolto i "falsi amici" che comparivano tra le competenze mancanti, con test:
  - "pulizia dei dati" scambiata per Pulizie;
  - "inventario dei dati" scambiato per Magazzino;
  - "rettifiche di fine anno" scambiate per Tornio;
  - la firma delle agenzie ("Aut. Min.… ricerca e selezione"), che aggiungeva Ricerca e selezione a ogni annuncio;
  - "JS", che faceva comparire JavaScript tra le competenze di un infermiere.
- **Giro notturno.** Stanotte GitHub non ha avviato **nessuno** dei tre orari programmati: ho lanciato io il giro a mano. Le pubblicazioni dopo ogni modifica e il giro notturno ora stanno in code separate, così le prime non possono più bloccare il secondo. Gli orari di riserva sono diventati cinque (2:37, 3:07, 4:13, 5:41, 7:23).
