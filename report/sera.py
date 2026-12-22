"""Report della sera: una pagina sola (Christian, 22/12/2026, 21:02). Cinque parti, solo dai dati del repository:
lavori, entrati e usciti per causa, qualità, cosa è bloccato, cosa aspetta Christian.

- Qualità: un numero solo per indicatore, quello del cancello (data/qualita/stato.json): errori su quello che è andato online stanotte,
  confrontato con gli annunci etichettati a mano. Le misure dei metodi (data/verifica/misura-settori-*.json) non vanno nel report:
  il 22/12 era finito qui il 18,0% delle sole regole a parole, un metodo che non si usa più.
- Niente proiezioni finché non ci sono 7 giorni di dati stabili: solo lavori oggi, quanti ne mancano, quanti al giorno servono.
- "Bloccato" e "Aspetta te" stanno in docs/in-sospeso.md, aggiornato a mano. L'avanzamento sta in docs/avanzamento.md e non entra qui.

Uso: python3 report/sera.py   → stampa il report e lo salva in report/out/sera-<data>.md (escluso da git)
"""
import json
import math
import sys
from datetime import date, datetime
from pathlib import Path
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).resolve().parent))
from misure import composizione  # noqa: E402

RADICE = Path(__file__).resolve().parent.parent
LANCIO = date(2027, 1, 18)
OBIETTIVO = 4000
NOMI = {"cifre": "Cifre", "settori": "Settori", "luoghi": "Luoghi", "modalita": "Modalità", "contratto": "Contratto", "orario": "Orario"}
LIMITE = {"cifre": 0.02}  # limiti per il lancio; per gli altri 5%
CAUSE = {"fonte non letta stanotte": "fonti spente o non lette", "non più alla fonte (scaduto o chiuso dall'azienda)": "scaduti o chiusi"}
MARGINE = 2


def leggi(p, altrimenti=None):
    f = RADICE / p
    return json.loads(f.read_text(encoding="utf-8")) if f.exists() else altrimenti


def n(x):
    return f"{x:,}".replace(",", ".")


def pc(x):
    return f"{x * 100:.1f}%".replace(".", ",")


def giorno_it(iso):
    return f"{iso[8:10]}/{iso[5:7]}"


def qualita(stato, soglie):
    righe = []
    for k, r in stato["risultato"].items():
        if r.get("tasso") is None:
            continue
        s = soglie.get(k, r["tasso"])
        blocca = math.ceil(s * r["annunci"] + MARGINE - 0.05)
        oltre = r["tasso"] > LIMITE.get(k, 0.05)
        righe.append(f"| {'⚠️ ' if k in stato.get('attenzione', []) else ''}{NOMI.get(k, k)} | {pc(r['tasso'])} ({r['errori']} su {r['annunci']}) | {pc(LIMITE.get(k, 0.05))}{' ❌' if oltre else ''} | {blocca} errori |")
    return righe


def in_sospeso(testo):
    parti = {}
    for r in testo.splitlines():
        if r.startswith("## "):
            parti[r[3:].strip()] = []
        elif r.startswith("- ") and parti:
            parti[list(parti)[-1]].append(r)
    return parti


def main():
    jobs = leggi("data/jobs.json")
    oggi = jobs["aggiornato"]
    adesso = datetime.now(ZoneInfo("Europe/Rome")).date()
    giorni = max(1, (LANCIO - adesso).days)
    k = composizione(jobs["annunci"], leggi("sources/regole.json").get("settoriQualificati", []))
    manca = max(0, OBIETTIVO - k["lavori"])
    out = [f"# Report della sera, {adesso.strftime('%d/%m/%Y')}", ""]
    if oggi != adesso.isoformat():
        out.append(f"⚠️ **Il sito è fermo ai dati del {giorno_it(oggi)}:** il giro di stanotte non ha pubblicato.\n")
    blocchi = leggi("data/qualita/blocchi.json", [])
    date_b = sorted({b["data"] for b in blocchi})
    if date_b and (adesso - date.fromisoformat(date_b[-1])).days <= 1:
        due = len(date_b) > 1 and (date.fromisoformat(date_b[-1]) - date.fromisoformat(date_b[-2])).days == 1
        ult = [b for b in blocchi if b["data"] == date_b[-1]][-1]
        out.append(f"## 🚨 PUBBLICAZIONE BLOCCATA{' DA DUE NOTTI' if due else ''}\n")
        for i in ult["indicatori"]:
            r = ult["risultato"][i]
            colpa = ", ".join(f"{c.get('azienda')} – {c.get('titolo')} ({c.get('tipo') or 'sbagliato'})" for c in ult["colpevoli"].get(i, [])[:5])
            out.append(f"- **{NOMI.get(i, i)}**: {r['errori']} errori su {r['annunci']} (soglia {pc(r['soglia'])}). {colpa}")
        out.append("")

    out.append("## Lavori\n")
    out.append(f"**{n(k['lavori'])} lavori** ({n(k['qualificati'])} qualificati), {n(k['concorsi'])} concorsi, {n(k['stage'])} stage. "
               f"Ne mancano **{n(manca)}** per arrivare a {n(OBIETTIVO)}: **{n(math.ceil(manca / giorni))} netti al giorno** per {giorni} giorni.")
    g = next((x for x in leggi("data/crescita.json", {"giorni": []})["giorni"] if x["data"] == adesso.isoformat()), None)
    if g:
        out.append(f"\nOggi: {n(g['controllate'])} aziende controllate, {n(g['collegate'])} collegate, {n(g['annunci'])} lavori in arrivo stanotte ({n(g['qualificati'])} qualificati).")
    else:
        out.append("\nOggi: nessuna azienda nuova.")

    out.append("\n## Entrati e usciti\n")
    u = leggi("data/usciti.json")
    if u and u.get("data") == oggi:
        cause = sorted(u["perCausa"].items(), key=lambda x: -x[1])
        prime, altre = cause[:4], sum(v for _, v in cause[4:])
        out.append(f"**Entrati {n(u['nuovi'])}, usciti {n(u['usciti'])}** (compresi gli stage). Usciti per: "
                   + "; ".join(f"{CAUSE.get(c, c)} {n(v)}" for c, v in prime) + (f"; altro {n(altre)}" if altre else "") + ".")
    else:
        out.append("Non disponibile: il giro di oggi non ha registrato le uscite.")

    out.append("\n## Qualità\n")
    stato = leggi("data/qualita/stato.json")
    soglie = leggi("data/qualita/soglie.json", {"soglie": {}})["soglie"]
    out.append(f"Errori su ciò che è online, giro del {giorno_it(stato['aggiornato'])}:\n")
    out.append("| | Errore | Limite per il lancio | Si blocca da |\n|---|---:|---:|---:|\n" + "\n".join(qualita(stato, soglie)))

    parti = in_sospeso((RADICE / "docs/in-sospeso.md").read_text(encoding="utf-8"))
    for titolo in ("Bloccato", "Aspetta te"):
        voci = parti.get(titolo, [])
        out.append(f"\n## {titolo}\n")
        out.append("\n".join(voci) if voci else "- Niente.")
    testo = "\n".join(out) + "\n"
    if len(testo.split()) > 420:
        print("ATTENZIONE: il report supera una pagina, accorciare docs/in-sospeso.md", file=sys.stderr)
    (RADICE / "report/out").mkdir(parents=True, exist_ok=True)
    (RADICE / f"report/out/sera-{oggi}.md").write_text(testo, encoding="utf-8")
    print(testo)


if __name__ == "__main__":
    main()
