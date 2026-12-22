"""Raccolta dei dati reali per il report di progetto.

Ogni numero del report viene da qui: file del repository (data/, sources/, docs/) e cronologia git.
Le misure di qualità fatte a mano finora sono in report/misure-qualita.json, con la fonte di ciascuna.
"""
import json
import re
import subprocess
import sys
import statistics
from collections import Counter, defaultdict
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent))
from misure import composizione  # noqa: E402

RADICE = Path(__file__).resolve().parent.parent


def leggi(percorso):
    return json.loads((RADICE / percorso).read_text(encoding="utf-8"))


def git(*argomenti):
    return subprocess.run(["git", "-C", str(RADICE), *argomenti], capture_output=True, text=True, check=True).stdout


def versioni_git(percorso):
    """Tutte le versioni di un file nella cronologia: [(data ISO, sha, contenuto)] dalla più vecchia."""
    righe = git("log", "--format=%H %cI", "--", percorso).strip().splitlines()
    out = []
    for r in reversed(righe):
        sha, quando = r.split(" ", 1)
        try:
            out.append((quando, sha, git("show", f"{sha}:{percorso}")))
        except subprocess.CalledProcessError:
            continue
    return out


def raccogli():
    d = {"usati": []}

    def usa(percorso, cosa):
        d["usati"].append({"file": percorso, "cosa": cosa})

    # --- annunci pubblicati ---
    jobs = leggi("data/jobs.json")
    annunci = jobs["annunci"]
    regole = leggi("sources/regole.json")
    qualificati = regole.get("settoriQualificati", [])
    d["aggiornato"] = jobs["aggiornato"]
    d["totale"] = len(annunci)
    d["composizione"] = composizione(annunci, qualificati)
    d["per_settore_visibili"] = Counter(a["area"] for a in annunci if not a.get("stage") and not a.get("vecchio"))
    usa("data/jobs.json", f"annunci pubblicati il {jobs['aggiornato']} ({len(annunci)}): settori, regioni, agenzie, RAL, aziende")
    usa("sources/regole.json", "settori qualificati, tetti alle agenzie, modello AI, credito AI")

    settori = Counter(a["area"] for a in annunci)
    d["settori"] = settori.most_common()
    d["qualificati"] = qualificati
    d["n_qualificati"] = sum(n for s, n in settori.items() if s in qualificati)

    def regione(a):
        if a.get("regione"):
            return a["regione"]
        if a.get("luogo") == "Italia (remoto)" or a.get("modalita") == "Da remoto":
            return "Italia (da remoto)"
        return "Non indicata"

    d["regioni"] = Counter(regione(a) for a in annunci).most_common()
    SUD = {"Abruzzo", "Molise", "Campania", "Puglia", "Basilicata", "Calabria", "Sicilia", "Sardegna"}
    d["n_sud"] = sum(1 for a in annunci if a.get("regione") in SUD)
    st = sorted((RADICE / "data/verifica").glob("simula-tetto-*.json"))
    d["simula_tetto"] = json.loads(st[-1].read_text(encoding="utf-8")) if st else None
    if st:
        usa(f"data/verifica/{st[-1].name}", "simulazione del tetto alle agenzie deciso il 21/12 (non applicato)")
    usa("docs/decisioni-operative.md", "criteri del lancio, soglie di qualità e obiettivi al 15 gennaio")
    # obiettivi e checklist si contano sugli annunci con il tetto nuovo alle agenzie (decisione del 21/12, ore 18):
    # prima che il tetto sia attivo nel pubblicato, si usa la simulazione dello stesso giorno
    tt = d["simula_tetto"]
    if tt and regole.get("tettoNuovoDal") and jobs["aggiornato"] < regole["tettoNuovoDal"] and tt["data"] == jobs["aggiornato"]:
        d["base_obiettivi"] = {"totale": tt["dopo"], "sud": tt["sud"]["dopo"], "quota_sud": tt["sud"]["quotaDopo"], "quota_q": tt["qualificati"]["quotaDopo"],
                               "come": f"con il tetto nuovo alle agenzie simulato sul pubblicato del {jobs['aggiornato'][8:]}/{jobs['aggiornato'][5:7]} (attivo dal giro del {regole['tettoNuovoDal'][8:]}/{regole['tettoNuovoDal'][5:7]})"}
    else:
        lav = [x for x in annunci if not x.get("stage")]
        sud_l = sum(1 for x in lav if x.get("regione") in SUD)
        d["base_obiettivi"] = {"totale": len(lav), "sud": sud_l, "quota_sud": sud_l / max(1, len(lav)),
                               "quota_q": d["composizione"]["qualificati"] / max(1, len(lav)), "come": "sui lavori pubblicati, senza stage, con il tetto alle agenzie attivo"}

    agenzie = [a for a in annunci if a.get("tramite")]
    d["n_agenzie"] = len(agenzie)
    d["n_dirette"] = len(annunci) - len(agenzie)
    per_settore = defaultdict(lambda: [0, 0])
    for a in annunci:
        per_settore[a["area"]][1 if a.get("tramite") else 0] += 1
    d["dirette_agenzie"] = sorted(((s, v[0], v[1]) for s, v in per_settore.items()), key=lambda x: -(x[1] + x[2]))

    # RAL annua lorda: punto medio della fascia; esclusi stage e part-time (cifre non confrontabili)
    def valore(a):
        r = a.get("ralAnnua") or {}
        da, fino = r.get("da"), r.get("a")
        if da is None and fino is None:
            return None
        if da is None or fino is None:
            return da if da is not None else fino
        return (da + fino) / 2

    ral = defaultdict(list)
    for a in annunci:
        if a.get("stage") or a.get("partTime"):
            continue
        v = valore(a)
        if v:
            ral[a["area"]].append(v)
    d["ral_mediana"] = sorted(((s, statistics.median(v), len(v)) for s, v in ral.items()), key=lambda x: -x[1])
    tutti = [v for l in ral.values() for v in l]
    d["ral_mediana_tutti"] = (statistics.median(tutti), len(tutti))
    d["n_stage"] = sum(1 for a in annunci if a.get("stage"))
    d["n_parttime"] = sum(1 for a in annunci if a.get("partTime"))

    agenzia_di = {a["azienda"] for a in annunci if a.get("tramite")}
    aziende = Counter(a["azienda"] for a in annunci)
    d["n_aziende"] = len(aziende)
    d["top_aziende"] = [(az, n, az in agenzia_di) for az, n in aziende.most_common(15)]
    d["modalita"] = Counter(a.get("modalita") or "Non indicata" for a in annunci).most_common()

    # --- statistiche del giro ---
    stats = leggi("data/stats.json")
    usa("data/stats.json", f"giro notturno del {stats['aggiornato']}: annunci letti, in Italia, con RAL, avvio, sospesi")
    d["giro"] = {k: stats.get(k) for k in ("aggiornato", "letti", "inItalia", "conRal", "quotaConRal", "scarti", "sospesi", "conExtra", "avvio")}

    # andamento: ultima versione di data/stats.json di ogni giorno, dal 17/12 (prima i dati comprendevano aggregatori)
    per_giorno = {}
    for quando, sha, testo in versioni_git("data/stats.json"):
        try:
            s = json.loads(testo)
        except json.JSONDecodeError:
            continue
        if not s.get("quote") or s.get("aggiornato", "") < "2026-12-17":
            continue
        per_giorno[s["aggiornato"]] = {"letti": s.get("letti"), "inItalia": s.get("inItalia"), "conRal": s.get("conRal"),
                                       "dirette": s["quote"].get("azienda"), "agenzie": s["quote"].get("agenzia")}
    # dopo il giro ci sono ripubblicazioni senza rileggere le fonti: per ogni giorno conta l'ultima versione di jobs.json
    pubblicati = {}
    for quando, sha, testo in versioni_git("data/jobs.json"):
        try:
            j = json.loads(testo)
        except json.JSONDecodeError:
            continue
        if j.get("aggiornato", "") >= "2026-12-17":
            pubblicati[j["aggiornato"]] = len(j.get("annunci", []))
    d["andamento"] = [(g, v, pubblicati.get(g)) for g, v in sorted(per_giorno.items())]
    usa("cronologia git di data/stats.json e data/jobs.json", "andamento dei giri dal 17/12 (ultima versione di ogni giorno)")

    # --- fonti ---
    registro = yaml.safe_load((RADICE / "data/registro_fonti.yaml").read_text(encoding="utf-8"))
    usa("data/registro_fonti.yaml", f"registro delle fonti ({len(registro)} voci): stati, ATS, tipo di fonte")
    d["n_registro"] = len(registro)
    d["stati"] = Counter(f.get("stato") for f in registro).most_common()
    collegate = [f for f in registro if f.get("stato") == "collegata"]
    d["collegate_ats"] = Counter((f.get("ats") or "sito proprio") for f in collegate).most_common()
    d["collegate_tipo"] = Counter((f.get("tipo_fonte") or "azienda") for f in collegate).most_common()
    decisioni = leggi("data/decisioni_manuali.json")
    usa("data/decisioni_manuali.json", "decisioni manuali sulle fonti")
    d["n_decisioni"] = len(decisioni) if isinstance(decisioni, list) else len(decisioni.get("decisioni", decisioni))
    d["solo_fatti"] = sum(1 for f in registro if f.get("solo_fatti") is True)
    esclusioni = leggi("sources/esclusioni.json")["esclusioni"]
    d["n_esclusioni"] = len(esclusioni)
    usa("sources/esclusioni.json", "rimozioni su richiesta")
    d["tetti"] = {"agenzie": regole.get("quotaAgenzie"), "qualificati": regole.get("quotaQualificati")}

    # --- qualità ---
    misure = leggi("report/misure-qualita.json")
    usa("report/misure-qualita.json", "misure di qualità fatte finora (ognuna con la sua fonte)")
    d["misure"] = misure

    # confronto dei metodi per i settori: versioni del file di misura salvato dal workflow (alla cieca, poi dopo la revisione)
    confronti = []
    for quando, sha, testo in versioni_git("data/verifica/misura-settori-2026-12-21-confronto.json"):
        e = json.loads(testo)["esito"]
        confronti.append((quando, {k: (v["pesato"], v["grezzo"], v["errori"], v["annunci"]) for k, v in e.items()}))
    d["confronti_settori"] = confronti
    vecchio = leggi("data/verifica/misura-settori-2026-12-21.json")
    d["settori_set_vecchio"] = {k: (v["pesato"], v["grezzo"], v["errori"], v["annunci"]) for k, v in vecchio["esito"].items()}
    usa("data/verifica/misura-settori-2026-12-21.json e cronologia di …-confronto.json", "confronto dei metodi e dei modelli AI per i settori")
    luoghi = {}
    for f in sorted((RADICE / "data/verifica").glob("misura-luoghi-*.json")):
        luoghi[f.name] = json.loads(f.read_text(encoding="utf-8"))
    d["misure_luoghi"] = luoghi
    # la misura più recente sul pubblicato (non i ricalcoli e le prove di regole)
    ultima = lambda parte: next((luoghi[k] | {"file": k} for k in sorted(luoghi, reverse=True) if re.fullmatch(rf"misura-luoghi-[\d-]+-{parte}-pubblicato\.json", k)), {})
    d["luoghi_ultima"] = ultima("tutto")
    d["luoghi_ultima_prova"] = ultima("prova")
    usa("data/verifica/misura-luoghi-*.json", "misura dei luoghi sul set di 300 annunci")

    # cifre: misura alla cieca su 100 annunci nuovi (la più recente)
    cifre = sorted(f for f in (RADICE / "data/verifica").glob("misura-cifre-*-tutto.json"))
    d["misura_cifre"] = json.loads(cifre[-1].read_text(encoding="utf-8")) if cifre else None
    d["misure_cifre"] = []
    if d["misura_cifre"]:
        m = d["misura_cifre"]
        d["misure_cifre"].append({"data": m["data"] + "b", "dimensione": "cifre", "tasso": m["pesato"], "tipo": "pesato", "annunci": m["annunci"], "set": "cieca"})
        usa(f"data/verifica/{cifre[-1].name} e test/dati/cifre-riferimento.json", "misura delle cifre alla cieca (100 annunci nuovi, stratificati)")

    # sospesi dal controllo di coerenza: conteggi per motivo e per fonte, e il controllo a mano di un campione
    sosp = sorted((RADICE / "data/verifica").glob("sospesi-*.json"))
    d["sospesi_conteggi"] = [json.loads(f.read_text(encoding="utf-8")) for f in sosp]
    if sosp:
        usa("data/verifica/sospesi-*.json", "sospesi per motivo e per fonte (da data/da-guardare.json di ogni giro)")
    cl = sorted((RADICE / "data/verifica").glob("cambi-lordo-*.json"))
    d["cambi_lordo"] = json.loads(cl[-1].read_text(encoding="utf-8")) if cl else None
    if cl:
        usa(f"data/verifica/{cl[-1].name}", "annunci che cambiano etichetta lordo/netto con la regola del 21/12, per fonte")
    tutte = sorted((RADICE / "data/verifica").glob("misura-cifre-*-tutto-pubblicato-*.json"))
    dopo = [f for f in tutte if "-nuovo-" not in f.name]
    # campione nuovo: annunci mai visti, sempre separato dal gruppo di riferimento (Christian, 22/12, 09:06)
    nuovo = [f for f in tutte if "-nuovo-" in f.name]
    d["misura_cifre_nuovo"] = json.loads(nuovo[-1].read_text(encoding="utf-8")) if nuovo else None
    if nuovo:
        usa(f"data/verifica/{nuovo[-1].name}", "misura delle cifre su annunci mai visti, di aziende diverse")
    d["misura_cifre_dopo"] = json.loads(dopo[-1].read_text(encoding="utf-8")) if dopo else None
    if d["misura_cifre_dopo"]:
        m = d["misura_cifre_dopo"]
        g = m["data"][8:10] + "/" + m["data"][5:7]
        d["misure_cifre"].append({"data": m["data"], "etichetta": f"{g} stessi ann.", "dimensione": "cifre", "tasso": m["pesato"], "tipo": "pesato", "annunci": m["annunci"], "set": "cieca"})
        usa(f"data/verifica/{dopo[-1].name}", "misura delle cifre sugli stessi annunci, sul pubblicato del giorno dopo")
    dec = sorted((RADICE / "sources/verifica").glob("decisioni-sospesi-*.json"))
    d["sospesi_controllo"] = json.loads(dec[-1].read_text(encoding="utf-8")) if dec else None
    if dec:
        usa(f"sources/verifica/{dec[-1].name}", "controllo a mano dei sospesi sulla pagina originale")

    # --- costi AI ---
    uso = leggi("data/settori-ai-uso.json")
    usa("data/settori-ai-uso.json", "spesa AI reale, calcolata dai token restituiti dall'API")
    d["ai_uso"] = uso
    d["ai_totale"] = round(sum(x.get("costoDollari", 0) for x in uso), 4)
    # il primo giro (arretrato con Haiku, 21/12) è stato registrato senza il campo "file": è la produzione
    d["ai_produzione"] = round(sum(x.get("costoDollari", 0) for x in uso if x.get("file") in (None, "data/settori-ai.json")), 4)
    d["ai_confronti"] = round(d["ai_totale"] - d["ai_produzione"], 4)
    d["credito"] = regole.get("creditoAI", {})
    d["modello"] = regole.get("modelloSettori")
    # costo per titolo con Sonnet, misurato sul confronto (225 titoli)
    son = [x for x in uso if x.get("modello") == "claude-sonnet-5-5" and x.get("costoDollari")]
    d["sonnet_per_titolo"] = son[-1]["costoDollari"] / son[-1]["titoli"] if son else None
    ai_cache = leggi("data/settori-ai.json")
    d["ai_titoli_cache"] = len(ai_cache)
    # annunci nuovi per giorno: id pubblicati in un giorno e assenti nell'ultima versione del giorno prima
    ultimi = {}
    for quando, sha, testo in versioni_git("data/jobs.json"):
        try:
            j = json.loads(testo)
        except json.JSONDecodeError:
            continue
        if j.get("aggiornato", "") >= "2026-12-17":
            ultimi[j["aggiornato"]] = {a["id"] for a in j.get("annunci", [])}
    giorni = sorted(ultimi)
    d["nuovi_per_giorno"] = [(g, len(ultimi[g] - ultimi[p])) for p, g in zip(giorni, giorni[1:])]
    usa("cronologia git di data/jobs.json", "annunci nuovi per giorno (id non presenti il giorno prima)")

    # --- progetto ---
    d["n_file_test"] = sum(1 for _ in (RADICE / "test").glob("*.test.js"))
    esito = subprocess.run(["npm", "test", "--silent"], cwd=RADICE, capture_output=True, text=True).stdout

    m = re.search(r"^# pass (\d+)", esito, re.M)
    f = re.search(r"^# fail (\d+)", esito, re.M)
    d["n_test"] = int(m.group(1)) if m else None
    d["test_falliti"] = int(f.group(1)) if f else None
    d["n_workflow"] = sum(1 for _ in (RADICE / ".github/workflows").glob("*.yml"))
    d["commit"] = git("rev-parse", "--short", "HEAD").strip()
    return d


if __name__ == "__main__":
    d = raccogli()
    print(json.dumps({k: v for k, v in d.items() if k not in ("ai_uso", "andamento", "confronti_settori")}, ensure_ascii=False, indent=1, default=str)[:4000])
