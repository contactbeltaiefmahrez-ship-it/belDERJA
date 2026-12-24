"""belDERJA editorial scenes, path traced with the real covers.
Usage: python scenes.py <scene> <out.png> <width> <height> <samples> [slug]"""
import sys, os, math, random, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

rad = math.radians
FLAT = lambda rz=0: (0, 0, rad(rz))                       # lying on the table, front up
STAND = lambda rz=0, lean=0: (rad(90 - lean), 0, rad(rz))   # upright, front towards -Y
ORDER = ["ai", "flous", "gym", "marketing", "contenu", "projet", "freelance", "ecommerce", "tawasol", "cuisine"]


def plaster(color="#F3EEE4", k=1.0):
    return mat("plaster" + color, color, rough=.95, spec=.08, bump=("n", 2.2, .16, .05), k=k)


def wood(color="#B98A5A"):
    m = mat("wood" + color, color, rough=.55, spec=.35)
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    if not nt.nodes.get("grain"):
        co = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (.35, 6.0, 6.0)
        nz = nt.nodes.new("ShaderNodeTexNoise"); nz.name = "grain"; nz.inputs["Scale"].default_value = 2.2; nz.inputs["Detail"].default_value = 6; nz.inputs["Distortion"].default_value = .6
        rp = nt.nodes.new("ShaderNodeValToRGB"); rp.color_ramp.elements[0].position = .32; rp.color_ramp.elements[1].position = .72
        rp.color_ramp.elements[0].color = lin(color, .62); rp.color_ramp.elements[1].color = lin(color, 1.12)
        L = nt.links.new; L(co.outputs["Object"], mp.inputs[0]); L(mp.outputs[0], nz.inputs["Vector"]); L(nz.outputs[0], rp.inputs[0]); L(rp.outputs[0], b.inputs["Base Color"])
    return m


def glass():
    m = mat("glass", "#FFFFFF", rough=.02, spec=.5, trans=1.0); m.node_tree.nodes["Principled BSDF"].inputs["IOR"].default_value = 1.45; return m


def tea(loc, s=1.0):
    """Small Tunisian tea glass."""
    o = lathe([(0, .0), (.17 * s, 0), (.185 * s, .03 * s), (.20 * s, .35 * s), (.235 * s, .74 * s), (.222 * s, .74 * s), (.188 * s, .36 * s), (.172 * s, .06 * s), (0, .06 * s)], loc, glass())
    lq = mat("tea", "#D9772B", rough=.02, trans=.96); t = lathe([(0, .062 * s), (.170 * s, .064 * s), (.186 * s, .36 * s), (.203 * s, .56 * s), (0, .56 * s)], loc, lq); return o


def cup(loc, color="#FFFFFF", s=1.0):
    m = mat("cup" + color, color, rough=.25, spec=.5)
    lathe([(0, 0), (.26 * s, 0), (.30 * s, .04 * s), (.40 * s, .40 * s), (.43 * s, .62 * s), (.40 * s, .62 * s), (.37 * s, .40 * s), (.27 * s, .08 * s), (0, .07 * s)], loc, m)
    lathe([(0, .50 * s), (.385 * s, .50 * s)], loc, mat("coffee", "#2A1409", rough=.12, spec=.5))
    lathe([(0, 0), (.45 * s, .0), (.66 * s, .07 * s), (.66 * s, .09 * s), (.44 * s, .03 * s), (0, .025 * s)], (loc[0], loc[1], loc[2] - .03 * s), m)


def pencil(loc, rz, color=INK, L=1.75):
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=.036, depth=L, location=(loc[0], loc[1], loc[2] + .036), rotation=(rad(90), 0, rad(rz)))
    o = bpy.context.object; o.data.materials.append(mat("pencil" + color, color, rough=.4))
    d = Vector((math.sin(rad(rz)), -math.cos(rad(rz)), 0)) * (L / 2 + .07)
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=.036, radius2=.006, depth=.16, location=(loc[0] + d.x, loc[1] + d.y, loc[2] + .036), rotation=(rad(90), 0, rad(rz)))
    bpy.context.object.data.materials.append(mat("tip", "#D9B583", rough=.7))


def branch(base, seed=3, height=2.6, leaves=34, tilt=(.25, -.1)):
    """Olive branch in a vase."""
    R = random.Random(seed); stem = mat("stem", "#6B5B3E", rough=.8); leaf = mat("leaf", "#6F7F4F", rough=.55, spec=.3); leaf2 = mat("leaf2", "#9AA883", rough=.6)
    for b in range(3):
        cu = bpy.data.curves.new("st", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = .012; sp = cu.splines.new("POLY"); n = 14; sp.points.add(n)
        ang = R.uniform(0, 6.28); sprd = R.uniform(.25, .6); P = []
        for i in range(n + 1):
            t = i / n; h = height * (.75 + .25 * b / 2) * t
            x = base[0] + math.cos(ang) * sprd * t ** 1.7 + tilt[0] * t ** 2; y = base[1] + math.sin(ang) * sprd * .5 * t ** 1.7 + tilt[1] * t * t; P.append(Vector((x, y, base[2] + h))); sp.points[i].co = (x, y, base[2] + h, 1)
        o = bpy.data.objects.new("st", cu); cu.materials.append(stem); bpy.context.collection.objects.link(o)
        for l in range(leaves // 3 * 2):
            i = R.randint(4, n - 1); p = P[i].lerp(P[i + 1], R.random()); L = R.uniform(.26, .42); w = L * .13
            V = [(0, 0, 0), (L * .3, w, .01), (L * .7, w * .8, .0), (L, 0, -.02), (L * .7, -w * .8, 0), (L * .3, -w, .01), (L * .5, 0, .03)]
            F = [(0, 1, 6), (1, 2, 6), (2, 3, 6), (3, 4, 6), (4, 5, 6), (5, 0, 6)]
            lo = mesh("leaf", V, F, None, (leaf if R.random() < .7 else leaf2,), smooth=True); lo.location = p
            lo.rotation_euler = (R.uniform(-.8, .8), R.uniform(-1.1, .1), R.uniform(0, 6.28))


def vase(loc, color="#E9E2D4", s=1.0):
    lathe([(0, 0), (.26 * s, 0), (.40 * s, .22 * s), (.44 * s, .52 * s), (.34 * s, .86 * s), (.15 * s, 1.05 * s), (.14 * s, 1.22 * s), (.19 * s, 1.30 * s), (.16 * s, 1.30 * s), (.11 * s, 1.2 * s), (.12 * s, 1.0 * s), (0, .9 * s)], loc, mat("vase" + color, color, rough=.8, bump=("n", 9, .12, .02)))


def pile(slugs, x=0, y=0, z=0, seed=1, jitter=5, face=-90):
    """Books lying flat in a pile, spines towards the camera (-Y)."""
    R = random.Random(seed)
    for i, s in enumerate(slugs):
        book(s, loc=(x + R.uniform(-.05, .05), y + R.uniform(-.05, .05), z + T / 2 + i * (T + .003)), rot=FLAT(face + R.uniform(-jitter, jitter)), lift=.004)
    return z + len(slugs) * (T + .003)


# ------------------------------------------------------------------------------------------------ scenes
def niche(a):
    """A modern Tunisian interior: arched niche in a plaster wall, sunlight falling as nuqtas."""
    s = reset((a.w, a.h), a.spp, bounces=5); world("#DCE8F4", .42)
    wallm = plaster("#F4EFE6"); inner = plaster("#E3D9C6")
    # wall with an arch opening
    ax, aw, az0, ah = -.4, 3.0, -1.6, 3.2       # arch centre x, half width, base z, straight height
    X0, X1, Z0, Z1 = -11, 11, -3.4, 7.5; pts = [(ax - aw, az0), (ax - aw, az0 + ah)]
    pts += [(ax - aw * math.cos(math.pi * i / 28), az0 + ah + aw * .92 * math.sin(math.pi * i / 28)) for i in range(1, 28)] + [(ax + aw, az0 + ah), (ax + aw, az0)]
    n = len(pts); outer = []
    for (x, z) in pts:
        if z <= az0 + ah: outer.append((X0 if x < ax else X1, z))
        else:
            dx, dz = x - ax, z - (az0 + ah); k = min((X1 - ax) / abs(dx) if abs(dx) > 1e-6 else 1e9, (Z1 - az0 - ah) / dz); outer.append((ax + dx * k, az0 + ah + dz * k))
    V = [(x, 0, z) for x, z in pts] + [(x, 0, z) for x, z in outer] + [(x, 1.5, z) for x, z in pts]
    F = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]; mesh("wall", V, F, None, (wallm,))
    mesh("jamb", V, [(i, 2 * n + i, 2 * n + i + 1, i + 1) for i in range(n - 1)], None, (inner,), smooth=False)
    mesh("back", [(X0, 1.5, Z0), (X1, 1.5, Z0), (X1, 1.5, Z1), (X0, 1.5, Z1)], [(0, 1, 2, 3)], None, (inner,))
    mesh("low", [(X0, 0, Z0), (X1, 0, Z0), (X1, 0, az0), (X0, 0, az0)], [(0, 1, 2, 3)], None, (wallm,))
    box((2 * aw + .02, 1.95, .16), (ax, .62, az0 - .08), wood("#C79C6B"), .015)
    z = az0
    order = ["projet", "ecommerce", "freelance", "flous", "tawasol"]; x = ax - 2.55
    for i, sl in enumerate(order):                      # standing, spines to the room, slightly fanned
        book(sl, loc=(x + .1 + i * .125, .72, z + H / 2), rot=(rad(90), 0, rad(-90 + 0)), lift=.004)
    book("contenu", loc=(x + 1.62, .60, z + H / 2 * math.cos(rad(9)) + .0), rot=STAND(-14, 9))
    top = pile(["ai", "gym", "cuisine"], x=ax + 1.35, y=.62, z=z, seed=5, jitter=7)
    book("marketing", loc=(ax + 1.30, .62, top + T / 2), rot=FLAT(-68), lift=.006)
    vase((ax + 2.45, .78, z), "#EFE8DA", .95); branch((ax + 2.45, .78, z + 1.0), 7, 2.5, 40, (-.55, -.25))
    lattice((16, 16), (-6.4, -7.4, 7.0), (rad(52), 0, rad(-38)), cell=1.35, open_=.38)
    sun((.62, .74, -.56), 5.2, .55, "#FFE6C4")
    camera((.3, -11.6, .55), (.3, 0, .72), 50)


def desk(a):
    """Work desk seen from above: a real open spread, two books, tea."""
    reset((a.w, a.h), a.spp, bounces=5); world("#E6EEF7", .55)
    box((16, 11, .3), (0, 0, -.15), wood("#C99B68"), .02)
    open_book("freelance", f"{TEX}/page09-71.png", f"{TEX}/page09-70.png", (-.35, -.15, .0), FLAT(7))
    book("projet", loc=(-3.05, .85, T / 2), rot=FLAT(-13)); book("marketing", loc=(-2.95, .95, T * 1.5 + .004), rot=FLAT(9))
    book("flous", loc=(2.95, 1.55, T / 2), rot=FLAT(-22))
    book("contenu", loc=(3.05, -1.75, T / 2), rot=FLAT(14))
    tea((-2.55, -1.75, 0), 1.35); pencil((1.55, -1.05, .0), 28, SIGNAL)
    lathe([(0, 0), (.62, 0), (.66, .05), (.60, .05), (.55, .025), (0, .022)], (-2.55, -1.75, 0), mat("saucer", "#0F5257", rough=.35))
    lattice((22, 22), (6.4, 5.0, 8.0), (0, 0, rad(12)), cell=3.1, open_=.43)
    sun((-.62, -.46, -.72), 4.0, .7, "#FFE9CB")
    camera((0, -3.6, 9.4), (0, -.05, 0), 52)


def stack10(a):
    """The ten books in one pile, spines out, on a plinth."""
    reset((a.w, a.h), a.spp, bounces=5); world("#FFFFFF", .5); c = "#E4432D"
    cyclorama(c, y=4.2, r=2.6)
    box((3.2, 2.6, .9), (0, 0, .45), mat("plinth", c, rough=.9, spec=.1), .015)
    top = pile(["ai", "flous", "gym", "ecommerce", "marketing", "contenu", "cuisine", "tawasol", "freelance"], z=.9, seed=8, jitter=6)
    book("projet", loc=(.08, -.02, top + T / 2 + .0), rot=FLAT(-17), lift=.006)
    area((-5, -5, 7), (0, 0, 1), 3.2, 620, "#FFF4E4"); area((6, -4, 3), (0, 0, 1), 4, 90)
    camera((1.2, -8.4, 4.0), (0, 0, 1.28), 60)


def shelf(a):
    """Library shelves full of belDERJA spines, two books facing out."""
    reset((a.w, a.h), a.spp, bounces=4); world("#F2F5FA", .5); wd = wood("#D8B78C"); R = random.Random(21)
    mesh("bk", [(-9, 1.3, -6), (9, 1.3, -6), (9, 1.3, 6), (-9, 1.3, 6)], [(0, 1, 2, 3)], None, (mat("bkp", "#D8B78C", rough=.7, k=.55),))
    for zz in (-3.72, -1.24, 1.24, 3.72): box((18, 1.9, .12), (0, .35, zz), wd, .01)
    for zz, faces in ((-3.66, {8: "gym", 27: "tawasol"}), (-1.18, {14: "freelance", 33: "marketing"}), (1.30, {5: "ecommerce", 24: "projet"})):
        x = -6.8; i = 0; run = 0; cur = None
        while x < 6.8:
            if i in faces:
                x += .82; book(faces[i], loc=(x, -.12, zz + H / 2 * math.cos(rad(7))), rot=STAND(0, 7)); x += .84
            else:
                if run == 0: cur = R.choice([q for q in SLUGS if q != cur]); run = R.randint(2, 5)
                book(cur, loc=(x, R.uniform(-.02, .02), zz + H / 2), rot=(rad(90), 0, rad(-90)), lift=.002, seed=i); x += T + .004; run -= 1
                if R.random() < .035: x += R.uniform(.05, .22)
            i += 1
    area((-6, -9, 7), (0, 0, 0), 5, 1050, "#FFF1DE"); area((8, -7, 1), (0, 0, 0), 4, 160)
    camera((1.9, -9.6, .25), (.0, 0, .05), 50, focus=(.2, 0, 0), fstop=1.1)


def closeup(a):
    """Macro: spines, paper edge and corner."""
    reset((a.w, a.h), a.spp, bounces=5); world("#FFFFFF", .5); cyclorama("#F5DC2A", y=5, r=3)
    z = 0; R = random.Random(3)
    for i, sl in enumerate(["ecommerce", "projet", "ai", "tawasol", "flous", "cuisine"]):
        book(sl, loc=(R.uniform(-.06, .06), R.uniform(-.05, .05), T / 2 + i * (T + .003)), rot=FLAT(-90 + (R.uniform(-9, 9) if i % 2 else 180 + R.uniform(-7, 7))), lift=.004)
    area((-3, -4, 4), (0, 0, .3), 2, 230, "#FFF4E4"); area((4, -3, 2), (0, 0, .3), 2, 40)
    camera((1.9, -3.5, 1.05), (.18, -.35, .33), 62, focus=(.55, -.72, .36), fstop=.5)


def sill(a):
    """Reading corner: an open book on a window seat, afternoon light."""
    reset((a.w, a.h), a.spp, bounces=5); world("#DDE9F5", .48)
    mesh("wall", [(-9, 2.6, -1), (9, 2.6, -1), (9, 2.6, 8), (-9, 2.6, 8)], [(0, 1, 2, 3)], None, (plaster("#F0E9DC"),))
    box((18, 5.2, .5), (0, 0, -.25), plaster("#EDE5D6"), .06)
    vase((-3.0, 1.15, 0), "#0F5257", 1.2); branch((-3.0, 1.15, 1.3), 12, 2.6, 44, (.35, -.2))
    open_book("cuisine", f"{TEX}/page06-49.png", f"{TEX}/page06-48.png", (.35, -.35, .0), FLAT(-9))
    book("tawasol", loc=(3.0, .55, T / 2), rot=FLAT(24)); book("gym", loc=(3.05, .6, T * 1.5 + .004), rot=FLAT(6))
    tea((2.55, -1.15, 0), 1.5)
    lathe([(0, 0), (.66, 0), (.70, .05), (.64, .05), (.58, .025), (0, .022)], (2.55, -1.15, 0), mat("saucer2", "#E89B1C", rough=.4))
    lattice((24, 24), (7.6, -4.6, 8.0), (0, 0, rad(16)), cell=2.7, open_=.43)
    sun((-.66, .40, -.62), 4.4, .7, "#FFDFB6")
    camera((.1, -8.4, 4.4), (.05, .3, .75), 45)


def worldscene(a):
    """One book in the world of its own cover: same colour, the cover's own nuqtas standing in space."""
    sl = a.slug; c = COLOUR[sl]; reset((a.w, a.h), a.spp, bounces=5); world("#FFFFFF", .46); cyclorama(c, y=5.0, r=3.2, width=40)
    art = json.load(open("/tmp/w/art.json"))[sl]; mi = mat("nq-ink", INK, rough=.55, spec=.3); mp = mat("nq-paper", "#FBF7EE", rough=.7)
    k = .034; ox, oz = -1.55, 3.95                         # 148x210 mm artwork blown up behind the book
    for i, (x, y, h, t) in enumerate(sorted(art, key=lambda p: -p[2])[:230]):
        dep = .10 + h * .012; yy = 2.1 + math.sin(x * .13) * .35 + (0 if t else -.35)
        nuqta((ox + (x - 74) * k * 1.25, yy, oz + (105 - y) * k * 1.12 - 1.2), h * k * 1.15, dep, mp if t else mi)
    portrait = a.h > a.w
    bx = 0 if portrait else 1.15
    book(sl, loc=(bx, 0, H / 2 * math.cos(rad(4)) + .0), rot=STAND(-20, 4), lift=.03)
    book(sl, loc=(bx - 1.35, -1.15, T / 2), rot=FLAT(26), lift=.02) if not portrait else None
    area((-5, -6, 7), (0, 0, 1), 3.4, 640, "#FFF6EA"); area((6, -4, 3), (0, 0, 1), 4, 110)
    camera((.35, -9.2, 1.9), (-.1, 0, 1.42), 46 if not portrait else 52)


def bundle(a):
    """n books in a paper band, transparent background."""
    n = int(a.slug); s = reset((a.w, a.h), a.spp, bounces=4); world("#FFFFFF", .62); s.render.film_transparent = True; s.render.image_settings.color_mode = "RGBA"
    g = mesh("floor", [(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [(0, 1, 2, 3)], None, (mat("f", "#FFFFFF"),)); g.is_shadow_catcher = True
    sets = {2: ["ecommerce", "marketing"], 3: ["flous", "freelance", "projet"], 5: ["ai", "gym", "tawasol", "ecommerce", "cuisine"],
            10: ["ai", "flous", "gym", "ecommerce", "marketing", "contenu", "cuisine", "tawasol", "freelance", "projet"]}[n]
    R = random.Random(n)
    for i, sl in enumerate(sets):
        book(sl, loc=(R.uniform(-.012, .012), R.uniform(-.012, .012), T / 2 + i * (T + .002)), rot=FLAT(-90 + R.uniform(-.6, .6)), lift=.001)
    t = n * (T + .002); b = band(t, .78, (0, 0, t / 2), FLAT(-90))
    area((-4, -5, 6), (0, 0, .3), 3, 420, "#FFF6EA"); area((5, -4, 3), (0, 0, .3), 3, 70)
    camera((0, -9.0, 2.9), (0, 0, .56), 95)


def hero(a):
    """Static hero: the ten books in the ten-nuqta triangle of the brand, cut out with their shadows.
    Same poses, projection and light direction as the WebGL stage at a 1440 x 900 (or 390 x 844) window, so one replaces the other unseen."""
    s = reset((a.w, a.h), a.spp, bounces=5); world("#FFFFFF", .42); s.render.film_transparent = True; s.render.image_settings.color_mode = "RGBA"
    P = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "hero_pose.json"))); q = P["portrait" if a.slug == "portrait" else "landscape"]
    (fw, fh), (cx, cy), (dx, dy, d) = q["fit"], q["centre"], q["view"]; w = mesh("wall", [(-40, 1.44, -25), (40, 1.44, -25), (40, 1.44, 25), (-40, 1.44, 25)], [(0, 1, 2, 3)], None, (mat("wall", "#D63A25", rough=.95, spec=.05),)); w.is_shadow_catcher = True
    for sl, (x, y, z, rx, ry, rz) in q["books"].items():   # same convention as the WebGL stage: R = Ry(yaw) Rx(pitch) Rz(roll)
        e = book(sl); e.matrix_world = Matrix.Translation((x, -z, y)) @ Matrix.Rotation(rad(ry), 4, "Z") @ Matrix.Rotation(rad(90 + rx), 4, "X") @ Matrix.Rotation(rad(rz), 4, "Z")
    area((cx - 5.6, -11.2, 7.4), (cx, 0, 0), 5, 1250, "#FFF7EC"); area((cx + 7, -5, 3), (cx, 0, 0), 4, 130)
    W = fw * 1.4; c = camera((cx + dx, -d, cy + dy), (cx + dx, 0, cy + dy), d / W * 36, shift=(-dx / W, -dy / W)); c.data.sensor_fit = "HORIZONTAL"; c.data.clip_end = 200


def whatsapp(a):
    """Original floating chat object: a rounded bubble carrying the three belDERJA nuqtas. slug = yaw in degrees."""
    s = reset((a.w, a.h), a.spp, bounces=6); world("#FFFFFF", .75); s.render.film_transparent = True; s.render.image_settings.color_mode = "RGBA"
    yaw = rad(float(a.slug)); g = mat("wa", "#1FA855", rough=.22, spec=.55, coat=.6); p = mat("wp", "#FFFDF8", rough=.4)
    cu = bpy.data.curves.new("b", "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"; cu.extrude = .17; cu.bevel_depth = .13; cu.bevel_resolution = 6
    sp = cu.splines.new("POLY"); P = []
    for i in range(96):                                   # soft square, one corner drawn out as the tail
        t = 2 * math.pi * i / 96; c, d = math.cos(t), math.sin(t); r = .98 / ((abs(c) ** 3.1 + abs(d) ** 3.1) ** (1 / 3.1))
        tail = max(0, math.cos(t - rad(225))) ** 34 * .42; P.append(((r + tail) * c, (r + tail) * d))
    sp.points.add(len(P) - 1); sp.use_cyclic_u = True
    for q, (x, z) in zip(sp.points, P): q.co = (x, z, 0, 1)
    o = bpy.data.objects.new("b", cu); cu.materials.append(g); bpy.context.collection.objects.link(o)
    root = bpy.data.objects.new("root", None); bpy.context.collection.objects.link(root); o.parent = root; o.rotation_euler = (rad(90), 0, 0)
    for x, z, h in ((-.36, -.20, .27), (.36, -.20, .27), (0, .36, .27)):
        n = nuqta((x, -.40, z), h, .24, p); m = n.modifiers.new("b", "BEVEL"); m.width = .035; m.segments = 3; n.parent = root
    root.rotation_euler = (rad(5), rad(-4) * math.sin(yaw * 2), yaw)
    area((-3, -4, 5), (0, 0, 0), 2.4, 260); area((4, -3, 1), (0, 0, 0), 2.5, 70); area((0, 4, 3), (0, 0, 0), 2, 90, "#FFF0D8")
    camera((0, -7.2, .35), (0, 0, -.03), 82)


class A: pass
if __name__ == "__main__":
    a = A(); a.scene, out = sys.argv[1:3]; a.w, a.h, a.spp = map(int, sys.argv[3:6]); a.slug = sys.argv[6] if len(sys.argv) > 6 else None
    {"niche": niche, "desk": desk, "stack10": stack10, "shelf": shelf, "closeup": closeup, "sill": sill, "world": worldscene, "bundle": bundle, "hero": hero, "whatsapp": whatsapp}[a.scene](a)
    render(out)
