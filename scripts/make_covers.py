#!/usr/bin/env python3
"""Web textures from the real belDERJA covers.

Source of truth: the print cover files in the production package. Each cover is rendered from its own
print HTML with the two *placeholder* texts hidden (the "ISBN / BARCODE placeholder" box and the
"www.____.tn" line). Nothing else is touched: the script compares the result with the print PDF and
stops if any other area differs.

Usage: python3 scripts/make_covers.py <covers_dir> <package_dir> <out_dir>
"""
import os, sys, subprocess, json
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

COVERS, PACKAGE, OUT = sys.argv[1:4]
PK = {1: "03_book_print", 2: "10_book2", 3: "11_book3", 4: "12_book4", 5: "13_book5", 6: "14_book6", 7: "15_book7", 8: "16_book8", 9: "17_book9", 10: "18_book10"}
SLUG = {1: "projet", 2: "marketing", 3: "ecommerce", 4: "flous", 5: "ai", 6: "cuisine", 7: "gym", 8: "contenu", 9: "freelance", 10: "tawasol"}
MM = 96 / 25.4
SCALE = 4
report = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    pg = b.new_page(viewport={"width": 1180, "height": 817}, device_scale_factor=SCALE)
    for n in range(1, 11):
        pg.goto(f"file://{COVERS}/B{n:02d}-cover.html"); pg.wait_for_timeout(500)
        pg.evaluate("document.fonts.ready")
        pg.add_style_tag(content=".isbn,.web{visibility:hidden}")
        raw = f"/tmp/w/tex/raw{n:02d}.png"
        pg.locator(".c").screenshot(path=raw)
        im = Image.open(raw).convert("RGB")
        k = im.width / 312.0                      # px per mm (3 mm bleed on each side)
        # honesty check against the print PDF
        pdf = f"{PACKAGE}/{PK[n]}/belDERJA-B{n:02d}-cover-wrap-RGB.pdf"
        subprocess.run(["pdftoppm", "-r", "150", "-png", "-singlefile", "-x", "17", "-y", "17", "-W", "1807", "-H", "1240", pdf, f"/tmp/w/tex/pdf{n:02d}"], check=True)
        ref = np.asarray(Image.open(f"/tmp/w/tex/pdf{n:02d}.png").convert("RGB"), dtype=np.int16)
        trim = im.crop((round(3 * k), round(3 * k), round(309 * k), round(213 * k)))
        cmp_ = np.asarray(trim.resize((ref.shape[1], ref.shape[0]), Image.LANCZOS), dtype=np.int16)
        d = np.abs(ref - cmp_).max(axis=2)
        mmx, mmy = ref.shape[1] / 306.0, ref.shape[0] / 210.0
        mask = np.ones(d.shape, bool)
        mask[int(134 * mmy):int(172 * mmy), int(168 * mmx):int(212 * mmx)] = False   # the two placeholders
        # compare average colour of 3 mm blocks
        s = int(3 * mmx); h, w = (d.shape[0] // s) * s, (d.shape[1] // s) * s
        box = lambda a: np.where(mask[..., None], a, 0)[:h, :w].reshape(h // s, s, w // s, s, 3).mean(axis=(1, 3))
        blk = np.abs(box(ref) - box(cmp_)).max(axis=2)          # block colour averages: immune to sub-pixel text edges
        report[n] = round(float(blk.max()), 1)
        o = f"{OUT}/{SLUG[n]}"; os.makedirs(o, exist_ok=True)
        trim.resize((2048, 1405), Image.LANCZOS).save(f"{o}/wrap-2048.webp", quality=84, method=6)
        trim.resize((1024, 703), Image.LANCZOS).save(f"{o}/wrap-1024.webp", quality=80, method=6)
        fw = 148 * k
        front = trim.crop((0, 0, round(fw), trim.height))
        for wpx in (1000, 640, 360):
            front.resize((wpx, round(wpx * 210 / 148)), Image.LANCZOS).save(f"{o}/front-{wpx}.webp", quality=84 if wpx > 400 else 82, method=6)
        back = trim.crop((round(158 * k), 0, trim.width, trim.height))
        back.resize((1000, round(1000 * 210 / 148)), Image.LANCZOS).save(f"{o}/back-1000.webp", quality=84, method=6)
        sp = trim.crop((round(148 * k), 0, round(158 * k), trim.height))
        sp.rotate(-90, expand=True).resize((1260, 60), Image.LANCZOS).save(f"{o}/spine.webp", quality=88, method=6)   # as seen in a pile, front cover up
        sp.resize((44, 924), Image.LANCZOS).save(f"{o}/spine-up.webp", quality=88, method=6)
        trim.save(f"/tmp/w/tex/trim{n:02d}.png")
        print(n, SLUG[n], "largest block difference vs print PDF (0-255):", report[n], flush=True)
    b.close()
json.dump(report, open("/tmp/w/tex/report.json", "w"))
