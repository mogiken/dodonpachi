import bpy, math, os, json
from mathutils import Matrix, Vector

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "assets", "stage1")
os.makedirs(OUT, exist_ok=True)
MANIFEST_PATH = os.path.join(OUT, "manifest.json")

# Spec palette (STAGE1_PLAN.md sec.7) - no neon, no pure white blowout
IVORY = "#A9BDB4"  # Phase E: darkened from #E7F0ED to prevent white blowout
RUST = "#A34E35"
RUST_DARK = "#6E3323"
QUAY = "#384956"
QUAY_DARK = "#2A3742"
SEA = "#102532"
SEA_LIGHT = "#1D3B4C"
DARK = "#141D24"
YELLOW = "#C99A2E"
GUNMETAL = "#455059"
AMBER = "#FFB84D"   # tiny functional emissive only
GLOW = AMBER  # legacy alias
COOL = "#8CC4E8"    # rim light only

def _lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def srgb(hexstr, a=1.0):
    h = hexstr.lstrip("#")
    r, g, b = (int(h[i:i+2], 16) / 255.0 for i in (0, 2, 4))
    return (_lin(r), _lin(g), _lin(b), a)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, color, rough=0.45, metallic=0.0, emissive=None, e_strength=0.0):
    """Principled BSDF with procedural PBR variation: noise-driven roughness + bump."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bs = nt.nodes["Principled BSDF"]
    bs.inputs["Base Color"].default_value = srgb(color) if isinstance(color, str) else (*color, 1)
    bs.inputs["Roughness"].default_value = rough
    bs.inputs["Metallic"].default_value = metallic
    if emissive is not None:
        bs.inputs["Emission Color"].default_value = srgb(emissive) if isinstance(emissive, str) else (*emissive, 1)
        bs.inputs["Emission Strength"].default_value = e_strength
    # Procedural wear: noise modulates roughness and adds micro bump (no texture files needed)
    try:
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 6.0
        noise.inputs["Detail"].default_value = 3.0
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.12
        bump.inputs["Distance"].default_value = 0.02
        nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bs.inputs["Normal"])
        # roughness variation via mix of base and noise
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "FLOAT"
        mix.inputs[6].default_value = rough  # A
        mix.inputs[7].default_value = min(1.0, rough + 0.25)  # B
        mix.inputs[0].default_value = 0.35
        nt.links.new(noise.outputs["Fac"], mix.inputs[0])
        nt.links.new(mix.outputs[0], bs.inputs["Roughness"])
    except Exception:
        pass
    return m

def _finish(o, material, bevel=0.02):
    if material:
        o.data.materials.append(material)
    if bevel > 0:
        try:
            mod = o.modifiers.new("bev", "BEVEL"); mod.width = bevel; mod.segments = 3
            bpy.context.view_layer.update(); bpy.context.view_layer.objects.active = o
            bpy.ops.object.modifier_apply(modifier=mod.name)
        except Exception:
            pass
    # Smooth shading + WeightedNormal for sharp edges (kills low-poly faceting)
    try:
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.shade_smooth()
        wn = o.modifiers.new("wn", "WEIGHTED_NORMAL")
        wn.keep_sharp = True
        bpy.context.view_layer.update()
        bpy.ops.object.modifier_apply(modifier=wn.name)
    except Exception:
        pass
    return o

def box(name, loc, scale, material, rot=(0, 0, 0), bevel=0.02):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o = bpy.context.active_object; o.name = name; o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return _finish(o, material, bevel)

def cone(name, loc, radius, depth, material, rot=(0, 0, 0), radius2=0.0, verts=24):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=radius, radius2=radius2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object; o.name = name
    return _finish(o, material, 0.015)

def prism(name, loc, root_chord, tip_chord, span, thick, material, side=1, sweep=0.0):
    hx = span / 2; y0 = root_chord / 2; y1 = tip_chord / 2; z = thick / 2
    verts = [(-hx, -y0, -z), (-hx, y0, -z), (hx - sweep, -y1, -z), (hx - sweep, y1, -z),
             (-hx, -y0, z), (-hx, y0, z), (hx - sweep, -y1, z), (hx - sweep, y1, z)]
    faces = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (2, 6, 7, 3), (0, 2, 6, 4), (1, 5, 7, 3)]
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    o.location = loc
    if side < 0: o.scale.x = -1
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bpy.ops.object.editmode_toggle()
    try: bpy.ops.mesh.normals_make_consistent(inside=False)
    except Exception: pass
    bpy.ops.object.editmode_toggle()
    return _finish(o, material, 0.015)

def hull(name, loc, rx, ry, rz, material):
    bpy.ops.mesh.primitive_uv_sphere_add(location=loc, segments=32, ring_count=16)
    o = bpy.context.active_object; o.name = name; o.scale = (rx, ry, rz)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return _finish(o, material, 0.02)

def cyl(name, loc, radius, depth, material, rot=(0, 0, 0), verts=32):
    bpy.ops.mesh.primitive_cylinder_add(location=loc, radius=radius, depth=depth, rotation=rot, vertices=verts)
    o = bpy.context.active_object; o.name = name
    return _finish(o, material, 0.015)

def setup_scene(ortho=2.4, ambient=0.11, light_scale=1.0):
    reset()
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.image_settings.color_depth = "8"
    try:
        sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
        sc.view_settings.exposure = 0.0; sc.view_settings.gamma = 1.0
    except Exception: pass
    try: sc.eevee.taa_render_samples = 64
    except Exception: pass
    try: sc.eevee.use_soft_shadows = True
    except Exception: pass
    w = bpy.data.worlds.new("tb_world"); w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = srgb(SEA); bg.inputs[1].default_value = ambient
    sc.world = w
    bpy.ops.object.camera_add(location=(0, 0, 10))
    cam = bpy.context.active_object; cam.data.type = "ORTHO"; cam.data.ortho_scale = ortho; sc.camera = cam
    def light(name, loc, energy, color, size, type="AREA"):
        bpy.ops.object.light_add(type=type, location=loc)
        l = bpy.context.active_object; l.name = name; l.data.energy = energy; l.data.color = color
        if type == "AREA":
            l.data.size = size
            d = Vector((0, 0, 0)) - Vector(loc)
            l.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        return l
    # Morning 3-point: warm key upper-left 35-45deg, cool rim lower-right, weak fill
    light("key", (-3, 3, 6), 620 * light_scale, (1.0, 0.89, 0.73), 5.0)  # Phase E: 40deg hard key, reduced to avoid blowout
    light("rim", (3, -3, 5), 300 * light_scale, (0.55, 0.77, 0.91), 4.0)
    light("fill", (0, 0, 8), 80 * light_scale, (1, 1, 1), 7.0)
    return sc

def anchor(wx, wy, ortho=None):
    if ortho is None: ortho = bpy.context.scene.camera.data.ortho_scale
    return [round(0.5 + wx / ortho, 4), round(0.5 - wy / ortho, 4)]

def rot2(x, y, deg):
    r = math.radians(deg); return (x * math.cos(r) - y * math.sin(r), x * math.sin(r) + y * math.cos(r))

def _measure(path):
    import numpy as np
    img = bpy.data.images.load(path, check_existing=False)
    try:
        w, h = img.size; buf = np.empty(w * h * 4, dtype=np.float32); img.pixels.foreach_get(buf)
    finally: bpy.data.images.remove(img)
    a = buf.reshape(h, w, 4)[:, :, 3]; mask = a > 0.03
    if not mask.any(): return None
    rows = np.where(mask.any(axis=1))[0]; cols = np.where(mask.any(axis=0))[0]
    return {"x0": cols.min() / w, "y0": 1 - (rows.max() + 1) / h, "x1": (cols.max() + 1) / w,
            "y1": 1 - rows.min() / h, "opaque_w": (cols.max() - cols.min() + 1) / w,
            "opaque_h": (rows.max() - rows.min() + 1) / h}

manifest = {}

def _fit_to_frame():
    """Scale all meshes so XY bbox fits within 84% of ortho (guarantees >=8% margin)."""
    try:
        ortho = bpy.context.scene.camera.data.ortho_scale
        xs, ys = [], []
        for o in bpy.context.scene.objects:
            if o.type != "MESH": continue
            for c in o.bound_box:
                w = o.matrix_world @ Vector(c); xs.append(w.x); ys.append(w.y)
        if not xs: return
        w = max(xs) - min(xs); h = max(ys) - min(ys)
        if w <= 0 or h <= 0: return
        s = min(1.0, 0.74 * ortho / w, 0.74 * ortho / h)
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        # centre bbox on origin first, then scale: guarantees >=10% margin on all sides
        m = Matrix.Scale(s, 4) @ Matrix.Translation((-cx, -cy, 0))
        for o in bpy.context.scene.objects:
            if o.type == "MESH": o.matrix_world = m @ o.matrix_world
    except Exception:
        pass

def render(name, display, scale=4, anchors=None, extra=None, check_margin=True, tile=False, display_h=None):
    if not tile: _fit_to_frame()
    sc = bpy.context.scene
    sc.render.resolution_x = int(display * scale); sc.render.resolution_y = int((display_h or display) * scale)
    path = os.path.join(OUT, name + ".png"); sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    entry = {"file": name + ".png", "display_w": display, "display_h": display_h or display, "render_scale": scale}
    if tile: entry["tile"] = True
    b = _measure(path)
    if b:
        entry["bounds"] = {k: round(b[k], 4) for k in ("x0", "y0", "x1", "y1")}
        entry["opaque_w"] = round(b["opaque_w"] * display, 1); entry["opaque_h"] = round(b["opaque_h"] * (display_h or display), 1)
        margins = {"left": round(b["x0"], 4), "right": round(1 - b["x1"], 4), "top": round(b["y0"], 4), "bottom": round(1 - b["y1"], 4)}
        entry["margin"] = margins
        if check_margin and not tile and min(margins.values()) < 0.08:
            print(f"MARGIN_WARN {name} min={min(margins.values()):.3f} {margins}")
    if anchors:
        entry["anchors"] = {k: [round(v[0], 4), round(v[1], 4)] for k, v in anchors.items()}
        for k, v in entry["anchors"].items(): entry[k] = v
    if extra: entry.update(extra)
    manifest[name] = entry
    return entry

def rotate_all(deg, around=(0.0, 0.0)):
    m = Matrix.Translation((around[0], around[1], 0)) @ Matrix.Rotation(math.radians(deg), 4, "Z") @ Matrix.Translation((-around[0], -around[1], 0))
    for o in bpy.context.scene.objects:
        if o.type == "MESH": o.matrix_world = m @ o.matrix_world

def render_variant(name, display, deg, scale=4, anchors=None, extra=None, tile=False):
    rotate_all(deg); r = render(name, display, scale, anchors=anchors, extra=extra, tile=tile); rotate_all(-deg); return r
