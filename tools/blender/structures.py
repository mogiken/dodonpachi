import bpy, math, os, json, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import core
from core import *
from core import manifest
import materials

# ---------------------------------------------------------------------------
# Background modules (tileable strips, display 140 / render scale 2)
# ---------------------------------------------------------------------------
def _bg_materials(prefix):
    return {
        "steel": mat(prefix + "Steel", "#3D4F5E", 0.55, 0.3),
        "steelLt": mat(prefix + "SteelLt", "#4E6475", 0.5, 0.35),
        "dark": mat(prefix + "Dark", "#0A121A", 0.55, 0.3),
        "rust": mat(prefix + "Rust", "#8A4A2E", 0.55, 0.2),
        "yellow": mat(prefix + "Yellow", YELLOW, 0.5, 0.1),
        "wet": mat(prefix + "Wet", "#24343F", 0.18, 0.25),
        # muted painted markings only (no emissive neon): rust / yellow / steel tones
        "neon": mat(prefix + "Neon", "#465E70", 0.45, 0.35),
        "neonPink": mat(prefix + "NeonPink", "#6B3A28", 0.55, 0.2),
        "neonYellow": mat(prefix + "NeonYellow", YELLOW, 0.5, 0.1),
        "neonCyan": mat(prefix + "NeonCyan", "#3A5A6A", 0.45, 0.35),
        "neonGreen": mat(prefix + "NeonGreen", "#3F4A42", 0.55, 0.1),
        "neonOrange": mat(prefix + "NeonOrange", "#8A4A2E", 0.55, 0.2),
    }


def _phase_e_detail(m, prefix, cx=0.0):
    """Phase E 3x detail: crane arm, helipad H, tanks, pipe bundle, deck lights, joints, diagonal shadows."""
    # crane: mast + jib + cable
    box(f"{prefix}CraneMast", (cx - 0.7, -1.2, 0.25), (0.08, 0.08, 0.35), m["dark"], bevel=0.008)
    box(f"{prefix}CraneJib", (cx - 0.45, -1.2, 0.42), (0.5, 0.05, 0.05), m["steelLt"], rot=(0, 0, math.radians(8)))
    box(f"{prefix}CraneCable", (cx - 0.2, -1.05, 0.30), (0.02, 0.02, 0.22), m["dark"])
    # helipad H (two bars + crossbar)
    box(f"{prefix}HelipadL", (cx - 0.12, 0.9, 0.14), (0.05, 0.28, 0.02), m["neonYellow"], bevel=0.006)
    box(f"{prefix}HelipadR", (cx + 0.12, 0.9, 0.14), (0.05, 0.28, 0.02), m["neonYellow"], bevel=0.006)
    box(f"{prefix}HelipadBar", (cx, 0.9, 0.14), (0.28, 0.05, 0.02), m["neonYellow"], bevel=0.006)
    # tanks + pipe bundle
    cyl(f"{prefix}Tank", (cx + 0.65, 1.1, 0.12), 0.16, 0.22, m["rust"], rot=(math.radians(90), 0, 0))
    cyl(f"{prefix}PipeBundle", (cx + 0.65, 0.2, 0.12), 0.05, 1.2, m["steelLt"], rot=(math.radians(90), 0, 0))
    cyl(f"{prefix}PipeBundle2", (cx + 0.78, 0.2, 0.12), 0.04, 1.2, m["dark"], rot=(math.radians(90), 0, 0))
    # deck lights + joints + diagonal shadow
    for i, y in enumerate((-0.6, 0.6)):
        box(f"{prefix}DeckLight{i}", (cx - 0.35, y, 0.16), (0.06, 0.06, 0.03), m["neonCyan"], bevel=0.006)
        box(f"{prefix}Joint{i}", (cx + 0.35, y, 0.12), (0.07, 0.07, 0.04), m["dark"], bevel=0.008)
    box(f"{prefix}DiagShadow", (cx, 0.0, 0.12), (0.5, 0.5, 0.03), m["dark"], rot=(0, 0, math.radians(30)), bevel=0.01)
    # hazard hatching: diagonal stripes
    for i in range(3):
        box(f"{prefix}Hatch{i}", (cx - 0.3 + i * 0.3, -0.45, 0.15), (0.08, 0.22, 0.015), m["neonPink"], rot=(0, 0, math.radians(35)), bevel=0.004)


def build_quay(side=1):
    setup_scene(ortho=3.0, ambient=0.12, light_scale=0.22)
    m = _bg_materials("q")
    tag = "L" if side < 0 else "R"
    box("quayBase", (0, 0, 0), (1.2, 1.5, 0.08), m["steel"])
    for i in range(4):
        y = -1.1 + i * 0.72
        box(f"quayPanel{i}", (side * 0.55, y, 0.06), (0.28, 0.3, 0.1), m["dark"])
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
    _phase_e_detail(m, "quayDetail", side * 0.55)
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
    _phase_e_detail(m, "qmDetail")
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
    _phase_e_detail(m, "brDetail")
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
    _phase_e_detail(m, "pDetail")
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
    _phase_e_detail(m, "piDetail")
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
    _phase_e_detail(m, "shDetail")
    render("shutter", 140, 2, anchors={"hit": [0.5, 0.5]}, extra={"role": "bg", "module": "shutter"}, tile=True)


