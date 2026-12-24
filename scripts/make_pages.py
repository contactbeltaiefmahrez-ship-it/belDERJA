#!/usr/bin/env python3
"""Real interior sample pages + one real figure per book, straight from the final print PDFs.

Usage: python3 scripts/make_pages.py <package_dir> <out_dir>
Spreads are (right page = even, left page = odd), as in the printed right-to-left book.
"""
import os, sys, subprocess
from PIL import Image
PACKAGE, OUT = sys.argv[1:3]
PK = {1: "03_book_print", 2: "10_book2", 3: "11_book3", 4: "12_book4", 5: "13_book5", 6: "14_book6", 7: "15_book7", 8: "16_book8", 9: "17_book9", 10: "18_book10"}
SLUG = {1: "projet", 2: "marketing", 3: "ecommerce", 4: "flous", 5: "ai", 6: "cuisine", 7: "gym", 8: "contenu", 9: "freelance", 10: "tawasol"}
SPREADS = {1: (4, 22, 74, 144), 2: (4, 14, 56, 70), 3: (4, 22, 32, 80), 4: (4, 36, 46, 94), 5: (4, 28, 50, 92),
           6: (4, 48, 98, 110), 7: (4, 24, 66, 90), 8: (4, 46, 90, 98), 9: (4, 30, 70, 84), 10: (4, 10, 38, 134)}
if __name__ == "__main__":
    for n, sp in SPREADS.items():
        pdf = f"{PACKAGE}/{PK[n]}/belDERJA-B{n:02d}-interior-160p-A5-RGB.pdf"
        o = f"{OUT}/{SLUG[n]}/pages"; os.makedirs(o, exist_ok=True)
        for a in sp:
            for pno in (a, a + 1):
                t = f"/tmp/w/tex/pg{n:02d}-{pno}"
                subprocess.run(["pdftoppm", "-r", "260", "-png", "-singlefile", "-f", str(pno), "-l", str(pno), pdf, t], check=True)
                im = Image.open(t + ".png").convert("RGB")
                k = 260 / 72                      # crop the 3 mm bleed: show the page as trimmed
                im = im.crop((round(8.76 * k), round(8.36 * k), round(428.28 * k), round(603.64 * k)))
                im.resize((880, round(880 * im.height / im.width)), Image.LANCZOS).save(f"{o}/{pno:03d}.webp", quality=78, method=6)
        print(n, SLUG[n], im.size, flush=True)
