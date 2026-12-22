"""Le cifre si misurano in due modi, tenuti separati (Christian, 22/12, 19:09):
  - "cifra sbagliata": numero, periodo, minimo o massimo mostrato come esatto, variabile compreso, annuncio da non pubblicare;
  - "etichetta lordo sbagliata": lordo mostrato ma non scritto, scritto ma non mostrato, netto mostrato come lordo.
Il limite del lancio (2%) vale sulle due insieme: un annuncio con entrambi gli errori conta una volta sola nel totale."""
import json
from pathlib import Path

RADICE = Path(__file__).resolve().parent.parent
ETICHETTA = {"lordo_non_detto", "lordo_non_mostrato", "netto_come_lordo", "etichetta"}


def campione_di(m):
    c = m["campione"]
    nome = f"campione-cifre-nuovo-{c.replace('-nuovo', '')}.json" if c.endswith("-nuovo") else f"campione-cifre-{c}.json"
    return json.loads((RADICE / "sources/verifica" / nome).read_text(encoding="utf-8"))


def due_misure(m):
    """m: contenuto di data/verifica/misura-cifre-*.json. Ritorna {'cifra': {...}, 'etichetta': {...}} con errori, grezzo e pesato."""
    camp = campione_di(m)
    strato = {a["n"]: a["strato"] for a in camp["campione"]}
    pesi = camp["pesi"]
    per = m["perStrato"]
    tot = sum(pesi[s] for s in per)
    out = {}
    for nome, vale in (("cifra", lambda e: any(x not in ETICHETTA for x in e)), ("etichetta", lambda e: any(x in ETICHETTA for x in e))):
        sbagliati = [x["n"] for x in m.get("errati") or [] if vale(x["errori"])]
        conta = {s: sum(1 for k in sbagliati if strato[k] == s) for s in per}
        out[nome] = {"errori": len(sbagliati), "annunci": m["annunci"], "grezzo": len(sbagliati) / m["annunci"],
                     "pesato": sum(pesi[s] / tot * conta[s] / per[s]["annunci"] for s in per)}
    return out


def stato_dominio():
    """Una frase sola sul dominio, presa da sources/sito.json: non resta indietro quando il passaggio è fatto."""
    sito = json.loads((RADICE / "sources/sito.json").read_text(encoding="utf-8"))
    if sito.get("dominioAttivo"):
        return "pagainchiaro.it è l'indirizzo del sito; Cloudflare Pages e statistiche entro il 12/1"
    return "pagainchiaro.it attivo su Cloudflare e verificato su GitHub; collegamento al sito in corso; Cloudflare Pages e statistiche entro il 12/1"


def composizione(annunci, qualificati=()):
    """Come src/filtri.js. L'obiettivo dei 4.000 conta solo i lavori, senza stage (Christian, 22/12, 19:33); i concorsi sono a parte."""
    lavori = [a for a in annunci if not a.get("stage")]
    f = RADICE / "data/concorsi-stats.json"
    c = json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}
    return {"totale": len(annunci), "lavori": len(lavori), "vecchi": sum(1 for a in lavori if a.get("vecchio")), "stage": len(annunci) - len(lavori),
            "qualificati": sum(1 for a in lavori if a.get("area") in set(qualificati)), "concorsi": c.get("totale") or c.get("pubblicati") or 0}


def riga_crescita(oggi, lavori, giorni, n):
    """Una riga sola (Christian, 22/12, 19:33): aziende controllate, collegate, annunci aggiunti, quanti al giorno ne servono per 4.000 il 18/1."""
    f = RADICE / "data/crescita.json"
    g = next((x for x in json.loads(f.read_text(encoding="utf-8"))["giorni"] if x["data"] == oggi), None) if f.exists() else None
    fatti = (f"{n(g['controllate'])} aziende controllate, {n(g['collegate'])} collegate, {n(g['annunci'])} annunci aggiunti ({n(g['qualificati'])} qualificati)" if g
             else "nessuna azienda nuova oggi")
    serve = max(0, -(-(4000 - lavori) // max(1, giorni)))
    return f"**Crescita:** {fatti}; per arrivare a 4.000 lavori il 18/1 ne servono {n(serve)} netti al giorno."
