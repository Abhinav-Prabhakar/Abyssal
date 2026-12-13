"""Optional Cycles QA stills of the interior.

Five 900x600, 32-sample inspection renders.  This is a QA aid only; no render
output is packed into the GLBs or claimed as baked lighting.
"""
from __future__ import annotations

from pathlib import Path

import bpy
from mathutils import Vector


def _look_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


# The interior is small and the materials are dark; full-power area lights
# blow the deckhead and paint to white. 55% keeps the palette readable.
_LIGHT_SCALE = 0.55


def _area(scene, name, loc, energy, size, color=(1.0, 0.88, 0.72)):
    light = bpy.data.lights.new(name, "AREA")
    light.energy = energy * _LIGHT_SCALE
    light.shape = "RECTANGLE"
    light.size = size
    light.size_y = size * 0.55
    light.color = color
    ob = bpy.data.objects.new(name, light)
    ob.location = Vector(loc)
    # default area-light emission direction is local -Z (downward)
    scene.collection.objects.link(ob)
    return ob


def _setup(scene):
    world = bpy.data.worlds.new("INT_QA_World")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.012, 0.016, 0.020, 1.0)
    bg.inputs["Strength"].default_value = 0.35
    scene.world = world

    # Warm practicals at deckhead height in each compartment plus cool fills.
    _area(scene, "QA_torp", (0.0, -24.6, 1.45), 420, 3.6)
    _area(scene, "QA_torp_aft", (0.0, -20.9, 1.40), 260, 2.6)
    _area(scene, "QA_ctl_fwd", (0.0, -15.3, 1.38), 520, 3.8)
    _area(scene, "QA_ctl_aft", (0.0, -9.4, 1.38), 380, 3.2)
    _area(scene, "QA_liv_fwd", (-0.2, -4.3, 1.38), 460, 3.8)
    _area(scene, "QA_liv_aft", (0.4, 1.1, 1.38), 360, 3.4)
    _area(scene, "QA_mach_fwd", (0.6, 12.0, 1.38), 560, 4.0)
    _area(scene, "QA_mach_aft", (1.2, 17.2, 1.38), 520, 3.6)
    _area(scene, "QA_mach_lo", (-0.5, 9.8, -1.30), 300, 3.0,
          color=(0.72, 0.84, 1.0))
    _area(scene, "QA_aft", (0.0, 24.2, 0.95), 260, 2.4)
    _area(scene, "QA_ctl_lo", (0.0, -13.0, -1.30), 300, 3.0,
          color=(0.72, 0.84, 1.0))
    _area(scene, "QA_liv_lo", (0.0, 1.0, -1.30), 300, 3.0,
          color=(0.72, 0.84, 1.0))

    cam_data = bpy.data.cameras.new("QA_InteriorCamera")
    cam_data.lens = 18.0
    cam_data.clip_start = 0.04
    cam_data.clip_end = 80.0
    cam = bpy.data.objects.new("QA_InteriorCamera", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam

    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 5
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 3
    scene.cycles.transmission_bounces = 4
    scene.render.resolution_x = 900
    scene.render.resolution_y = 600
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = False
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = 0.0
    return cam


def render_qa(out_dir):
    scene = bpy.context.scene
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    cam = _setup(scene)

    views = {
        "control": ((0.90, -8.95, 0.62), (-1.80, -18.30, 0.18), 18.0),
        "living_wardroom": ((1.40, 1.15, 0.60), (-2.50, -4.80, 0.00), 18.0),
        "living_galley": ((-0.70, 1.35, 0.58), (3.10, -0.90, 0.22), 18.0),
        "machinery": ((-0.10, 9.45, 0.58), (2.75, 14.20, 0.18), 18.0),
        "torpedo": ((0.30, -20.10, 0.55), (-0.10, -26.10, 0.30), 17.0),
    }
    outputs = []
    for name, (loc, target, lens) in views.items():
        cam.location = Vector(loc)
        _look_at(cam, target)
        cam.data.lens = lens
        scene.render.filepath = str(out_dir / f"interior_{name}.png")
        bpy.ops.render.render(write_still=True)
        outputs.append(str(out_dir / f"interior_{name}.png"))
    return outputs
