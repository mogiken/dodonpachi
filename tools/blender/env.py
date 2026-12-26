import bpy, math, os, json, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import core
from core import *
from core import manifest
import materials

def build_sea():
    setup_scene(ortho=5.0, ambient=0.45, light_scale=0.8)
    # Non-emissive deep-navy PBR sea: subtle horizontal swell lines only.
    # Period 1.6 in y (rows at -2.4,-0.8,0.8,2.4) tiles seamlessly vertically;
    # full-width lines tile seamlessly horizontally. No diagonals, circles, neon.
    sea = mat("sea", SEA, 0.55, 0.25)
    wave = mat("wave", "#2E5A72", 0.5, 0.3)
    waveLt = mat("waveLt", "#3A6E88", 0.45, 0.3)
    box("sea", (0, 0, 0), (2.4, 3.2, 0.05), sea)
    for i, y in enumerate((-2.4, -0.8, 0.8, 2.4)):
        box(f"wave{i}", (0.0, y, 0.07), (2.4, 0.035, 0.015), waveLt if i % 2 else wave)
        box(f"waveB{i}", (0.0, y + 0.55, 0.07), (2.4, 0.02, 0.012), wave)
    render("sea", 480, 1, anchors={"hit": [0.5, 0.5]}, extra={"role": "bg", "module": "sea"}, check_margin=False,
           tile=True)

