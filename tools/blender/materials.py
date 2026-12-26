"""Procedural PBR material factory (no texture files). Wraps core.mat."""
from core import mat, IVORY, RUST, RUST_DARK, QUAY, QUAY_DARK, SEA, DARK, YELLOW, GUNMETAL, AMBER

def armor(name, color=IVORY, rough=0.42):
    return mat(name, color, rough=rough, metallic=0.05)

def steel(name, color=GUNMETAL, rough=0.32):
    return mat(name, color, rough=rough, metallic=0.85)

def rust(name, color=RUST, rough=0.55):
    return mat(name, color, rough=rough, metallic=0.15)

def rust_dark(name, color=RUST_DARK, rough=0.62):
    return mat(name, color, rough=rough, metallic=0.1)

def concrete(name, color=QUAY, rough=0.72):
    return mat(name, color, rough=rough, metallic=0.0)

def concrete_dark(name, color=QUAY_DARK, rough=0.78):
    return mat(name, color, rough=rough, metallic=0.0)

def wet_steel(name, color=QUAY_DARK, rough=0.18):
    return mat(name, color, rough=rough, metallic=0.7)

def glass(name, color="#0F222D", rough=0.08):
    return mat(name, color, rough=rough, metallic=0.2)

def dark(name, color=DARK, rough=0.4):
    return mat(name, color, rough=rough, metallic=0.3)

def marking(name, color=YELLOW, rough=0.45):
    return mat(name, color, rough=rough, metallic=0.05)

def emissive_small(name, color=AMBER, strength=1.2):
    """Tiny functional emissive only (nozzle/muzzle/core)."""
    return mat(name, color, rough=0.3, metallic=0.0, emissive=color, e_strength=strength)
