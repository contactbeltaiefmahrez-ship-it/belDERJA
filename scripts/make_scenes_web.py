#!/usr/bin/env python3
"""Rendered scenes → web images. Usage: make_scenes_web.py <renders_dir> <public_dir>"""
import glob, os, sys
from PIL import Image
SRC, PUB = sys.argv[1:3]; O = f"{PUB}/scenes"; os.makedirs(O, exist_ok=True)
def save(im, name, w, q=80):
    im.resize((w, round(w * im.height / im.width)), Image.LANCZOS).save(f"{O}/{name}.webp", quality=q, method=6)
for f in sorted(glob.glob(f"{SRC}/*.png")):
    n = os.path.basename(f)[:-4]
    if n.startswith("wa_") or ".tmp" in n: continue
    im = Image.open(f)
    if n.startswith("bundle"): save(im.convert("RGBA"), n, 900, 84); continue
    im = im.convert("RGB")
    if n == "hero-l":
        save(im, n, 1920, 82)
        w, h = im.size; s = im.crop((0, round((h - w * 630 / 1200) / 2), w, round((h + w * 630 / 1200) / 2))).resize((1200, 630), Image.LANCZOS); s.save("/tmp/w/og_base.png")
    elif n == "hero-p": save(im, n, 1000, 80)
    elif n.startswith("world"): save(im, n, 1400, 80); save(im, n + "-700", 700, 78)
    else: save(im, n, min(1800, im.width), 80); save(im, n + "-900", 900, 78)
wa = [Image.open(f).convert("RGBA").resize((168, 168), Image.LANCZOS) for f in sorted(glob.glob(f"{SRC}/wa_*.png"))]
if wa:
    S = Image.new("RGBA", (168 * len(wa), 168)); [S.paste(i, (168 * k, 0)) for k, i in enumerate(wa)]; S.save(f"{O}/whatsapp-object.webp", quality=88, method=6); print("whatsapp frames", len(wa), os.path.getsize(f"{O}/whatsapp-object.webp"))
print(sum(os.path.getsize(p) for p in glob.glob(f"{O}/*.webp")) // 1024, "KB in", len(glob.glob(f"{O}/*.webp")), "files")
