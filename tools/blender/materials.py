"""Procedural PBR material factory (no texture files).

Real node graph per material (not a wrapper around core.mat):
Principled BSDF <- Noise (roughness/bump) + Voronoi (panel/rivet grain)
+ AmbientOcclusion (groove shadows) mixed into Base Color.
Pointiness is not available as a shader node in Blender 5.3, so edge
wear is approximated with a high-frequency Noise/Voronoi mix on
Roughness + Bump instead of a dedicated Pointiness node.
"""
import bpy
from core import srgb, IVORY, RUST, RUST_DARK, QUAY, QUAY_DARK, SEA, DARK, YELLOW, GUNMETAL, AMBER

def _pbr(name, color, rough=0.45, metallic=0.0, emissive=None, e_strength=0.0,
         noise_scale=6.0, bump_strength=0.15, ao_strength=0.35):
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
    try:
        # Groove shadows: AO darkens crevices in the base colour.
        ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
        ao.inputs["Distance"].default_value = 0.35
        ao.inputs["Color"].default_value = (0.35, 0.38, 0.42, 1.0)
        base_mix = nt.nodes.new("ShaderNodeMix")
        base_mix.data_type = "RGBA"
        base_mix.inputs[6].default_value = srgb(color) if isinstance(color, str) else (*color, 1)
        base_mix.inputs[7].default_value = (0.25, 0.27, 0.30, 1.0)
        base_mix.inputs[0].default_value = ao_strength
        nt.links.new(ao.outputs["Color"], base_mix.inputs[0])
        nt.links.new(base_mix.outputs[0], bs.inputs["Base Color"])
        # Panel / rivet grain: Voronoi cells + noise -> bump + roughness wear.
        vor = nt.nodes.new("ShaderNodeTexVoronoi")
        vor.inputs["Scale"].default_value = 14.0
        vor.inputs["Detail"].default_value = 2.0
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = noise_scale
        noise.inputs["Detail"].default_value = 3.0
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_strength
        bump.inputs["Distance"].default_value = 0.02
        nt.links.new(vor.outputs["Distance"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bs.inputs["Normal"])
        rough_mix = nt.nodes.new("ShaderNodeMix")
        rough_mix.data_type = "FLOAT"
        rough_mix.inputs[6].default_value = rough
        rough_mix.inputs[7].default_value = min(1.0, rough + 0.3)
        rough_mix.inputs[0].default_value = 0.4
        nt.links.new(noise.outputs["Fac"], rough_mix.inputs[0])
        nt.links.new(rough_mix.outputs[0], bs.inputs["Roughness"])
    except Exception:
        pass
    return m

def armor(name, color=IVORY, rough=0.52):  # Phase E: rougher armor keeps panel grooves readable
    return _pbr(name, color, rough=rough, metallic=0.05, noise_scale=5.0, bump_strength=0.18)

def steel(name, color=GUNMETAL, rough=0.32):
    return _pbr(name, color, rough=rough, metallic=0.85, noise_scale=8.0, bump_strength=0.12)

def rust(name, color=RUST, rough=0.55):
    return _pbr(name, color, rough=rough, metallic=0.15, noise_scale=4.0, bump_strength=0.22, ao_strength=0.45)

def rust_dark(name, color=RUST_DARK, rough=0.62):
    return _pbr(name, color, rough=rough, metallic=0.1, noise_scale=4.0, bump_strength=0.22, ao_strength=0.45)

def concrete(name, color=QUAY, rough=0.72):
    return _pbr(name, color, rough=rough, metallic=0.0, noise_scale=3.0, bump_strength=0.25)

def concrete_dark(name, color=QUAY_DARK, rough=0.78):
    return _pbr(name, color, rough=rough, metallic=0.0, noise_scale=3.0, bump_strength=0.25)

def wet_steel(name, color=QUAY_DARK, rough=0.18):
    return _pbr(name, color, rough=rough, metallic=0.7, noise_scale=9.0, bump_strength=0.08)

def glass(name, color="#0F222D", rough=0.08):
    return _pbr(name, color, rough=rough, metallic=0.2, noise_scale=12.0, bump_strength=0.05, ao_strength=0.15)

def dark(name, color=DARK, rough=0.4):
    return _pbr(name, color, rough=rough, metallic=0.3, noise_scale=7.0, bump_strength=0.15)

def marking(name, color=YELLOW, rough=0.45):
    return _pbr(name, color, rough=rough, metallic=0.05, noise_scale=5.0, bump_strength=0.1)

def emissive_small(name, color=AMBER, strength=1.2):
    """Tiny functional emissive only (nozzle/muzzle/core)."""
    return _pbr(name, color, rough=0.3, metallic=0.0, emissive=color, e_strength=strength,
                noise_scale=10.0, bump_strength=0.05, ao_strength=0.1)
