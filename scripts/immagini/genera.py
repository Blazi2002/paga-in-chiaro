"""Icona del sito e immagine per le condivisioni, nello stile del sito (Archivo, nero, bianco, rosso, evidenziatore).
Uso: python3 scripts/immagini/genera.py   (serve fonttools, brotli, playwright e Chrome). Scrive in assets/."""
import pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from PIL import Image
from playwright.sync_api import sync_playwright

R = pathlib.Path(__file__).resolve().parents[2]
A = R / "assets"
f = instantiateVariableFont(TTFont(A / "font/archivo-latin-wdth-normal.woff2"), {"wght": 900, "wdth": 112})
gs = f.getGlyphSet(); g = gs[f.getBestCmap()[ord("€")]]
p = SVGPathPen(gs); g.draw(p); b = BoundsPen(gs); g.draw(b); x0, y0, x1, y1 = b.bounds
# quadro nero, € bianco, riga rossa sotto: come la voce di menu attiva del sito
s = 42 / (y1 - y0); tx = 32 - s * (x0 + x1) / 2; ty = 27 + s * (y0 + y1) / 2
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M0 0h64v64H0z"/><path fill="#e4002b" d="M0 54h64v10H0z"/>'
       f'<path fill="#fff" transform="translate({tx:.2f} {ty:.2f}) scale({s:.5f} {-s:.5f})" d="{p.getCommands()}"/></svg>')
(A / "icona.svg").write_text(svg + "\n")

pagina = f"""<!doctype html><meta charset=utf-8><style>
@font-face{{font-family:Archivo;src:url(file://{A}/font/archivo-latin-wdth-normal.woff2);font-weight:100 900;font-stretch:62% 125%}}
*{{box-sizing:border-box;margin:0}}body{{width:1200px;height:630px;background:#fff;color:#000;font-family:Archivo;padding:56px 72px;position:relative}}
.riga{{border-top:18px solid #000;padding-top:22px;font-size:36px;font-weight:800;font-stretch:112%;letter-spacing:-.01em;display:flex;justify-content:space-between}}
h1{{font-size:110px;line-height:1.14;font-weight:800;font-stretch:112%;letter-spacing:-.025em;margin-top:72px;white-space:nowrap}}
mark{{background:#ffe08a;color:inherit;padding:0 .08em;margin-left:-.08em}}
p{{position:absolute;left:72px;bottom:54px;font-size:32px;font-weight:500}}</style>
<div class=riga><span>Paga in chiaro</span></div>
<h1>Lavori con lo<br><mark>stipendio scritto.</mark></h1>
<p>Annunci in Italia con la RAL, dai siti ufficiali dei datori di lavoro.</p>"""
tmp = pathlib.Path("/tmp/condivisione.html"); tmp.write_text(pagina)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    c = br.new_page(viewport={"width": 1200, "height": 630}); c.goto(tmp.as_uri()); c.evaluate("document.fonts.ready"); c.wait_for_timeout(300)
    c.screenshot(path="/tmp/condivisione.png")
    c.set_viewport_size({"width": 512, "height": 512}); c.set_content(f"<style>*{{margin:0}}svg{{width:512px;height:512px;display:block}}</style>{svg}"); c.screenshot(path="/tmp/icona.png"); br.close()
Image.open("/tmp/condivisione.png").convert("RGB").quantize(64, dither=0).save(A / "condivisione.png")
i = Image.open("/tmp/icona.png").convert("RGB")
i.resize((180, 180), Image.LANCZOS).save(A / "icona-180.png")
i.resize((48, 48), Image.LANCZOS).save(R / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
