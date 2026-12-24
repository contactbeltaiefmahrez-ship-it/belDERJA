#!/usr/bin/env python3
"""Social sharing images (1200 x 630): the real covers in their rendered scenes. Usage: make_og.py <renders_dir> <public_dir>"""
import sys, os
from PIL import Image
from playwright.sync_api import sync_playwright
SRC, PUB = map(os.path.abspath, sys.argv[1:3]); SL = "projet marketing ecommerce flous ai cuisine gym contenu freelance tawasol".split()
html = f"""<!doctype html><html dir=rtl lang=ar><style>@font-face{{font-family:K;src:url(file://{PUB}/fonts/kufam.woff2);font-weight:600 900}}@font-face{{font-family:P;src:url(file://{PUB}/fonts/plex-SemiBold.woff2)}}
body{{margin:0;width:1200px;height:630px;position:relative;overflow:hidden;background:url(file://{SRC}/hero-l.png) 0 46%/1200px auto;color:#fff;font-family:K}}
div{{position:absolute;right:64px;top:148px;width:600px}}h1{{font:900 72px/1.2 K;margin:0}}p{{font:600 28px/1.6 P;margin:20px 0 0}}img{{position:absolute;right:64px;bottom:52px;height:50px}}</style><body><div><h1>كتب تتقرا<br>كيما نحكيو.</h1><p>عشرة كتب مطبوعة بالدارجة التونسية</p></div><img src="file://{PUB}/brand/signature-on-signal.svg"></body></html>"""
open("/tmp/w/og.html", "w", encoding="utf-8").write(html)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome"); g = b.new_page(viewport={"width": 1200, "height": 630}); g.goto("file:///tmp/w/og.html"); g.wait_for_timeout(500); g.screenshot(path="/tmp/w/og.png"); b.close()
Image.open("/tmp/w/og.png").convert("RGB").save(f"{PUB}/scenes/og.jpg", quality=86, optimize=True)
for s in SL:
    im = Image.open(f"{SRC}/world-{s}.png").convert("RGB"); h = round(im.width * 630 / 1200); y = round((im.height - h) * .55)
    im.crop((0, y, im.width, y + h)).resize((1200, 630), Image.LANCZOS).save(f"{PUB}/scenes/og-{s}.jpg", quality=84, optimize=True)
print("ok")
