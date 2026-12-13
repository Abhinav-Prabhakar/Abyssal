"""Optional QA stills of the LOD0 exterior.

Three neutral product shots (bow 3/4, stern 3/4, starboard side) rendered with
Cycles at 32 samples and 900x600.  These are inspection renders, not part of
the exported GLB.
"""
from __future__ import annotations

import math
from pathlib import Path

import bpy
from mathutils import Vector


def _look_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def _add_sun(scene, name, direction, energy, angle=0.06,
             color=(1.0, 0.96, 0.9)):
    light = bpy.data.lights.new(name, "SUN")
    light.energy = energy
    light.angle = angle
    light.color = color
    ob = bpy.data.objects.new(name, light)
    ob.rotation_euler = Vector(direction).to_track_quat("Z", "Y").to_euler()
    scene.collection.objects.link(ob)
    return ob


def _floor_material():
    mat = bpy.data.materials.get("QA_Floor")
    if mat is not None:
        return mat
    mat = bpy.data.materials.new("QA_Floor")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.035, 0.045, 0.055, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.05
    bsdf.inputs["Roughness"].default_value = 0.62
    return mat


def _setup_world(scene):
    world = bpy.data.worlds.new("QA_World")
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.018, 0.028, 0.042, 1.0)
    bg.inputs["Strength"].default_value = 0.85
    scene.world = world


def render_qa(lod0, out_dir):
    scene = bpy.context.scene
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    # only the LOD0 collection may render
    lod_col = lod0["collection"]
    for col in bpy.data.collections:
        col.hide_render = col != lod_col
    for ob in lod_col.objects:
        ob.hide_render = False

    _setup_world(scene)

    # dry-dock floor slab
    bpy.ops.mesh.primitive_plane_add(size=240.0, location=(0, 0, -4.28))
    floor = bpy.context.active_object
    floor.name = "QA_Floor"
    floor.data.materials.append(_floor_material())

    # lighting: cool key, warm rim, soft fill
    _add_sun(scene, "QA_Key", (-0.45, -0.62, 0.64), 4.0, angle=0.09,
             color=(1.0, 0.965, 0.91))
    _add_sun(scene, "QA_Rim", (0.1, 0.92, 0.38), 3.2, angle=0.12,
             color=(1.0, 0.88, 0.74))
    _add_sun(scene, "QA_Fill", (0.75, -0.15, 0.32), 1.3, angle=0.2,
             color=(0.72, 0.83, 1.0))

    cam_data = bpy.data.cameras.new("QA_Camera")
    cam_data.lens = 42.0
    cam_data.clip_start = 0.5
    cam_data.clip_end = 600.0
    cam = bpy.data.objects.new("QA_Camera", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam

    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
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

    views = {
        "bow": ((-50.0, -60.0, 20.0), (0.0, -6.0, 1.6)),
        "stern": ((44.0, 64.0, 19.0), (0.0, 5.0, 1.2)),
        "side": ((96.0, 0.0, 7.0), (0.0, 0.0, 1.2)),
    }
    for name, (loc, target) in views.items():
        cam.location = Vector(loc)
        _look_at(cam, target)
        scene.render.filepath = str(out_dir / f"qa_{name}.png")
        bpy.ops.render.render(write_still=True)
    return [str(out_dir / f"qa_{name}.png") for name in views]
