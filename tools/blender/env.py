import bpy, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import core
from core import *
from core import manifest
import materials

def _sea_material():
    m = bpy.data.materials.new("sea_shader")
    m.use_nodes = True
    nt = m.node_tree
    bs = nt.nodes["Principled BSDF"]
    bs.inputs["Base Color"].default_value = srgb(SEA)
    bs.inputs["Roughness"].default_value = 0.55
    bs.inputs["Metallic"].default_value = 0.25
    tc = nt.nodes.new("ShaderNodeTexCoord")
    # Periodic wave textures (integer scales) -> seamless tiling in x and y.
    def wave(name, scale, bands, detail=0.0):
        w = nt.nodes.new("ShaderNodeTexWave"); w.name = name
        w.inputs["Scale"].default_value = scale
        w.inputs["Detail"].default_value = detail
        w.inputs["Distortion"].default_value = 0.0
        w.wave_type = 'BANDS'; w.bands_direction = 'X'; w.wave_profile = 'SIN'
        nt.links.new(tc.outputs["UV"], w.inputs["Vector"])
        return w
    w1 = wave("wave_a", 3.0, 3.0)
    w2 = wave("wave_b", 5.0, 4.0)
    w3 = wave("wave_c", 8.0, 6.0)
    # Mix dark navy -> lighter navy by combined waves
    mix1 = nt.nodes.new("ShaderNodeMix"); mix1.data_type = 'RGBA'
    mix1.inputs[6].default_value = srgb(SEA); mix1.inputs[7].default_value = srgb(SEA_LIGHT)
    nt.links.new(w1.outputs["Color"], mix1.inputs[0])
    nt.links.new(mix1.outputs[2], bs.inputs["Base Color"])
    # Subtle white foam streaks: threshold of high-frequency wave
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.72; ramp.color_ramp.elements[0].color = (0, 0, 0, 1)
    ramp.color_ramp.elements[1].position = 0.92; ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
    nt.links.new(w3.outputs["Color"], ramp.inputs["Fac"])
    foam_mix = nt.nodes.new("ShaderNodeMix"); foam_mix.data_type = 'RGBA'
    foam_mix.inputs[6].default_value = (0, 0, 0, 1); foam_mix.inputs[7].default_value = srgb("#C8D6DC")
    nt.links.new(ramp.outputs["Color"], foam_mix.inputs[0])
    # Blend foam over base via second mix using ramp as factor
    final = nt.nodes.new("ShaderNodeMix"); final.data_type = 'RGBA'
    nt.links.new(ramp.outputs["Color"], final.inputs[0])
    nt.links.new(mix1.outputs[2], final.inputs[6])
    nt.links.new(foam_mix.outputs[2], final.inputs[7])
    nt.links.new(final.outputs[2], bs.inputs["Base Color"])
    # Roughness variation from wave_b
    nt.links.new(w2.outputs["Color"], bs.inputs["Roughness"])
    # Unlit emission: point-light falloff would break tile seam (edge luminance diff).
    em = nt.nodes.new("ShaderNodeEmission"); em.inputs[1].default_value = 1.0
    nt.links.new(final.outputs[2], em.inputs[0])
    nt.links.new(em.outputs[0], nt.nodes["Material Output"].inputs[0])
    return m

def build_sea():
    setup_scene(ortho=5.0, ambient=0.45, light_scale=0.8)
    # Periodic displacement: integer cycles per tile (2.4 x 3.2) -> seamless.
    W, H, NX, NY = 5.0, 5.0 * 640 / 480, 48, 64
    verts = []
    for j in range(NY + 1):
        y = -H / 2 + H * j / NY
        for i in range(NX + 1):
            x = -W / 2 + W * i / NX
            z = (0.012 * math.sin(2 * math.pi * (2 * x / W + 3 * y / H))
                 + 0.008 * math.sin(2 * math.pi * (5 * x / W - 2 * y / H) + 1.3)
                 + 0.005 * math.sin(2 * math.pi * (8 * x / W + 7 * y / H) + 2.1))
            verts.append((x, y, z))
    faces = []
    for j in range(NY):
        for i in range(NX):
            a = j * (NX + 1) + i; b = a + 1; c = a + NX + 1; d = c + 1
            faces.append((a, b, d, c))
    me = bpy.data.meshes.new("sea"); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new("sea", me); bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(_sea_material())
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.shade_smooth()
    pass  # foam: displacement shading only; no straight-line geometry
    render("sea", 480, 1, anchors={"hit": [0.5, 0.5]}, extra={"role": "bg", "module": "sea"}, check_margin=False, tile=True, display_h=640)
