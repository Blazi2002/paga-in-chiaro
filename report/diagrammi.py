"""Diagrammi del report (Graphviz): architettura e giro notturno."""
import subprocess
from pathlib import Path

STILE = '''
  graph [fontname="Inter", fontsize=10, bgcolor="transparent", pad=0.15, nodesep=0.28, ranksep=0.42];
  node  [fontname="Inter", fontsize=10.5, shape=box, style="rounded,filled", color="#264f86", fillcolor="#eef2f8", fontcolor="#1d2733", penwidth=1.1, margin="0.14,0.07"];
  edge  [fontname="Inter", fontsize=8, color="#55616f", fontcolor="#55616f", arrowsize=0.7];
'''

ARCHITETTURA = '''digraph A {
  rankdir=TB; newrank=true;
''' + STILE + '''
  subgraph cluster_f { label="1. Fonti"; fontname="Inter"; fontsize=10; color="#c9d1dc"; style="rounded";
    ats   [label="Siti carriere delle aziende\\n(SuccessFactors, Teamtailor,\\nAshby, Greenhouse, Oracle…)"];
    agz   [label="Siti delle agenzie\\nper il lavoro\\n(sitemap degli annunci)"];
  }
  subgraph cluster_l { label="2. Lettura"; fontname="Inter"; fontsize=10; color="#c9d1dc"; style="rounded";
    lett  [label="Lettori per tipo di sito\\nrobots.txt, bot dichiarato,\\n1 richiesta al secondo"];
    reg   [label="Registro delle fonti\\n(stato, condizioni d'uso,\\ndecisioni manuali)", fillcolor="#fff6ea", color="#c4541b"];
  }
  subgraph cluster_n { label="3. Comprensione"; fontname="Inter"; fontsize=10; color="#c9d1dc"; style="rounded";
    norm  [label="Cifra, luogo, modalità,\\npart-time, scadenza"];
    sett  [label="Settore: regole → reparto\\n→ AI (solo titolo e\\ninizio descrizione)"];
  }
  subgraph cluster_c { label="4. Controlli"; fontname="Inter"; fontsize=10; color="#c9d1dc"; style="rounded";
    coer  [label="Coerenza della cifra\\n(dubbi → sospesi)"];
    escl  [label="Esclusioni su richiesta\\ne tetto alle agenzie"];
  }
  subgraph cluster_p { label="5. Pubblicazione"; fontname="Inter"; fontsize=10; color="#c9d1dc"; style="rounded";
    dati  [label="Dati del sito\\n(repository pubblico)"];
    sito  [label="Sito su GitHub Pages\\nCerca · Controlla · CV", fillcolor="#264f86", fontcolor="white"];
  }
  cron  [label="cron-job.org\\navvio alle 3:07", shape=box, style="rounded,dashed", fillcolor="white"];
  ai    [label="API Anthropic\\n(modello Sonnet)", style="rounded,dashed", fillcolor="white"];
  priv  [label="Repository privato\\ncopie di pagine per le verifiche", style="rounded,dashed", fillcolor="white"];
  {rank=same; ats; agz; cron;}
  {rank=same; lett; reg;}
  {rank=same; norm; sett; ai;}
  {rank=same; coer; escl; priv;}
  {rank=same; dati; sito;}
  ats -> lett; agz -> lett; reg -> lett [label="quali fonti", style=dashed];
  lett -> norm; norm -> sett; sett -> coer; coer -> escl; escl -> dati; dati -> sito;
  cron -> lett [style=dashed, label="ogni notte"];
  sett -> ai [style=dashed, dir=both];
  priv -> coer [style=dotted, label="controlli a campione", dir=back];
}'''

GIRO = '''digraph G {
  rankdir=TB;
''' + STILE + '''
  graph [ranksep=0.3, nodesep=0.25];
  node [width=2.5, fontsize=11.5];
  a [label="3:07  cron-job.org chiama il workflow\\n(orari di riserva di GitHub: 4:13, 5:41, 7:23)", fillcolor="#264f86", fontcolor="white"];
  b [label="I dati di oggi ci sono già?", style="rounded,filled", fillcolor="#fff6ea", color="#c4541b"];
  s [label="Stop: niente da fare", style="rounded,dashed", fillcolor="white"];
  c [label="Controllo del registro:\\nnessuna fonte spenta può leggere"];
  d [label="Lettura delle fonti\\nrobots.txt · 403 = bloccata · 429 = rallenta"];
  e [label="Crollo delle fonti?\\n(annunci scesi di colpo)", style="rounded,filled", fillcolor="#fff6ea", color="#c4541b"];
  f [label="Tiene i dati di ieri\\ne lo scrive nel riepilogo", style="rounded,dashed", fillcolor="white"];
  g [label="Comprensione degli annunci\\ncifra, luogo, modalità, scadenze"];
  h [label="Controlli: coerenza della cifra,\\nesclusioni, tetto alle agenzie"];
  i [label="Settori con l'AI\\n(tetto di spesa 1 $ a notte)"];
  j [label="Riepilogo del giro: fonti, sospesi,\\nspesa AI, avvisi ⚠️"];
  k [label="Pubblicazione del sito\\n(il 21/12: dati pubblicati alle 3:55)", fillcolor="#264f86", fontcolor="white"];
  {rank=same; b; s;} {rank=same; e; f;}
  a -> b; b -> s [label="sì"]; b -> c [label="no"]; c -> d -> e; e -> f [label="sì"]; e -> g [label="no"];
  g -> h -> i -> j -> k;
}'''


def genera(cartella):
    cartella = Path(cartella)
    cartella.mkdir(parents=True, exist_ok=True)
    out = {}
    for nome, sorgente in (("architettura", ARCHITETTURA), ("giro", GIRO)):
        p = cartella / f"{nome}.svg"
        subprocess.run(["dot", "-Tsvg", "-o", str(p)], input=sorgente, text=True, check=True)
        out[nome] = p.name
    return out
