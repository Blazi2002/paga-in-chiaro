"""Paga in chiaro – Report di progetto (PDF).

Uso:  npm run report        (oppure: python3 report/genera.py)
Esce: report/out/Paga-in-chiaro-Report-di-progetto-<data>.pdf, più report/out/dati-usati.md.
La cartella report/out non va nel repository né nel sito: il PDF si manda a mano.

Serve: Python 3 con matplotlib, PyYAML, WeasyPrint; Graphviz (dot); Node con Playwright e Google Chrome
per gli screenshot del sito (costruito in locale con scripts/prepara-sito.mjs, nessuna rete esterna).
Tutti i numeri vengono da report/dati.py (file del repository e cronologia git); le misure di qualità fatte
a mano sono in report/misure-qualita.json con la loro fonte.
"""
import datetime
import html
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

QUI = Path(__file__).resolve().parent
RADICE = QUI.parent
sys.path.insert(0, str(QUI))
import dati as modulo_dati  # noqa: E402
import diagrammi  # noqa: E402
import grafici  # noqa: E402
from misure import due_misure, stato_dominio  # noqa: E402

data_it = grafici.data_it

MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"]


import subprocess as _sp


def ora_dati():
    """Ora italiana dell'ultimo salvataggio dei dati fatto dal giro notturno, dalla cronologia (non scritta a mano)."""
    from datetime import datetime
    from zoneinfo import ZoneInfo
    t = _sp.run(["git", "log", "-1", "--author=paga-in-chiaro-bot", "--grep=^Annunci aggiornati", "--format=%cI", "--", "data/jobs.json"], capture_output=True, text=True, cwd=RADICE).stdout.strip()
    return datetime.fromisoformat(t).astimezone(ZoneInfo("Europe/Rome")).strftime("%-H:%M") if t else "ora non registrata"


def n(x):
    return f"{x:,.0f}".replace(",", ".")


def pc(x, cifre=1):
    return f"{x * 100:.{cifre}f}".replace(".", ",") + "%"


def eur(x, cifre=2):
    return f"{x:,.{cifre}f}".replace(",", "X").replace(".", ",").replace("X", ".") + " $"


def data_lunga(iso):
    a, m, g = (int(v) for v in iso[:10].split("-"))
    return f"{g} {MESI[m - 1]} {a}"


def e(t):
    return html.escape(str(t))


STATI = {
    "collegata": "Letta ogni notte: annunci pubblicati",
    "in_attesa": "Lecita, ma oggi senza annunci con la RAL, oppure spenta in attesa di un controllo",
    "da_fare": "Trovata, da configurare o da controllare (condizioni d'uso)",
    "bloccata": "Il sito ci ha fermato (403, verifica anti-bot o 429 ripetuti): non si riprova",
    "vietata_tos": "Le condizioni d'uso vietano la lettura automatica: spenta",
    "esclusa": "Esclusa per scelta (es. un gruppo escluso per conflitto di interessi, doppioni, lavori all'estero)",
    "portale_non_trovato": "Nessuna pagina carriere leggibile trovata",
}


def costruisci(d, cartella, figure):
    oggi = data_lunga(d["aggiornato"])
    giro = d["giro"]
    tot = d["totale"]
    q_ag = d["n_agenzie"] / tot
    med, n_med = d["ral_mediana_tutti"]
    luoghi_prima = d["misure_luoghi"].get("misura-luoghi-2026-12-21-tutto-prima-pubblicato.json", {})
    luoghi = d["luoghi_ultima"] or luoghi_prima
    luoghi_prova = d["luoghi_ultima_prova"]
    comp = d["composizione"]
    oltre = [(r[0], r[2] / (r[1] + r[2])) for r in d["dirette_agenzie"] if r[1] + r[2] and r[2] / (r[1] + r[2]) > (d["tetti"]["qualificati"] if r[0] in d["qualificati"] else d["tetti"]["agenzie"]) + 0.0005]
    nota_tetto = ("" if not oltre else "<p class='nota'>Oltre il tetto: " + e(", ".join(f"{s} {pc(q, 0)}" for s, q in sorted(oltre, key=lambda x: -x[1])))
                  + ". Il tetto si calcolava prima che l'AI correggesse il settore degli annunci. Dal giro del 23/12 si calcola sul settore che va online e si ricontrolla alla fine.</p>")
    def misure_cifre(m):
        x = due_misure(m)
        return (f"cifra sbagliata {pc(x['cifra']['pesato'])} ({x['cifra']['errori']} su {m['annunci']}), etichetta lordo sbagliata {pc(x['etichetta']['pesato'])} ({x['etichetta']['errori']} su {m['annunci']})")
    conf = d["confronti_settori"]
    cieco = {}
    for _, es in conf[:3]:
        cieco.update(es)
    son = next(v for k, v in cieco.items() if "sonnet" in k)
    opu = next(v for k, v in cieco.items() if "opus" in k)
    hai = next(v for k, v in cieco.items() if "haiku" in k)
    regole_nuovo = cieco["regole attuali"]
    stati = dict(d["stati"])
    collegate = stati.get("collegata", 0)
    nuovi = d["nuovi_per_giorno"]
    ultimi_nuovi = [v for _, v in nuovi[-2:]]
    quota_ai = d["ai_titoli_cache"] / tot
    stima = [v * 30 * quota_ai * d["sonnet_per_titolo"] for v in ultimi_nuovi]
    arretrato = d["ai_titoli_cache"] * d["sonnet_per_titolo"]
    andamento = d["andamento"]
    reg = dict(d["regioni"])
    sud = sum(reg.get(r, 0) for r in ("Abruzzo", "Molise", "Campania", "Puglia", "Basilicata", "Calabria", "Sicilia", "Sardegna"))

    def figura(nome, didascalia="", classe=""):
        return f'<figure class="{classe}"><img src="{figure[nome]}">{f"<figcaption>{didascalia}</figcaption>" if didascalia else ""}</figure>'

    righe_stati = "".join(
        f"<tr><td>{e(s)}</td><td class='num'>{n(v)}</td><td>{e(STATI.get(s, ''))}</td></tr>" for s, v in d["stati"])
    righe_ats = ", ".join(f"{e(a)} {v}" for a, v in d["collegate_ats"][:8])
    # --- cifre (misura alla cieca) e sospesi ---
    mc = d.get("misura_cifre") or {}
    NOMI_STRATI = {"testo-anno": "testo, all'anno", "testo-mese": "testo, al mese", "testo-ora": "testo, all'ora",
                   "campo-anno": "campo, all'anno", "campo-mese": "campo, al mese", "campo-ora": "campo, all'ora"}
    righe_cifre = "".join(f"<tr><td>{e(NOMI_STRATI.get(k, k))}</td><td class='num'>{v['annunci']}</td><td class='num'>{v['errori']}</td></tr>"
                          for k, v in sorted(mc.get("perStrato", {}).items(), key=lambda x: -x[1]["annunci"]))
    MOTIVI = {"campo_testo": "campo e testo con cifre diverse", "fino_a": "“fino a” / “up to”", "variabile_bonus": "variabile o bonus",
              "provvigioni": "provvigioni o commissioni", "ote": "OTE / on target", "altro": "altro"}
    sc = d.get("sospesi_conteggi") or []
    ult = sc[-1] if sc else {}
    giorni_s = [c["data"] for c in sc]
    pg = ult.get("perGruppo", {"agenzie": {}, "dirette": {}})
    prec = sc[-2] if len(sc) > 1 else None
    righe_sosp = "".join(
        f"<tr><td>{e(MOTIVI.get(k, k))}</td><td class='num'>{n(pg['agenzie'].get(k, 0))}</td><td class='num'>{n(pg['dirette'].get(k, 0))}</td>"
        + (f"<td class='num'>{n(prec['perMotivo'].get(k, 0))}</td>" if prec else "") + "</tr>"
        for k in sorted(ult.get("perMotivo", {}), key=lambda k: -ult["perMotivo"][k]))
    tg = ult.get("totaleGruppo", {})
    tot_sosp = f"<td class='num'>{n(tg.get('agenzie', 0))}</td><td class='num'>{n(tg.get('dirette', 0))}</td>" + (f"<td class='num'>{n(prec['totale'])}</td>" if prec else "")
    testa_sosp = (f"<th class='num'>Agenzie {e(data_it(ult['data'])[:5]) if ult else ''}</th><th class='num'>Dirette</th>"
                  + (f"<th class='num'>Tutti {e(data_it(prec['data'])[:5])}</th>" if prec else ""))
    fonti_sosp = ", ".join(f"{e(f['fonte'])} {n(f['totale'])}" for f in ult.get("perFonte", [])[:6])
    ct = ult.get("campoTestoPerPeriodo", {})
    stesso_periodo = sum(v for k, v in ct.items() if k.split(", testo ")[0].replace("campo ", "") == k.split(", testo ")[-1])
    ctl = d.get("sospesi_controllo")
    if ctl and ctl.get("riepilogo"):
        r = ctl["riepilogo"]
        pgr = r.get("perGruppo", {})
        parti = []
        for gr, nome in (("dirette", "aziende dirette"), ("agenzie", "agenzie")):
            x = pgr.get(gr)
            if x:
                parti.append(f"{nome}: <b>{x['giusti']} giusti su {x['controllati']}</b>" + (f" ({e(', '.join(x['fonti']))})" if x.get("fonti") else ""))
        testo_controllo = (f"Controllo a mano di {r['controllati']} sospesi del {e(data_it(ctl['data']))} sulla pagina originale, metà agenzie e metà aziende dirette: "
                           + "; ".join(parti) + f". Pesato su gruppo e motivo: {pc(r.get('pesato', r['giusti'] / r['controllati']))} giusti da pubblicare. " + e(r.get("conclusione", "")))
    else:
        testo_controllo = ("Controllo a mano di 50 sospesi sulla pagina originale (25 di agenzie, 25 di aziende dirette): dopo il giro del 22/12, "
                           "<b>non disponibile</b> in questa versione.")
    # --- checklist del lancio e obiettivi (docs/decisioni-operative.md) ---
    # per il lancio vale la misura sugli annunci mai visti, non quella sul gruppo di riferimento
    mcd_ = d.get("misura_cifre_nuovo") or d.get("misura_cifre_dopo") or mc
    cifre_err = mcd_.get("pesato") if mcd_ else None
    luoghi_err = luoghi.get("pesato")
    settori_err = son[0] if son else None
    SI, NO, ATT = "<span class='si'>sì</span>", "<span class='no'>no</span>", "<span class='att'>in corso</span>"
    def stato(ok, quasi=False):
        return SI if ok else (ATT if quasi else NO)
    bo = d["base_obiettivi"]
    qual_ok = all(x is not None for x in (cifre_err, luoghi_err, settori_err)) and cifre_err < 0.02 and luoghi_err < 0.05 and settori_err < 0.05
    criteri = [
        ("Qualità sotto le soglie, alla cieca", f"cifre {pc(cifre_err) if cifre_err is not None else 'non disponibile'} (soglia 2%); settori {pc(settori_err) if settori_err is not None else 'non disponibile'} (5%, set di riferimento, metodo in produzione dal 22/12); luoghi {pc(luoghi_err) if luoghi_err is not None else 'non disponibile'} (5%)", stato(qual_ok)),
        ("Almeno 4.000 annunci verificati", f"{n(bo['totale'])} {bo['come']}", stato(bo["totale"] >= 4000)),
        ("Cloudflare Pages, dominio e statistiche attivi", stato_dominio(), ATT),
        ("Controllo indipendente su 30 annunci", "15–16/1 (quello del 20/12 era prima delle correzioni)", NO),
        ("Giro da utente di Christian", "15–16/1", NO),
    ]
    righe_lancio = "".join(f"<tr><td>{e(c)}</td><td>{x}</td><td>{st_}</td></tr>" for c, x, st_ in criteri)
    veri = sum(1 for *_, st_ in criteri if st_ == SI)
    quota_sud, quota_q, tot_bo = bo["quota_sud"], bo["quota_q"], bo["totale"]
    manca = lambda meta: n(max(0, meta - tot_bo)) + " annunci" if tot_bo < meta else "raggiunto"
    punti = lambda meta, q: f"{(meta - q) * 100:.1f} punti".replace(".", ",") if q < meta else "raggiunto"
    obiettivi = [("Annunci verificati: base", "6.000", n(tot_bo), manca(6000)),
                 ("Annunci verificati: ambizioso", "10.000", n(tot_bo), manca(10000)),
                 ("Sud e isole", "15%", pc(quota_sud), punti(0.15, quota_sud)),
                 ("Settori qualificati", "50%", pc(quota_q), punti(0.5, quota_q))]
    righe_obiettivi = "".join(f"<tr><td>{e(a)}</td><td class='num'>{b}</td><td class='num'>{c}</td><td class='num'>{e(dd)}</td></tr>" for a, b, c, dd in obiettivi)
    tt = d.get("simula_tetto")
    if tt:
        testo_tetto = (f"Tetto nuovo alle agenzie (5% nei settori qualificati, 15% negli altri, massimo 10% sul totale), attivo dal giro del 22/12: sul pubblicato del {e(data_it(tt['data']))} "
                       f"si perdono <b>{n(tt['persi'])} annunci</b> su {n(tt['pubblicati'])} (agenzie da {n(tt['agenzie'])} a {n(tt['agenzieDopo'])}), di cui {n(tt['sud']['persi'])} al Sud. "
                       f"Restano solo annunci d'agenzia che dichiarano l'azienda cliente ({n(tt['tenutiConCliente'])}) o il suo settore. Quota Sud da {pc(tt['sud']['quotaPrima'])} a {pc(tt['sud']['quotaDopo'])}, qualificati da {pc(tt['qualificati']['quotaPrima'])} a {pc(tt['qualificati']['quotaDopo'])}.")
    else:
        testo_tetto = ""
    cl = d.get("cambi_lordo")
    if cl:
        testo_lordo = (f"Con la regola nuova {n(cl['daLordoANonIndicato'])} annunci passano da “lordo” a “lordo o netto non indicato” ({e(data_it(cl['prima'])[:5])} → {e(data_it(cl['dopo'])[:5])}): "
                       + e(", ".join(f"{f['fonte']} {f['daLordoANonIndicato']}" for f in cl["perFonte"][:8])) + ".")
    else:
        testo_lordo = "Quanti annunci cambiano etichetta, per fonte: dopo il giro del 22/12, <b>non disponibile</b> in questa versione."
    mcd = d.get("misura_cifre_dopo")
    righe_luoghi = "".join(f"<tr><td>{e(t)}</td><td class='num'>{v}</td></tr>" for t, v in sorted(luoghi.get("perTipo", {}).items(), key=lambda x: -x[1]))
    righe_uso = "".join(
        f"<tr><td>{e(u['il'][:10])}</td><td>{e(u['modello'].replace('claude-', '').replace('-5-5', ' 5.5').title())}</td>"
        f"<td>{'arretrato dei titoli (produzione)' if u.get('file') in (None, 'data/settori-ai.json') else 'confronto dei modelli'}</td>"
        f"<td class='num'>{n(u['titoli'])}</td><td class='num'>{eur(u['costoDollari'], 4)}</td></tr>"
        for u in d["ai_uso"] if u.get("costoDollari"))

    return f"""<!doctype html><html lang="it"><head><meta charset="utf-8">
<title>Paga in chiaro – Report di progetto</title><link rel="stylesheet" href="stile.css"></head><body>

<section class="copertina">
  <div class="marchio">Paga in chiaro</div>
  <h1>Report di progetto</h1>
  <p class="data">{oggi}</p>
  <div class="numeri-copertina">
    <div><b>{n(tot)}</b><span>annunci con la RAL scritta</span></div>
    <div><b>{n(d['n_aziende'])}</b><span>aziende e agenzie</span></div>
    <div><b>{n(collegate)}</b><span>fonti lette ogni notte</span></div>
  </div>
  <p class="nota-copertina">Dati del giro notturno del {oggi}. Stato del codice: commit {e(d['commit'])} del repository pubblico Blazi2002/paga-in-chiaro.
  Documento interno: i numeri vengono dai file del progetto; l'elenco completo è nell'ultima pagina.</p>
</section>

<nav class="indice">
  <h2>Indice</h2>
  <ol>
    <li><a href="#s1">Sommario esecutivo</a></li>
    <li><a href="#s2">Il prodotto</a></li>
    <li><a href="#s3">Come funziona</a></li>
    <li><a href="#s4">Le fonti e le regole</a></li>
    <li><a href="#s5">I numeri</a></li>
    <li><a href="#s6">La qualità</a></li>
    <li><a href="#s7">Costi</a></li>
    <li><a href="#s8">Rischi e prossimi passi</a></li>
    <li><a href="#s9">Dati usati</a></li>
  </ol>
</nav>

<section id="s1" class="capitolo">
<h2>1. Sommario esecutivo</h2>
<p class="lead"><b>Paga in chiaro</b> è un motore di ricerca di lavoro per l'Italia che mostra <b>solo annunci con lo stipendio scritto</b>.
Ogni scheda mette in evidenza la RAL, poi ruolo, azienda, luogo e modalità; il pulsante “Candidati” porta sempre all'annuncio originale.</p>
<p><b>Perché esiste.</b> Il D.Lgs. 96/2026, in vigore dal 7 giugno 2026, recepisce la direttiva (UE) 2023/970 sulla trasparenza retributiva:
gli annunci di lavoro devono indicare la retribuzione iniziale o la fascia prevista. Molti annunci la scrivono già; Paga in chiaro li raccoglie dai siti ufficiali
delle aziende e li rende confrontabili.</p>
<div class="kpi">
  <div><b>{n(tot)}</b><span>annunci pubblicati il {oggi}</span></div>
  <div><b>{n(med / 1000)}K €</b><span>RAL mediana (lorda annua, {n(n_med)} annunci a tempo pieno)</span></div>
  <div><b>{pc(d['n_qualificati'] / tot, 0)}</b><span>nei 7 settori qualificati ({n(d['n_qualificati'])})</span></div>
  <div><b>{pc(q_ag, 0)}</b><span>tramite agenzia ({n(d['n_agenzie'])}); il resto da aziende dirette</span></div>
  <div><b>{n(giro['letti'])}</b><span>annunci letti stanotte, {n(giro['inItalia'])} in Italia</span></div>
  <div><b>{n(d['n_test'])}</b><span>test automatici, {d['test_falliti']} falliti</span></div>
</div>
<h3>Stato al {oggi}</h3>
<ul>
  <li><b>Conteggio:</b> lavori {n(comp['lavori'])}, di cui qualificati {n(comp['qualificati'])}; concorsi {n(comp['concorsi'])}; stage {n(comp['stage'])}. L'obiettivo dei 4.000 conta solo i lavori.</li>
  <li><b>Il sito funziona</b> ed è aggiornato ogni notte in automatico (avvio esterno alle 3:07; il {oggi} dati pubblicati alle {ora_dati()}).</li>
  <li><b>Settori:</b> il metodo con l'AI (reparto dichiarato + modello Sonnet + regole) sbaglia il {pc(son[0])} sul set di riferimento nuovo, alla cieca,
      contro il {pc(regole_nuovo[0])} delle sole regole. È in produzione dal giro della notte del 22 dicembre.</li>
  <li><b>Luoghi:</b> {pc(luoghi.get('pesato', 0))} di errori pesati sul set di riferimento ({luoghi.get('errori', 0)} su {luoghi.get('annunci', 0)}), contro {pc(luoghi_prima.get('pesato', 0))} il 21/12: <b>{"sotto" if luoghi.get('pesato', 1) < 0.05 else "sopra"} il limite del 5%</b>.
      Sulla metà di prova, mai usata per correggere: {pc(luoghi_prova.get('pesato', 0))}.</li>
  <li><b>Cifre:</b> {('su annunci mai visti di aziende diverse ' + pc(d['misura_cifre_nuovo']['pesato']) + ' di errori pesati (' + str(d['misura_cifre_nuovo']['errori']) + ' su ' + str(d['misura_cifre_nuovo']['annunci']) + '), obiettivo 2%; sul gruppo di riferimento ' + pc(d['misura_cifre_dopo']['pesato']) + ' (' + str(d['misura_cifre_dopo']['errori']) + ' su ' + str(d['misura_cifre_dopo']['annunci']) + '), contro ' + pc(mc.get('pesato', 0)) + ' il 21/12. Sugli annunci mai visti, le due misure separate: ' + misure_cifre(d['misura_cifre_nuovo']) + '. Il limite vale sulle due insieme.') if d.get('misura_cifre_nuovo') and d.get('misura_cifre_dopo') else (pc(mc.get('pesato', 0)) + ' di errori pesati (' + str(mc.get('errori', 0)) + ' su ' + str(mc.get('annunci', 0)) + ') alla cieca, obiettivo 2%.')}
  Sospesi dal controllo delle cifre: {n(ult.get('totale', 0))} il {e(data_it(ult['data'])) if ult else '–'}, quasi tutti “campo e testo diversi”.</li>
  <li><b>Costi:</b> l'unica spesa è il credito prepagato per l'AI ({eur(d['credito'].get('caricato', 0), 0)}); finora spesi {eur(d['ai_totale'])}.</li>
</ul>
<h3>Cosa manca al lancio</h3>
<p>{veri} criteri su {len(criteri)} sono veri (checklist completa nel capitolo 8). Mancano: {e("; ".join(x[0] for x in criteri if x[2] != SI))}.
Obiettivi al 15 gennaio, contati con il tetto nuovo alle agenzie: {n(tot_bo)} annunci su 6.000 (base) e 10.000 (ambizioso); Sud e isole al {pc(quota_sud)} (meta 15%); settori qualificati al {pc(quota_q)} (meta 50%).</p>
</section>

<section id="s2" class="capitolo">
<h2>2. Il prodotto</h2>
<p>Il sito ha tre sezioni. Non servono account; il CV e il testo degli annunci incollati non lasciano il browser di chi li usa.</p>
<div class="due">
<div>
<h3>Cerca lavoro</h3>
<p>Annunci divisi in 16 settori, con filtri per regione, città, modalità (in sede, ibrido, da remoto), RAL minima, benefit e “solo aziende dirette”.
La cifra è in grande; sotto, se è lorda annua, part-time o riferita al tempo pieno. Le etichette dicono fatti: “+ variabile”, “Fascia ampia”, “Aperto da più di 3 mesi”.</p>
</div>
<div>
<h3>Controlla un annuncio</h3>
<p>Si incolla il testo di un annuncio: il sito dice se c'è una cifra, se è lorda o netta e, quando l'annuncio indica contratto collettivo e livello,
la confronta con il minimo della tabella del contratto. Se la cifra manca, propone un testo per chiederla.</p>
</div>
</div>
{figura('cerca', classe='schermo', didascalia='Cerca lavoro: filtri a sinistra, annunci per settore con la RAL in evidenza (sito costruito in locale con i dati del ' + oggi + '). In apertura si vedono i ' + n(comp['lavori']) + ' lavori; i ' + n(comp['vecchi']) + ' aperti da più di 3 mesi stanno in fondo. Gli stage (' + n(comp['stage']) + ') si cercano a parte.')}
{figura('controlla', classe='schermo', didascalia='Controlla un annuncio: l’esempio “Sotto il minimo” (annuncio inventato, incluso nel sito).')}
<h3>Match col CV</h3>
<p>Chi carica il CV vede gli annunci ordinati per affinità: il sito legge competenze, anni di esperienza, titolo di studio e città, che si possono correggere a mano.
Il file viene letto nel browser e non viene inviato a nessuno.</p>
{figura('cv', classe='schermo', didascalia='Match col CV: profilo letto da un CV di prova del progetto (test/cv/contabile.txt) e annunci con la percentuale di affinità.')}
</section>

<section id="s3" class="capitolo">
<h2>3. Come funziona</h2>
<p>Ogni notte il sistema legge le pagine carriere pubbliche delle aziende e delle agenzie, capisce cosa dice ogni annuncio, lo controlla e pubblica solo quelli con una cifra lorda.
Tutto gira su GitHub Actions; il codice è pubblico, mentre le copie di pagine di terzi usate per le verifiche stanno in un repository privato.</p>
{figura('architettura', classe='diagramma', didascalia='Architettura: dalle fonti alla scheda pubblicata. Tratteggiati i servizi esterni e il repository privato.')}
<div class="due">
<div>
<h3>Le cinque fasi</h3>
<ol class="stretto">
  <li><b>Fonti</b>: siti carriere ufficiali (gestiti da piattaforme come SuccessFactors o Teamtailor) e siti delle agenzie.</li>
  <li><b>Lettura</b>: un lettore per tipo di sito; legge solo le fonti “collegate” del registro.</li>
  <li><b>Comprensione</b>: cifra (lordo/netto, periodo, fascia), luogo (comuni ISTAT), modalità, part-time, scadenza, settore.</li>
  <li><b>Controlli</b>: coerenza della cifra, esclusioni su richiesta, tetto alle agenzie.</li>
  <li><b>Pubblicazione</b>: dati del sito e pagina pubblica.</li>
</ol>
</div>
<div>
<h3>Il {oggi} in numeri</h3>
<table class="piccola">
  <tr><td>Annunci letti</td><td class="num">{n(giro['letti'])}</td></tr>
  <tr><td>in Italia</td><td class="num">{n(giro['inItalia'])}</td></tr>
  <tr><td>scartati: senza RAL</td><td class="num">{n(giro['scarti'].get('senza RAL', 0))}</td></tr>
  <tr><td>scartati: solo cifra netta</td><td class="num">{n(giro['scarti'].get('solo netto', 0))}</td></tr>
  <tr><td>scartati: provvigioni o partita IVA</td><td class="num">{n(giro['scarti'].get('provvigioni o partita IVA', 0))}</td></tr>
  <tr><td>scartati: scaduti</td><td class="num">{n(giro['scarti'].get('scaduto (data già passata)', 0))}</td></tr>
  <tr><td>scartati: cifra non plausibile</td><td class="num">{n(giro['scarti'].get('cifra non plausibile', 0))}</td></tr>
  <tr><td>sospesi dal controllo della cifra</td><td class="num">{n(giro['sospesi'] or 0)}</td></tr>
  <tr class="tot"><td>Pubblicati</td><td class="num">{n(tot)}</td></tr>
</table>
<p class="nota">I sospesi aspettano perché la cifra è ambigua (campo e testo diversi, bonus dentro la cifra): non sono online finché non si chiarisce. Gli annunci di agenzia oltre il tetto non entrano tra i pubblicati.</p>
</div>
</div>
<h3>Il giro notturno</h3>
{figura('giro', classe='diagramma giro-fig')}
<div class="due">
<div>
<p><b>Avvio.</b> Un servizio esterno gratuito (cron-job.org) avvia il giro alle 3:07; gli orari programmati di GitHub restano di riserva e si fermano subito se i dati di oggi ci sono già.</p>
<p><b>Protezioni.</b> Se gli annunci crollano di colpo il giro tiene i dati del giorno prima. Una fonte spenta nel registro non può essere letta: un controllo lo verifica all'inizio di ogni giro.</p>
</div>
<div>
<p><b>Rispetto dei siti.</b> robots.txt sempre, un bot dichiarato (PagaInChiaroBot), una richiesta al secondo per dominio. 403 o verifica anti-bot: la fonte diventa “bloccata” e non si riprova. 429: si rallenta e non si riprova nella stessa notte.</p>
<p><b>Riepilogo.</b> Ogni giro scrive fonti bloccate o crollate, sospesi per fonte, spesa AI e avvisi; sopra la soglia di spesa apre una segnalazione.</p>
</div>
</div>
</section>

<section id="s4" class="capitolo">
<h2>4. Le fonti e le regole</h2>
<h3>Come si collega una fonte</h3>
<ol class="stretto">
  <li><b>Scoperta</b>: elenchi di aziende e ricerche su Common Crawl trovano la pagina carriere e il tipo di sito.</li>
  <li><b>Controllo tecnico</b>: robots.txt, un lettore che funziona, quanti annunci in Italia hanno la RAL.</li>
  <li><b>Condizioni d'uso</b>: si leggono le pagine legali del sito. Se vietano la lettura automatica la fonte è “vietata_tos”; se vietano solo la riproduzione
      va in <b>solo_fatti</b> (la scheda mostra solo dati di fatto, senza frasi dell'annuncio). I dubbi legali li decide il responsabile del progetto.</li>
  <li><b>Collegamento</b>: stato “collegata” nel registro; ogni accensione o spegnimento manuale passa da uno script che registra data e motivo.</li>
</ol>
<h3>Regole fisse</h3>
<ul class="stretto">
  <li>Nessun aggiramento: niente proxy, rotazione di indirizzi, browser automatici per superare controlli, login o CAPTCHA.</li>
  <li>Esclusi per scelta i grandi portali (LinkedIn, Indeed, InfoJobs, Glassdoor, Monster, Subito Lavoro) e un gruppo escluso per conflitto di interessi.</li>
  <li>Nessun dato personale: niente nomi, email o telefoni di selezionatori; “Candidati” porta sempre all'annuncio originale.</li>
  <li><b>Tetto alle agenzie</b>: al massimo il {pc(d['tetti']['qualificati'], 0)} degli annunci nei settori qualificati e il {pc(d['tetti']['agenzie'], 0)} negli altri, per lasciare spazio alle aziende dirette.</li>
  <li><b>Rimozione entro 48 ore</b> su richiesta di un'azienda (pagina “Note legali e rimozione”): l'esclusione vale per sempre e si ripubblica subito, senza rileggere le fonti.
      Esclusioni registrate al {oggi}: {d['n_esclusioni']}.</li>
</ul>
<h3>Il registro delle fonti al {oggi}</h3>
<table>
  <thead><tr><th>Stato</th><th class="num">Fonti</th><th>Significato</th></tr></thead>
  <tbody>{righe_stati}</tbody>
  <tfoot><tr><td>Totale</td><td class="num">{n(d['n_registro'])}</td><td>{n(d['n_decisioni'])} decisioni manuali registrate; {d['solo_fatti']} fonti in solo_fatti</td></tr></tfoot>
</table>
<p class="nota">Le {n(collegate)} fonti collegate: {d['collegate_tipo'][0][1]} aziende e {dict(d['collegate_tipo']).get('agenzia', 0)} agenzie. Per tipo di sito: {righe_ats}, altri.
Fonte: data/registro_fonti.yaml, data/decisioni_manuali.json.</p>
</section>

<section id="s5" class="capitolo">
<h2>5. I numeri</h2>
<p>Fotografia degli annunci pubblicati il {oggi}: {n(tot)} annunci di {n(d['n_aziende'])} aziende e agenzie, in 16 settori.
Tra questi {n(d['n_stage'])} stage o tirocini e {n(d['n_parttime'])} part-time. Modalità: {', '.join(f'{e(m.lower())} {n(v)}' for m, v in d['modalita'])}.</p>
{figura('settori')}
{figura('regioni')}
<p>La Lombardia da sola ha il {pc(dict(d['regioni'])['Lombardia'] / tot, 0)} degli annunci. Sud e isole (Abruzzo, Molise, Campania, Puglia, Basilicata, Calabria, Sicilia, Sardegna) insieme ne hanno {n(sud)}, il {pc(sud / tot, 0)}: è il vuoto più grande da colmare con nuove fonti.</p>
{figura('agenzie')}
{nota_tetto}
{figura('ral')}
<p>La RAL è il punto medio della fascia lorda annua (le cifre mensili e orarie sono riportate all'anno). Stage e part-time sono esclusi perché non confrontabili con uno stipendio pieno.</p>
{figura('aziende')}
{figura('andamento')}
<p>Il calo dal 17 al 21 dicembre ({n(andamento[0][1]['conRal'])} → {n(andamento[-1][1]['conRal'])}) viene soprattutto da controlli più severi:
tetto alle agenzie (dal 18/12), controllo di coerenza delle cifre (dal 21/12) e scadenze. In più il 21/12 Capgemini ha risposto 403 ed è stata bloccata (183 annunci, docs/stato-lavori.md).</p>
</section>

<section id="s6" class="capitolo">
<h2>6. La qualità</h2>
<h3>Come si misura</h3>
<ul class="stretto">
  <li><b>Campioni a caso</b> tra gli annunci pubblicati, divisi per settore e per fonte, controllati sulla pagina originale salvata.</li>
  <li><b>Alla cieca</b>: la risposta giusta si scrive e si registra <i>prima</i> di guardare il pubblicato. Una correzione successiva si fa solo con il motivo scritto, preso dalla pagina.</li>
  <li><b>Set di riferimento</b> di 300 annunci per settori e per luoghi. Per i luoghi il set è diviso in due metà:
      <b>sviluppo</b> (se ne guardano gli errori per correggere le regole) e <b>prova</b> (non si guarda: misura il “dopo” senza contaminazione).</li>
  <li><b>Errore pesato</b>: ogni settore pesa quanto pesa tra gli annunci pubblicati, così un campione con più negozi non falsa il totale.</li>
  <li>Obiettivo per il lancio: <b>sotto il 5%</b> per luoghi e settori. Ogni errore trovato diventa una regola e un test automatico.</li>
</ul>
{figura('qualita')}
<h3>Cifre: misura alla cieca</h3>
<div class="due">
<div>
<table class="piccola">
  <thead><tr><th>Dove e come era scritta la cifra</th><th class="num">Annunci</th><th class="num">Errori</th></tr></thead>
  <tbody>{righe_cifre}</tbody>
  <tfoot><tr><td>Totale ({pc(mc.get('grezzo', 0))} grezzo, {pc(mc.get('pesato', 0))} pesato)</td><td class="num">{mc.get('annunci', 0)}</td><td class="num">{mc.get('errori', 0)}</td></tr></tfoot>
</table>
</div>
<div>
<p>Tabella: {mc.get('annunci', 0) + mc.get('esclusi', 0)} annunci del 21/12, allora nuovi, stratificati per origine della cifra (campo o testo) e periodo, etichettati sulla pagina originale senza guardare il pubblicato
({mc.get('esclusi', 0)} pagine salvate senza testo, fuori dalla misura). Obiettivo: sotto il 2%. Conta come errore anche l'etichetta lordo/netto sbagliata.</p>
<p>Errori: {mc.get('perTipo', {}).get('lordo_non_detto', 0)} “lordo” mostrato senza che la pagina dica RAL, lordo o gross (quasi tutti campi strutturati), un “800 € netti” pubblicato come lordo,
una fascia “100.000 gross and 125.000 gross” letta come 100.000. Tutti corretti con regole e test dal giro del 22/12.
{('Stessi annunci sul pubblicato del ' + data_it(mcd['data']) + ': <b>' + pc(mcd['pesato']) + ' pesato</b> (' + str(mcd['errori']) + ' su ' + str(mcd['annunci']) + ').') if mcd else 'La misura “dopo” sugli stessi annunci si fa sul pubblicato del 22/12.'}</p>
{('<p>Annunci mai visti, di aziende tutte diverse, pubblicato del ' + data_it(d['misura_cifre_nuovo']['data']) + ': <b>' + pc(d['misura_cifre_nuovo']['pesato']) + ' pesato</b> (' + str(d['misura_cifre_nuovo']['errori']) + ' su ' + str(d['misura_cifre_nuovo']['annunci']) + '). È la misura che conta per il lancio. Le due misure separate: ' + misure_cifre(d['misura_cifre_nuovo']) + '. Il limite del 2% vale sulle due insieme. “Cifra sbagliata” comprende numero, periodo, minimo o massimo mostrato come esatto e variabile compreso.</p>') if d.get('misura_cifre_nuovo') else ''}
<p>{testo_lordo}</p>
</div>
</div>
<h3>Sospesi dal controllo delle cifre</h3>
<div class="due">
<div>
<table class="piccola">
  <thead><tr><th>Motivo</th>{testa_sosp}</tr></thead>
  <tbody>{righe_sosp}</tbody>
  <tfoot><tr><td>Totale</td>{tot_sosp}</tr></tfoot>
</table>
</div>
<div>
<p>Fonti con più sospesi: {fonti_sosp}. Quasi tutti sono “campo e testo diversi”, soprattutto delle agenzie; in {n(stesso_periodo)} il campo e il testo hanno lo stesso periodo (anno con anno, mese con mese).</p>
<p>{testo_controllo}</p>
</div>
</div>
<h3>Settori: tre metodi e tre modelli</h3>
<p>Sul set di riferimento nuovo (299 annunci, etichettati alla cieca il 21/12) il metodo con l'AI riduce gli errori di oltre la metà rispetto alle sole regole. Sonnet e Opus sbagliano
quasi uguale ({pc(son[0])} e {pc(opu[0])} pesati), meglio di Haiku ({pc(hai[0])}); tra i due si tiene il più economico (Sonnet).
Dopo la revisione di 6 etichette, fatta su tutti i disaccordi e con il motivo letto dalla pagina, Sonnet scende al {pc(conf[-1][1][next(k for k in conf[-1][1] if 'sonnet' in k)][0])}.</p>
{figura('metodi')}
<h3>Luoghi: dove sbagliamo</h3>
<div class="due">
<div>
<table class="piccola">
  <thead><tr><th>Tipo di errore (set di riferimento, pubblicato del {oggi})</th><th class="num">Annunci</th></tr></thead>
  <tbody>{righe_luoghi}</tbody>
  <tfoot><tr><td>Totale ({pc(luoghi.get('grezzo', 0))} grezzo, {pc(luoghi.get('pesato', 0))} pesato)</td><td class="num">{luoghi.get('errori', 0)}</td></tr></tfoot>
</table>
</div>
<div>
<p>Nessun annuncio estero e nessun omonimo tra gli errori. Le cause principali: campo della fonte con la sede legale o il capoluogo invece del posto di lavoro,
“provincia di …” letta come capoluogo, città scritta in un campo diverso. Il 21/12 gli errori erano {luoghi_prima.get('errori', 0)} su {luoghi_prima.get('annunci', 0)}: corretti con regole e test dal giro del 22/12.
Metà di prova, mai usata per correggere: {pc(luoghi_prova.get('pesato', 0))} pesato ({luoghi_prova.get('errori', 0)} su {luoghi_prova.get('annunci', 0)}).</p>
</div>
</div>
</section>

<section id="s7" class="capitolo">
<h2>7. Costi</h2>
<div class="due">
<div>
<h3>Spese reali finora</h3>
<table class="piccola">
  <tr><td>Hosting del sito (GitHub Pages)</td><td class="num">0 €</td></tr>
  <tr><td>Esecuzione dei giri (GitHub Actions, repository pubblico)</td><td class="num">0 €</td></tr>
  <tr><td>Avvio esterno (cron-job.org)</td><td class="num">0 €</td></tr>
  <tr><td>Credito AI caricato (prepagato, senza ricarica automatica)</td><td class="num">{eur(d['credito'].get('caricato', 0), 0)}</td></tr>
  <tr class="tot"><td>di cui speso al {oggi}</td><td class="num">{eur(d['ai_totale'])}</td></tr>
</table>
<p class="nota">GitHub Actions è gratuito per i runner standard nei repository pubblici; cron-job.org è un servizio gratuito (documentazione dei due servizi, consultata il 21/12/2026).
La spesa AI è calcolata dai token restituiti dall'API (data/settori-ai-uso.json).</p>
</div>
<div>
<h3>Spesa AI, voce per voce</h3>
<table class="piccola">
  <thead><tr><th>Data</th><th>Modello</th><th>Uso</th><th class="num">Titoli</th><th class="num">Costo</th></tr></thead>
  <tbody>{righe_uso}</tbody>
</table>
</div>
</div>
<h3>Stima mensile</h3>
<ul>
  <li><b>Titoli nuovi con Sonnet</b>: {eur(d['sonnet_per_titolo'], 5)} a titolo (misurato sul confronto dei modelli). Con {ultimi_nuovi[0]}–{ultimi_nuovi[-1]} annunci nuovi al giorno
      (20 e 21 dicembre) e circa il {pc(quota_ai, 0)} che passa dall'AI: <b>da {eur(stima[0])} a {eur(stima[-1])} al mese</b>. Stima: dipende da quante fonti nuove si collegano.</li>
  <li><b>Una tantum</b>: riclassificare con Sonnet i {n(d['ai_titoli_cache'])} titoli già classificati con Haiku costa circa {eur(arretrato)}, diviso in più notti (tetto di 1 $ a notte).</li>
  <li><b>Modifiche alle definizioni dei settori</b>: si rifanno solo i titoli dei settori toccati; nel caso peggiore (tutti) circa {eur(arretrato)}.</li>
  <li><b>Hosting prima del lancio</b>: Cloudflare Pages e Web Analytics hanno un piano gratuito. Il dominio pagainchiaro.it è già comprato.</li>
  <li>Avviso automatico quando la spesa supera {eur(d['credito'].get('avvisoOltre', 7), 0)} su {eur(d['credito'].get('caricato', 10), 0)}; se il credito finisce il giro continua con le risposte già salvate e con le regole.</li>
</ul>
</section>

<section id="s8" class="capitolo">
<h2>8. Rischi e prossimi passi</h2>
<table class="rischi">
  <thead><tr><th>Rischio</th><th>Probabilità</th><th>Impatto</th><th>Mitigazione</th></tr></thead>
  <tbody>
  <tr><td>Errori di lettura sopra i limiti (oggi le cifre)</td><td>Alta</td><td>Alto</td><td>Misure alla cieca, ogni errore una regola e un test; lancio bloccato finché non si scende; AI sui luoghi già approvata se le regole non bastano.</td></tr>
  <tr><td>Una fonte cambia formato o ci blocca (es. Capgemini, 403 il 21/12)</td><td>Media</td><td>Medio</td><td>Nessun nuovo tentativo senza ok; protezione contro i crolli; riepilogo notturno; molte fonti piccole invece di poche grandi.</td></tr>
  <tr><td>Richieste di rimozione o condizioni d'uso che cambiano</td><td>Media</td><td>Medio</td><td>Lettura delle condizioni prima di collegare, solo_fatti, rimozione entro 48 ore, testi solo fattuali, note legali.</td></tr>
  <tr><td>Limiti di GitHub Pages (uso non commerciale, banda indicativa di 100 GB al mese)</td><td>Media dopo il lancio</td><td>Alto</td><td>Passaggio a Cloudflare Pages prima del lancio (piano pronto, approvato).</td></tr>
  <tr><td>Credito AI esaurito</td><td>Bassa</td><td>Basso</td><td>Contatore, avviso a 7 $, tetto di 1 $ a notte, giro che continua con cache e regole.</td></tr>
  <tr><td>Scadenza di token e chiavi (dicembre 2027)</td><td>Certa</td><td>Alto</td><td>Promemoria automatico il 3 novembre 2027 con i passi per ogni credenziale.</td></tr>
  <tr><td>Dati personali o copie di pagine di terzi pubblicati per errore</td><td>Bassa</td><td>Alto</td><td>Pulizia dei testi, copie solo nel repository privato, blocchi automatici (test, controllo su ogni push).</td></tr>
  <tr><td>Progetto gestito da una sola persona</td><td>Certa</td><td>Medio</td><td>Automazione, registro delle decisioni e stato dei lavori sempre aggiornati.</td></tr>
  </tbody>
</table>
<h3>Checklist del lancio ({veri} criteri su {len(criteri)} veri)</h3>
<p><b>Lancio: lunedì 18 gennaio 2027, al mattino</b> (mancano {(__import__("datetime").date(2027, 1, 18) - __import__("datetime").date.fromisoformat(d["aggiornato"])).days} giorni dal {oggi}). Si lancia solo se tutti i criteri sono veri insieme, altrimenti slitta di una settimana: la data non vale più della qualità.
Calendario: entro il 12/1 Cloudflare Pages, statistiche e repo privato; dal 15/1 solo correzioni; 15–16/1 controllo indipendente su 30 annunci e giro da utente; 17/1 dati per il post di lancio.</p>
<table class="piccola">
  <thead><tr><th>Criterio</th><th>Stato al {oggi}</th><th>Fatto</th></tr></thead>
  <tbody>{righe_lancio}</tbody>
</table>
<div class="due">
<div>
<h3>Obiettivi al 15 gennaio 2027</h3>
<table class="piccola">
  <thead><tr><th>Obiettivo</th><th class="num">Meta</th><th class="num">Oggi</th><th class="num">Manca</th></tr></thead>
  <tbody>{righe_obiettivi}</tbody>
</table>
<p class="nota">Conteggi {e(bo['come'])}. L'obiettivo ambizioso è raggiungibile solo con fonti grandi nuove (inPA o una licenza aggregatore).
Il cancello di qualità vale più di qualsiasi obiettivo: nessun controllo si allenta per avvicinarsi a un numero.</p>
<p class="nota">{testo_tetto}</p>
</div>
<div>
<h3>Piano di crescita, in quest'ordine</h3>
<ol class="stretto">
  <li>Le {n(stati.get('da_fare', 0))} aziende “da fare” e le {n(stati.get('in_attesa', 0))} “in attesa”: prima Sud e isole, poi settori qualificati, poi annunci con RAL. Permessi chiesti in un unico blocco.</li>
  <li>Pubblica amministrazione: inPA e Gazzetta Ufficiale concorsi, se le condizioni d'uso consentono il riuso citando la fonte.</li>
  <li>Sospesi: correzioni proposte dopo il controllo di 50 sospesi, e quanti annunci giusti tornano.</li>
  <li>Scoperta: Common Crawl degli ultimi 12 mesi e sistemi di selezione italiani ed europei; JobPosting e sitemap delle PMI.</li>
</ol>
<p class="nota">Nessuna agenzia nuova come fonte. Ogni fonte nuova passa il cancello di qualità: 10 annunci verificati a mano, spegnimento automatico sopra il 5% di errori. Budget fino a 100 € al mese, ogni spesa nuova approvata prima.</p>
</div>
</div>
</section>

<section id="s9" class="capitolo appendice">
<h2>Dati usati</h2>
<p>Tutti i numeri del report sono calcolati da <code>report/dati.py</code> sullo stato del repository al commit {e(d['commit'])}. Per rigenerare il report: <code>npm run report</code>.</p>
<table class="piccola">
  <thead><tr><th>File</th><th>Cosa se ne usa</th></tr></thead>
  <tbody>{''.join(f"<tr><td><code>{e(u['file'])}</code></td><td>{e(u['cosa'])}</td></tr>" for u in d['usati'])}
  <tr><td><code>sito costruito in locale</code></td><td>screenshot (scripts/prepara-sito.mjs + report/screenshot.mjs), con i dati del {oggi}</td></tr>
  <tr><td><code>npm test</code></td><td>numero di test automatici ({n(d['n_test'])} in {d['n_file_test']} file)</td></tr>
  </tbody>
</table>
<p class="nota">Fonti esterne citate: D.Lgs. 7 maggio 2026, n. 96 (GU n. 125 del 1° giugno 2026), in vigore dal 7 giugno 2026; documentazione di GitHub (limiti di Pages, costi di Actions)
e FAQ di cron-job.org, consultate il 21/12/2026.</p>
</section>
</body></html>"""


def main():
    oggi = datetime.date.today().isoformat()
    uscita = QUI / "out"
    uscita.mkdir(exist_ok=True)
    lavoro = Path(tempfile.mkdtemp(prefix="report-"))
    d = modulo_dati.raccogli()
    print("dati raccolti:", d["totale"], "annunci del", d["aggiornato"])
    figure = {}
    figure.update(grafici.genera(d, lavoro))
    figure.update(diagrammi.genera(lavoro))
    sito = lavoro / "sito"
    subprocess.run(["node", "scripts/prepara-sito.mjs", str(sito)], cwd=RADICE, check=True, capture_output=True)
    subprocess.run(["node", str(QUI / "screenshot.mjs"), str(sito), str(lavoro)], cwd=RADICE, check=True)
    figure.update({"cerca": "sito-cerca.png", "controlla": "sito-controlla.png", "cv": "sito-cv.png"})
    shutil.copy(QUI / "stile.css", lavoro / "stile.css")
    pagina = costruisci(d, lavoro, figure)
    (lavoro / "report.html").write_text(pagina, encoding="utf-8")
    from weasyprint import HTML
    pdf = uscita / f"Paga-in-chiaro-Report-di-progetto-{oggi}.pdf"
    documento = HTML(filename=str(lavoro / "report.html")).render()
    documento.write_pdf(str(pdf))
    righe = [f"# Dati usati per il report del {oggi}", "", f"Commit: {d['commit']}", ""]
    righe += [f"- `{u['file']}`: {u['cosa']}" for u in d["usati"]]
    (uscita / "dati-usati.md").write_text("\n".join(righe) + "\n", encoding="utf-8")
    print(f"PDF: {pdf} ({len(documento.pages)} pagine)")


if __name__ == "__main__":
    main()
