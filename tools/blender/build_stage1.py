import bpy, math, os, json, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import core
from core import *
from core import manifest  # shared dict object
import materials
import ships
import structures
import env

# TIDEBREAK Stage1 sprites - entry point. Builders live in ships.py (player/small/supply/debris/turret/interceptor/midboss/boss),
# structures.py (quay/bridge/pipe/pier/shutter), env.py (sea). core/materials hold palette, PBR, lighting, render.
# +Z camera, player nose +Y, enemies nose -Y. Every non-tile sprite keeps >=8% transparent margin via core._fit_to_frame().
# Anchors are normalised with TOP-LEFT origin, matching the game's layout.

FUNCS = {
    "player": ships.build_player,
    "small": ships.build_small,
    "supply": ships.build_supply,
    "debris": ships.build_debris,
    "turret": ships.build_turret,
    "interceptor": ships.build_interceptor,
    "midboss": ships.build_midboss,
    "boss": ships.build_boss,
    "sea": env.build_sea,
    "quayL": lambda: structures.build_quay(-1),
    "quayR": lambda: structures.build_quay(1),
    "quayMid": structures.build_quay_mid,
    "bridge": structures.build_bridge,
    "pipe": structures.build_pipe,
    "pier": structures.build_pier,
    "shutter": structures.build_shutter,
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
        core.manifest.clear(); core.manifest.update(load_manifest())  # partial rebuild
    else:
        core.manifest.clear()  # full rebuild: regenerate everything
    unknown = [t for t in targets if t not in FUNCS]
    if unknown:
        print("UNKNOWN_TARGETS", unknown)
        sys.exit(1)
    for k, f in FUNCS.items():
        if not targets or k in targets:
            print("BUILD", k)
            f()
    manifest = dict(sorted(core.manifest.items()))
    with open(MANIFEST_PATH, "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, indent=2)
    print("DONE", OUT, "entries", len(manifest))
