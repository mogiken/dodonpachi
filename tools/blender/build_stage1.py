import bpy, math, os, json, sys
from mathutils import Matrix, Vector

# TIDEBREAK Stage1 sprites - EEVEE orthographic, square renders (game sprites are square-scaled).
# +Z camera, player nose +Y, enemies nose -Y. Every sprite keeps >=8% transparent margin.
# Anchors are normalised with TOP-LEFT origin (image x right, y down), matching the game's layout.
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "assets", "stage1")
os.makedirs(OUT, exist_ok=True)
MANIFEST_PATH = os.path.join(OUT, "manifest.json")

# --- palette (sRGB hex from STAGE1_PLAN.md section 7) ---
IVORY = "#FFFFFF"   # player / light paint (pure white for readability)
RUST = "#D95B2B"    # bright orange-red enemies (high contrast vs dark sea)
QUAY = "#384956"    # blue-grey concrete / steel
SEA = "#102532"     # deep navy sea
DARK = "#111A21"    # inner frames, gaps
YELLOW = "#C99A2E"  # industrial markings only
GLOW = "#FF8A2A"    # engine / muzzle light
COOL = "#7FC8D8"    # cool rim light


def _lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def srgb(hexstr, a=1.0):
    h = hexstr.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))
    return (_lin(r), _lin(g), _lin(b), a)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mat(name, color, rough=0.45, metallic=0.0, emissive=None, e_strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bs = m.node_tree.nodes["Principled BSDF"]
    bs.inputs["Base Color"].default_value = srgb(color) if isinstance(color, str) else (*color, 1)
    bs.inputs["Roughness"].default_value = rough
    bs.inputs["Metallic"].default_value = metallic
    if emissive is not None:
        bs.inputs["Emission Color"].default_value = srgb(emissive) if isinstance(emissive, str) else (*emissive, 1)
        bs.inputs["Emission Strength"].default_value = e_strength
    return m


def _finish(o, material, bevel=0.02):
    if material:
        o.data.materials.append(material)
    if bevel > 0:
        mod = o.modifiers.new("bev", "BEVEL")
        mod.width = bevel
        mod.segments = 3
        bpy.context.view_layer.update()
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return o


def box(name, loc, scale, material, rot=(0, 0, 0), bevel=0.02):
    # scale is HALF-extent (Blender cube default size 2), kept from the original helper.
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return _finish(o, material, bevel)


def cone(name, loc, radius, depth, material, rot=(0, 0, 0), radius2=0.0, verts=24):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=radius, radius2=radius2, depth=depth,
                                    location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    return _finish(o, material, 0.015)


def prism(name, loc, root_chord, tip_chord, span, thick, material, side=1, sweep=0.0):
    # Tapered wing: root chord long, tip chord short, swept tip. side=+1 right, -1 left.
    hx = span / 2; y0 = root_chord / 2; y1 = tip_chord / 2; z = thick / 2
    verts = [(-hx, -y0, -z), (-hx, y0, -z), (hx - sweep, -y1, -z), (hx - sweep, y1, -z),
             (-hx, -y0, z), (-hx, y0, z), (hx - sweep, -y1, z), (hx - sweep, y1, z)]
    faces = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (2, 6, 7, 3), (0, 2, 6, 4), (1, 5, 7, 3)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    if side < 0:
        o.scale.x = -1
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bpy.ops.object.editmode_toggle()
    try:
        bpy.ops.mesh.normals_make_consistent(inside=False)
    except Exception:
        pass
    bpy.ops.object.editmode_toggle()
    return _finish(o, material, 0.015)


def hull(name, loc, rx, ry, rz, material):
    bpy.ops.mesh.primitive_uv_sphere_add(location=loc, segments=24, ring_count=12)
    o = bpy.context.active_object
    o.name = name
    o.scale = (rx, ry, rz)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return _finish(o, material, 0.02)


def cyl(name, loc, radius, depth, material, rot=(0, 0, 0), verts=32):
    bpy.ops.mesh.primitive_cylinder_add(location=loc, radius=radius, depth=depth, rotation=rot, vertices=verts)
    o = bpy.context.active_object
    o.name = name
    return _finish(o, material, 0.015)


def setup_scene(ortho=2.4, ambient=0.45, light_scale=1.0):
    reset()
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.image_settings.color_depth = "8"
    # Keep palette values literal (no AgX/Filmic shift) so sprites match the plan colours.
    try:
        sc.view_settings.view_transform = "Standard"
        sc.view_settings.look = "None"
        sc.view_settings.exposure = 0.0
        sc.view_settings.gamma = 1.0
    except Exception:
        pass
    try:
        sc.eevee.taa_render_samples = 64
    except Exception:
        pass
    try:
        sc.eevee.use_soft_shadows = True
    except Exception:
        pass
    # Subtle navy world ambient keeps shadow sides readable instead of pure black.
    w = bpy.data.worlds.new("tb_world")
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = srgb(SEA)
        bg.inputs[1].default_value = ambient
    sc.world = w

    bpy.ops.object.camera_add(location=(0, 0, 10))
    cam = bpy.context.active_object
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = ortho
    sc.camera = cam

    def light(name, loc, energy, color, size, type="AREA"):
        bpy.ops.object.light_add(type=type, location=loc)
        l = bpy.context.active_object
        l.name = name
        l.data.energy = energy
        l.data.color = color
        if type == "AREA":
            l.data.size = size
            d = Vector((0, 0, 0)) - Vector(loc)
            l.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        return l

    # warm key from upper-left, cool rim from lower-right, soft front fill
    light("key", (-3, 3, 6), 900 * light_scale, (1.0, 0.86, 0.68), 5.0)
    light("rim", (3, -3, 5), 420 * light_scale, (0.62, 0.82, 1.0), 4.0)
    light("fill", (0, 0, 8), 260 * light_scale, (1, 1, 1), 7.0)
    return sc


def anchor(wx, wy, ortho=None):
    """World XY -> normalised top-left image coordinates."""
    if ortho is None:
        ortho = bpy.context.scene.camera.data.ortho_scale
    return [round(0.5 + wx / ortho, 4), round(0.5 - wy / ortho, 4)]


def rot2(x, y, deg):
    r = math.radians(deg)
    return (x * math.cos(r) - y * math.sin(r), x * math.sin(r) + y * math.cos(r))


def _measure(path):
    import numpy as np
    img = bpy.data.images.load(path, check_existing=False)
    try:
        w, h = img.size
        buf = np.empty(w * h * 4, dtype=np.float32)
        img.pixels.foreach_get(buf)
    finally:
        bpy.data.images.remove(img)
    a = buf.reshape(h, w, 4)[:, :, 3]
    mask = a > 0.03
    if not mask.any():
        return None
    rows = np.where(mask.any(axis=1))[0]
    cols = np.where(mask.any(axis=0))[0]
    x0 = cols.min() / w
    x1 = (cols.max() + 1) / w
    y0 = 1 - (rows.max() + 1) / h  # top-left origin
    y1 = 1 - rows.min() / h
    return {
        "x0": x0, "y0": y0, "x1": x1, "y1": y1,
        "opaque_w": (cols.max() - cols.min() + 1) / w,
        "opaque_h": (rows.max() - rows.min() + 1) / h,
    }


manifest = {}


def render(name, display, scale=4, anchors=None, extra=None, check_margin=True, tile=False):
    sc = bpy.context.scene
    sc.render.resolution_x = int(display * scale)
    sc.render.resolution_y = int(display * scale)
    path = os.path.join(OUT, name + ".png")
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    entry = {"file": name + ".png", "display_w": display, "display_h": display, "render_scale": scale}
    if tile:
        entry["tile"] = True
    b = _measure(path)
    if b:
        entry["bounds"] = {k: round(b[k], 4) for k in ("x0", "y0", "x1", "y1")}
        entry["opaque_w"] = round(b["opaque_w"] * display, 1)
        entry["opaque_h"] = round(b["opaque_h"] * display, 1)
        margins = {
            "left": round(b["x0"], 4), "right": round(1 - b["x1"], 4),
            "top": round(b["y0"], 4), "bottom": round(1 - b["y1"], 4),
        }
        entry["margin"] = margins
        if check_margin and not tile:
            worst = min(margins.values())
            if worst < 0.08:
                print(f"MARGIN_WARN {name} min={worst:.3f} {margins}")
    if anchors:
        entry["anchors"] = {k: [round(v[0], 4), round(v[1], 4)] for k, v in anchors.items()}
        # keep legacy top-level keys for the current game code / tools
        for k, v in entry["anchors"].items():
            entry[k] = v
    if extra:
        entry.update(extra)
    manifest[name] = entry
    return entry


def rotate_all(deg, around=(0.0, 0.0)):
    m = Matrix.Translation((around[0], around[1], 0)) @ Matrix.Rotation(math.radians(deg), 4, "Z") @ \
        Matrix.Translation((-around[0], -around[1], 0))
    for o in bpy.context.scene.objects:
        if o.type == "MESH":
            o.matrix_world = m @ o.matrix_world


def render_variant(name, display, deg, scale=4, anchors=None, extra=None, tile=False):
    rotate_all(deg)
    r = render(name, display, scale, anchors=anchors, extra=extra, tile=tile)
    rotate_all(-deg)
    return r


# ---------------------------------------------------------------------------
# Player: ivory twin-engine interceptor (nose +Y)
# ---------------------------------------------------------------------------
def build_player():
    setup_scene(ortho=1.9)
    ivory = mat("ivory", IVORY, 0.35, 0.05)
    steel = mat("psteel", "#6E8A9A", 0.25, 0.6)
    dark = mat("pdark", "#050A0E", 0.35, 0.4)
    glass = mat("pglass", "#1E4E63", 0.12, 0.2, emissive="#4FD8FF", e_strength=3.0)
    orange = mat("pglow", GLOW, 0.3, 0.1, emissive=GLOW, e_strength=2.6)
    neon = mat("pneon", "#000000", 0.3, 0.1, emissive="#22D8FF", e_strength=3.0)
    yellow = mat("pmark", YELLOW, 0.4, 0.1)
    # fuselage
    cone("nose", (0, 0.55, 0), 0.16, 0.7, ivory, rot=(math.radians(90), 0, 0))
    box("noseStripe", (0, 0.55, 0.13), (0.045, 0.26, 0.02), yellow, bevel=0.01)
    hull("body", (0, 0, 0), 0.22, 0.55, 0.12, ivory)
    box("deck", (0, 0.05, 0.13), (0.16, 0.5, 0.03), ivory)
    box("spine", (0, 0.08, 0.165), (0.055, 0.46, 0.025), steel, bevel=0.01)
    hull("cockpit", (0, 0.25, 0.12), 0.115, 0.22, 0.06, glass)
    box("canopyFrameA", (0, 0.44, 0.15), (0.125, 0.025, 0.03), dark, bevel=0.01)
    box("canopyFrameB", (0, 0.07, 0.15), (0.13, 0.025, 0.03), dark, bevel=0.01)
    box("canopyFrameL", (-0.125, 0.25, 0.15), (0.02, 0.2, 0.03), dark, bevel=0.01)
    box("canopyFrameR", (0.125, 0.25, 0.15), (0.02, 0.2, 0.03), dark, bevel=0.01)
    # forked swept wings
    prism("wingL", (-0.44, -0.14, 0), 0.42, 0.15, 0.76, 0.05, ivory, side=-1, sweep=0.18)
    prism("wingR", (0.44, -0.14, 0), 0.42, 0.15, 0.76, 0.05, ivory, side=1, sweep=0.18)
    box("wingRootL", (-0.27, -0.12, 0.02), (0.1, 0.26, 0.055), ivory)
    box("wingRootR", (0.27, -0.12, 0.02), (0.1, 0.26, 0.055), ivory)
    box("wingTopL", (-0.45, -0.15, 0.045), (0.3, 0.12, 0.015), ivory, rot=(0, 0, math.radians(18)))
    box("wingTopR", (0.45, -0.15, 0.045), (0.3, 0.12, 0.015), ivory, rot=(0, 0, math.radians(-18)))
    box("wingStripeL", (-0.45, -0.15, 0.062), (0.28, 0.035, 0.015), yellow, rot=(0, 0, math.radians(18)), bevel=0.008)
    box("wingStripeR", (0.45, -0.15, 0.062), (0.28, 0.035, 0.015), yellow, rot=(0, 0, math.radians(-18)), bevel=0.008)
    box("wingLineL", (-0.45, -0.15, 0.075), (0.24, 0.018, 0.01), dark, rot=(0, 0, math.radians(18)), bevel=0.006)
    box("wingLineR", (0.45, -0.15, 0.075), (0.24, 0.018, 0.01), dark, rot=(0, 0, math.radians(-18)), bevel=0.006)
    box("wingNeonL", (-0.45, -0.15, 0.09), (0.3, 0.02, 0.012), neon, rot=(0, 0, math.radians(18)), bevel=0.006)
    box("wingNeonR", (0.45, -0.15, 0.09), (0.3, 0.02, 0.012), neon, rot=(0, 0, math.radians(-18)), bevel=0.006)
    box("spineNeon", (0, 0.08, 0.19), (0.03, 0.42, 0.012), neon, bevel=0.006)
    box("tipL", (-0.78, -0.14, 0.02), (0.055, 0.11, 0.04), steel, bevel=0.012)
    box("tipR", (0.78, -0.14, 0.02), (0.055, 0.11, 0.04), steel, bevel=0.012)
    box("tipLightL", (-0.78, -0.09, 0.06), (0.035, 0.045, 0.02), orange, bevel=0.008)
    box("tipLightR", (0.78, -0.09, 0.06), (0.035, 0.045, 0.02), orange, bevel=0.008)
    # intakes
    box("intakeL", (-0.28, 0.05, 0), (0.095, 0.18, 0.1), dark)
    box("intakeR", (0.28, 0.05, 0), (0.095, 0.18, 0.1), dark)
    box("intakeFrameL", (-0.28, 0.05, 0.065), (0.12, 0.2, 0.03), ivory)
    box("intakeFrameR", (0.28, 0.05, 0.065), (0.12, 0.2, 0.03), ivory)
    box("intakeLipL", (-0.28, 0.235, 0.02), (0.105, 0.025, 0.085), steel, bevel=0.01)
    box("intakeLipR", (0.28, 0.235, 0.02), (0.105, 0.025, 0.085), steel, bevel=0.01)
    box("intakeGrilleL", (-0.28, 0.1, 0.09), (0.06, 0.015, 0.02), steel, bevel=0.006)
    box("intakeGrilleR", (0.28, 0.1, 0.09), (0.06, 0.015, 0.02), steel, bevel=0.006)
    # engines / nozzles
    box("exhaustL", (-0.12, -0.56, 0), (0.1, 0.09, 0.085), dark)
    box("exhaustR", (0.12, -0.56, 0), (0.1, 0.09, 0.085), dark)
    cyl("engineRingL", (-0.12, -0.58, 0), 0.1, 0.07, steel, rot=(math.radians(90), 0, 0))
    cyl("engineRingR", (0.12, -0.58, 0), 0.1, 0.07, steel, rot=(math.radians(90), 0, 0))
    cyl("engineL", (-0.12, -0.57, 0), 0.082, 0.12, orange, rot=(math.radians(90), 0, 0))
    cyl("engineR", (0.12, -0.57, 0), 0.082, 0.12, orange, rot=(math.radians(90), 0, 0))
    cyl("glowL", (-0.12, -0.64, 0), 0.05, 0.05, orange, rot=(math.radians(90), 0, 0))
    cyl("glowR", (0.12, -0.64, 0), 0.05, 0.05, orange, rot=(math.radians(90), 0, 0))
    # tail fins + surface panels
    box("tailL", (-0.17, -0.44, 0.055), (0.05, 0.2, 0.035), dark, rot=(0, 0, math.radians(14)))
    box("tailR", (0.17, -0.44, 0.055), (0.05, 0.2, 0.035), dark, rot=(0, 0, math.radians(-14)))
    box("panelL", (-0.21, 0.05, 0.13), (0.04, 0.34, 0.018), steel, bevel=0.008)
    box("panelR", (0.21, 0.05, 0.13), (0.04, 0.34, 0.018), steel, bevel=0.008)
    # twin cannon barrels
    box("gunL", (-0.08, 0.72, 0.055), (0.03, 0.28, 0.03), steel)
    box("gunR", (0.08, 0.72, 0.055), (0.03, 0.28, 0.03), steel)
    box("gunTipL", (-0.08, 0.9, 0.055), (0.036, 0.035, 0.036), dark, bevel=0.008)
    box("gunTipR", (0.08, 0.9, 0.055), (0.036, 0.035, 0.036), dark, bevel=0.008)
    # Remake pass: raised panel plates, second neon layer, cockpit highlight
    for side in (-1, 1):
        box(f"wingPlate{side}", (side * 0.45, -0.15, 0.055), (0.26, 0.09, 0.012), steel,
            rot=(0, 0, math.radians(side * 18)), bevel=0.006)
        box(f"wingNeon2_{side}", (side * 0.45, -0.15, 0.105), (0.26, 0.012, 0.01),
            neon, rot=(0, 0, math.radians(side * 18)), bevel=0.004)
        box(f"panelNeon{side}", (side * 0.21, 0.05, 0.145), (0.012, 0.3, 0.01), neon, bevel=0.004)
        cyl(f"rivet{side}", (side * 0.45, -0.15, 0.07), 0.018, 0.02, dark,
            rot=(math.radians(90), 0, 0), verts=12)
    box("cockpitHi", (0, 0.32, 0.185), (0.05, 0.12, 0.012), neon, bevel=0.004)
    box("deckNeon", (0, 0.08, 0.19), (0.02, 0.38, 0.01), neon, bevel=0.004)
    for side in (-1, 1):
        cyl(f"engineGlowRing{side}", (side * 0.12, -0.6, 0.02), 0.11, 0.03, orange,
            rot=(math.radians(90), 0, 0), verts=24)

    hit = [0.5, 0.5]
    muzzle_w = (0.0, 0.9)
    nozzle_w = (0.0, -0.67)
    anchors = {"muzzle": anchor(*muzzle_w), "nozzle": anchor(*nozzle_w), "hit": hit}
    render("player", 90, 4, anchors=anchors, extra={"bank": 0, "role": "player"})
    for a in (-24, -12, 12, 24):
        va = {
            "muzzle": anchor(*rot2(*muzzle_w, a)),
            "nozzle": anchor(*rot2(*nozzle_w, a)),
            "hit": hit,
        }
        render_variant(f"player_{a}", 90, a, 4, anchors=va, extra={"bank": a, "role": "player"})


# ---------------------------------------------------------------------------
# Small enemy: oxidised copper delta wing (nose -Y)
# ---------------------------------------------------------------------------
def build_small():
    setup_scene(ortho=1.8)
    rust = mat("rust", RUST, 0.4, 0.25, emissive=RUST, e_strength=0.6)
    steel = mat("ssteel", "#6E8A9A", 0.3, 0.55)
    dark = mat("dark2", "#050A0E", 0.35, 0.4)
    glass = mat("glassS", "#1E4E63", 0.12, 0.2, emissive="#4FD8FF", e_strength=2.0)
    glow = mat("glowS", GLOW, 0.3, 0.1, emissive=GLOW, e_strength=1.8)
    neon = mat("neonS", "#000000", 0.3, 0.1, emissive="#22D8FF", e_strength=3.0)
    neonPink = mat("neonPinkS", "#000000", 0.3, 0.1, emissive="#FF4FA8", e_strength=3.0)
    cone("nose", (0, -0.45, 0), 0.13, 0.6, steel, rot=(math.radians(-90), 0, 0), radius2=0.06)
    hull("body", (0, 0, 0), 0.18, 0.4, 0.1, rust)
    prism("wingL", (-0.32, 0.08, 0), 0.26, 0.08, 0.68, 0.04, rust, side=-1, sweep=0.12)
    prism("wingR", (0.32, 0.08, 0), 0.26, 0.08, 0.68, 0.04, rust, side=1, sweep=0.12)
    box("wingTopL", (-0.34, 0.08, 0.045), (0.2, 0.09, 0.015), rust, rot=(0, 0, math.radians(10)))
    box("wingTopR", (0.34, 0.08, 0.045), (0.2, 0.09, 0.015), rust, rot=(0, 0, math.radians(-10)))
    box("wingStripe", (0, 0.08, 0.06), (0.36, 0.035, 0.018), dark, bevel=0.008)
    box("notch", (0, 0.12, 0.065), (0.11, 0.075, 0.025), dark, bevel=0.012)
    box("frameL", (-0.17, 0.1, 0.02), (0.035, 0.28, 0.03), dark, rot=(0, 0, math.radians(15)))
    box("frameR", (0.17, 0.1, 0.02), (0.035, 0.28, 0.03), dark, rot=(0, 0, math.radians(-15)))
    box("cockpit", (0, -0.14, 0.085), (0.09, 0.17, 0.035), glass, bevel=0.015)
    box("finL", (-0.33, 0.23, 0), (0.07, 0.11, 0.04), steel, rot=(0, 0, math.radians(20)))
    box("finR", (0.33, 0.23, 0), (0.07, 0.11, 0.04), steel, rot=(0, 0, math.radians(-20)))
    box("panelL", (-0.14, 0, 0.06), (0.035, 0.28, 0.018), dark, bevel=0.008)
    box("panelR", (0.14, 0, 0.06), (0.035, 0.28, 0.018), dark, bevel=0.008)
    box("gun", (0, -0.74, 0.05), (0.03, 0.18, 0.03), steel)
    cyl("engine", (0, 0.44, 0), 0.08, 0.12, glow, rot=(math.radians(90), 0, 0))
    cyl("engineRing", (0, 0.42, 0), 0.1, 0.05, steel, rot=(math.radians(90), 0, 0))
    cyl("glow", (0, 0.52, 0), 0.04, 0.06, glow, rot=(math.radians(90), 0, 0))
    box("wingNeonL", (-0.34, 0.08, 0.06), (0.22, 0.018, 0.012), neonPink, rot=(0, 0, math.radians(10)))
    box("wingNeonR", (0.34, 0.08, 0.06), (0.22, 0.018, 0.012), neon, rot=(0, 0, math.radians(-10)))
    box("spineNeon", (0, 0.08, 0.11), (0.018, 0.3, 0.012), neon)
    # Remake pass: raised wing plates, second neon layer, cockpit highlight
    for side in (-1, 1):
        box(f"wingPlateS{side}", (side * 0.34, 0.08, 0.055), (0.18, 0.07, 0.012), steel,
            rot=(0, 0, math.radians(side * 10)), bevel=0.006)
        box(f"wingNeon2S{side}", (side * 0.34, 0.08, 0.075), (0.18, 0.012, 0.01),
            neonPink if side < 0 else neon, rot=(0, 0, math.radians(side * 10)), bevel=0.004)
        cyl(f"rivetS{side}", (side * 0.34, 0.08, 0.065), 0.016, 0.02, dark,
            rot=(math.radians(90), 0, 0), verts=12)
    box("cockpitHiS", (0, -0.14, 0.115), (0.04, 0.1, 0.012), neon, bevel=0.004)
    cyl("engineRingS", (0, 0.44, 0.02), 0.11, 0.03, steel, rot=(math.radians(90), 0, 0), verts=24)

    hit = [0.5, 0.5]
    muzzle_w = (0.0, -0.84)
    anchors = {"muzzle": anchor(*muzzle_w), "hit": hit}
    render("small", 64, 4, anchors=anchors, extra={"role": "small"})
    for a in (-12, 12):
        va = {"muzzle": anchor(*rot2(*muzzle_w, a)), "hit": hit}
        render_variant(f"small_{a}", 64, a, 4, anchors=va, extra={"tilt": a, "role": "small"})


# ---------------------------------------------------------------------------
# Supply carrier: small airframe with yellow cargo band (rare, drops bomb)
# ---------------------------------------------------------------------------
def build_supply():
    setup_scene(ortho=1.55)
    rust = mat("rustS", RUST, 0.45, 0.25, emissive=RUST, e_strength=0.35)
    ivory = mat("ivoryS", IVORY, 0.4, 0.05)
    steel = mat("steelS", "#7E97A8", 0.3, 0.55)
    dark = mat("darkS", "#050A0E", 0.35, 0.4)
    yellow = mat("yellowS", "#8A6A1F", 0.4, 0.15, emissive="#8A6A1F", e_strength=0.15)
    glow = mat("glowSup", GLOW, 0.3, 0.1, emissive=GLOW, e_strength=1.3)
    neon = mat("neonSup", "#000000", 0.3, 0.1, emissive="#22D8FF", e_strength=2.2)
    neonPink = mat("neonPinkSup", "#000000", 0.3, 0.1, emissive="#FF4FA8", e_strength=2.2)
    cone("nose", (0, -0.42, 0), 0.16, 0.55, steel, rot=(math.radians(-90), 0, 0), radius2=0.07)
    hull("body", (0, 0, 0), 0.23, 0.45, 0.13, rust)
    box("cargoBand", (0, 0.02, 0.08), (0.24, 0.13, 0.06), yellow, bevel=0.02)
    box("cargoBay", (0, 0.08, 0.11), (0.16, 0.2, 0.05), ivory, bevel=0.02)
    box("bayLine", (0, 0.08, 0.15), (0.12, 0.02, 0.015), dark, bevel=0.006)
    prism("wingL", (-0.42, 0.05, 0), 0.32, 0.12, 0.8, 0.05, rust, side=-1, sweep=0.12)
    prism("wingR", (0.42, 0.05, 0), 0.32, 0.12, 0.8, 0.05, rust, side=1, sweep=0.12)
    box("wingTopL", (-0.45, 0.05, 0.05), (0.26, 0.12, 0.018), ivory, rot=(0, 0, math.radians(8)))
    box("wingTopR", (0.45, 0.05, 0.05), (0.26, 0.12, 0.018), ivory, rot=(0, 0, math.radians(-8)))
    box("wingNeonL", (-0.45, 0.05, 0.065), (0.24, 0.018, 0.012), neonPink, rot=(0, 0, math.radians(8)))
    box("wingNeonR", (0.45, 0.05, 0.065), (0.24, 0.018, 0.012), neon, rot=(0, 0, math.radians(-8)))
    cyl("podL", (-0.48, 0.1, 0.02), 0.1, 0.5, steel, rot=(math.radians(90), 0, 0))
    cyl("podR", (0.48, 0.1, 0.02), 0.1, 0.5, steel, rot=(math.radians(90), 0, 0))
    box("podStripeL", (-0.48, 0.1, 0.11), (0.06, 0.2, 0.015), yellow, bevel=0.006)
    box("podStripeR", (0.48, 0.1, 0.11), (0.06, 0.2, 0.015), yellow, bevel=0.006)
    box("cockpit", (0, -0.2, 0.1), (0.09, 0.15, 0.04), dark, bevel=0.015)
    box("finL", (-0.3, 0.34, 0.03), (0.06, 0.16, 0.04), steel, rot=(0, 0, math.radians(16)))
    box("finR", (0.3, 0.34, 0.03), (0.06, 0.16, 0.04), steel, rot=(0, 0, math.radians(-16)))
    cyl("engineL", (-0.12, 0.48, 0), 0.075, 0.12, glow, rot=(math.radians(90), 0, 0))
    cyl("engineR", (0.12, 0.48, 0), 0.075, 0.12, glow, rot=(math.radians(90), 0, 0))
    cyl("glowL", (-0.12, 0.56, 0), 0.045, 0.05, glow, rot=(math.radians(90), 0, 0))
    cyl("glowR", (0.12, 0.56, 0), 0.045, 0.05, glow, rot=(math.radians(90), 0, 0))
    # Remake pass: raised wing plates, second neon layer, engine rings
    for side in (-1, 1):
        box(f"wingPlateSup{side}", (side * 0.45, 0.05, 0.06), (0.22, 0.08, 0.012), ivory,
            rot=(0, 0, math.radians(side * 8)), bevel=0.006)
        box(f"wingNeon2Sup{side}", (side * 0.45, 0.05, 0.08), (0.22, 0.012, 0.01),
            neonPink if side < 0 else neon, rot=(0, 0, math.radians(side * 8)), bevel=0.004)
        cyl(f"engineRingSup{side}", (side * 0.12, 0.48, 0.02), 0.1, 0.03, steel,
            rot=(math.radians(90), 0, 0), verts=24)
    box("cargoNeon", (0, 0.02, 0.145), (0.18, 0.012, 0.01), neon, bevel=0.004)
    render("supply", 64, 4, anchors={"hit": [0.5, 0.5], "muzzle": [0.5, 0.5]}, extra={"role": "supply"})


# ---------------------------------------------------------------------------
# Small wing debris pieces (spawned when a small enemy is shot down)
# ---------------------------------------------------------------------------
def build_debris():
    for side, tag in ((-1, "l"), (1, "r")):
        setup_scene(ortho=1.2)
        rust = mat(f"rustD{tag}", RUST, 0.45, 0.25, emissive=RUST, e_strength=0.35)
        steel = mat(f"steelD{tag}", "#7E97A8", 0.3, 0.55)
        dark = mat(f"darkD{tag}", "#050A0E", 0.35, 0.4)
        neonD = mat(f"neonD{tag}", "#000000", 0.3, 0.1, emissive="#FF4FA8" if side < 0 else "#22D8FF", e_strength=2.2)
        prism("wing", (side * 0.18, 0.0, 0), 0.34, 0.1, 0.6, 0.06, rust, side=side, sweep=0.1)
        box("wingNeon", (side * 0.18, 0.0, 0.045), (0.22, 0.018, 0.012), neonD, rot=(0, 0, math.radians(side * -15)))
        box("spar", (side * 0.18, 0.06, 0.04), (0.22, 0.025, 0.02), dark, rot=(0, 0, math.radians(side * -15)), bevel=0.008)
        box("stub", (side * 0.04, -0.06, 0.02), (0.09, 0.09, 0.05), steel, bevel=0.015)
        cyl("tip", (side * 0.42, 0.02, 0.03), 0.04, 0.12, rust, rot=(math.radians(90), 0, 0), verts=8)
        render(f"debris_small_{tag}", 28, 4, anchors={"hit": [0.5, 0.5]}, extra={"role": "debris"})


# ---------------------------------------------------------------------------
# Turret: octagonal base + rotating turret + barrel (states for warning/fire/recoil)
# ---------------------------------------------------------------------------
def build_turret():
    setup_scene(ortho=1.85)
    steel = mat("steel", "#7E97A8", 0.3, 0.6)
    rust = mat("rust2", RUST, 0.4, 0.3, emissive=RUST, e_strength=0.35)
    dark = mat("dark3", "#050A0E", 0.35, 0.4)
    warn = mat("warn", "#FF2E3A", 0.3, 0.1, emissive="#FF2E3A", e_strength=1.4)
    warnOff = mat("warnOff", "#5A1E22", 0.4, 0.1)
    neon = mat("neonT", "#000000", 0.3, 0.1, emissive="#22D8FF", e_strength=2.2)
    neonPink = mat("neonPinkT", "#000000", 0.3, 0.1, emissive="#FF4FA8", e_strength=2.2)
    # fixed octagonal emplacement
    cyl("base", (0, 0, 0), 0.5, 0.25, steel, verts=8)
    cyl("quayShadow", (0, 0, -0.18), 0.64, 0.04, dark, verts=24)
    cyl("baseCollar", (0, 0, 0.05), 0.42, 0.08, steel)
    for i in range(8):
        ang = math.radians(22.5 + i * 45)
        box(f"bolt{i}", (math.cos(ang) * 0.44, math.sin(ang) * 0.44, 0.08), (0.035, 0.035, 0.03), dark,
            bevel=0.008)
    box("shieldL", (-0.45, 0, 0.1), (0.12, 0.35, 0.12), steel)
    box("shieldR", (0.45, 0, 0.1), (0.12, 0.35, 0.12), steel)
    box("shieldStripeL", (-0.45, 0.1, 0.2), (0.04, 0.2, 0.02), dark, bevel=0.008)
    box("shieldStripeR", (0.45, 0.1, 0.2), (0.04, 0.2, 0.02), dark, bevel=0.008)
    box("shieldNeonL", (-0.45, 0.1, 0.215), (0.018, 0.22, 0.012), neonPink)
    box("shieldNeonR", (0.45, 0.1, 0.215), (0.018, 0.22, 0.012), neon)
    box("panelL", (-0.25, 0.15, 0.2), (0.08, 0.2, 0.03), rust)
    box("panelR", (0.25, 0.15, 0.2), (0.08, 0.2, 0.03), rust)
    box("rivetL", (-0.35, 0.2, 0.18), (0.04, 0.04, 0.03), dark, bevel=0.01)
    box("rivetR", (0.35, 0.2, 0.18), (0.04, 0.04, 0.03), dark, bevel=0.01)
    cyl("pipeL", (-0.55, -0.1, 0.1), 0.05, 0.35, dark, rot=(math.radians(90), 0, 0))
    cyl("pipeR", (0.55, -0.1, 0.1), 0.05, 0.35, dark, rot=(math.radians(90), 0, 0))
    # rotating assembly
    cyl("turretRing", (0, 0.1, 0.12), 0.36, 0.06, dark, verts=16)
    cyl("turret", (0, 0.1, 0.15), 0.3, 0.3, rust)
    box("panel", (0, 0.25, 0.18), (0.2, 0.1, 0.04), rust)
    box("warnLight", (0, 0.25, 0.25), (0.07, 0.07, 0.035), warnOff, bevel=0.012)
    box("barrel", (0, -0.45, 0.15), (0.1, 0.5, 0.1), dark)
    box("barrelRing", (0, -0.35, 0.15), (0.13, 0.06, 0.13), steel)
    box("barrelNeon", (0, -0.35, 0.22), (0.02, 0.06, 0.012), neonPink)
    for i, dy in enumerate((-0.28, -0.42, -0.56)):
        cyl(f"barrelSeg{i}", (0, dy, 0.15), 0.11, 0.07, steel, rot=(math.radians(90), 0, 0))
    cyl("muzzle", (0, -0.72, 0.15), 0.09, 0.12, dark, rot=(math.radians(90), 0, 0))
    # Remake pass: base neon ring + second neon layer on panels
    cyl("baseNeonRing", (0, 0, 0.1), 0.5, 0.03, neon, verts=24)
    box("panelNeon2L", (-0.25, 0.15, 0.235), (0.018, 0.18, 0.012), neonPink, bevel=0.004)
    box("panelNeon2R", (0.25, 0.15, 0.235), (0.018, 0.18, 0.012), neon, bevel=0.004)
    box("turretNeon2", (0, 0.25, 0.22), (0.16, 0.018, 0.012), neonPink, bevel=0.004)
    barrel_parts = ("barrel", "muzzle", "barrelRing")
    barrel_prefix = ("barrelSeg",)

    def is_barrel(o):
        return o.name in barrel_parts or o.name.startswith(barrel_prefix) or o.name == "muzzleGlow"

    def barrel_rot(a):
        m = Matrix.Rotation(math.radians(a), 4, "Z")
        for o in bpy.context.scene.objects:
            if o.type == "MESH" and is_barrel(o):
                o.matrix_world = m @ o.matrix_world

    barrel_rot(0)
    muzzle_w = (0.0, -0.78)
    state_mat = mat("stateMat", IVORY, 0.4, 0.1)
    render("turret", 90, 4, anchors={"muzzle": anchor(*muzzle_w), "hit": [0.5, 0.5]},
           extra={"role": "turret", "state": "idle"})
    for a, tag in ((-30, "aimL"), (30, "aimR")):
        barrel_rot(a)
        render(f"turret_{tag}", 90, 4,
               anchors={"muzzle": anchor(*rot2(*muzzle_w, a)), "hit": [0.5, 0.5]},
               extra={"barrel": tag, "role": "turret", "state": "aim"})
        barrel_rot(-a)
    # recoil: barrel shifts back (+Y) ~3px at display 90
    for o in bpy.context.scene.objects:
        if o.type == "MESH" and is_barrel(o):
            o.location += Vector((0, 0.08, 0))
    render("turret_recoil", 90, 4, anchors={"muzzle": anchor(0.0, -0.70), "hit": [0.5, 0.5]},
           extra={"barrel": "recoil", "role": "turret", "state": "recoil"})
    for o in bpy.context.scene.objects:
        if o.type == "MESH" and is_barrel(o):
            o.location -= Vector((0, 0.08, 0))
    # opening warning glow (0.55s before firing)
    glow = mat("muzzleGlow", "#FFB44A", 0.3, 0.1, emissive="#FF9A2E", e_strength=2.4)
    cyl("muzzleGlow", (0, -0.78, 0.15), 0.14, 0.06, glow, rot=(math.radians(90), 0, 0))
    bpy.data.objects["warnLight"].data.materials[0] = warn
    render("turret_open", 90, 4, anchors={"muzzle": anchor(*muzzle_w), "hit": [0.5, 0.5]},
           extra={"barrel": "open", "role": "turret", "state": "warn"})
    bpy.data.objects.remove(bpy.data.objects["muzzleGlow"], do_unlink=True)
    # firing flash frame
    flash = mat("muzzleFlash", "#FFF1C4", 0.2, 0.1, emissive="#FFC24A", e_strength=3.5)
    cyl("muzzleFlashCore", (0, -0.84, 0.16), 0.17, 0.05, flash, rot=(math.radians(90), 0, 0), verts=12)
    cone("muzzleFlashSpike", (0, -0.96, 0.16), 0.11, 0.22, flash, rot=(math.radians(90), 0, 0), verts=12)
    render("turret_fire", 90, 4, anchors={"muzzle": anchor(*muzzle_w), "hit": [0.5, 0.5]},
           extra={"barrel": "fire", "role": "turret", "state": "fire"})
    bpy.data.objects.remove(bpy.data.objects["muzzleFlashCore"], do_unlink=True)
    bpy.data.objects.remove(bpy.data.objects["muzzleFlashSpike"], do_unlink=True)


# ---------------------------------------------------------------------------
# Interceptor: copper crescent-wing craft, 3 wing-open frames
# ---------------------------------------------------------------------------
def build_interceptor():
    setup_scene(ortho=2.0)
    rust = mat("rust3", RUST, 0.4, 0.3, emissive=RUST, e_strength=0.35)
    steel = mat("steelI", "#7E97A8", 0.3, 0.55)
    dark = mat("dark4", "#050A0E", 0.35, 0.4)
    glow = mat("glowI", GLOW, 0.3, 0.1, emissive=GLOW, e_strength=1.4)
    glass = mat("glassI", "#1E4E63", 0.12, 0.2, emissive="#4FD8FF", e_strength=1.2)
    neon = mat("neonI", "#000000", 0.3, 0.1, emissive="#22D8FF", e_strength=2.2)
    neonPink = mat("neonPinkI", "#000000", 0.3, 0.1, emissive="#FF4FA8", e_strength=2.2)
    cone("nose", (0, -0.5, 0), 0.15, 0.6, steel, rot=(math.radians(-90), 0, 0), radius2=0.05)
    hull("body", (0, 0, 0), 0.2, 0.5, 0.12, rust)
    box("cockpit", (0, -0.12, 0.12), (0.08, 0.2, 0.04), glass, bevel=0.015)
    # crescent wings: inner blade + swept outer blade per side
    for side in (-1, 1):
        tag = "L" if side < 0 else "R"
        prism(f"wing{tag}", (side * 0.42, 0.04, 0), 0.36, 0.12, 0.56, 0.05, rust, side=side, sweep=0.16)
        prism(f"wingOuter{tag}", (side * 0.66, 0.16, 0), 0.2, 0.06, 0.42, 0.045, rust, side=side, sweep=0.14)
        box(f"wingTop{tag}", (side * 0.42, 0.04, 0.045), (0.24, 0.11, 0.015), rust,
            rot=(0, 0, math.radians(-side * 18)))
        box(f"wingStripe{tag}", (side * 0.42, 0.04, 0.06), (0.24, 0.032, 0.015), dark,
            rot=(0, 0, math.radians(-side * 18)), bevel=0.008)
        box(f"wingNeon{tag}", (side * 0.42, 0.04, 0.075), (0.24, 0.018, 0.012), neonPink if side < 0 else neon,
            rot=(0, 0, math.radians(-side * 18)))
        box(f"panel{tag}", (side * 0.45, 0.04, 0.065), (0.035, 0.28, 0.018), dark, bevel=0.008)
        box(f"tip{tag}", (side * 0.8, 0.02, 0.02), (0.05, 0.11, 0.035), steel, bevel=0.012)
        box(f"fin{tag}", (side * 0.3, 0.34, 0.03), (0.07, 0.13, 0.04), steel,
            rot=(0, 0, math.radians(-side * 16)))
        box(f"frame{tag}", (side * 0.2, 0.02, 0.02), (0.035, 0.34, 0.03), dark,
            rot=(0, 0, math.radians(-side * 12)))
        cyl(f"gunUnder{tag}", (side * 0.12, -0.56, -0.06), 0.04, 0.26, dark,
            rot=(math.radians(90), 0, 0))
        cyl(f"gun{tag}", (side * 0.12, -0.72, 0.05), 0.04, 0.28, dark, rot=(math.radians(90), 0, 0))
    box("cavityFrame", (0, 0, 0.1), (0.14, 0.24, 0.03), steel, bevel=0.015)
    box("cavity", (0, 0, 0.115), (0.1, 0.28, 0.035), dark, bevel=0.015)
    cyl("engine", (0, 0.5, 0), 0.09, 0.12, glow, rot=(math.radians(90), 0, 0))
    cyl("engineRing", (0, 0.48, 0), 0.115, 0.05, steel, rot=(math.radians(90), 0, 0))
    cyl("glow", (0, 0.58, 0), 0.05, 0.05, glow, rot=(math.radians(90), 0, 0))
    box("tailL", (-0.18, -0.42, 0.05), (0.05, 0.18, 0.035), dark, rot=(0, 0, math.radians(-14)))
    box("tailR", (0.18, -0.42, 0.05), (0.05, 0.18, 0.035), dark, rot=(0, 0, math.radians(14)))
    # Remake pass: raised wing plates, second neon layer, cockpit highlight
    for side in (-1, 1):
        tag = "L" if side < 0 else "R"
        box(f"wingPlateI{tag}", (side * 0.42, 0.04, 0.055), (0.2, 0.08, 0.012), steel,
            rot=(0, 0, math.radians(-side * 18)), bevel=0.006)
        box(f"wingNeon2I{tag}", (side * 0.42, 0.04, 0.085), (0.2, 0.012, 0.01),
            neonPink if side < 0 else neon, rot=(0, 0, math.radians(-side * 18)), bevel=0.004)
    box("cockpitHiI", (0, -0.12, 0.135), (0.04, 0.1, 0.012), neon, bevel=0.004)
    cyl("engineRingI", (0, 0.5, 0.02), 0.115, 0.03, steel, rot=(math.radians(90), 0, 0), verts=24)

    hit = [0.5, 0.5]
    muzzle_w = (0.0, -0.86)
    anchors = {"muzzle": anchor(*muzzle_w), "hit": hit}
    render("interceptor", 90, 4, anchors=anchors, extra={"wings": "closed", "role": "interceptor"})

    left_parts = ("wingL", "wingOuterL", "wingTopL", "wingStripeL", "panelL", "tipL", "finL", "frameL")
    right_parts = ("wingR", "wingOuterR", "wingTopR", "wingStripeR", "panelR", "tipR", "finR", "frameR")
    cur = 0

    def set_open(deg):
        nonlocal cur
        dl = deg - cur
        cur = deg
        ml = Matrix.Rotation(math.radians(dl), 4, "Z")
        mr = Matrix.Rotation(math.radians(-dl), 4, "Z")
        for o in bpy.context.scene.objects:
            if o.name in left_parts:
                o.matrix_world = ml @ o.matrix_world
            if o.name in right_parts:
                o.matrix_world = mr @ o.matrix_world

    set_open(6)
    render("interceptor_open1", 90, 4, anchors=anchors, extra={"wings": "half", "wings_deg": 6, "role": "interceptor"})
    set_open(12)
    render("interceptor_open", 90, 4, anchors=anchors, extra={"wings": "open", "wings_deg": 12, "role": "interceptor"})


# ---------------------------------------------------------------------------
# Mid-boss "渡架": steel gantry with two side gun carriages + central core
# ---------------------------------------------------------------------------
def _build_midboss_scene(broken=None, core_open=False):
    setup_scene(ortho=3.3)
    steel = mat("steel2", "#7E97A8", 0.3, 0.6)
    rust = mat("rust4", RUST, 0.4, 0.3, emissive=RUST, e_strength=0.35)
    yellow = mat("yellowM", "#8A6A1F", 0.45, 0.1, emissive="#8A6A1F", e_strength=0.15)
    dark = mat("darkM", "#050A0E", 0.35, 0.4)
    coreGlow = mat("coreGlow", GLOW, 0.3, 0.2, emissive=GLOW, e_strength=2.0)
    spark = mat("sparkM", "#FFD27A", 0.3, 0.1, emissive="#FFB04A", e_strength=2.2)
    ivory = mat("ivoryM", IVORY, 0.4, 0.1)
    neon = mat("neonM", "#000000", 0.3, 0.1, emissive="#22D8FF", e_strength=2.2)
    neonPink = mat("neonPinkM", "#000000", 0.3, 0.1, emissive="#FF4FA8", e_strength=2.2)
    # main girder + truss
    box("girder", (0, 0, 0), (1.3, 0.2, 0.2), steel)
    box("girderNeon", (0, 0, 0.11), (1.28, 0.03, 0.012), neonPink)
    box("girderTop", (0, 0.16, 0.06), (1.3, 0.05, 0.1), steel, bevel=0.015)
    for i, x in enumerate((-0.95, -0.6, -0.3, 0.3, 0.6, 0.95)):
        box(f"rib{i}", (x, 0, 0.22), (0.06, 0.22, 0.05), dark, bevel=0.01)
    for i, x in enumerate((-0.9, -0.45, 0.45, 0.9)):
        cyl(f"pipeSeg{i}", (x, 0.0, 0.23), 0.085, 0.28, steel, rot=(math.radians(90), 0, 0))
        box(f"pipeRivet{i}", (x, 0.12, 0.25), (0.045, 0.045, 0.03), dark, bevel=0.008)
    # central control block
    hull("center", (0, 0, 0.13), 0.4, 0.4, 0.24, steel)
    box("centerDeck", (0, 0.05, 0.32), (0.3, 0.24, 0.05), ivory)
    box("centerFrame", (0, -0.18, 0.34), (0.34, 0.08, 0.06), dark)
    # shutter slats (yellow industrial shutters, slightly open when core_open)
    for i, dy in enumerate((-0.08, 0.0, 0.08)):
        box(f"shutter{i}", (0, dy - 0.42, 0.13), (0.3, 0.055, 0.045), rust,
            rot=(0, 0, math.radians(4 if i % 2 else -4)), bevel=0.012)
    hull("coreRing", (0, 0, 0.3), 0.27, 0.27, 0.06, dark)
    hull("coreNeonRing", (0, 0, 0.38), 0.22, 0.22, 0.03, neon)
    hull("core", (0, 0, 0.34), 0.17, 0.17, 0.07, coreGlow)

    def carriage(tag, x, ruined=False):
        if ruined:
            # wrecked carriage: tilted torn hull, exposed frame, severed pipe, sparks
            hull(f"{tag}Hull", (x, 0.06, 0.02), 0.24, 0.2, 0.08, dark)
            box(f"{tag}Struct", (x, 0.1, 0.08), (0.2, 0.16, 0.06), rust,
                rot=(0, 0, math.radians(18 if x < 0 else -18)))
            box(f"{tag}Rip", (x * 0.86, 0.16, 0.1), (0.1, 0.24, 0.05), steel,
                rot=(0, 0, math.radians(35 if x < 0 else -35)))
            cyl(f"{tag}Spark", (x * 0.72, -0.1, 0.16), 0.08, 0.06, spark, rot=(math.radians(75), 0, 0), verts=12)
            box(f"{tag}Crack", (x, -0.02, 0.14), (0.03, 0.22, 0.03), spark, rot=(0, 0, math.radians(24)))
            return
        hull(f"{tag}Hull", (x, 0, 0.05), 0.3, 0.3, 0.13, rust)
        box(f"{tag}Deck", (x, 0.02, 0.16), (0.24, 0.2, 0.04), steel)
        box(f"{tag}Stripe", (x, 0.02, 0.2), (0.2, 0.04, 0.02), yellow, bevel=0.008)
        box(f"{tag}Neon", (x, 0.02, 0.215), (0.22, 0.018, 0.012), neonPink if x < 0 else neon)
        cyl(f"{tag}Turret", (x, -0.06, 0.2), 0.14, 0.14, steel)
        cyl(f"{tag}Barrel", (x, -0.45, 0.2), 0.07, 0.46, steel, rot=(math.radians(75), 0, 0))
        cyl(f"{tag}Muzzle", (x, -0.68, 0.2), 0.09, 0.12, dark, rot=(math.radians(75), 0, 0))
        cyl(f"{tag}MuzzleRing", (x, -0.52, 0.2), 0.105, 0.05, steel, rot=(math.radians(75), 0, 0))
        box(f"{tag}Skirt", (x * 1.12, 0, 0.02), (0.1, 0.26, 0.1), dark)

    # Remake pass: raised deck plates + second neon layer on carriages
    for side, tag in ((-1, "left"), (1, "right")):
        if broken != tag:
            box(f"{tag}DeckPlate", (side * 1.1, 0.02, 0.22), (0.26, 0.22, 0.012), steel, bevel=0.006)
            box(f"{tag}Neon2", (side * 1.1, 0.02, 0.24), (0.24, 0.012, 0.01),
                neon if side < 0 else neonPink, bevel=0.004)
    box("girderNeon2", (0, 0, 0.135), (1.28, 0.012, 0.01), neon, bevel=0.004)
    carriage("left", -1.1, ruined=(broken == "left"))
    carriage("right", 1.1, ruined=(broken == "right"))
    # fins
    prism("finL", (-0.65, 0.28, 0.02), 0.24, 0.08, 0.58, 0.05, rust, side=-1, sweep=0.1)
    prism("finR", (0.65, 0.28, 0.02), 0.24, 0.08, 0.58, 0.05, rust, side=1, sweep=0.1)
    if core_open:
        for i in range(3):
            bpy.data.objects[f"shutter{i}"].location.y += 0.14 * (i - 1) * 2
        cyl("coreBurst", (0, 0, 0.42), 0.2, 0.03, coreGlow, rot=(0, 0, 0), verts=24)


def build_midboss():
    _build_midboss_scene()
    render("midboss", 300, 3, anchors={"hit": [0.5, 0.5], "core": [0.5, 0.5],
                                       "muzzleL": anchor(-1.1, -0.74), "muzzleR": anchor(1.1, -0.74)},
           extra={"role": "midboss", "state": "base"})
    _build_midboss_scene(broken="left")
    render("midboss_left_destroyed", 300, 3, anchors={"hit": [0.5, 0.5], "core": [0.5, 0.5]},
           extra={"role": "midboss", "state": "left_destroyed"})
    _build_midboss_scene(broken="right")
    render("midboss_right_destroyed", 300, 3, anchors={"hit": [0.5, 0.5], "core": [0.5, 0.5]},
           extra={"role": "midboss", "state": "right_destroyed"})
    _build_midboss_scene(core_open=True)
    render("midboss_core_open", 300, 3, anchors={"hit": [0.5, 0.5], "core": [0.5, 0.5]},
           extra={"role": "midboss", "state": "core_open"})


# ---------------------------------------------------------------------------
# Boss "潮壁E: gate-fortress, phase variants (damaged / phase2 / phase3)
# ---------------------------------------------------------------------------
def _boss_scene(mode="base"):
    # ortho 4.5 keeps every phase inside the 8% margin even with plates retracted.
    setup_scene(ortho=4.5)
    steel = mat("steel3", "#4A5E6A", 0.5, 0.45)
    steelLt = mat("steelLt", "#5E7482", 0.4, 0.45)
    rust = mat("rust5", "#5A2410", 0.4, 0.3, emissive=RUST, e_strength=0.15)
    neon = mat("neonB", "#000000", 0.3, 0.1, emissive="#22D8FF", e_strength=2.2)
    neonPink = mat("neonPinkB", "#000000", 0.3, 0.1, emissive="#FF4FA8", e_strength=2.2)
    dark = mat("dark5", "#050A0E", 0.35, 0.4)
    yellow = mat("yellowB", "#8A6A1F", 0.45, 0.2, emissive="#8A6A1F", e_strength=0.15)
    ivory = mat("ivoryB", IVORY, 0.4, 0.1)
    coreGlow = mat("coreGlowB", "#C85A1A", 0.3, 0.15, emissive="#FF8A2A", e_strength=1.0)
    spark = mat("spark", "#FFD27A", 0.3, 0.1, emissive="#FFB04A", e_strength=1.2)

    plate_dx = 0.0
    damaged = mode in ("damaged",)
    if mode in ("phase2", "phase3"):
        plate_dx = 0.28
    if mode == "phase3":
        plate_dx = 0.3
    core_dy = -0.16 if mode == "phase3" else 0.0

    # rear frame / gate body
    hull("frame", (0, 0, 0), 1.66, 0.44, 0.28, steel)
    box("frameBeam", (0, 0.3, -0.05), (1.5, 0.14, 0.16), dark)
    box("frameBeamTop", (0, -0.36, -0.02), (1.35, 0.1, 0.14), steelLt)
    for i, x in enumerate((-1.15, -0.75, -0.35, 0.35, 0.75, 1.15)):
        box(f"ribB{i}", (x, 0.34, 0.06), (0.055, 0.16, 0.16), dark, bevel=0.01)
    for i, x in enumerate((-1.0, -0.5, 0.5, 1.0)):
        box(f"hatchB{i}", (x, 0.14, 0.25), (0.16, 0.2, 0.035), steelLt, bevel=0.012)
        box(f"hatchLine{i}", (x, 0.14, 0.29), (0.12, 0.025, 0.012), dark, bevel=0.006)
    # back struts
    box("strutL", (-0.6, 0.34, -0.14), (0.08, 0.28, 0.08), dark, rot=(0, 0, math.radians(20)))
    box("strutR", (0.6, 0.34, -0.14), (0.08, 0.28, 0.08), dark, rot=(0, 0, math.radians(-20)))
    # side vents
    cyl("ventL", (-1.56, 0.3, 0.1), 0.12, 0.2, dark, rot=(math.radians(90), 0, 0))
    cyl("ventR", (1.56, 0.3, 0.1), 0.12, 0.2, dark, rot=(math.radians(90), 0, 0))
    box("ventFinL", (-1.56, 0.42, 0.1), (0.1, 0.03, 0.14), steelLt, bevel=0.008)
    box("ventFinR", (1.56, 0.42, 0.1), (0.1, 0.03, 0.14), steelLt, bevel=0.008)

    # outer flood plates (left/right) - move outward in phase 2/3
    for side, tag in ((-1, "L"), (1, "R")):
        px = side * (1.32 + plate_dx)
        hull(f"plate{tag}", (px, 0, 0.14), 0.33, 0.48, 0.28, steelLt)
        box(f"plateStripe{tag}", (px, 0, 0.37), (0.26, 0.07, 0.025), dark, bevel=0.008)
        box(f"plateNeon{tag}", (px, 0.14, 0.385), (0.28, 0.025, 0.012), neonPink if tag == "L" else neon, bevel=0.006)
        box(f"plateNeon2{tag}", (px, -0.14, 0.385), (0.28, 0.025, 0.012), neon if tag == "L" else neonPink, bevel=0.006)
        box(f"plateStripe2{tag}", (px, 0.26, 0.36), (0.24, 0.04, 0.02), yellow, bevel=0.008)
        box(f"plateRust{tag}", (px, -0.24, 0.36), (0.27, 0.13, 0.035), rust,
            rot=(0, 0, math.radians(side * 6)), bevel=0.015)
        box(f"plateCrack{tag}", (px, 0.02, 0.39), (0.05, 0.28, 0.025), dark,
            rot=(0, 0, math.radians(side * -12)), bevel=0.008)
        for j, dy in enumerate((-0.32, 0.0, 0.32)):
            cyl(f"plateRivet{tag}{j}", (px - side * 0.2, dy, 0.4), 0.04, 0.04, dark,
                rot=(math.radians(90), 0, 0), verts=12)
        # inner exposed frame behind the retracted plate
        if mode in ("phase2", "phase3"):
            box(f"plateGap{tag}", (side * 0.98, 0, 0.12), (0.14, 0.4, 0.08), dark, bevel=0.01)
            box(f"platePiston{tag}", (side * 0.86, -0.12, 0.16), (0.24, 0.05, 0.05), steelLt, bevel=0.01)

    # gate-mounted turrets: present in base/damaged, removed in phase2/phase3
    if mode in ("base", "damaged"):
        for side, tag in ((-1, "L"), (1, "R")):
            tx = side * 0.86
            cyl(f"turretBase{tag}", (tx, 0, 0.16), 0.3, 0.24, rust)
            cyl(f"turret{tag}", (tx, 0, 0.3), 0.21, 0.2, steelLt)
            cyl(f"turretCap{tag}", (tx, 0, 0.42), 0.09, 0.04, dark, rot=(math.radians(90), 0, 0), verts=16)
            box(f"turretTop{tag}", (tx, 0.08, 0.4), (0.15, 0.1, 0.02), dark, bevel=0.008)
            cyl(f"barrel{tag}", (tx, -0.42, 0.3), 0.07, 0.48, dark, rot=(math.radians(78), 0, 0))
            cyl(f"muzzle{tag}", (tx, -0.66, 0.3), 0.09, 0.12, steelLt, rot=(math.radians(78), 0, 0))
            cyl(f"muzzleRing{tag}", (tx, -0.5, 0.3), 0.105, 0.05, steelLt, rot=(math.radians(78), 0, 0))
            box(f"turretNeon{tag}", (tx, 0.22, 0.42), (0.22, 0.018, 0.012), neonPink if tag == "L" else neon, bevel=0.006)
    else:
        # exposed turret sockets
        for side, tag in ((-1, "L"), (1, "R")):
            tx = side * 0.86
            cyl(f"socket{tag}", (tx, 0, 0.2), 0.26, 0.12, dark)
            cyl(f"socketRing{tag}", (tx, 0, 0.25), 0.3, 0.05, steelLt)
            cyl(f"socketSpark{tag}", (tx, 0, 0.28), 0.1, 0.05, coreGlow if mode == "phase3" else spark, verts=12)
            box(f"socketNeon{tag}", (tx, 0.22, 0.28), (0.22, 0.018, 0.012), neonPink if tag == "L" else neon, bevel=0.006)

    # core assembly (shutters + ring + glowing core)
    cx = 0.0
    cy = core_dy
    hull("coreRing", (cx, cy, 0.3), 0.56, 0.56, 0.07, steelLt)
    hull("coreNeonRing", (cx, cy, 0.38), 0.62, 0.62, 0.03, neonPink)
    hull("coreHousing", (cx, cy, 0.36), 0.46, 0.46, 0.12, dark)
    if mode == "phase3":
        # shutters slid fully open, exposed glowing core pushed forward
        for i, dx in enumerate((-0.5, 0.5)):
            box(f"shutterOpen{i}", (cx + dx, cy, 0.44), (0.12, 0.44, 0.05), rust,
                rot=(0, 0, math.radians(8 if dx > 0 else -8)), bevel=0.015)
        hull("coreGlow", (cx, cy, 0.46), 0.18, 0.18, 0.09, coreGlow)
        hull("coreHot", (cx, cy, 0.53), 0.09, 0.09, 0.04, mat("coreHotB", "#FFE4B0", 0.2, 0.1,
                                                               emissive="#FFD27A", e_strength=1.6))
    else:
        for i, dy in enumerate((-0.18, 0.0, 0.18)):
            box(f"shutter{i}", (cx, cy + dy, 0.44), (0.5, 0.09, 0.045), rust,
                rot=(0, 0, math.radians(4 if i % 2 else -4)), bevel=0.015)
        hull("core", (cx, cy, 0.45), 0.13, 0.13, 0.07, coreGlow)
        hull("corePanel", (cx, cy, 0.5), 0.07, 0.07, 0.03, dark)

    # forward armor lip
    box("chin", (0, -0.42, 0.18), (0.72, 0.1, 0.14), steelLt, bevel=0.025)
    box("chinMark", (0, -0.47, 0.29), (0.3, 0.04, 0.02), yellow, bevel=0.008)
    box("chinNeon", (0, -0.42, 0.27), (0.6, 0.018, 0.012), neon, bevel=0.006)
    box("chinMarkL", (-0.5, -0.42, 0.26), (0.08, 0.06, 0.02), ivory, bevel=0.008)
    box("chinMarkR", (0.5, -0.42, 0.26), (0.08, 0.06, 0.02), ivory, bevel=0.008)
    # Remake pass: raised frame plates + second neon layer
    for side, tag in ((-1, "L"), (1, "R")):
        box(f"framePlate{tag}", (side * 0.55, 0.34, 0.1), (0.3, 0.1, 0.012), steelLt,
            rot=(0, 0, math.radians(side * 8)), bevel=0.006)
        box(f"frameNeon2{tag}", (side * 0.55, 0.34, 0.115), (0.28, 0.012, 0.01),
            neonPink if tag == "L" else neon, rot=(0, 0, math.radians(side * 8)), bevel=0.004)
    box("chinNeon2", (0, -0.42, 0.285), (0.6, 0.012, 0.01), neonPink, bevel=0.004)

    if damaged or mode == "phase3":
        # battle damage decals
        for nm, loc, rot in [
            ("dmgCrackL", (-1.32 - plate_dx, 0.24, 0.39), 18),
            ("dmgCrackR", (1.32 + plate_dx, 0.24, 0.39), -18),
            ("dmgCrackC", (0, 0.32, 0.4), 10),
        ]:
            box(nm, loc, (0.05, 0.32, 0.03), dark, rot=(0, 0, math.radians(rot)), bevel=0.008)
        box("dmgPlateL", (-1.32 - plate_dx, -0.3, 0.38), (0.26, 0.1, 0.035), rust,
            rot=(0, 0, math.radians(14)), bevel=0.012)
        box("dmgPlateR", (1.32 + plate_dx, -0.3, 0.38), (0.26, 0.1, 0.035), rust,
            rot=(0, 0, math.radians(-14)), bevel=0.012)
    if damaged:
        for side, tag in ((-1, "L"), (1, "R")):
            cyl(f"dmgSpark{tag}", (side * 0.86, -0.56, 0.32), 0.1, 0.06, spark,
                rot=(math.radians(78), 0, 0), verts=12)


def build_boss():
    hit = [0.5, 0.5]
    core = [0.5, 0.5]
    for mode, name, extra in [
        ("base", "boss", {"phase": 0, "state": "base"}),
        ("damaged", "boss_damaged", {"phase": 1, "state": "damaged"}),
        ("phase2", "boss_phase2", {"phase": 2, "state": "plates_retracted"}),
        ("phase3", "boss_phase3", {"phase": 3, "state": "core_exposed"}),
    ]:
        _boss_scene(mode)
        # compute anchors AFTER the scene exists so anchor() uses this scene's ortho scale (4.8)
        muzzleL = anchor(-0.86, -0.72)
        muzzleR = anchor(0.86, -0.72)
        if mode == "phase3":
            anchors = {"hit": [0.5, 0.5], "core": anchor(0, -0.16), "muzzleL": muzzleL, "muzzleR": muzzleR}
        else:
            anchors = {"hit": hit, "core": core, "muzzleL": muzzleL, "muzzleR": muzzleR}
        render(name, 336, 3, anchors=anchors, extra={"role": "boss", **extra})


# ---------------------------------------------------------------------------
# Background modules (tileable strips, display 140 / render scale 2)
# ---------------------------------------------------------------------------
def _bg_materials(prefix):
    return {
        "steel": mat(prefix + "Steel", "#2E4252", 0.5, 0.3),
        "steelLt": mat(prefix + "SteelLt", "#465E70", 0.45, 0.35),
        "dark": mat(prefix + "Dark", "#0A121A", 0.55, 0.3),
        "rust": mat(prefix + "Rust", "#A04A28", 0.55, 0.2),
        "yellow": mat(prefix + "Yellow", YELLOW, 0.5, 0.1, emissive=YELLOW, e_strength=0.15),
        "wet": mat(prefix + "Wet", "#24343F", 0.18, 0.25),
        "neon": mat(prefix + "Neon", "#000000", 0.3, 0.0, emissive="#22D8FF", e_strength=0.65),
        "neonPink": mat(prefix + "NeonPink", "#000000", 0.3, 0.0, emissive="#FF4FA8", e_strength=0.65),
        "neonYellow": mat(prefix + "NeonYellow", "#000000", 0.3, 0.0, emissive="#FFD84D", e_strength=0.65),
        "neonCyan": mat(prefix + "NeonCyan", "#000000", 0.3, 0.0, emissive="#22D8FF", e_strength=0.65),
        "neonGreen": mat(prefix + "NeonGreen", "#000000", 0.3, 0.0, emissive="#39FF6A", e_strength=0.65),
        "neonOrange": mat(prefix + "NeonOrange", "#000000", 0.3, 0.0, emissive="#FF8A2E", e_strength=0.65),
    }


def build_quay(side=1):
    setup_scene(ortho=3.0, ambient=0.12, light_scale=0.22)
    m = _bg_materials("q")
    tag = "L" if side < 0 else "R"
    box("quayBase", (0, 0, 0), (1.2, 1.5, 0.08), m["steel"])
    for i in range(4):
        y = -1.1 + i * 0.72
        box(f"quayPanel{i}", (side * 0.55, y, 0.06), (0.28, 0.3, 0.04), m["dark"])
        # alternating bright neon / dark band so the quay reads as a light field
        band = (m["neonPink"], m["neonYellow"], m["neonCyan"], m["neonGreen"], m["neonOrange"], m["dark"])[i % 6]
        box(f"quayStripe{i}", (side * 0.55, y, 0.09), (0.28, 0.055, 0.02), band, bevel=0.01)
        box(f"quaySeam{i}", (side * 0.2, y + 0.34, 0.07), (0.5, 0.02, 0.02), m["dark"], bevel=0.006)
    box("quayEdge", (side * 0.95, 0, 0.05), (0.12, 1.5, 0.04), m["rust"])
    box("quayEdgeWet", (side * 0.99, 0, 0.1), (0.035, 1.5, 0.02), m["wet"], bevel=0.006)
    box("quayNeon", (side * 0.92, 0, 0.12), (0.03, 1.5, 0.02), m["neon"], bevel=0.006)
    for y in (-0.9, 0.9):
        cyl(f"quayBollard{y}", (side * 0.6, y, 0.12), 0.09, 0.12, m["dark"], rot=(math.radians(90), 0, 0))
    # Remake: raised plate + second neon layer per panel
    for i in range(4):
        y = -1.1 + i * 0.72
        box(f"quayPlate{i}", (side * 0.55, y, 0.11), (0.2, 0.2, 0.012), m["steelLt"], bevel=0.006)
        box(f"quayNeon2_{i}", (side * 0.55, y, 0.125), (0.18, 0.012, 0.01),
            (m["neonCyan"], m["neonGreen"], m["neonOrange"], m["neonPink"])[i % 4], bevel=0.004)
    name = "quayL" if side < 0 else "quayR"
    render(name, 140, 2, anchors={"hit": [0.5, 0.5]}, extra={"role": "bg", "module": "quay", "side": side},
           tile=True)


def build_quay_mid():
    setup_scene(ortho=3.0, ambient=0.12, light_scale=0.22)
    m = _bg_materials("qm")
    box("midBase", (0, 0, 0), (0.55, 1.5, 0.08), m["steel"])
    box("midWalk", (0, 0, 0.06), (0.34, 1.5, 0.04), m["steelLt"])
    for i in range(5):
        y = -1.2 + i * 0.6
        box(f"midSeam{i}", (0, y, 0.08), (0.34, 0.025, 0.02), m["dark"], bevel=0.006)
    for i in range(4):
        y = -0.9 + i * 0.6
        box(f"midGrate{i}", (0, y, 0.09), (0.16, 0.16, 0.03), m["dark"], bevel=0.01)
        box(f"midGrateLine{i}", (0, y, 0.11), (0.14, 0.02, 0.015), m["steelLt"], bevel=0.006)
    box("midHazardL", (-0.48, 0, 0.1), (0.05, 1.5, 0.025), m["neonPink"], bevel=0.008)
    box("midHazardR", (0.48, 0, 0.1), (0.05, 1.5, 0.025), m["neonCyan"], bevel=0.008)
    for i in range(4):
        y = -0.9 + i * 0.6
        box(f"midNeon{i}", (0, y, 0.12), (0.34, 0.03, 0.015), (m["neonPink"], m["neonYellow"], m["neonCyan"], m["neonGreen"], m["neonOrange"], m["dark"])[i % 6], bevel=0.006)
    box("midRust", (0.4, 0.4, 0.09), (0.08, 0.36, 0.03), m["rust"], bevel=0.01)
    for i in range(4):
        y = -0.9 + i * 0.6
        box(f"midPlate{i}", (0, y, 0.13), (0.12, 0.12, 0.012), m["steelLt"], bevel=0.006)
        box(f"midNeon2_{i}", (0, y, 0.145), (0.1, 0.012, 0.01),
            (m["neonGreen"], m["neonOrange"], m["neonPink"], m["neonCyan"])[i % 4], bevel=0.004)
    render("quayMid", 140, 2, anchors={"hit": [0.5, 0.5]}, extra={"role": "bg", "module": "quay"}, tile=True)


def build_bridge():
    setup_scene(ortho=3.0, ambient=0.12, light_scale=0.22)
    m = _bg_materials("br")
    # elevated road deck spanning the tile, with railings and support piers
    box("deck", (0, 0, 0), (1.5, 0.24, 0.1), m["steel"])
    box("deckTop", (0, 0, 0.08), (1.45, 0.16, 0.04), m["steelLt"])
    box("railTop", (0, 0.24, 0.08), (1.5, 0.025, 0.03), m["dark"], bevel=0.008)
    box("railBottom", (0, -0.24, 0.08), (1.5, 0.025, 0.03), m["dark"], bevel=0.008)
    for i, x in enumerate((-1.2, -0.6, 0.0, 0.6, 1.2)):
        box(f"post{i}", (x, 0, 0.1), (0.045, 0.24, 0.05), m["dark"], bevel=0.01)
        box(f"lane{i}", (x + 0.3, 0, 0.12), (0.18, 0.025, 0.012), (m["neonPink"], m["neonYellow"], m["neonCyan"], m["neonGreen"], m["neonOrange"])[i % 5], bevel=0.006)
    for side, tag in ((-1, "L"), (1, "R")):
        box(f"pier{tag}", (side * 1.15, 0, -0.32), (0.14, 0.3, 0.42), m["steel"])
        box(f"pierCap{tag}", (side * 1.15, 0, 0.02), (0.22, 0.34, 0.06), m["steelLt"], bevel=0.012)
        box(f"pierStripe{tag}", (side * 1.15, 0, -0.5), (0.15, 0.31, 0.04), m["rust"], bevel=0.01)
        box(f"pierShade{tag}", (side * 0.78, 0, -0.26), (0.28, 0.2, 0.04), m["dark"], bevel=0.01)
    box("underShadow", (0, 0, -0.2), (1.1, 0.14, 0.03), m["dark"], bevel=0.01)
    for i, x in enumerate((-1.2, -0.6, 0.0, 0.6, 1.2)):
        box(f"deckPlate{i}", (x, 0, 0.14), (0.12, 0.12, 0.012), m["steelLt"], bevel=0.006)
        box(f"deckNeon2_{i}", (x, 0, 0.155), (0.1, 0.012, 0.01),
            (m["neonGreen"], m["neonOrange"], m["neonPink"], m["neonCyan"], m["neonYellow"])[i % 5], bevel=0.004)
    render("bridge", 140, 2, anchors={"hit": [0.5, 0.5]}, extra={"role": "bg", "module": "bridge"}, tile=True)


def build_pipe():
    setup_scene(ortho=3.0, ambient=0.12, light_scale=0.22)
    m = _bg_materials("p")
    cyl("pipeMain", (0, 0, 0.1), 0.28, 2.6, m["steel"], rot=(math.radians(90), 0, 0))
    cyl("pipeHL", (-0.1, 0, 0.3), 0.035, 2.6, m["wet"], rot=(math.radians(90), 0, 0))
    for i in range(4):
        y = -1.0 + i * 0.66
        cyl(f"pipeRing{i}", (0, y, 0.12), 0.32, 0.08, m["dark"], rot=(math.radians(90), 0, 0))
        cyl(f"pipeRingHl{i}", (0, y, 0.36), 0.05, 0.08, m["steelLt"], rot=(math.radians(90), 0, 0))
    box("pipeFlange", (0, 1.35, 0.1), (0.5, 0.12, 0.3), m["rust"])
    box("pipeFlange2", (0, -1.35, 0.1), (0.5, 0.12, 0.3), m["rust"])
    box("pipeRustPatch", (0.22, 0.3, 0.25), (0.06, 0.4, 0.04), m["rust"], rot=(0, 0, math.radians(12)))
    for i in range(4):
        y = -1.0 + i * 0.66
        box(f"pipePlate{i}", (0.18, y, 0.38), (0.08, 0.14, 0.012), m["steelLt"], bevel=0.006)
        box(f"pipeNeon2_{i}", (0.18, y, 0.395), (0.06, 0.012, 0.01),
            (m["neonGreen"], m["neonOrange"], m["neonPink"], m["neonCyan"])[i % 4], bevel=0.004)
    for i in range(4):
        box(f"pipeNeon{i}", (0, -1.0 + i * 0.66, 0.38), (0.22, 0.02, 0.012), (m["neonPink"], m["neonYellow"], m["neonCyan"], m["neonGreen"], m["neonOrange"])[i % 5], bevel=0.006)
    render("pipe", 140, 2, anchors={"hit": [0.5, 0.5]}, extra={"role": "bg", "module": "pipe"}, tile=True)


def build_pier():
    setup_scene(ortho=3.0, ambient=0.12, light_scale=0.22)
    m = _bg_materials("pi")
    box("pierBase", (0, 0, 0), (0.45, 1.5, 0.1), m["steel"])
    box("pierTop", (0, 1.35, 0.06), (0.7, 0.18, 0.12), m["dark"])
    box("pierBottom", (0, -1.35, 0.06), (0.7, 0.18, 0.12), m["dark"])
    box("pierWalk", (0, 0, 0.07), (0.2, 1.5, 0.03), m["steelLt"], bevel=0.01)
    for i in range(3):
        y = -0.8 + i * 0.8
        box(f"pierRivet{i}", (0.3, y, 0.08), (0.08, 0.08, 0.04), m["dark"], bevel=0.01)
        box(f"pierGrate{i}", (0, y - 0.3, 0.09), (0.12, 0.12, 0.025), m["dark"], bevel=0.008)
    box("pierStripe", (0, 0.4, 0.09), (0.42, 0.035, 0.02), m["neonPink"], bevel=0.008)
    box("pierNeon", (0, -0.4, 0.09), (0.42, 0.035, 0.02), m["neonCyan"], bevel=0.008)
    for i in range(3):
        y = -0.8 + i * 0.8
        box(f"pierPlate{i}", (0, y, 0.12), (0.14, 0.14, 0.012), m["steelLt"], bevel=0.006)
        box(f"pierNeon2_{i}", (0, y, 0.135), (0.12, 0.012, 0.01),
            (m["neonGreen"], m["neonOrange"], m["neonPink"])[i % 3], bevel=0.004)
    render("pier", 140, 2, anchors={"hit": [0.5, 0.5]}, extra={"role": "bg", "module": "pier"}, tile=True)


def build_shutter():
    setup_scene(ortho=3.0, ambient=0.12, light_scale=0.22)
    m = _bg_materials("sh")
    box("shutterBase", (0, 0, 0), (1.1, 1.5, 0.08), m["steel"])
    for i in range(3):
        x = -0.6 + i * 0.6
        box(f"shutterSlat{i}", (x, 0, 0.08), (0.42, 1.3, 0.05), m["steelLt"],
            rot=(0, 0, math.radians(4 if i % 2 else -4)))
        box(f"shutterSlatLine{i}", (x, 0, 0.14), (0.4, 0.03, 0.02), m["dark"],
            rot=(0, 0, math.radians(4 if i % 2 else -4)), bevel=0.006)
    for i in range(3):
        box(f"shutterHazard{i}", (0, -0.9 + i * 0.9, 0.15), (0.5, 0.05, 0.02), (m["neonPink"], m["neonYellow"], m["neonCyan"], m["neonGreen"], m["neonOrange"])[i % 5], bevel=0.008)
    box("shutterMark", (0, 0.2, 0.15), (0.42, 0.08, 0.02), m["rust"], bevel=0.008)
    for i in range(3):
        x = -0.6 + i * 0.6
        box(f"shutterPlate{i}", (x, 0.55, 0.16), (0.14, 0.14, 0.012), m["steelLt"], bevel=0.006)
        box(f"shutterNeon2_{i}", (x, 0.55, 0.175), (0.12, 0.012, 0.01),
            (m["neonGreen"], m["neonOrange"], m["neonPink"])[i % 3], bevel=0.004)
    render("shutter", 140, 2, anchors={"hit": [0.5, 0.5]}, extra={"role": "bg", "module": "shutter"}, tile=True)


def build_sea():
    setup_scene(ortho=5.0, ambient=0.12, light_scale=0.22)
    # black diffuse base: only the emissive term should show, so the tile stays #102532
    sea = mat("sea", "#000000", 0.55, 0.0, emissive="#16384A", e_strength=1.15)
    wave = mat("wave", "#000000", 0.4, 0.0, emissive="#2A7A8C", e_strength=1.1)
    waveLt = mat("waveLt", "#000000", 0.35, 0.0, emissive="#3A8CA0", e_strength=1.1)
    neonPink = mat("neonPink", "#000000", 0.35, 0.0, emissive="#FF4FA8", e_strength=0.65)
    neonYellow = mat("neonYellow", "#000000", 0.35, 0.0, emissive="#FFD84D", e_strength=0.65)
    neonCyan = mat("neonCyan", "#000000", 0.35, 0.0, emissive="#22D8FF", e_strength=0.65)
    neonGreen = mat("neonGreen", "#000000", 0.35, 0.0, emissive="#39FF6A", e_strength=0.65)
    neonOrange = mat("neonOrange", "#000000", 0.35, 0.0, emissive="#FF8A2E", e_strength=0.65)
    box("sea", (0, 0, 0), (2.4, 3.2, 0.05), sea)
    for i, y in enumerate((-2.2, -1.4, -0.5, 0.4, 1.3, 2.1)):
        box(f"wave{i}", ((-1 if i % 2 else 1) * 0.7, y, 0.07), (0.9, 0.05 + (i % 3) * 0.02, 0.02),
            wave if i % 2 else waveLt)
        box(f"waveB{i}", ((-1 if i % 2 else 1) * -0.9, y + 0.2, 0.07), (0.6, 0.04, 0.02), wave)
        box(f"waveDiag{i}", (0.0, y + 0.1, 0.08), (0.7 + (i % 3) * 0.25, 0.03, 0.015), waveLt,
            rot=(0, 0, math.radians((14 + (i % 3) * 8) if i % 2 else -(14 + (i % 3) * 8))))
        # varied accents inside the 2.4-wide tile (x in [-1.2, 1.2])
        accent = (neonPink, neonYellow, neonCyan, neonGreen, neonOrange)[i % 5]
        box(f"accent{i}", ((-1 if i % 2 else 1) * 0.95, y - 0.35, 0.09), (0.28, 0.025, 0.015), accent,
            rot=(0, 0, math.radians(-32 if i % 2 else 32)))
        box(f"accentV{i}", ((-1 if i % 2 else 1) * 0.72, y + 0.45, 0.09), (0.025, 0.22 + (i % 3) * 0.08, 0.015), accent)
        cyl(f"buoy{i}", ((-1 if i % 2 else 1) * 1.08, y + 0.05, 0.09), 0.09, 0.03, accent)
        # bright neon light band across the tile so the sea reads as a moving light field
        box(f"neonBand{i}", (0.0, y + 0.28, 0.085), (2.4, 0.018, 0.012), accent)
        box(f"neonSlash{i}", ((-1 if i % 2 else 1) * 0.45, y - 0.12, 0.085), (0.55, 0.016, 0.012), accent,
            rot=(0, 0, math.radians(38 if i % 2 else -38)))
    render("sea", 480, 1, anchors={"hit": [0.5, 0.5]}, extra={"role": "bg", "module": "sea"}, check_margin=False,
           tile=True)


FUNCS = {
    "player": build_player,
    "small": build_small,
    "supply": build_supply,
    "debris": build_debris,
    "turret": build_turret,
    "interceptor": build_interceptor,
    "midboss": build_midboss,
    "boss": build_boss,
    "sea": build_sea,
    "quayL": lambda: build_quay(-1),
    "quayR": lambda: build_quay(1),
    "quayMid": build_quay_mid,
    "bridge": build_bridge,
    "pipe": build_pipe,
    "pier": build_pier,
    "shutter": build_shutter,
}


def load_manifest():
    if os.path.exists(MANIFEST_PATH):
        try:
            with open(MANIFEST_PATH, "r", encoding="utf-8") as fh:
                return json.load(fh)
        except Exception:
            return {}
    return {}


if __name__ == "__main__":
    targets = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if targets:
        manifest = load_manifest()  # partial rebuild: keep entries not rebuilt
    else:
        manifest = {}  # full rebuild: regenerate everything
    unknown = [t for t in targets if t not in FUNCS]
    if unknown:
        print("UNKNOWN_TARGETS", unknown)
        sys.exit(1)
    for k, f in FUNCS.items():
        if not targets or k in targets:
            print("BUILD", k)
            f()
    manifest = dict(sorted(manifest.items()))
    with open(MANIFEST_PATH, "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, indent=2)
    print("DONE", OUT, "entries", len(manifest))
