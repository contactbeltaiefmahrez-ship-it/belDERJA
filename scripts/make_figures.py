#!/usr/bin/env python3
"""One real figure per book (cropped from the print PDF) and the cover artwork as nuqta coordinates for the 3D stage."""
import json, os, re, subprocess, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
sys.argv = [sys.argv[0]] + sys.argv[1:]
PACKAGE, COVERS, OUT, DATA = sys.argv[1:5]
PK = {1: "03_book_print", 2: "10_book2", 3: "11_book3", 4: "12_book4", 5: "13_book5", 6: "14_book6", 7: "15_book7", 8: "16_book8", 9: "17_book9", 10: "18_book10"}
SLUG = {1: "projet", 2: "marketing", 3: "ecommerce", 4: "flous", 5: "ai", 6: "cuisine", 7: "gym", 8: "contenu", 9: "freelance", 10: "tawasol"}
# page, crop box in points measured from the trimmed page corner
FIG = {1: (74, 28, 48, 392, 231), 2: (15, 28, 138, 392, 318), 3: (33, 28, 262, 392, 440), 4: (47, 28, 138, 392, 276), 5: (28, 28, 48, 392, 142),
       6: (49, 28, 318, 392, 488), 7: (67, 28, 90, 392, 250), 8: (98, 60, 278, 360, 411), 9: (71, 28, 40, 392, 183), 10: (39, 28, 274, 392, 392)}
for n, (pg, x0, y0, x1, y1) in FIG.items():
    pdf = f"{PACKAGE}/{PK[n]}/belDERJA-B{n:02d}-interior-160p-A5-RGB.pdf"
    subprocess.run(["pdftoppm", "-r", "240", "-png", "-singlefile", "-f", str(pg), "-l", str(pg), pdf, "/tmp/w/tex/fig"], check=True)
    k = 240 / 72
    im = Image.open("/tmp/w/tex/fig.png").convert("RGB").crop(tuple(round(v * k) for v in (x0 + 8.76, y0 + 8.36, x1 + 8.76, y1 + 8.36)))
    im.save(f"{OUT}/{SLUG[n]}/figure.webp", quality=86, method=6)
    im.save(f"/tmp/w/tex/figure{n:02d}.png"); print(n, im.size, os.path.getsize(f"{OUT}/{SLUG[n]}/figure.webp"))
# cover art → rhombus list [x, y, half-diagonal, tone] in mm on the front cover (0..148, 0..210); tone 0 ink, 1 paper, 2 signal/colour
pat = re.compile(r'<path d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)L([\d.-]+) ([\d.]+)Z" fill="(#[0-9A-Fa-f]{6})"(?: fill-opacity="([\d.]+)")?')
art = {}
for n in SLUG:
    s = open(f"{COVERS}/B{n:02d}-cover.html", encoding="utf-8").read()
    pts = []
    for m in pat.finditer(s):
        cx = float(m[1]); cy = float(m[4]); h = float(m[3]) - cx; fill = m[9].upper(); op = float(m[10] or 1)
        if not (3 <= cx <= 151) or h < .5 or op < .3: continue
        tone = 0 if fill == "#16191F" else 1 if fill == "#F5F0E6" else 2
        pts.append([round(cx - 3, 1), round(cy - 3, 1), round(h, 2), tone])
    art[SLUG[n]] = pts
    print(SLUG[n], len(pts), "tones", [sum(1 for p in pts if p[3] == t) for t in (0, 1, 2)], "h", min(p[2] for p in pts), max(p[2] for p in pts))
json.dump(art, open(DATA, "w"), separators=(",", ":"))
