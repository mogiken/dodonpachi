import bpy, math, os, json, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import core
from core import *
from core import manifest
import materials


def extrude(name, outline, thickness, material, z=0.0, bevel=0.015):
    """Extrude a 2D (x,y) outline in Z via from_pydata (single solid)."""
    n = len(outline)
    verts = [(x, y, -thickness/2) for x, y in outline] + [(x, y, thickness/2) for x, y in outline]
    faces = [tuple(range(n-1, -1, -1)), tuple(range(n, 2*n))]
    for i in range(n):
        j = (i+1) % n
        faces.append((i, j, n+j, n+i))
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    o.location = (0, 0, z)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    try:
        bpy.ops.object.editmode_toggle(); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.editmode_toggle()
    except Exception: pass
    return core._finish(o, material, bevel)

# ---------------------------------------------------------------------------
# Player: ivory twin-engine interceptor (nose +Y)
# ---------------------------------------------------------------------------
def build_player():
    setup_scene(ortho=1.9)
    ivory = materials.armor("ivoryP")
    steel = materials.steel("psteel", color="#6E8A9A")
    dark = materials.dark("pdark")
    glass = materials.glass("pglass")
    orange = materials.emissive_small("pglow", color="#C99A2E", strength=0.8)
    yellow = materials.marking("pmark", color=YELLOW)
    # Single-structure fuselage: needle nose -> tapered body -> twin tail, one extrusion
    extrude("fuselage", [(0, 1.05), (0.09, 0.55), (0.13, 0.1), (0.11, -0.45), (0.07, -0.72), (0, -0.78),
                         (-0.07, -0.72), (-0.11, -0.45), (-0.13, 0.1), (-0.09, 0.55)], 0.10, ivory)
    # Composite wings: one extruded polygon per side (forward-swept leading + back-swept trailing)
    for side, tag in ((-1, "L"), (1, "R")):
        outline = [(side*0.10, 0.30), (side*0.88, 0.42), (side*0.88, 0.02), (side*0.10, -0.55)]
        extrude(f"wing{tag}", outline, 0.06, ivory, z=0.0)
        # thin yellow leading-edge stripe as a separate extruded sliver on top
        extrude(f"wingStripe{tag}", [(side*0.12, 0.32), (side*0.86, 0.43), (side*0.86, 0.36), (side*0.12, 0.25)], 0.02, yellow, z=0.04)
        # 3D intake pod: tapered extruded intake, not a box stack
        extrude(f"intake{tag}", [(side*0.20, 0.28), (side*0.34, 0.22), (side*0.34, -0.10), (side*0.20, -0.16)], 0.12, dark, z=0.0)
        cyl(f"intakeLip{tag}", (side*0.27, 0.24, 0.02), 0.055, 0.10, steel, rot=(math.radians(90), 0, 0))
        # twin nozzles
        cyl(f"nozzle{tag}", (side*0.12, -0.72, 0), 0.09, 0.14, dark, rot=(math.radians(90), 0, 0))
        cyl(f"engine{tag}", (side*0.12, -0.74, 0), 0.07, 0.10, orange, rot=(math.radians(90), 0, 0))
        cyl(f"gun{tag}", (side*0.08, 0.78, 0.05), 0.028, 0.30, steel, rot=(math.radians(90), 0, 0))
    # Phase E canard foreplanes (small forward-swept surfaces ahead of main wings)
    for side, tag in ((-1, "L"), (1, "R")):
        extrude(f"canard{tag}", [(side*0.10, 0.62), (side*0.42, 0.70), (side*0.42, 0.58), (side*0.10, 0.52)], 0.04, steel, z=0.0)
    # Phase E: panel grooves (thin dark seams) + red-gold markings
    red = materials.marking("pred", color="#8A2A1E")
    gold = materials.marking("pgold", color="#C99A2E")
    for side, tag in ((-1, "L"), (1, "R")):
        extrude(f"groove{tag}", [(side*0.14, 0.28), (side*0.80, 0.38), (side*0.80, 0.32), (side*0.14, 0.22)], 0.015, dark, z=0.045)
        extrude(f"redMark{tag}", [(side*0.30, 0.10), (side*0.55, 0.12), (side*0.55, 0.04), (side*0.30, 0.02)], 0.015, red, z=0.045)
        box(f"goldMark{tag}", (side*0.45, -0.30, 0.045), (0.10, 0.03, 0.012), gold, bevel=0.004)
    extrude("fuseGroove", [(0.05, 0.45), (0.05, -0.55), (-0.05, -0.55), (-0.05, 0.45)], 0.015, dark, z=0.055)
    # Framed smoke canopy: extruded teardrop glass on top of fuselage
    extrude("canopy", [(0, 0.52), (0.09, 0.30), (0.07, 0.05), (0, -0.08), (-0.07, 0.05), (-0.09, 0.30)], 0.05, glass, z=0.07)
    extrude("canopyFrame", [(0, 0.56), (0.11, 0.30), (0.09, 0.02), (0, -0.12), (-0.09, 0.02), (-0.11, 0.30)], 0.02, dark, z=0.055)
    hit = [0.5, 0.5]; muzzle_w = (0.0, 0.9); nozzle_w = (0.0, -0.78)
    anchors = {"muzzle": anchor(*muzzle_w), "nozzle": anchor(*nozzle_w), "hit": hit}
    render("player", 90, 4, anchors=anchors, extra={"bank": 0, "role": "player"})
    for a in (-24, -12, 12, 24):
        va = {"muzzle": anchor(*rot2(*muzzle_w, a)), "nozzle": anchor(*rot2(*nozzle_w, a)), "hit": hit}
        render_variant(f"player_{a}", 90, a, 4, anchors=va, extra={"bank": a, "role": "player"})

# ---------------------------------------------------------------------------
# Small enemy: oxidised copper delta wing (nose -Y)
# ---------------------------------------------------------------------------
def build_small():
    setup_scene(ortho=1.8)
    rust = materials.rust("rust")
    steel = materials.steel("ssteel", color="#6E8A9A")
    dark = materials.dark("dark2")
    glass = materials.glass("glassS")
    glow = materials.emissive_small("glowS", strength=0.9)
    neon = materials.marking("stripeS")
    neonPink = materials.marking("stripeS2", color=RUST)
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
    # Phase E: red sensor dot on nose + muzzle brake (wider collar at gun tip)
    cyl("sensorDot", (0, -0.52, 0.06), 0.035, 0.03, materials.emissive_small("sensorRed", color="#FF2A1E", strength=1.6), rot=(math.radians(90), 0, 0), verts=12)
    cyl("muzzleBrake", (0, -0.84, 0.05), 0.055, 0.07, dark, rot=(math.radians(90), 0, 0), verts=12)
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
    rust = materials.rust("rustS")
    ivory = materials.armor("ivoryS")
    steel = materials.steel("steelS", color="#7E97A8")
    dark = materials.dark("darkS")
    yellow = materials.marking("yellowS", color="#8A6A1F")
    glow = materials.emissive_small("glowSup", strength=0.9)
    neon = materials.marking("stripeSup")
    neonPink = materials.marking("stripeSup2", color=RUST)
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
        rust = materials.rust(f"rustD{tag}")
        steel = materials.steel(f"steelD{tag}", color="#7E97A8")
        dark = materials.dark(f"darkD{tag}")
        neonD = materials.marking(f"stripeD{tag}", color=RUST if side < 0 else YELLOW)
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
    steel = materials.steel("steel")
    rust = materials.rust("rust2")
    dark = materials.dark("dark3")
    warn = materials.emissive_small("warn", color=AMBER, strength=0.9)
    warnOff = mat("warnOff", "#5A1E22", 0.4, 0.1)
    neon = materials.marking("stripeT")  # muted yellow panel line, not neon
    neonPink = materials.marking("stripeT2", color=RUST)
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
    glow = materials.emissive_small("muzzleGlow", color=AMBER, strength=1.0)
    cyl("muzzleGlow", (0, -0.78, 0.15), 0.14, 0.06, glow, rot=(math.radians(90), 0, 0))
    bpy.data.objects["warnLight"].data.materials[0] = warn
    render("turret_open", 90, 4, anchors={"muzzle": anchor(*muzzle_w), "hit": [0.5, 0.5]},
           extra={"barrel": "open", "role": "turret", "state": "warn"})
    bpy.data.objects.remove(bpy.data.objects["muzzleGlow"], do_unlink=True)
    # firing flash frame
    flash = materials.emissive_small("muzzleFlash", color="#FFC24A", strength=1.6)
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
    rust = materials.rust("rust3")
    steel = materials.steel("steelI", color="#7E97A8")
    dark = materials.dark("dark4")
    glow = materials.emissive_small("glowI", strength=0.9)
    glass = materials.glass("glassI")
    # Single-structure fuselage (nose -Y)
    extrude("fuselage", [(0, -1.0), (0.10, -0.55), (0.13, 0.0), (0.11, 0.55), (0.06, 0.72), (0, 0.78),
                         (-0.06, 0.72), (-0.11, 0.55), (-0.13, 0.0), (-0.10, -0.55)], 0.10, rust)
    # Heavy forward-swept crescent wings: one extruded polygon per side, no floating parts
    for side, tag in ((-1, "L"), (1, "R")):
        outline = [(side*0.10, -0.35), (side*0.92, -0.62), (side*0.92, -0.08), (side*0.10, 0.45)]
        extrude(f"wing{tag}", outline, 0.07, rust, z=0.0)
        extrude(f"wingStripe{tag}", [(side*0.12, -0.38), (side*0.90, -0.63), (side*0.90, -0.55), (side*0.12, -0.30)], 0.02, dark, z=0.045)
        cyl(f"gun{tag}", (side*0.12, -0.72, 0.05), 0.04, 0.28, dark, rot=(math.radians(90), 0, 0))
    # Central intake + canopy, extruded
    extrude("intake", [(0, -0.30), (0.14, -0.20), (0.14, 0.15), (0, 0.25), (-0.14, 0.15), (-0.14, -0.20)], 0.12, dark, z=0.0)
    extrude("canopy", [(0, -0.45), (0.08, -0.25), (0.06, 0.05), (0, 0.15), (-0.06, 0.05), (-0.08, -0.25)], 0.05, glass, z=0.07)
    cyl("engine", (0, 0.55, 0), 0.09, 0.14, glow, rot=(math.radians(90), 0, 0))
    cyl("engineRing", (0, 0.52, 0), 0.115, 0.05, steel, rot=(math.radians(90), 0, 0))
    hit = [0.5, 0.5]; muzzle_w = (0.0, -0.86)
    anchors = {"muzzle": anchor(*muzzle_w), "hit": hit}
    render("interceptor", 90, 4, anchors=anchors, extra={"wings": "closed", "role": "interceptor"})
    left_parts = ("wingL", "wingStripeL"); right_parts = ("wingR", "wingStripeR"); cur = 0
    def set_open(deg):
        nonlocal cur
        dl = deg - cur; cur = deg
        ml = Matrix.Rotation(math.radians(dl), 4, "Z"); mr = Matrix.Rotation(math.radians(-dl), 4, "Z")
        for o in bpy.context.scene.objects:
            if o.name in left_parts: o.matrix_world = ml @ o.matrix_world
            if o.name in right_parts: o.matrix_world = mr @ o.matrix_world
    set_open(6); render("interceptor_open1", 90, 4, anchors=anchors, extra={"wings": "half", "wings_deg": 6, "role": "interceptor"})
    set_open(12); render("interceptor_open", 90, 4, anchors=anchors, extra={"wings": "open", "wings_deg": 12, "role": "interceptor"})

# ---------------------------------------------------------------------------
# Mid-boss "渡架": steel gantry with two side gun carriages + central core
# ---------------------------------------------------------------------------
def _build_midboss_scene(broken=None, core_open=False):
    setup_scene(ortho=3.3)
    steel = materials.steel("msteel", color="#7E97A8")
    steelLt = materials.steel("msteelLt", color="#9AB0BE")
    rust = materials.rust("mrust")
    dark = materials.dark("mdark")
    glass = materials.glass("mglass")
    yellow = materials.marking("myellow", color=YELLOW)
    coreGlow = materials.emissive_small("mcore", color="#FF8A2A", strength=1.4)
    spark = materials.emissive_small("mspark", color="#FFB04A", strength=1.2)
    # Steel truss girder: extruded I-beam outline, single structure
    extrude("girder", [(-1.35, 0.12), (1.35, 0.12), (1.35, -0.12), (-1.35, -0.12)], 0.18, steel, z=0.0)
    # diagonal truss braces (thin, steel, not wooden boards)
    for i, x in enumerate((-0.9, -0.45, 0.45, 0.9)):
        box(f"brace{i}", (x, 0, 0.12), (0.05, 0.28, 0.05), dark, rot=(0, 0, math.radians(35 if i % 2 else -35)), bevel=0.008)
        cyl(f"pipeSeg{i}", (x, 0.0, 0.16), 0.07, 0.22, steelLt, rot=(math.radians(90), 0, 0))
    # Central furnace gate: layered armor plates (extruded hex-ish plate) + rivet rows
    extrude("gatePlate", [(0, 0.42), (0.38, 0.22), (0.38, -0.22), (0, -0.42), (-0.38, -0.22), (-0.38, 0.22)], 0.14, steelLt, z=0.10)
    extrude("gateInner", [(0, 0.30), (0.26, 0.15), (0.26, -0.15), (0, -0.30), (-0.26, -0.15), (-0.26, 0.15)], 0.10, dark, z=0.18)
    for j, (rx, ry) in enumerate([(-0.30, 0.28), (0.30, 0.28), (-0.30, -0.28), (0.30, -0.28), (0, 0.36), (0, -0.36)]):
        cyl(f"rivet{j}", (rx, ry, 0.19), 0.035, 0.04, dark, rot=(math.radians(90), 0, 0), verts=12)
    # thin hazard stripes (horizontal, not diagonal boards)
    for i, dy in enumerate((-0.32, 0.32)):
        box(f"hazard{i}", (0, dy, 0.19), (0.55, 0.05, 0.02), yellow, bevel=0.006)
    # Mechanical slide shutter: 3 horizontal slats, slide apart when core_open
    for i, dy in enumerate((-0.10, 0.0, 0.10)):
        box(f"shutter{i}", (0, dy, 0.24), (0.34, 0.07, 0.04), rust, bevel=0.01)
    # Deep furnace core: cylinder (axis Z) emissive, recessed
    cyl("furnace", (0, 0, 0.22), 0.16, 0.10, coreGlow, verts=24)
    cyl("furnaceCap", (0, 0, 0.27), 0.10, 0.04, coreGlow, verts=24)
    if core_open:
        for i in range(3):
            bpy.data.objects[f"shutter{i}"].location.y += 0.16 * (i - 1)
        cyl("coreBurst", (0, 0, 0.30), 0.20, 0.04, coreGlow, verts=24)

    def carriage(tag, x, ruined=False):
        if ruined:
            extrude(f"{tag}Hull", [(x-0.22, 0.18), (x+0.22, 0.18), (x+0.22, -0.18), (x-0.22, -0.18)], 0.10, dark, z=0.02)
            box(f"{tag}Struct", (x, 0.08, 0.10), (0.20, 0.16, 0.06), rust, rot=(0, 0, math.radians(12 if x < 0 else -12)))
            cyl(f"{tag}Spark", (x * 0.8, -0.08, 0.14), 0.08, 0.06, spark, rot=(math.radians(75), 0, 0), verts=12)
            return
        # Twin main gun turret on layered armor plate
        extrude(f"{tag}Plate", [(x-0.28, 0.26), (x+0.28, 0.26), (x+0.28, -0.26), (x-0.28, -0.26)], 0.12, rust, z=0.06)
        extrude(f"{tag}Deck", [(x-0.22, 0.20), (x+0.22, 0.20), (x+0.22, -0.20), (x-0.22, -0.20)], 0.06, steelLt, z=0.14)
        for j, dx in enumerate((-0.18, 0.18)):
            cyl(f"{tag}Rivet{j}", (x+dx, 0.16, 0.18), 0.03, 0.03, dark, rot=(math.radians(90), 0, 0), verts=12)
        box(f"{tag}Hazard", (x, 0.0, 0.18), (0.40, 0.04, 0.015), yellow, bevel=0.005)
        cyl(f"{tag}Turret", (x, -0.04, 0.20), 0.14, 0.14, steel)
        cyl(f"{tag}Barrel", (x, -0.45, 0.20), 0.07, 0.46, dark, rot=(math.radians(75), 0, 0))
        cyl(f"{tag}Muzzle", (x, -0.68, 0.20), 0.09, 0.12, steelLt, rot=(math.radians(75), 0, 0))
    carriage("left", -1.1, ruined=(broken == "left"))
    carriage("right", 1.1, ruined=(broken == "right"))
    # side fins as extruded swept plates (not rust prisms)
    for side, tag in ((-1, "L"), (1, "R")):
        extrude(f"fin{tag}", [(side*0.55, 0.30), (side*0.85, 0.30), (side*0.85, 0.05), (side*0.55, 0.05)], 0.05, steel, z=0.0)
    # Phase E: radar mast + duct intakes + diagonal shadow plates
    cyl("radarMast", (0, 0.28, 0.18), 0.04, 0.22, dark, rot=(math.radians(90), 0, 0))
    box("radarDish", (0, 0.42, 0.18), (0.22, 0.04, 0.06), steelLt, rot=(0, 0, math.radians(12)))
    for side, tag in ((-1, "L"), (1, "R")):
        cyl(f"duct{tag}", (side*0.62, 0.18, 0.10), 0.09, 0.30, dark, rot=(math.radians(90), 0, 0))
        box(f"shadowPlate{tag}", (side*0.72, -0.18, -0.06), (0.30, 0.22, 0.03), dark, rot=(0, 0, math.radians(18 if side < 0 else -18)))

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
    setup_scene(ortho=4.5)
    steel = materials.steel("bsteel", color="#4A5E6A")
    steelLt = materials.steel("bsteelLt", color="#5E7482")
    rust = materials.rust("brust")
    dark = materials.dark("bdark")
    yellow = materials.marking("byellow", color=YELLOW)
    coreGlow = materials.emissive_small("bcore", color="#FF8A2A", strength=1.2)
    spark = materials.emissive_small("bspark", color="#FFB04A", strength=1.2)
    damaged = mode == "damaged"
    plate_dx = 0.28 if mode in ("phase2", "phase3") else 0.0
    core_dy = -0.16 if mode == "phase3" else 0.0
    # Gate fortress body: extruded layered armor (hex plate), steel truss beams
    extrude("gateBody", [(-1.55, 0.38), (1.55, 0.38), (1.55, -0.38), (-1.55, -0.38)], 0.22, steel, z=0.0)
    extrude("gateFace", [(-1.35, 0.30), (1.35, 0.30), (1.35, -0.30), (-1.35, -0.30)], 0.10, steelLt, z=0.16)
    for i, x in enumerate((-1.15, -0.75, -0.35, 0.35, 0.75, 1.15)):
        box(f"ribB{i}", (x, 0.34, 0.10), (0.05, 0.14, 0.10), dark, bevel=0.01)
        cyl(f"rivetB{i}", (x, 0.0, 0.22), 0.035, 0.04, dark, rot=(math.radians(90), 0, 0), verts=12)
    for i, x in enumerate((-1.0, -0.5, 0.5, 1.0)):
        box(f"hatchB{i}", (x, 0.14, 0.22), (0.16, 0.18, 0.03), steelLt, bevel=0.01)
    # thin horizontal hazard stripes
    for i, dy in enumerate((-0.32, 0.32)):
        box(f"hazardB{i}", (0, dy, 0.22), (1.2, 0.05, 0.02), yellow, bevel=0.006)
    # Side armor plates (retract outward in phase2/3)
    for side, tag in ((-1, "L"), (1, "R")):
        px = side * (1.32 + plate_dx)
        extrude(f"plate{tag}", [(px-0.28, 0.34), (px+0.28, 0.34), (px+0.28, -0.34), (px-0.28, -0.34)], 0.14, steelLt, z=0.14)
        for j, dy in enumerate((-0.24, 0.0, 0.24)):
            cyl(f"plateRivet{tag}{j}", (px - side*0.20, dy, 0.22), 0.035, 0.04, dark, rot=(math.radians(90), 0, 0), verts=12)
        box(f"plateHazard{tag}", (px, 0.0, 0.22), (0.40, 0.04, 0.015), yellow, bevel=0.005)
    # Twin main gun turrets (base/damaged) or exposed sockets (phase2/3)
    for side, tag in ((-1, "L"), (1, "R")):
        tx = side * 0.86
        if mode in ("base", "damaged"):
            cyl(f"turretBase{tag}", (tx, 0, 0.18), 0.20, 0.20, steelLt)
            cyl(f"turret{tag}", (tx, 0, 0.30), 0.16, 0.18, rust)
            cyl(f"barrel{tag}", (tx, -0.42, 0.30), 0.07, 0.48, dark, rot=(math.radians(78), 0, 0))
            cyl(f"muzzle{tag}", (tx, -0.66, 0.30), 0.09, 0.12, steelLt, rot=(math.radians(78), 0, 0))
        else:
            cyl(f"socket{tag}", (tx, 0, 0.20), 0.26, 0.12, dark)
            cyl(f"socketSpark{tag}", (tx, 0, 0.26), 0.10, 0.05, coreGlow if mode == "phase3" else spark, verts=12)
    # Central furnace gate: layered plates + slide shutter + deep furnace core (cylinder, no donut ring)
    extrude("corePlate", [(-0.42, 0.42), (0.42, 0.42), (0.42, -0.42), (-0.42, -0.42)], 0.12, dark, z=0.22)
    for i, dy in enumerate((-0.16, 0.0, 0.16)):
        box(f"shutter{i}", (0, core_dy + dy, 0.30), (0.55, 0.09, 0.04), rust, bevel=0.01)
    cyl("furnace", (0, core_dy, 0.28), 0.17, 0.10, coreGlow, verts=24)
    cyl("furnaceCap", (0, core_dy, 0.33), 0.10, 0.04, coreGlow, verts=24)
    if mode == "phase3":
        for i in range(3):
            bpy.data.objects[f"shutter{i}"].location.y += 0.18 * (i - 1)
        cyl("coreHot", (0, core_dy, 0.36), 0.10, 0.04, coreGlow, verts=24)
        # Phase E: exposed reactor energy ring (8 emissive nodes around core)
        for i in range(8):
            a = math.radians(i * 45)
            cyl(f"energyRing{i}", (math.cos(a)*0.30, core_dy + math.sin(a)*0.30, 0.34), 0.045, 0.05, coreGlow, verts=12)
    # Phase E: radar mast, side fins, duct intakes (all modes)
    cyl("radarMast", (0, 0.38, 0.22), 0.05, 0.26, dark, rot=(math.radians(90), 0, 0))
    box("radarDish", (0, 0.54, 0.22), (0.28, 0.05, 0.07), steelLt, rot=(0, 0, math.radians(-10)))
    for side, tag in ((-1, "L"), (1, "R")):
        extrude(f"fin{tag}", [(side*1.45, 0.30), (side*1.75, 0.30), (side*1.75, 0.02), (side*1.45, 0.02)], 0.06, steel, z=0.0)
        cyl(f"duct{tag}", (side*1.05, 0.22, 0.12), 0.10, 0.34, dark, rot=(math.radians(90), 0, 0))
    if mode == "phase2":
        # Phase E: water nozzles (cyan emissive) flanking the core
        water = materials.emissive_small("waterNozzle", color="#4AD8FF", strength=1.4)
        for side, tag in ((-1, "L"), (1, "R")):
            cyl(f"waterNozzle{tag}", (side*0.55, -0.28, 0.28), 0.07, 0.18, water, rot=(math.radians(90), 0, 0), verts=12)
            cyl(f"waterPipe{tag}", (side*0.55, -0.10, 0.24), 0.05, 0.22, steelLt, rot=(math.radians(90), 0, 0))
    box("chin", (0, -0.42, 0.18), (0.72, 0.10, 0.12), steelLt, bevel=0.02)
    box("chinMark", (0, -0.42, 0.25), (0.30, 0.04, 0.02), yellow, bevel=0.008)
    if damaged or mode == "phase3":
        for side, tag in ((-1, "L"), (1, "R")):
            cyl(f"dmgSpark{tag}", (side * 0.86, -0.56, 0.32), 0.10, 0.06, spark, rot=(math.radians(78), 0, 0), verts=12)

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

