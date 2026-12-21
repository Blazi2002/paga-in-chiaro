# Report di progetto

Genera il report PDF "Paga in chiaro – Report di progetto" dai dati del repository.

    npm run report

Il PDF e l'elenco dei dati usati finiscono in `report/out/` (escluso da git e dal sito pubblico).

Serve: Python 3 con matplotlib, pyyaml e weasyprint; Graphviz (`dot`); Node con Playwright e un Chrome di sistema per gli screenshot del sito.

- `dati.py`: raccoglie tutti i numeri dai file di `data/`, dalla cronologia git e da `npm test`.
- `misure-qualita.json`: misure di qualità fatte a mano, ognuna con la sua fonte.
- `grafici.py`, `diagrammi.py`, `screenshot.mjs`: grafici, diagrammi e schermate.
- `genera.py`, `stile.css`: testo e impaginazione.
