"""Report della sera (docs/decisioni-operative.md, "Ritmo"): un riepilogo breve in Markdown, solo dai dati del repository.

Contiene: annunci pubblicati e nuovi per fonte, regione e settore; fonti accese, spente e in attesa con motivo;
tassi d'errore; checklist del lancio; distanza dagli obiettivi al 15 gennaio.

Uso: python3 report/sera.py   → stampa il report e lo salva in report/out/sera-<data>.md (escluso da git)
"""
import glob
import json
import re
import subprocess
from collections import Counter
from pathlib import Path

import yaml

import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from misure import composizione, due_misure, riga_crescita, stato_dominio  # noqa: E402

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


def motivo_fonte(voce):
    """Il motivo scritto nel registro, senza data, azione e riferimento alla decisione."""
    m = (voce.get("decisione_manuale") or "").split("|")[-1].strip() or (voce.get("verifica_manuale") or "") or "motivo non scritto nel registro"
    m = re.sub(r"^(?:decisione|metro|richiesta|regola definitiva)\b[^:]*22/12(?: \([\d:]+\))?(?:, riletta il 22/12)?(?: \([^)]*\))?:\s*", "", m)
    m = re.sub(r"^\d{4}-\d\d-\d\d,\s*", "", m)
    return m[:1].upper() + m[1:200]


def confronta_fonti(prima, dopo):
    """(entrate, uscite): [(azienda, motivo)] confrontando lo stato 'collegata' nei due registri."""
    a = {v["azienda"] for v in prima if v.get("stato") == "collegata"}
    d = {v["azienda"]: v for v in dopo}
    entrate = sorted((n_, motivo_fonte(v)) for n_, v in d.items() if v.get("stato") == "collegata" and n_ not in a)
    uscite = sorted((n_, motivo_fonte(d[n_]) if n_ in d else "tolta dal registro") for n_ in a if d.get(n_, {}).get("stato") != "collegata")
    return entrate, uscite


def fonti_cambiate():
    from datetime import datetime, timedelta
    from zoneinfo import ZoneInfo
    # dal report di ieri sera (20:43) ad adesso, anche se il giro della notte è stato bloccato
    ieri_sera = (datetime.now(ZoneInfo("Europe/Rome")) - timedelta(days=1)).replace(hour=20, minute=43, second=0, microsecond=0).isoformat()
    sha = git("log", "-1", "--format=%H", f"--before={ieri_sera}", "--", "data/registro_fonti.yaml").strip()
    if not sha:
        return "\n**Fonti entrate e uscite:** confronto non disponibile."
    prima = yaml.safe_load(git("show", f"{sha}:data/registro_fonti.yaml"))
    dopo = yaml.safe_load((RADICE / "data/registro_fonti.yaml").read_text(encoding="utf-8"))
    entrate, uscite = confronta_fonti(prima, dopo)
    if not entrate and not uscite:
        return "\n**Fonti:** nessuna entrata e nessuna uscita da ieri sera."
    righe = lambda xs: "\n".join(f"- {a}: {m}" for a, m in xs) or "- nessuna"
    return f"\n**Fonti entrate da ieri sera: {len(entrate)}**\n\n{righe(entrate)}\n\n**Fonti uscite da ieri sera: {len(uscite)}**\n\n{righe(uscite)}"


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
    k = composizione(annunci, qual)
    out.append(riga_crescita(oggi, k["lavori"], giorni, n) + "\n")
    out.append(f"**Lavori {n(k['lavori'])}** (di cui {n(k['vecchi'])} aperti da più di 3 mesi); qualificati {n(k['qualificati'])}; concorsi {n(k['concorsi'])}; stage {n(k['stage'])}. L'obiettivo conta solo i lavori.\n")
    out.append(f"**{n(len(annunci))} annunci pubblicati**, {n(len(nuovi))} nuovi rispetto al {ieri['aggiornato'][8:]}/{ieri['aggiornato'][5:7] if ieri else '–'}"
               + (f" ({n(len(ieri['annunci']))} il giorno prima)." if ieri else "."))
    fu = RADICE / "data/usciti.json"
    us = json.loads(fu.read_text()) if fu.exists() else None
    if us and us.get("data") == oggi:
        out.append(f"\n**Usciti oggi: {n(us['usciti'])}**, per causa: " + "; ".join(f"{c} {n(k)}" for c, k in us["perCausa"].items()) + "."
                   + (f" ({us['ricostruito'].split(':')[0]}.)" if us.get("ricostruito") else ""))
    else:
        out.append("\n**Usciti oggi:** non disponibile (il giro di oggi non ha scritto data/usciti.json).")

    # fonti entrate e uscite rispetto al report di ieri, con il motivo (richiesta di Christian del 22/12, 01:40:
    # la regola sulle fonti è chiusa, si applica senza chiedere e qui si mette solo l'elenco)
    out.append(fonti_cambiate())

    # annunci sicuri e a rischio secondo le condizioni d'uso lette (campo "condizioni" del registro; richiesta del 22/12)
    reg_c = yaml.safe_load((RADICE / "data/registro_fonti.yaml").read_text(encoding="utf-8"))
    cond = {f["azienda"]: f.get("condizioni") for f in reg_c if f.get("stato") == "collegata"}
    # condizioni non lette o non trovate: né sicuri né a rischio
    def gruppo(a):
        return {"limiti": "rischio", "nessun_limite": "sicuri"}.get(cond.get(a.get("tramite") or a["azienda"]) or cond.get(a["azienda"]), "verificare")
    cg = Counter(gruppo(a) for a in annunci)
    cn = Counter(gruppo(a) for a in nuovi)
    tot = max(1, len(annunci))
    out.append(f"\n**Sicuri: {n(cg['sicuri'])}** ({pc(cg['sicuri'] / tot)}, {n(cn['sicuri'])} nuovi): condizioni d'uso lette, nessun divieto trovato."
               + f"\n**A rischio: {n(cg['rischio'])}** ({pc(cg['rischio'] / tot)}, {n(cn['rischio'])} nuovi): le condizioni limitano uso, copia, lettura automatica o link; mostriamo solo fatti e link."
               + f"\n**Da verificare: {n(cg['verificare'])}** ({pc(cg['verificare'] / tot)}, {n(cn['verificare'])} nuovi): condizioni non trovate o non leggibili, quindi né sicuri né a rischio.")

    # proiezione al 18/1 al ritmo netto degli ultimi 7 giorni. I giorni prima del 17/12 erano di avvio (dati di prova,
    # poi la pulizia di Adzuna): non contano. Accanto, il ritmo "organico" (nuovi meno scaduti alla fonte) dai file
    # data/usciti.json dei giorni passati, che non risente degli eventi una tantum.
    INIZIO_REGIME = "2026-12-17"
    conteggi = {}; nuovi_g = {}
    for sha in git("log", "--format=%H", "--since=10 days ago", "--", "data/jobs.json").split():
        try:
            j = json.loads(git("show", f"{sha}:data/jobs.json"))
        except Exception:
            continue
        conteggi.setdefault(j["aggiornato"], len(j["annunci"]))  # git log va dal più recente: resta l'ultima versione del giorno
    conteggi[oggi] = len(annunci)
    giorni_dati = sorted(d for d in conteggi if d >= INIZIO_REGIME and (date.fromisoformat(oggi) - date.fromisoformat(d)).days <= 7)
    proiezione = None
    if len(giorni_dati) >= 2:
        g0, g1 = giorni_dati[0], giorni_dati[-1]
        passati = (date.fromisoformat(g1) - date.fromisoformat(g0)).days
        proiezione = (g0, g1, passati, (conteggi[g1] - conteggi[g0]) / passati)
    organico = []
    for sha in git("log", "--format=%H", "--since=8 days ago", "--", "data/usciti.json").split():
        try:
            u = json.loads(git("show", f"{sha}:data/usciti.json"))
        except Exception:
            continue
        if u.get("ricostruito") or any(x["data"] == u["data"] for x in organico):
            continue
        scaduti = sum(k for c, k in u["perCausa"].items() if c.startswith("non più alla fonte"))
        organico.append({"data": u["data"], "netto": u["nuovi"] - scaduti})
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
    tutte = sorted(glob.glob(str(RADICE / "data/verifica/misura-cifre-*.json")))
    for nome, cifre in (("gruppo di riferimento", [f for f in tutte if "-nuovo-" not in f]), ("annunci mai visti, aziende diverse", [f for f in tutte if "-nuovo-" in f])):
        if not cifre:
            continue
        m = max((json.loads(Path(f).read_text()) for f in cifre), key=lambda x: (x["data"], x["campione"]))
        out.append(f"- Cifre, {nome}: {pc(m['pesato'])} pesato ({m['errori']} su {m['annunci']}, pubblicato del {m['data']}); limite 2%.")
        dm = due_misure(m)
        out.append(f"  - cifra sbagliata (numero, periodo, minimo o massimo, variabile compreso): {pc(dm['cifra']['pesato'])} pesato, {dm['cifra']['errori']} su {m['annunci']};")
        out.append(f"  - etichetta lordo sbagliata: {pc(dm['etichetta']['pesato'])} pesato, {dm['etichetta']['errori']} su {m['annunci']}. Il limite vale sulle due insieme.")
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
                   + "; ".join(f"{'⚠️ ' if k in att else ''}{k} {pc(r['tasso'])} (soglia {pc(r.get('sogliaSulSet', soglie.get(k, r['tasso'])))})" for k, r in ris.items() if r.get("tasso") is not None) + ".")
        if cam:
            out.append(f"- Annunci del set di riferimento cambiati alla fonte, fuori dalla misura finché non si rietichettano: {len(cam)}.")

    # checklist e obiettivi
    lavori = [a for a in annunci if not a.get("stage")]
    sud = sum(1 for a in lavori if a.get("regione") in SUD)
    q = sum(1 for a in lavori if a.get("area") in qual)
    tot, q_sud, q_q, come = len(lavori), sud / len(lavori), q / len(lavori), "solo lavori, senza stage"
    # obiettivi contati sugli annunci con il tetto nuovo alle agenzie (decisione del 21/12): prima che sia attivo, la simulazione
    sim = RADICE / f"data/verifica/simula-tetto-{oggi}.json"
    if regole.get("tettoNuovoDal") and oggi < regole["tettoNuovoDal"] and sim.exists():
        t = json.loads(sim.read_text())
        tot, q_sud, q_q, come = t["dopo"], t["sud"]["quotaDopo"], t["qualificati"]["quotaDopo"], "con il tetto nuovo simulato"
    out.append("\n## Checklist del lancio\n")
    out.append(f"- [{'x' if tot >= 4000 else ' '}] Almeno 4.000 annunci verificati ({n(tot)}, {come})")
    out.append("- [ ] Qualità sotto le soglie alla cieca (cifre 2%, settori, luoghi, contratto, modalità e orario 5%): vedi sopra")
    out.append(f"- [ ] Cloudflare Pages, dominio e statistiche attivi: **in corso** ({stato_dominio()})")
    out.append("- [ ] Controllo indipendente su 30 annunci")
    out.append("- [ ] Giro da utente di Christian")
    al_lancio = (date(2027, 1, 18) - date.fromisoformat(oggi)).days
    out.append("\n## Proiezione al 18/1\n")
    if proiezione:
        g0, g1, passati, ritmo = proiezione
        stima = round(tot + ritmo * al_lancio)
        out.append(f"- Ritmo netto: {ritmo:+.0f} annunci al giorno (dal {g0[8:]}/{g0[5:7]} al {g1[8:]}/{g1[5:7]}, {passati} giorni"
                   + (": i dati a regime partono dal 17/12" if passati < 7 else "") + "). A questo ritmo il 18/1: circa "
                   + f"**{n(max(0, stima))} annunci** ({come}).")
        out.append("  Il ritmo netto comprende eventi una tantum (regole più severe, controllo delle cifre, fonti bloccate, tetto alle agenzie).")
    if organico:
        rit_org = sum(x["netto"] for x in organico) / len(organico)
        out.append(f"- Ritmo organico (nuovi meno scaduti alla fonte, {len(organico)} giorni): {rit_org:+.0f} al giorno → il 18/1 circa **{n(max(0, round(tot + rit_org * al_lancio)))} annunci**.")
    else:
        out.append("- Ritmo organico (nuovi meno scaduti alla fonte): da domani, quando il giro registra le cause di uscita.")
    out.append(f"- Per arrivare a 4.000 il 18/1 servono **{n(max(0, round((4000 - tot) / al_lancio)))} annunci netti in più al giorno** per {al_lancio} giorni (partendo da {n(tot)}).")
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
