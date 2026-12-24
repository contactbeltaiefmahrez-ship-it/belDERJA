"""Turns the two hero renders (cut out, with their shadows) into web images whose shadows fade before the edge of the picture."""
import sys
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]


def ramp(n, edge):
    t = np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / (n * edge), 0, 1); return t * t * (3 - 2 * t)


for name, sizes in (("l", ((1800, "hero-l"), (1100, "hero-l-1100"))), ("p", ((1100, "hero-p"), (700, "hero-p-700")))):
    im = np.asarray(Image.open(f"{SRC}/hero2-{name}.png").convert("RGBA")).astype(np.float32) / 255; rgb, a = im[..., :3], im[..., 3]
    h, w = a.shape; base = np.median(np.r_[a[: h // 40].ravel(), a[:, : w // 40].ravel()]); shade = np.clip((a - base) / (1 - base), 0, 1) * np.outer(ramp(h, .16), ramp(w, .16)) * .72
    k = np.maximum(np.clip(rgb.max(-1) * a * 9, 0, 1), np.clip((a - .95) / .04, 0, 1))        # 1 on the books and their edges, 0 on the bare wall
    alpha = shade * (1 - k) + a * k; col = rgb * k[..., None] + np.array([.1, .05, .03]) * (1 - k[..., None])      # only the wall shadow is softened
    out = Image.fromarray((np.dstack([col, alpha]) * 255 + .5).astype(np.uint8), "RGBA"); print(name, out.size, "base %.3f" % base, "strongest shadow %.2f" % shade[k < .01].max())
    for width, file in sizes:
        r = out.resize((width, round(h * width / w)), Image.LANCZOS); r.save(f"{OUT}/{file}.webp", quality=82, alpha_quality=80, method=6); print("  ", file, r.size)
