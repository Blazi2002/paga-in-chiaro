"""Report della sera (docs/decisioni-operative.md, "Ritmo"): un riepilogo breve in Markdown, solo dai dati del repository.

Contiene: annunci pubblicati e nuovi per fonte, regione e settore; fonti accese, spente e in attesa con motivo;
tassi d'errore; checklist del lancio; distanza dagli obiettivi al 15 gennaio.

Uso: python3 report/sera.py   → stampa il report e lo salva in report/out/sera-<data>.md (escluso da git)
"""
import glob
import json
import subprocess
from collections import Counter
from pathlib import Path

import yaml

RADICE = Path(__file__).resolve().parent.parent
SUD = {"Abruzzo", "Molise", "Campania", "Puglia", "Basilicata", "Calabria", "Sicilia", "Sardegna"}


def git(*a):
    return subprocess.run(["git", *a], cwd=RADICE, capture_output=True, text=True, check=True).stdout


def leggi(p):
    return json.loads((RADICE / p).read_text(encoding="utf-8"))


def versione_precedente(percorso, oggi, chiave="aggiornato"):
    """Ultima versione del file con data diversa da oggi (il giorno pubblicato prima)."""
    for sha in git("log", "--format=%H", "--", percorso).split():
        testo = git("show", f"{sha}:{percorso}")
        try:
            j = json.loads(testo) if percorso.endswith(".json") else yaml.safe_load(testo)
        except Exception:
            continue
        if isinstance(j, dict) and j.get(chiave) and j[chiave] < oggi:
            return j
        if percorso.endswith(".yaml") and git("log", "-1", "--format=%cs", sha).strip() < oggi:
            return j
    return None


def pc(x):
    return f"{x * 100:.1f}%".replace(".", ",")


def n(x):
    return f"{x:,}".replace(",", ".")


def fonte(a):
    return a.get("tramite") or (a["azienda"] if a.get("fonte") != "agenzia" else a["azienda"])


def tabella(titolo, oggi_c, nuovi_c, limite=12):
    righe = [f"| {titolo} | Pubblicati | Nuovi |", "|---|---:|---:|"]
    for k, v in oggi_c.most_common(limite):
        righe.append(f"| {k} | {n(v)} | {n(nuovi_c.get(k, 0))} |")
    altri = sum(v for k, v in oggi_c.items() if k not in dict(oggi_c.most_common(limite)))
    if altri:
        righe.append(f"| altri ({len(oggi_c) - limite}) | {n(altri)} | {n(sum(v for k, v in nuovi_c.items() if k not in dict(oggi_c.most_common(limite))))} |")
    return "\n".join(righe)


def main():
    jobs = leggi("data/jobs.json")
    oggi = jobs["aggiornato"]
    annunci = jobs["annunci"]
    ieri = versione_precedente("data/jobs.json", oggi)
    vecchi = {a["id"] for a in ieri["annunci"]} if ieri else set()
    nuovi = [a for a in annunci if a["id"] not in vecchi]
    regole = leggi("sources/regole.json")
    qual = set(regole.get("settoriQualificati", []))
    stats = leggi("data/stats.json")
    from datetime import date, datetime
    from zoneinfo import ZoneInfo
    giorno = datetime.now(ZoneInfo("Europe/Rome")).date()
    out = [f"# Report della sera, {giorno.strftime('%d/%m/%Y')}", ""]
    # blocco del cancello di qualità per due notti di fila: avviso in cima (decisione del 21/12, 20:34)
    fb = RADICE / "data/qualita/blocchi.json"
    blocchi = json.loads(fb.read_text()) if fb.exists() else []
    date_b = sorted({b["data"] for b in blocchi})
    if len(date_b) >= 2:
        d1, d2 = date.fromisoformat(date_b[-2]), date.fromisoformat(date_b[-1])
        if (d2 - d1).days == 1 and (giorno - d2).days <= 1:
            ult = [b for b in blocchi if b["data"] == date_b[-1]][-1]
            out.append(f"## 🚨 PUBBLICAZIONE BLOCCATA DA DUE NOTTI ({d1.strftime('%d/%m')} e {d2.strftime('%d/%m')})\n")
            for k in ult["indicatori"]:
                r = ult["risultato"][k]
                out.append(f"- **{k}**: {r['errori']} errori su {r['annunci']} (soglia {pc(r['soglia'])}, ammessi {r['soglia'] * r['annunci']:.1f})")
                for c in ult["colpevoli"].get(k, [])[:20]:
                    out.append(f"  - {c.get('azienda')} | {c.get('titolo')} ({c['id']}): {c.get('tipo') or 'sbagliato'}")
            out.append("\n**Proposta di correzione:** vedi le righe sopra (scritte da Claude nel messaggio della sera).\n")
    elif blocchi and blocchi[-1]["data"] == oggi:
        out.append(f"⚠️ Stanotte la pubblicazione è stata bloccata dal cancello di qualità ({', '.join(blocchi[-1]['indicatori'])}): il sito è quello di ieri.\n")
    lancio = date(2027, 1, 18)
    giorni = (lancio - giorno).days
    out.append(f"**Lancio: lunedì 18 gennaio 2027, mattina — mancano {giorni} giorni.** Si lancia solo se tutti i criteri sono veri, altrimenti slitta di una settimana.\n")
    out.append("Calendario: entro il 12/1 Cloudflare Pages, statistiche e repo privato; dal 15/1 solo correzioni; 15–16/1 controllo indipendente su 30 annunci e giro da utente; 17/1 dati per il post di lancio.\n")
    av = RADICE / "docs/avanzamento.md"
    if av.exists():
        out.append(av.read_text(encoding="utf-8").strip() + "\n")
    out.append(f"**{n(len(annunci))} annunci pubblicati**, {n(len(nuovi))} nuovi rispetto al {ieri['aggiornato'][8:]}/{ieri['aggiornato'][5:7] if ieri else '–'}"
               + (f" ({n(len(ieri['annunci']))} il giorno prima)." if ieri else "."))
    out.append("")
    out.append("## Per fonte\n\n" + tabella("Fonte", Counter(fonte(a) for a in annunci), Counter(fonte(a) for a in nuovi)))
    out.append("\n## Per regione\n\n" + tabella("Regione", Counter(a.get("regione") or "non indicata" for a in annunci), Counter(a.get("regione") or "non indicata" for a in nuovi), 21))
    out.append("\n## Per settore\n\n" + tabella("Settore", Counter(a.get("area") or "Altro" for a in annunci), Counter(a.get("area") or "Altro" for a in nuovi), 20))

    # fonti: stato nel registro e cambi rispetto al giorno prima
    reg = yaml.safe_load((RADICE / "data/registro_fonti.yaml").read_text(encoding="utf-8"))
    stati = Counter(f.get("stato") for f in reg)
    reg_prima = None
    for sha in git("log", "--format=%H %cs", "--", "data/registro_fonti.yaml").splitlines():
        h, d = sha.split()
        if d < oggi:
            reg_prima = yaml.safe_load(git("show", f"{h}:data/registro_fonti.yaml"))
            break
    prima = {(f.get("azienda"), f.get("endpoint")): f.get("stato") for f in (reg_prima or [])}
    accese = [f for f in reg if f.get("stato") == "collegata" and prima.get((f.get("azienda"), f.get("endpoint"))) not in (None, "collegata")]
    spente = [f for f in reg if prima.get((f.get("azienda"), f.get("endpoint"))) == "collegata" and f.get("stato") != "collegata"]
    out.append("\n## Fonti\n")
    out.append("Registro: " + ", ".join(f"{k} {n(v)}" for k, v in stati.most_common()) + ".")
    out.append(f"\n- Accese da ieri: {len(accese)}" + ("".join(f"\n  - {f['azienda']} ({f.get('ats') or f.get('tipo_fonte')})" for f in accese[:15])))
    out.append(f"- Spente da ieri: {len(spente)}" + ("".join(f"\n  - {f['azienda']}: {f.get('stato')}, {(f.get('note') or '')[:120]}" for f in spente[:15])))
    for c in stats.get("fontiCambiate", []):
        out.append(f"- Nel giro di stanotte: {c['nome']}: {c['motivo']}")
    out.append(f"- In attesa: {n(stati.get('in_attesa', 0))}; da fare: {n(stati.get('da_fare', 0))}.")
    out.append(f"- Sospesi dal controllo delle cifre: {n(stats.get('sospesi', 0))}.")

    # tassi d'errore: le misure più recenti
    out.append("\n## Tassi d'errore (alla cieca, ultime misure)\n")
    cifre = sorted(glob.glob(str(RADICE / "data/verifica/misura-cifre-*.json")))
    if cifre:
        m = json.loads(Path(cifre[-1]).read_text())
        out.append(f"- Cifre: {pc(m['pesato'])} pesato ({m['errori']} su {m['annunci']}, pubblicato del {m['data']}); soglia 2%.")
    luoghi = sorted(glob.glob(str(RADICE / "data/verifica/misura-luoghi-*tutto*.json")))
    if luoghi:
        m = json.loads(Path(luoghi[-1]).read_text())
        out.append(f"- Luoghi: {pc(m.get('pesato', m.get('grezzo', 0)))} pesato ({Path(luoghi[-1]).name}); soglia 5%.")
    conf = RADICE / "data/verifica/misura-settori-2026-12-21-confronto.json"
    sett = sorted(glob.glob(str(RADICE / "data/verifica/misura-settori-*.json")))
    if sett:
        m = json.loads(Path(sett[-1]).read_text())
        es = m.get("esito", {})
        k = next((k for k in es if "sonnet" in k), next(iter(es), None))
        if k:
            out.append(f"- Settori: {pc(es[k]['pesato'])} pesato ({Path(sett[-1]).name}); soglia 5%.")
    elif conf.exists():
        pass

    sq = RADICE / "data/qualita/soglie.json"
    st = RADICE / "data/qualita/stato.json"
    if sq.exists() and st.exists():
        soglie = json.loads(sq.read_text())["soglie"]
        ris = json.loads(st.read_text())["risultato"]
        att = json.loads(st.read_text()).get("attenzione", [])
        cam = json.loads(st.read_text()).get("cambiati", {})
        out.append("- Cancello di qualità del giro (tasso grezzo sui set di riferimento, soglia a cricchetto; blocca da 2 annunci in più): "
                   + "; ".join(f"{'⚠️ ' if k in att else ''}{k} {pc(r['tasso'])} (soglia {pc(soglie.get(k, r['tasso']))})" for k, r in ris.items() if r.get("tasso") is not None) + ".")
        if cam:
            out.append(f"- Annunci del set di riferimento cambiati alla fonte, fuori dalla misura finché non si rietichettano: {len(cam)}.")

    # checklist e obiettivi
    sud = sum(1 for a in annunci if a.get("regione") in SUD)
    q = sum(1 for a in annunci if a.get("area") in qual)
    tot, q_sud, q_q, come = len(annunci), sud / len(annunci), q / len(annunci), "pubblicato"
    # obiettivi contati sugli annunci con il tetto nuovo alle agenzie (decisione del 21/12): prima che sia attivo, la simulazione
    sim = RADICE / f"data/verifica/simula-tetto-{oggi}.json"
    if regole.get("tettoNuovoDal") and oggi < regole["tettoNuovoDal"] and sim.exists():
        t = json.loads(sim.read_text())
        tot, q_sud, q_q, come = t["dopo"], t["sud"]["quotaDopo"], t["qualificati"]["quotaDopo"], "con il tetto nuovo simulato"
    out.append("\n## Checklist del lancio\n")
    out.append(f"- [{'x' if tot >= 4000 else ' '}] Almeno 4.000 annunci verificati ({n(tot)}, {come})")
    out.append("- [ ] Qualità sotto le soglie alla cieca (cifre 2%, settori e luoghi 5%): vedi sopra")
    out.append("- [ ] Cloudflare Pages, dominio (lo compra Christian) e statistiche attivi")
    out.append("- [ ] Controllo indipendente su 30 annunci")
    out.append("- [ ] Giro da utente di Christian")
    out.append(f"\n## Obiettivi al 15 gennaio ({come})\n")
    out.append("| Obiettivo | Meta | Oggi | Manca |\n|---|---:|---:|---:|")
    out.append(f"| Annunci verificati, base | 6.000 | {n(tot)} | {n(max(0, 6000 - tot))} |")
    out.append(f"| Annunci verificati, ambizioso | 10.000 | {n(tot)} | {n(max(0, 10000 - tot))} |")
    punti = lambda meta, x: f"{max(0, meta - x * 100):.1f} punti".replace(".", ",")
    out.append(f"| Sud e isole | 15% | {pc(q_sud)} | {punti(15, q_sud)} |")
    out.append(f"| Settori qualificati | 50% | {pc(q_q)} | {punti(50, q_q)} |")
    out.append("\nIl cancello di qualità vale più di qualsiasi obiettivo: nessun controllo si allenta per avvicinarsi a un numero.")
    testo = "\n".join(out) + "\n"
    (RADICE / "report/out").mkdir(parents=True, exist_ok=True)
    (RADICE / f"report/out/sera-{oggi}.md").write_text(testo, encoding="utf-8")
    print(testo)


if __name__ == "__main__":
    main()
