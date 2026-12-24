"""Blender (bpy) building blocks for the belDERJA product scenes. 1 unit = 10 cm.
Every cover is the real print artwork mapped on a book of the real trim size (148 x 210 x 10 mm)."""
import bpy, math, os, random
from mathutils import Vector, Matrix

W, H, T = 1.48, 2.10, 0.10
TH = 0.0035                     # cover board thickness
INK = "#16191F"; PAPER = "#F5F0E6"; SIGNAL = "#E4432D"
SLUGS = "projet marketing ecommerce flous ai cuisine gym contenu freelance tawasol".split()
COLOUR = dict(projet="#E4432D", marketing="#C2306B", ecommerce="#2457D6", flous="#1E6B47", ai="#5B3FC4", cuisine="#E89B1C",
              gym="#7AB929", contenu="#14B3C2", freelance="#F5DC2A", tawasol="#EC94A4")
TEX = os.environ.get("BD_TEX", "/tmp/w/tex")   # flat covers written by scripts/make_covers.py
_mats = {}


def lin(hex_, k=1.0):
    h = hex_.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(min(1, (x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) * k) for x in c) + (1.0,)


def reset(res=(1200, 800), spp=64, exposure=0.0, look="None", bounces=5):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    import addon_utils; addon_utils.enable("cycles", default_set=True)
    _mats.clear()
    s = bpy.context.scene
    s.render.engine = "CYCLES"; s.cycles.samples = spp; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = 0.02
    s.cycles.use_denoising = True; s.cycles.denoiser = "OPENIMAGEDENOISE"
    s.cycles.max_bounces = bounces; s.cycles.diffuse_bounces = min(4, bounces); s.cycles.glossy_bounces = 3; s.cycles.transparent_max_bounces = 8
    s.cycles.transmission_bounces = 6; s.cycles.caustics_reflective = False; s.cycles.caustics_refractive = False
    s.render.resolution_x, s.render.resolution_y = res; s.render.resolution_percentage = 100
    s.view_settings.view_transform = "Standard"; s.view_settings.look = look; s.view_settings.exposure = exposure
    s.render.image_settings.file_format = "PNG"; s.render.threads_mode = "FIXED"; s.render.threads = 2
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True
    return s


def world(color="#FFFFFF", strength=1.0):
    n = bpy.context.scene.world.node_tree.nodes; bg = n.get("Background") or n.new("ShaderNodeBackground")
    bg.inputs[0].default_value = lin(color); bg.inputs[1].default_value = strength
    out = n.get("World Output") or n.new("ShaderNodeOutputWorld")
    bpy.context.scene.world.node_tree.links.new(bg.outputs[0], out.inputs[0])


def mat(name, color=PAPER, rough=.7, spec=.3, img=None, bump=None, sheen=0, coat=0, trans=0, metal=0, emit=0, k=1.0):
    key = (name, color, img)
    if key in _mats: return _mats[key]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin(color, k); b.inputs["Roughness"].default_value = rough
    b.inputs["Specular IOR Level"].default_value = spec; b.inputs["Metallic"].default_value = metal
    if coat: b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = .25
    if sheen: b.inputs["Sheen Weight"].default_value = sheen
    if trans: b.inputs["Transmission Weight"].default_value = trans
    if emit: b.inputs["Emission Color"].default_value = lin(color); b.inputs["Emission Strength"].default_value = emit
    if img:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(img, check_existing=True); t.interpolation = "Cubic"; t.extension = "EXTEND"
        nt.links.new(t.outputs[0], b.inputs["Base Color"])
    if bump:
        kind, scale, strength, dist = bump
        co = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); nt.links.new(co.outputs["Object"], mp.inputs[0])
        if kind == "pages": mp.inputs["Scale"].default_value = (1.2, 1.2, 420)
        else: mp.inputs["Scale"].default_value = scale if isinstance(scale, tuple) else (scale,) * 3
        nz = nt.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 1.0; nz.inputs["Detail"].default_value = 3; nt.links.new(mp.outputs[0], nz.inputs["Vector"])
        bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = strength; bp.inputs["Distance"].default_value = dist
        nt.links.new(nz.outputs[0], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"])
        if kind == "pages":
            rp = nt.nodes.new("ShaderNodeValToRGB"); rp.color_ramp.elements[0].position = .35; rp.color_ramp.elements[1].position = .6
            rp.color_ramp.elements[0].color = lin("#CFC6B4"); rp.color_ramp.elements[1].color = lin("#FBF8F1")
            nt.links.new(nz.outputs[0], rp.inputs[0]); nt.links.new(rp.outputs[0], b.inputs["Base Color"])
    _mats[key] = m
    return m


def mesh(name, verts, faces, uvs=None, mats=(), face_mat=None, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    if uvs:
        ul = me.uv_layers.new(name="UVMap")
        for poly in me.polygons:
            for li, vi in zip(poly.loop_indices, range(len(poly.vertices))): ul.data[li].uv = uvs[poly.index][vi]
    for m in mats: me.materials.append(m)
    if face_mat:
        for p in me.polygons: p.material_index = face_mat[p.index]
    if smooth:
        for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    return ob


def book(slug, loc=(0, 0, 0), rot=(0, 0, 0), lift=.018, t=T, seed=None):
    """Closed book. Local frame: front faces +Z, top is +Y, spine on +X (right-to-left book). Origin = centre."""
    rnd = random.Random(seed if seed is not None else slug)
    lift = lift * rnd.uniform(.6, 1.3)
    r, n = .010, 4
    path = []                                       # outer profile (x, z, u)
    N = 14
    for i in range(N + 1):
        x = -W / 2 + (W - r) * i / N; d = (W / 2 - x) / W
        path.append((x, t / 2 + lift * max(0, d - .1) ** 2.2, (x + W / 2) / W * 148 / 306))
    for i in range(1, n + 1):
        a = math.pi / 2 * i / n; path.append((W / 2 - r + r * math.sin(a), t / 2 - r + r * math.cos(a), (148 + 10 * .06 * i / n) / 306))
    for i in range(0, n + 1):
        a = math.pi / 2 * i / n; path.append((W / 2 - r + r * math.cos(a), -t / 2 + r - r * math.sin(a), (158 - 10 * .06 * (1 - i / n)) / 306))
    for i in range(1, N + 1):
        x = W / 2 - r - (W - r) * i / N; path.append((x, -t / 2, (158 + (W / 2 - x) / W * 148) / 306))
    def normal(i):
        a = path[max(0, i - 1)]; b = path[min(len(path) - 1, i + 1)]; dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz) or 1
        return (dz / L, -dx / L)                     # pointing inwards
    inner = [(p[0] + normal(i)[0] * TH, p[1] + normal(i)[1] * TH) for i, p in enumerate(path)]
    V = []; F = []; UV = []; FM = []
    m = len(path); hy = H / 2
    for p in path: V += [(p[0], -hy, p[1]), (p[0], hy, p[1])]
    for q in inner: V += [(q[0], -hy, q[1]), (q[0], hy, q[1])]
    o = lambda i, top: 2 * i + top
    k = lambda i, top: 2 * m + 2 * i + top
    for i in range(m - 1):
        F.append((o(i, 0), o(i, 1), o(i + 1, 1), o(i + 1, 0))[::-1]); u0, u1 = path[i][2], path[i + 1][2]
        UV.append([(u1, 0), (u1, 1), (u0, 1), (u0, 0)]); FM.append(0)
        F.append((k(i, 0), k(i, 1), k(i + 1, 1), k(i + 1, 0))); UV.append([(0, 0)] * 4); FM.append(1)
        F.append((o(i, 1), k(i, 1), k(i + 1, 1), o(i + 1, 1))); UV.append([(0, 0)] * 4); FM.append(1)
        F.append((o(i, 0), o(i + 1, 0), k(i + 1, 0), k(i, 0))); UV.append([(0, 0)] * 4); FM.append(1)
    for i in (0, m - 1):
        F.append((o(i, 0), k(i, 0), k(i, 1), o(i, 1))); UV.append([(0, 0)] * 4); FM.append(1)
    cov = mat("cover-" + slug, img=f"{TEX}/trim{SLUGS.index(slug) + 1:02d}.png", rough=.48, spec=.35)
    white = mat("board", "#F4F1EA", rough=.8)
    c = mesh("cover-" + slug, V, F, UV, (cov, white), FM)
    # page block
    x0, x1 = -W / 2 + .004, W / 2 - .008; y0, y1 = -H / 2 + .0025, H / 2 - .0025; z0 = -t / 2 + TH; NX = 10
    PV = []; PF = []
    for i in range(NX + 1):
        x = x0 + (x1 - x0) * i / NX; d = (W / 2 - x) / W; zt = t / 2 - TH + lift * .82 * max(0, d - .1) ** 2.2
        PV += [(x, y0, z0), (x, y1, z0), (x, y0, zt), (x, y1, zt)]
    for i in range(NX):
        a, b = 4 * i, 4 * (i + 1)
        PF += [(a, a + 1, b + 1, b), (a + 2, b + 2, b + 3, a + 3), (a, b, b + 2, a + 2), (a + 1, a + 3, b + 3, b + 1)]
    PF += [(0, 2, 3, 1), (4 * NX, 4 * NX + 1, 4 * NX + 3, 4 * NX + 2)]
    pg = mesh("pages-" + slug, PV, PF, None, (mat("pages", "#F6F2E9", rough=.9, spec=.1, bump=("pages", 1, .35, .004)),))
    e = bpy.data.objects.new("book-" + slug, None); bpy.context.collection.objects.link(e)
    c.parent = e; pg.parent = e; e.location = loc; e.rotation_euler = rot
    return e


def bez(p0, p1, p2, p3, t):
    a, b, c, d = (1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3
    return (a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1])


def open_book(slug, left_png, right_png, loc=(0, 0, 0), rot=(0, 0, 0), tl=.055, tr=.045):
    """Open book lying flat, printed pages up. Local: +Y is the top of the page, right page on +X."""
    e = bpy.data.objects.new("open-" + slug, None); bpy.context.collection.objects.link(e)
    side_m = mat("pages", "#F6F2E9", rough=.9, spec=.1, bump=("pages", 1, .35, .004))
    for sgn, th, img, nm in ((1, tr, right_png, "r"), (-1, tl, left_png, "l")):
        N = 40; pts = [bez((0, .012), (.05, th + .20), (.55, th + .085), (W - .01, th), i / N) for i in range(N + 1)]
        L = [0]
        for a, b in zip(pts, pts[1:]): L.append(L[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
        V = []; F = []; UV = []; hy = H / 2 - .003
        for p in pts: V += [(sgn * p[0], -hy, p[1]), (sgn * p[0], hy, p[1])]
        for i in range(N):
            f = (2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1); u0, u1 = L[i] / L[-1], L[i + 1] / L[-1]
            if sgn < 0: f = f[::-1]; q = lambda u: 1 - u; UV.append([(q(u0), 1), (q(u1), 1), (q(u1), 0), (q(u0), 0)])
            else: UV.append([(u0, 0), (u1, 0), (u1, 1), (u0, 1)])
            F.append(f)
        o = mesh(f"page-{nm}", V, F, UV, (mat(f"pg-{img}", img=img, rough=.85, spec=.12),), smooth=True); o.parent = e
        SV = []; SF = []
        for p in pts: SV += [(sgn * p[0], -hy, p[1] - .0015), (sgn * p[0], hy, p[1] - .0015), (sgn * p[0], -hy, .004), (sgn * p[0], hy, .004)]
        for i in range(N):
            a, b = 4 * i, 4 * i + 4; SF += [(a, b, b + 2, a + 2), (a + 1, a + 3, b + 3, b + 1)]
        a = 4 * N; SF.append((a, a + 1, a + 3, a + 2))
        s = mesh(f"stack-{nm}", SV, SF, None, (side_m,)); s.parent = e
    cw = 2 * W + .11
    cm = mat("coverflat-" + slug, COLOUR[slug], rough=.5)
    cv = mesh("under", [(-cw / 2, -H / 2 - .006, .0), (cw / 2, -H / 2 - .006, 0), (cw / 2, H / 2 + .006, 0), (-cw / 2, H / 2 + .006, 0),
                        (-cw / 2, -H / 2 - .006, .004), (cw / 2, -H / 2 - .006, .004), (cw / 2, H / 2 + .006, .004), (-cw / 2, H / 2 + .006, .004)],
              [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], None, (cm,)); cv.parent = e
    e.location = loc; e.rotation_euler = rot
    return e


def band(slug_books_t, width=.62, loc=(0, 0, 0), rot=(0, 0, 0), color=PAPER, img=None):
    """Paper band wrapped around a pile (thickness given)."""
    t = slug_books_t; g = .004; w2, z2 = W / 2 + g + .012, t / 2 + g
    V = []; F = []
    ring = [(-w2, -z2), (w2, -z2), (w2, z2), (-w2, z2)]
    for x, z in ring: V += [(x, -width / 2, z), (x, width / 2, z)]
    for i in range(4):
        a, b = 2 * i, 2 * ((i + 1) % 4); F.append((a, b, b + 1, a + 1))
    o = mesh("band", V, F, None, (mat("band", color, rough=.75),)); o.location = loc; o.rotation_euler = rot
    return o


def box(size, loc, material, bevel=.0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.data.materials.append(material)
    if bevel:
        m = o.modifiers.new("b", "BEVEL"); m.width = bevel; m.segments = 3
    return o


def lathe(profile, loc, material, steps=64, smooth=True, close=False):
    V = []; F = []; n = len(profile)
    for s in range(steps):
        a = 2 * math.pi * s / steps
        for r, z in profile: V.append((r * math.cos(a), r * math.sin(a), z))
    for s in range(steps):
        for i in range(n - 1):
            a, b = s * n + i, ((s + 1) % steps) * n + i; F.append((a, b, b + 1, a + 1))
    o = mesh("lathe", V, F, None, (material,), smooth=smooth); o.location = loc
    return o


def nuqta(loc, h, depth, material, rot=(0, 0, 0)):
    """The brand rhombus as a small solid tile, in the local XZ plane (upright)."""
    V = [(0, -depth / 2, h), (h, -depth / 2, 0), (0, -depth / 2, -h), (-h, -depth / 2, 0), (0, depth / 2, h), (h, depth / 2, 0), (0, depth / 2, -h), (-h, depth / 2, 0)]
    F = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    o = mesh("nuqta", V, F, None, (material,)); o.location = loc; o.rotation_euler = rot
    return o


def lattice(size, loc, rot, cell=.55, open_=.36, thickness=.0):
    """A screen of rhombus openings: sunlight through it falls as nuqtas."""
    m = bpy.data.materials.new("lattice"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    co = N("ShaderNodeTexCoord"); sp = N("ShaderNodeSeparateXYZ"); L(co.outputs["Object"], sp.inputs[0])
    def ab(sock, off=0):
        a = N("ShaderNodeMath"); a.operation = "MULTIPLY_ADD"; L(sock, a.inputs[0]); a.inputs[1].default_value = 1 / cell; a.inputs[2].default_value = 100 + off
        f = N("ShaderNodeMath"); f.operation = "FRACT"; L(a.outputs[0], f.inputs[0])
        s = N("ShaderNodeMath"); s.operation = "SUBTRACT"; L(f.outputs[0], s.inputs[0]); s.inputs[1].default_value = .5
        q = N("ShaderNodeMath"); q.operation = "ABSOLUTE"; L(s.outputs[0], q.inputs[0]); return q.outputs[0]
    def rh(off):
        p = N("ShaderNodeMath"); p.operation = "ADD"; L(ab(sp.outputs[0], off), p.inputs[0]); L(ab(sp.outputs[1], off), p.inputs[1])
        c = N("ShaderNodeMath"); c.operation = "LESS_THAN"; L(p.outputs[0], c.inputs[0]); c.inputs[1].default_value = open_; return c.outputs[0]
    mx = N("ShaderNodeMath"); mx.operation = "MAXIMUM"; L(rh(0), mx.inputs[0]); L(rh(.5), mx.inputs[1])
    t = N("ShaderNodeBsdfTransparent"); d = N("ShaderNodeBsdfDiffuse"); d.inputs[0].default_value = lin("#BBB4A6"); mi = N("ShaderNodeMixShader")
    L(mx.outputs[0], mi.inputs[0]); L(d.outputs[0], mi.inputs[1]); L(t.outputs[0], mi.inputs[2]); o = N("ShaderNodeOutputMaterial"); L(mi.outputs[0], o.inputs[0])
    sx, sy = size[0] / 2, size[1] / 2
    ob = mesh("lattice", [(-sx, -sy, 0), (sx, -sy, 0), (sx, sy, 0), (-sx, sy, 0)], [(0, 1, 2, 3)], None, (m,)); ob.location = loc; ob.rotation_euler = rot; ob.visible_camera = False; ob.visible_diffuse = False; ob.visible_glossy = False
    return ob


def sun(direction, strength=4, angle=.6, color="#FFF1DC"):
    l = bpy.data.lights.new("sun", "SUN"); l.energy = strength; l.angle = math.radians(angle); l.color = lin(color)[:3]
    o = bpy.data.objects.new("sun", l); bpy.context.collection.objects.link(o)
    o.rotation_euler = Vector(direction).to_track_quat("-Z", "Y").to_euler(); return o


def area(loc, target, size=4, power=300, color="#FFFFFF", size_y=None):
    l = bpy.data.lights.new("area", "AREA"); l.energy = power; l.size = size; l.color = lin(color)[:3]
    if size_y: l.shape = "RECTANGLE"; l.size_y = size_y
    o = bpy.data.objects.new("area", l); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return o


def camera(loc, target, lens=50, focus=None, fstop=None, shift=(0, 0)):
    c = bpy.data.cameras.new("cam"); o = bpy.data.objects.new("cam", c); bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); c.lens = lens
    c.shift_x, c.shift_y = shift
    if fstop: c.dof.use_dof = True; c.dof.focus_distance = (Vector(focus or target) - Vector(loc)).length; c.dof.aperture_fstop = fstop
    bpy.context.scene.camera = o; return o


def cyclorama(color, k=1.0, depth=8, height=8, width=24, y=3.0, r=2.0, rough=.9):
    """Seamless studio backdrop: floor (z=0) curving into a wall at y."""
    prof = [(-depth, 0)]
    for i in range(17):
        a = math.pi / 2 * i / 16; prof.append((y - r + r * math.sin(a), r - r * math.cos(a)))
    prof.append((y, height)); V = []; F = []
    for yy, z in prof: V += [(-width / 2, yy, z), (width / 2, yy, z)]
    for i in range(len(prof) - 1): F.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    return mesh("cyc", V, F, None, (mat("cyc" + color, color, rough=rough, spec=.1, k=k),), smooth=True)


def render(path):
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
