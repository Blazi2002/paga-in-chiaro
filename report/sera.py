"""Report della sera: una pagina sola (Christian, 22/12/2026, 21:02). Cinque parti, solo dai dati del repository:
lavori, entrati e usciti per causa, qualità, cosa è bloccato, cosa aspetta Christian.

- Qualità: un numero solo per indicatore, quello del cancello (data/qualita/stato.json): errori su quello che è andato online stanotte,
  confrontato con gli annunci etichettati a mano. Le misure dei metodi (data/verifica/misura-settori-*.json) non vanno nel report:
  il 22/12 era finito qui il 18,0% delle sole regole a parole, un metodo che non si usa più.
- Niente proiezioni finché non ci sono 7 giorni di dati stabili: solo lavori oggi, quanti ne mancano, quanti al giorno servono.
- "Bloccato" e "Aspetta te" stanno in docs/in-sospeso.md, aggiornato a mano. L'avanzamento sta in docs/avanzamento.md e non entra qui.

Uso: python3 report/sera.py   → stampa il report e lo salva in report/out/sera-<data>.md (escluso da git)
"""
import subprocess
import json
import math
import sys
from datetime import date, datetime, timedelta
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


def previsione(fatte, date, oggi, possibili=None, obiettivo=1500):
    """data prevista per le 1.500: il ritmo degli ultimi tre giorni di lavoro; se le fonti di oggi non bastano lo dice, senza date inventate"""
    if fatte >= obiettivo:
        return "Le 1.500 ci sono."
    per = {}
    for d in date:
        if d and d <= oggi:
            per[d] = per.get(d, 0) + 1
    ultimi = sorted(per)[-3:]
    ritmo = sum(per[d] for d in ultimi) / len(ultimi) if ultimi else 0
    if possibili is not None and fatte + possibili < obiettivo:
        return f"Data prevista per le 1.500: non si può ancora dire. Con le fonti di oggi si arriva a circa {n(fatte + possibili)}: servono elenchi nuovi."
    if ritmo < 1:
        return "Data prevista per le 1.500: non si può dire, negli ultimi giorni non ne sono entrate."
    giorni = -(-(obiettivo - fatte) // ritmo)
    quando = date_da(oggi) + timedelta(days=int(giorni))
    return f"Data prevista per le 1.500: {quando.strftime('%d/%m/%Y')}, al ritmo degli ultimi {len(ultimi)} giorni ({n(round(ritmo))} al giorno)."


def date_da(s):
    return datetime.strptime(s, "%Y-%m-%d").date()


def aziende(oggi):
    """sezione Aziende (Christian, 24/12, 20:05): complete, nuove oggi, tempo medio, errori nelle riletture, che cosa rallenta"""
    lunghe, brevi = (leggi(f, {"aziende": {}})["aziende"] for f in ("data/bilanci.json", "data/bilanci-brevi.json"))
    tutte = {**brevi, **lunghe}
    nuove = [k for k, b in tutte.items() if min((c["verificata"] for l in b["cifre"].values() for c in l.values()), default="") == oggi]
    g = next((x for x in leggi("data/aziende-lavoro.json", {"giorni": []})["giorni"] if x["data"] == oggi), None)
    r = [f"Con i conti verificati: **{n(len(tutte))}** su 1.500 ({n(len(lunghe))} a cinque anni, {n(len(tutte) - len(lunghe))} brevi). Nuove oggi: **{n(len(nuove))}**."]
    if g:
        if g.get("minuti") and g.get("fatte"):
            r.append(f"Tempo medio: {str(round(g['minuti'] / g['fatte'], 1)).replace('.', ',')} minuti per azienda, preparazione compresa. Rilette da zero: {n(g['rilette'])}; errori trovati: {n(g['errori'])}{' (' + g['quali'] + ')' if g.get('quali') else ''}.")
        # in coda, scartate e perché, quante restano possibili (Christian, 25/12, 00:39)
        if g.get("coda") is not None:
            r.append(f"In coda: {n(g['coda'])}{' (' + g['codaChe'] + ')' if g.get('codaChe') else ''}.")
        if g.get("scartate"):
            r.append(f"Scartate finora: {n(sum(g['scartate'].values()))}. " + "; ".join(f"{k}: {n(v)}" for k, v in sorted(g["scartate"].items(), key=lambda z: -z[1])) + ".")
        if g.get("possibili"):
            r.append(f"Ancora possibili con le fonti di oggi: circa {n(g['possibili'])}{', ' + g['possibiliChe'] if g.get('possibiliChe') else ''}.")
        if g.get("rallenta"):
            r.append(f"Che cosa rallenta: {g['rallenta']}")
    r.append(previsione(len(tutte), [min((c["verificata"] for l in b["cifre"].values() for c in l.values()), default="") for b in tutte.values()], oggi, (g or {}).get("possibili")))
    return "\n".join(r)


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
    if date_b and date_b[-1] == adesso.isoformat() == oggi:
        # bloccato nella notte ma poi pubblicato (23/12): non è più un blocco, si dice in una riga
        out.append("Stanotte il cancello ha fermato una pubblicazione; corretta la causa, il sito è stato aggiornato in giornata.\n")
    elif date_b and (adesso - date.fromisoformat(date_b[-1])).days <= 1:
        due = len(date_b) > 1 and (date.fromisoformat(date_b[-1]) - date.fromisoformat(date_b[-2])).days == 1
        ult = [b for b in blocchi if b["data"] == date_b[-1]][-1]
        out.append(f"## 🚨 PUBBLICAZIONE BLOCCATA{' DA DUE NOTTI' if due else ''}\n")
        for i in ult["indicatori"]:
            r = ult["risultato"][i]
            colpa = ", ".join(f"{c.get('azienda')} – {c.get('titolo')} ({c.get('tipo') or 'sbagliato'})" for c in ult["colpevoli"].get(i, [])[:5])
            if i == "stesso annuncio":
                out.append(f"- **Una fonte porta gli annunci di un'altra azienda**: {colpa}")
                continue
            out.append(f"- **{NOMI.get(i, i)}**: {r['errori']} errori su {r['annunci']} (soglia {pc(r['soglia'])}). {colpa}")
        out.append("")

    # annunci sbagliati noti: contati nel tasso, poi sospesi; il resto è online (Christian, 24/12, 22:35)
    noti = leggi("data/qualita/sospesi-noti.json", {})
    if noti.get("data") == oggi and noti.get("annunci"):
        peggio = ", ".join(NOMI.get(i, i) for i in noti.get("peggiorati", []))
        out.append(f"## Sbagliati noti: {n(len(noti['annunci']))} sospesi, il resto pubblicato\n")
        if peggio:
            out.append(f"⚠️ Peggiorato rispetto a ieri: **{peggio}**. Il tasso è sotto il limite del lancio, quindi il giro è uscito.\n")
        out += [f"- {x['azienda']}: {x['titolo']} ({'; '.join(NOMI.get(e['indicatore'], e['indicatore']) + ': ' + (e.get('tipo') or 'sbagliato') for e in x['errori'])})" for x in noti["annunci"][:15]]
        out.append("")

    # uno o due annunci uguali sotto due aziende: sospesi, il giro è andato avanti (Christian, 24/12, 16:12)
    stesso = leggi("data/qualita/stesso-annuncio.json", {})
    if stesso.get("giorno") == oggi and stesso.get("sospesi"):
        out.append(f"## Stesso annuncio sotto due aziende: {n(len(stesso['sospesi']))} sospesi\n")
        out += [f"- {x.get('tramite') or x['azienda']}: [{x['titolo']}]({x['url']}) ({x['come']})" for x in stesso["sospesi"][:20]]
        out.append("")

    out.append("## Lavori\n")
    # riga fissa chiesta da Christian il 23/12 (12:55 e 14:38): posti, schede, quota dei qualificati, Sud, HR, Legal, nuovi e persi di tutta la giornata
    try:
        out.append(subprocess.run(["node", "scripts/riga-fissa.mjs"], cwd=RADICE, capture_output=True, text=True, check=True).stdout.strip() + ".\n")
    except (OSError, subprocess.CalledProcessError):
        out.append("Riga fissa non disponibile.\n")
    hr, legale = (sum(1 for a in jobs["annunci"] if a.get("area") == v) for v in ("HR e paghe", "Legale e compliance"))
    out.append(f"Obiettivi del 18/1, stage compresi: **HR {n(hr)} su 150**, **Legal {n(legale)} su 50** (80 se passano i concorsi). Concorsi: {n(k['concorsi'])}."
               + (f" Lavori: ne mancano {n(manca)} a {n(OBIETTIVO)}." if manca else ""))
    g = next((x for x in leggi("data/crescita.json", {"giorni": []})["giorni"] if x["data"] == adesso.isoformat()), None)
    if g:
        out.append(f"\nOggi: {n(g['controllate'])} aziende controllate, {n(g['collegate'])} collegate, {n(g['annunci'])} lavori dalle aziende nuove ({n(g['qualificati'])} qualificati).")
    else:
        out.append("\nOggi: nessuna azienda nuova.")

    # quanto resta dei 30 $ al mese di GitHub (Christian, 23/12, 21:23)
    try:
        out.append("\n" + subprocess.run(["node", "scripts/minuti.mjs", "--riga"], cwd=RADICE, capture_output=True, text=True, check=True, timeout=300).stdout.strip().splitlines()[-1])
    except (OSError, IndexError, subprocess.SubprocessError):
        out.append("\n**GitHub**: spesa non letta stasera.")

    out.append("\n## Aziende\n")
    out.append(aziende(oggi))
    out.append("\n## Entrati e usciti\n")
    u = leggi("data/usciti.json")
    if u and u.get("data") == oggi:
        cause = sorted(u["perCausa"].items(), key=lambda x: -x[1])
        prime, altre = cause[:4], sum(v for _, v in cause[4:])
        out.append(f"Ultimo aggiornamento: **entrati {n(u['nuovi'])}, usciti {n(u['usciti'])}** (compresi gli stage). Usciti per: "
                   + "; ".join(f"{CAUSE.get(c, c)} {n(v)}" for c, v in prime) + (f"; altro {n(altre)}" if altre else "") + ".")
    else:
        out.append("Non disponibile: il giro di oggi non ha registrato le uscite.")

    out.append("\n## Qualità\n")
    stato = leggi("data/qualita/stato.json")
    soglie = leggi("data/qualita/soglie.json", {"soglie": {}})["soglie"]
    out.append(f"Errori su ciò che è online, giro del {giorno_it(stato['aggiornato'])}:\n")
    out.append("| | Errore | Limite per il lancio | Si blocca da |\n|---|---:|---:|---:|\n" + "\n".join(qualita(stato, soglie)))

    parti = in_sospeso((RADICE / "docs/in-sospeso.md").read_text(encoding="utf-8"))
    # fonti fermate stanotte perché le pagine non avevano titolo e testo dell'annuncio: blocco mai visto o sito rifatto (24/12)
    ferme = [f["nome"] for f in (leggi("data/stats.json") or {}).get("fonti", []) if f.get("ferma")]
    # scadenze vicine: solo quando ce ne sono in docs/in-sospeso.md (chieste da Christian il 26/12, 12:56)
    if parti.get("Scadenze"):
        out.append("\n## Scadenze\n\n" + "\n".join(parti["Scadenze"]))
    for titolo in ("Bloccato", "Aspetta te"):
        voci = parti.get(titolo, [])
        if titolo == "Bloccato" and ferme:
            voci = [f"- **Fermate stanotte**: {', '.join(ferme[:6])}{f' e altre {len(ferme) - 6}' if len(ferme) > 6 else ''}. Tre pagine di fila senza titolo e testo dell'annuncio: sono da guardare."] + voci
        # il 25/12 Amplifon è scesa da 61 a 6 per un nostro errore e il report non lo diceva
        cali = (leggi("data/controlli.json") or {}).get("cali") or []
        if titolo == "Bloccato" and cali:
            elenco_cali = ", ".join(f"{c['azienda']} da {c['ieri']} a {c['oggi']}" for c in cali[:5])
            voci = [f"- **Annunci crollati stanotte**: {elenco_cali}. Può essere un nostro errore di lettura: da controllare prima di dire che sono scaduti."] + voci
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
