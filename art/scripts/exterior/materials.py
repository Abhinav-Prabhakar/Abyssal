"""PBR materials for the RV Erebus exterior.

Exactly the nine material names the runtime table expects.  Values are simple
Principled BSDF scalars so the glTF exporter carries them without any
procedural node graph.  Surface wear (anechoic tiles, rust, biofouling) is
added by the runtime triplanar shader.
"""
from __future__ import annotations

import bpy

# sRGB hex -> linear for Principled base colour
_HEX = {
    "hull_anechoic": "#171C21",
    "hull_paint": "#6B7278",
    "safety_yellow": "#C79A2E",
    "black_rubber": "#0D0F11",
    "bronze": "#6E5A3E",
    "stainless": "#B8BDC2",
    "glass": "#0E1A17",
    "emissive_white": "#FFFFFF",
    "red_oxide": "#7A3920",
}


def _srgb_to_linear(c: float) -> float:
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def hex_to_linear(h: str) -> tuple[float, float, float]:
    h = h.lstrip("#")
    return tuple(_srgb_to_linear(int(h[i:i + 2], 16) / 255.0) for i in (0, 2, 4))


def _make(name, base, metallic, roughness, emission=None, emission_strength=0.0,
          ior=1.45, runtime="hull"):
    mat = bpy.data.materials.get(name)
    if mat is not None:
        return mat
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    r, g, b = hex_to_linear(base)
    bsdf.inputs["Base Color"].default_value = (r, g, b, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["IOR"].default_value = ior
    if emission is not None:
        er, eg, eb = hex_to_linear(emission)
        bsdf.inputs["Emission Color"].default_value = (er, eg, eb, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    mat.diffuse_color = (r, g, b, 1.0)
    mat.roughness = roughness
    mat.metallic = metallic
    mat["runtime"] = runtime
    return mat


def build_materials() -> dict[str, bpy.types.Material]:
    mats = {}
    mats["hull_anechoic"] = _make(
        "hull_anechoic", _HEX["hull_anechoic"], 0.0, 0.78,
        runtime="hull")
    mats["hull_paint"] = _make(
        "hull_paint", _HEX["hull_paint"], 0.05, 0.56,
        runtime="hull")
    mats["safety_yellow"] = _make(
        "safety_yellow", _HEX["safety_yellow"], 0.0, 0.48,
        runtime="paint")
    mats["black_rubber"] = _make(
        "black_rubber", _HEX["black_rubber"], 0.0, 0.9,
        runtime="rubber")
    mats["bronze"] = _make(
        "bronze", _HEX["bronze"], 1.0, 0.38, runtime="metal")
    mats["stainless"] = _make(
        "stainless", _HEX["stainless"], 1.0, 0.3, runtime="metal")
    mats["glass"] = _make(
        "glass", _HEX["glass"], 0.0, 0.05, ior=1.52, runtime="glass")
    mats["emissive_white"] = _make(
        "emissive_white", _HEX["emissive_white"], 0.0, 0.35,
        emission="#FFFFFF", emission_strength=3.0, runtime="emissive")
    mats["red_oxide"] = _make(
        "red_oxide", _HEX["red_oxide"], 0.05, 0.82, runtime="primer")
    return mats


MATERIAL_ORDER = [
    "hull_anechoic", "hull_paint", "safety_yellow", "black_rubber",
    "bronze", "stainless", "glass", "emissive_white", "red_oxide",
]
