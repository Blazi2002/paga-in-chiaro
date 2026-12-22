"""Grafici del report, generati dai dati reali (report/dati.py). Ogni grafico ha titolo, unità, fonte e data."""
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib import font_manager  # noqa: E402

INCHIOSTRO = "#1d2733"
BLU = "#264f86"
BLU_CHIARO = "#9db4d3"
GRIGIO = "#8b96a5"
GRIGIO_CHIARO = "#dfe3e8"
ARANCIO = "#c4541b"
VERDE = "#2f7d5b"

for nome in ("Inter", "DejaVu Sans"):
    if any(nome in f.name for f in font_manager.fontManager.ttflist):
        plt.rcParams["font.family"] = nome
        break
plt.rcParams.update({
    "font.size": 9, "axes.edgecolor": GRIGIO, "axes.labelcolor": INCHIOSTRO, "xtick.color": INCHIOSTRO,
    "ytick.color": INCHIOSTRO, "axes.spines.top": False, "axes.spines.right": False, "svg.fonttype": "none",
})

LARGO = 6.9  # pollici: la larghezza utile della pagina A4 con i margini del report


def data_it(iso):
    a, m, g = iso[:10].split("-")
    return f"{int(g)}/{int(m)}/{a}"


def migliaia(n):
    return f"{n:,.0f}".replace(",", ".")


def cornice(fig, titolo, sottotitolo, fonte):
    fig.text(0.0, 1.0, titolo, ha="left", va="top", fontsize=11.5, fontweight="bold", color=INCHIOSTRO, transform=fig.transFigure)
    # sottotitolo a distanza fissa dal titolo (0,22 pollici), qualunque sia l'altezza del grafico
    fig.text(0.0, 1.0 - 0.22 / fig.get_figheight(), sottotitolo, ha="left", va="top", fontsize=8.5, color=GRIGIO, transform=fig.transFigure)
    fig.text(0.0, -0.035, fonte, ha="left", va="top", fontsize=7.2, color=GRIGIO, transform=fig.transFigure, wrap=True)


def salva(fig, cartella, nome):
    p = Path(cartella) / f"{nome}.svg"
    fig.savefig(p, bbox_inches="tight", pad_inches=0.05)
    plt.close(fig)
    return p.name


def barre_orizzontali(ax, etichette, valori, colori, formato=migliaia, massimo=None):
    y = range(len(etichette))[::-1]
    ax.barh(list(y), valori, color=colori, height=0.68)
    ax.set_yticks(list(y), etichette)
    ax.tick_params(axis="y", length=0)
    ax.spines["left"].set_visible(False)
    ax.xaxis.grid(True, color=GRIGIO_CHIARO, linewidth=0.6)
    ax.set_axisbelow(True)
    m = massimo or max(valori)
    for yy, v in zip(y, valori):
        ax.text(v + m * 0.01, yy, formato(v), va="center", fontsize=8, color=INCHIOSTRO)
    ax.set_xlim(0, m * 1.12)


def genera(d, cartella):
    cartella = Path(cartella)
    cartella.mkdir(parents=True, exist_ok=True)
    giorno = data_it(d["aggiornato"])
    fonte_jobs = f"Fonte: data/jobs.json, annunci pubblicati il {giorno} (giro notturno e ripubblicazioni dello stesso giorno)."
    out = {}

    # 1. annunci per settore
    fig, ax = plt.subplots(figsize=(LARGO, 4.6))
    fig.subplots_adjust(top=0.86, bottom=0.1)
    et = [s for s, _ in d["settori"]]
    va = [n for _, n in d["settori"]]
    barre_orizzontali(ax, et, va, [BLU if s in d["qualificati"] else BLU_CHIARO for s in et])
    ax.set_xlabel("annunci pubblicati")
    cornice(fig, "Annunci per settore", f"Tutti gli annunci, compresi stage e aperti da più di 3 mesi, {giorno}. Blu scuro: i 7 settori qualificati ({migliaia(d['n_qualificati'])} annunci).", fonte_jobs)
    out["settori"] = salva(fig, cartella, "settori")

    # 2. annunci per regione
    fig, ax = plt.subplots(figsize=(LARGO, 4.9))
    fig.subplots_adjust(top=0.87, bottom=0.1)
    et = [r for r, _ in d["regioni"]]
    va = [n for _, n in d["regioni"]]
    barre_orizzontali(ax, et, va, [GRIGIO if r in ("Non indicata", "Italia (da remoto)") else BLU for r in et])
    ax.set_xlabel("annunci pubblicati")
    cornice(fig, "Annunci per regione", f"Numero di annunci, {giorno}. In grigio: luogo non indicato e lavori da remoto senza sede.", fonte_jobs)
    out["regioni"] = salva(fig, cartella, "regioni")

    # 3. dirette vs agenzie per settore
    fig, ax = plt.subplots(figsize=(LARGO, 4.6))
    fig.subplots_adjust(top=0.86, bottom=0.1)
    righe = d["dirette_agenzie"]
    y = list(range(len(righe)))[::-1]
    dir_ = [r[1] for r in righe]
    age = [r[2] for r in righe]
    ax.barh(y, dir_, color=BLU, height=0.68, label="aziende dirette")
    ax.barh(y, age, left=dir_, color=ARANCIO, height=0.68, label="tramite agenzia")
    ax.set_yticks(y, [r[0] for r in righe])
    ax.tick_params(axis="y", length=0)
    ax.spines["left"].set_visible(False)
    ax.xaxis.grid(True, color=GRIGIO_CHIARO, linewidth=0.6)
    ax.set_axisbelow(True)
    m = max(a + b for a, b in zip(dir_, age))
    for yy, a, b in zip(y, dir_, age):
        quota = b / (a + b) * 100 if a + b else 0
        ax.text(a + b + m * 0.01, yy, f"{migliaia(a + b)}  ({quota:.0f}% agenzie)", va="center", fontsize=7.6, color=INCHIOSTRO)
    ax.set_xlim(0, m * 1.3)
    ax.set_xlabel("annunci pubblicati")
    ax.legend(loc="lower right", frameon=False, fontsize=8)
    cornice(fig, "Aziende dirette e agenzie, per settore",
            f"Numero di annunci, {giorno}. Tetto alle agenzie: {d['tetti']['qualificati']:.0%} nei settori qualificati, {d['tetti']['agenzie']:.0%} negli altri.",
            fonte_jobs)
    out["agenzie"] = salva(fig, cartella, "agenzie")

    # 4. RAL mediana per settore
    fig, ax = plt.subplots(figsize=(LARGO, 4.6))
    fig.subplots_adjust(top=0.86, bottom=0.1)
    righe = d["ral_mediana"]
    et = [f"{s}  (n={n})" for s, _, n in righe]
    va = [v / 1000 for _, v, _ in righe]
    barre_orizzontali(ax, et, va, [BLU if s in d["qualificati"] else BLU_CHIARO for s, _, _ in righe],
                      formato=lambda v: f"{v:.1f}".replace(".", ",") + " K€")
    med, n = d["ral_mediana_tutti"]
    ax.axvline(med / 1000, color=ARANCIO, linewidth=1, linestyle="--")
    ax.text(med / 1000, -0.9, f" mediana di tutti: {med / 1000:.1f} K€".replace(".", ","), color=ARANCIO, fontsize=7.6, va="center")
    ax.set_xlabel("RAL lorda annua, migliaia di euro")
    cornice(fig, "RAL mediana per settore",
            f"Migliaia di euro lordi all'anno, {giorno}. Punto medio della fascia; esclusi stage e part-time ({migliaia(n)} annunci).",
            fonte_jobs + " n = annunci usati per il calcolo.")
    out["ral"] = salva(fig, cartella, "ral")

    # 5. top 15 aziende
    fig, ax = plt.subplots(figsize=(LARGO, 3.9))
    fig.subplots_adjust(top=0.85, bottom=0.12)
    righe = d["top_aziende"]
    barre_orizzontali(ax, [f"{a} (agenzia)" if ag else a for a, _, ag in righe], [n for _, n, _ in righe],
                      [ARANCIO if ag else BLU for _, _, ag in righe])
    ax.set_xlabel("annunci pubblicati")
    cornice(fig, "Le 15 aziende con più annunci", f"Numero di annunci, {giorno}. In arancio le agenzie per il lavoro (contano gli annunci dopo il tetto).", fonte_jobs)
    out["aziende"] = salva(fig, cartella, "aziende")

    # 6. andamento dei giri
    fig, ax = plt.subplots(figsize=(LARGO, 2.9))
    fig.subplots_adjust(top=0.8, bottom=0.17)
    giorni = [data_it(g)[:-5] for g, _, _ in d["andamento"]]
    dir_ = [v["dirette"] for _, v, _ in d["andamento"]]
    age = [v["agenzie"] for _, v, _ in d["andamento"]]
    x = range(len(giorni))
    ax.bar(x, dir_, color=BLU, width=0.6, label="aziende dirette")
    ax.bar(x, age, bottom=dir_, color=ARANCIO, width=0.6, label="tramite agenzia")
    for xx, a, b in zip(x, dir_, age):
        ax.text(xx, a + b + 60, migliaia(a + b), ha="center", fontsize=8)
    ax.set_xticks(list(x), giorni)
    ax.set_ylim(0, max(a + b for a, b in zip(dir_, age)) * 1.18)
    ax.yaxis.grid(True, color=GRIGIO_CHIARO, linewidth=0.6)
    ax.set_axisbelow(True)
    ax.set_ylabel("annunci")
    ax.legend(loc="upper right", frameon=False, fontsize=8, ncol=2)
    cornice(fig, "Annunci pubblicati dopo ogni giro notturno",
            "Numero di annunci per giorno, dal 17/12 (prima erano compresi gli aggregatori, poi tolti). Il calo viene da controlli più severi e da fonti spente.",
            "Fonte: cronologia git di data/stats.json (ultimo giro di ogni giorno).")
    out["andamento"] = salva(fig, cartella, "andamento")

    # 7. qualità: una riga per misura, un pannello per dimensione. Niente linee tra i punti: i campioni sono
    # diversi (dimensione, scelta, criterio), quindi i valori non formano un andamento.
    misure = list(d["misure"]["misure"])
    luoghi = d["misure_luoghi"].get("misura-luoghi-2026-12-21-tutto-prima-pubblicato.json")
    if luoghi:
        misure.append({"data": "2026-12-21b", "dimensione": "luoghi", "tasso": luoghi["pesato"], "tipo": "pesato", "annunci": luoghi["annunci"]})
    ul = d.get("luoghi_ultima")
    if ul:
        misure.append({"data": ul["il"][:10], "etichetta": f"{ul['il'][8:10]}/{ul['il'][5:7]}", "set": "riferimento", "dimensione": "luoghi", "tasso": ul["pesato"], "tipo": "pesato", "annunci": ul["annunci"]})
    finale = d["confronti_settori"][2][1] if len(d["confronti_settori"]) > 2 else {}
    son = next((v for k, v in finale.items() if "sonnet" in k), None)
    if son:
        misure.append({"data": "2026-12-21b", "dimensione": "settori", "tasso": son[0], "tipo": "pesato", "annunci": son[3], "nuovo": True})
    for m in d.get("misure_cifre", []):
        misure.append(m)
    TIPI = {  # che campione è: colore e forma
        "verifica": ("verifica a caso sul pubblicato", GRIGIO, "o"),
        "cieca": ("campione nuovo alla cieca", BLU, "s"),
        "riferimento": ("set di riferimento alla cieca (299–300)", ARANCIO, "D"),
    }
    def tipo_di(m):
        if m.get("set"):
            return m["set"]
        return {"2026-12-19": "verifica", "2026-12-20a": "verifica", "2026-12-21b": "riferimento"}.get(m["data"], "cieca")
    def riga_di(m):
        g = {"2026-12-19": "19/12", "2026-12-20a": "20/12 matt.", "2026-12-20b": "20/12 sera", "2026-12-21": "21/12 matt.", "2026-12-21b": "21/12 pom."}.get(m["data"], m.get("etichetta", m["data"]))
        return f"{g} ({m['annunci']})"
    pannelli = [("cifre", "Cifre", "obiettivo 2%", 2, "19/12: solo la cifra. Dal 21/12 conta anche\nl'etichetta lordo/netto (più severo)."),
                ("settori", "Settori", "obiettivo 5%", 5, "Pesato sul peso dei settori.\n21/12 pom.: metodo con Sonnet, in produzione dal 22/12."),
                ("luoghi", "Luoghi", "obiettivo 5%", 5, "19/12: giusto se coincide la provincia.\nDal 20/12: deve coincidere il comune (più severo)."),
                ("modalita", "Modalità di lavoro", "obiettivo 5%", 5, "In sede, ibrido o da remoto.\n ")]
    fig, assi = plt.subplots(2, 2, figsize=(LARGO, 6.0))
    fig.subplots_adjust(top=0.78, bottom=0.12, hspace=0.9, wspace=0.45, left=0.13, right=0.97)
    for ax, (chiave, nome, obiettivo, soglia, nota) in zip(assi.flat, pannelli):
        righe = sorted([m for m in misure if m["dimensione"] == chiave], key=lambda m: m["data"])
        ys = list(range(len(righe)))[::-1]
        for y, m in zip(ys, righe):
            _, col, forma = TIPI[tipo_di(m)]
            v = m["tasso"] * 100
            ax.hlines(y, 0, v, color=col, linewidth=1.2, alpha=0.5)
            ax.scatter([v], [y], color=col, marker=forma, s=30, zorder=3)
            ax.text(v + 0.6, y, f"{v:.1f}%".replace(".", ","), va="center", fontsize=7.4, color=INCHIOSTRO)
        ax.set_yticks(ys, [riga_di(m) for m in righe], fontsize=7.4)
        ax.set_ylim(-0.75, max(len(righe), 1) - 0.4)
        ax.axvline(soglia, color=INCHIOSTRO, linewidth=0.9, linestyle="--")
        ax.text(soglia + 0.3, -0.62, obiettivo, fontsize=6.6, color=INCHIOSTRO, va="bottom")
        ax.set_xlim(0, 25)
        ax.xaxis.grid(True, color=GRIGIO_CHIARO, linewidth=0.6)
        ax.set_axisbelow(True)
        ax.tick_params(axis="x", labelsize=7.2)
        ax.set_title(nome, loc="left", fontsize=9.5, fontweight="bold", color=INCHIOSTRO, pad=24)
        ax.text(0, 1.02, nota, transform=ax.transAxes, fontsize=6.4, color=GRIGIO, va="bottom", linespacing=1.25)
        if not righe:
            ax.text(12.5, 0, "non disponibile", ha="center", va="center", fontsize=8, color=GRIGIO)
    from matplotlib.lines import Line2D
    fig.legend(handles=[Line2D([], [], color=c, marker=f, linestyle="", markersize=5.5, label=t) for t, c, f in TIPI.values()],
               loc="upper left", bbox_to_anchor=(0.0, 0.915), ncol=3, frameon=False, fontsize=7.4)
    fig.text(0.5, 0.045, "annunci con errore, %  (tra parentesi: annunci nel campione)", ha="center", fontsize=7.6, color=INCHIOSTRO)
    cornice(fig, "Tasso d'errore: una misura per riga, campioni diversi",
            "Ogni riga è un campione diverso (dimensione, scelta e criterio): le righe non formano un andamento nel tempo.",
            "Fonte: report/misure-qualita.json (docs/verifica-2026-12-19.md, docs/stato-lavori.md), data/verifica/misura-*.json.")
    out["qualita"] = salva(fig, cartella, "qualita")

    # 8. confronto metodi settori
    vecchio = d["settori_set_vecchio"]
    cieco = {}
    for _, e in d["confronti_settori"][:3]:
        cieco.update(e)
    rivisto = d["confronti_settori"][-1][1]

    def cerca(e, parola):
        for k, v in e.items():
            if parola in k:
                return v[0] * 100
        return None
    metodi = [("Solo regole", "regole attuali"), ("Reparto\n+ regole", "reparto + regole"), ("Reparto + AI\n(Haiku)", "haiku"),
              ("Reparto + AI\n(Sonnet)", "sonnet"), ("Reparto + AI\n(Opus)", "opus")]
    serie = [("Set vecchio (277), 21/12", vecchio, BLU_CHIARO), ("Set nuovo (299), alla cieca", cieco, BLU), ("Set nuovo, dopo la revisione di 6 etichette", rivisto, GRIGIO)]
    fig, ax = plt.subplots(figsize=(LARGO, 3.6))
    fig.subplots_adjust(top=0.82, bottom=0.2)
    larghezza = 0.26
    for i, (nome, e, colore) in enumerate(serie):
        if e is vecchio:
            vals = [cerca(e, "regole attuali"), cerca(e, "reparto + regole"), cerca(e, "AI"), None, None]
        else:
            vals = [cerca(e, "regole attuali"), cerca(e, "reparto + regole"), cerca(e, "haiku"), cerca(e, "sonnet"), cerca(e, "opus")]
        for j, v in enumerate(vals):
            if v is None:
                continue
            xx = j + (i - 1) * larghezza
            ax.bar(xx, v, width=larghezza, color=colore)
            ax.text(xx, v + 0.3, f"{v:.1f}".replace(".", ","), ha="center", fontsize=6.6)
    handles = [plt.Rectangle((0, 0), 1, 1, color=c) for _, _, c in serie]
    ax.legend(handles, [s[0] for s in serie], loc="upper right", frameon=False, fontsize=7.4)
    ax.axhline(5, color=INCHIOSTRO, linewidth=0.9, linestyle="--")
    ax.text(-0.45, 5.4, "obiettivo 5%", fontsize=7.2)
    ax.set_xticks(range(len(metodi)), [m for m, _ in metodi], fontsize=7.6)
    ax.set_ylabel("errori pesati, %")
    ax.yaxis.grid(True, color=GRIGIO_CHIARO, linewidth=0.6)
    ax.set_axisbelow(True)
    cornice(fig, "Settori: errori per metodo e per modello AI",
            "Percentuale pesata di annunci con il settore sbagliato, sui set di riferimento etichettati a mano.",
            "Fonte: data/verifica/misura-settori-2026-12-21.json e versioni di data/verifica/misura-settori-2026-12-21-confronto.json (21/12/2026).")
    out["metodi"] = salva(fig, cartella, "metodi")
    return out
