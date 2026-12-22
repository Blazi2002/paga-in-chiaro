"""Icona del sito e immagine per le condivisioni, nello stile del sito: fondo nero, cifra evidenziata in giallo.
Uso: python3 scripts/immagini/genera.py   (serve fonttools, brotli, playwright e Chrome). Scrive in assets/.
La cifra è di un annuncio vero (Christian, 23/12/2026): sotto ci sono ruolo, città e giorno, senza il nome dell'azienda."""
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
# quadro nero, tratto di evidenziatore, € nero sopra il giallo
s = 40 / (y1 - y0); tx = 32 - s * (x0 + x1) / 2; ty = 32 + s * (y0 + y1) / 2
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="#0b0c0e" d="M0 0h64v64H0z"/><path fill="#ffe83d" d="M4.4 9.6 20 7.6l18 .8 21.6-1.6.6 46.6-20 1.8-18-.6L3.8 57z"/>'
       f'<path fill="#0b0c0e" transform="translate({tx:.2f} {ty:.2f}) scale({s:.5f} {-s:.5f})" d="{p.getCommands()}"/></svg>')
(A / "icona.svg").write_text(svg + "\n")

ANNUNCIO = ("38–45K", "AI Automation Engineer, Milano", "RAL di un annuncio vero del 22 dicembre 2026")
pagina = f"""<!doctype html><meta charset=utf-8><style>
@font-face{{font-family:Archivo;src:url(file://{A}/font/archivo-latin-wdth-normal.woff2);font-weight:100 900;font-stretch:62% 125%}}
@font-face{{font-family:Stix;src:url(file://{A}/font/stix-latin-700.woff2);font-weight:700}}
*{{box-sizing:border-box;margin:0}}body{{width:1200px;height:630px;background:#0b0c0e;color:#fff;font-family:Archivo;padding:52px 72px;position:relative}}
.b{{font:700 40px Stix;letter-spacing:-.016em;border-bottom:1.5px solid #6b727b;padding-bottom:18px}}
.ev{{position:relative;z-index:0;display:inline-block;font-size:216px;line-height:1.08;font-stretch:118%;font-weight:760;letter-spacing:-.03em;color:#0b0c0e;padding:0 .1em;margin:44px 0 0 -10px}}
.ev::before{{content:"";position:absolute;z-index:-1;inset:.05em 0 .02em;background:#ffe83d;clip-path:polygon(.6% 12%,22% 5%,58% 8%,99.4% 0,100% 88%,71% 95%,33% 92%,0 100%)}}
h1{{font:700 52px/1.1 Stix;letter-spacing:-.016em;margin-top:26px}}.s{{font-size:27px;color:#c9cdd2;margin-top:8px}}
.f{{position:absolute;right:72px;top:62px;font-size:28px;color:#c9cdd2}}</style>
<div class=b>Paga in chiaro</div><div class=f>Lavori con lo stipendio scritto</div>
<div class=ev>{ANNUNCIO[0]}</div><h1>{ANNUNCIO[1]}</h1><p class=s>{ANNUNCIO[2]}</p>"""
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
