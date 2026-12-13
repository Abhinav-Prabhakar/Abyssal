"""Walkability, headroom and enclosure checks for the interior build.

The checks run against the finalised source meshes (before export) so they can
use both the authored collider list and real geometry raycasts.  Results are
written into ``manifest_interior.json`` and printed by the build script.
"""
from __future__ import annotations

import math

from mathutils import Vector
from mathutils.bvhtree import BVHTree

from . import config, util

DECK_Z = {"upper": config.UPPER_Z, "lower": config.LOWER_Z}
CEIL_Z = {"upper": config.CEIL_UPPER, "lower": config.CEIL_LOWER}
BULK_Y = [b["y"] for b in config.BULKHEADS]


def comp_at_y(y):
    for comp, spec in config.COMPARTMENTS.items():
        a, b = spec["range"]
        if a - 0.001 <= y <= b + 0.001:
            return comp
    return None


def ceiling_for(comp, deck):
    if comp == "aft":
        return 1.15
    return CEIL_Z[deck]


def _collider_hits(comp, x, y, zlo, zhi, radius=None):
    radius = config.WALK_RADIUS if radius is None else radius
    hits = []
    for c in util.COLLIDERS:
        if c["comp"] != comp or not c["walk_block"]:
            continue
        name = c["name"]
        if name.startswith("bulk_lintel_") or name.startswith("bulk_sill_"):
            continue
        cx, cy, cz = c["center"]
        sx, sy, sz = c["size"]
        if zlo > cz + sz * 0.5 or zhi < cz - sz * 0.5:
            continue
        if abs(x - cx) < sx * 0.5 + radius and abs(y - cy) < sy * 0.5 + radius:
            hits.append(name)
    return hits


def _samples(points, step=0.10):
    for i in range(len(points) - 1):
        x0, y0 = points[i]
        x1, y1 = points[i + 1]
        distance = math.hypot(x1 - x0, y1 - y0)
        n = max(1, int(distance / step))
        for k in range(n + 1):
            yield (x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n)


def _near_bulkhead(y, margin=0.50):
    return any(abs(y - by) < margin for by in BULK_Y)


# ---------------------------------------------------------------------------
# Collider-based checks
# ---------------------------------------------------------------------------
def walk_path_checks():
    results = []
    for path in config.WALK_PATHS:
        deck = path["deck"]
        z = DECK_Z[deck]
        blocked = []
        checked = 0
        min_headroom = 99.0
        for x, y in _samples(path["points"]):
            comp = comp_at_y(y)
            if comp is None or deck not in config.COMPARTMENTS[comp]["decks"]:
                continue
            checked += 1
            ceil = ceiling_for(comp, deck)
            min_headroom = min(min_headroom, ceil - z)
            for name in _collider_hits(comp, x, y, z + 0.10,
                                       min(z + 1.80, ceil - 0.04)):
                blocked.append({"x": round(x, 2), "y": round(y, 2),
                                "comp": comp, "collider": name})
        # compress repeated samples against the same collider
        unique = []
        for hit in blocked:
            if (not unique or unique[-1]["collider"] != hit["collider"]
                    or abs(unique[-1]["x"] - hit["x"]) > 0.30):
                unique.append(hit)
        results.append({
            "name": path["name"],
            "deck": deck,
            "samples": checked,
            "blocked_samples": len(blocked),
            "blocked": unique[:24],
            "authored_min_headroom_m": round(min_headroom, 3),
        })
    return results


def station_checks():
    results = []
    for name, comp, pos, look in config.STATIONS:
        x, y, z = pos
        deck = "lower" if z < -1.2 else "upper"
        z0 = DECK_Z[deck]
        ceil = ceiling_for(comp, deck)
        blocked = _collider_hits(comp, x, y, z0 + 0.10,
                                 min(z0 + 1.80, ceil - 0.04))
        results.append({
            "name": name,
            "comp": comp,
            "deck": deck,
            "position_blender": [round(v, 4) for v in pos],
            "look_blender": [round(v, 4) for v in look],
            "blocked_by": blocked,
            "clear": not blocked,
        })
    return results


def ladder_checks():
    results = []
    for ladder in config.LADDERS:
        comp = ladder["comp"]
        row = {
            "id": ladder["id"],
            "comp": comp,
            "x": ladder["x"],
            "width_m": ladder["width"],
            "rungs": ladder["rungs"],
            "top": {
                "y": ladder["y_top"], "z": ladder["z_top"],
                "deck": "upper",
            },
            "bottom": {
                "y": ladder["y_bottom"], "z": ladder["z_bottom"],
                "deck": "lower",
            },
        }
        for end, yy, deck in (("top", ladder["y_top"], "upper"),
                              ("bottom", ladder["y_bottom"], "lower")):
            z = DECK_Z[deck]
            blocked = _collider_hits(comp, ladder["x"], yy, z + 0.10,
                                     min(z + 1.80, CEIL_Z[deck] - 0.04))
            row[end]["blocked_by"] = blocked
            row[end]["clear"] = not blocked
        results.append(row)
    return results


def door_checks():
    results = []
    for bulk in config.BULKHEADS:
        for door in bulk["doors"]:
            deck = door["deck"]
            z = DECK_Z[deck]
            blocked = []
            for comp in bulk["between"]:
                hits = _collider_hits(comp, door["x"], bulk["y"],
                                      z + 0.10,
                                      min(z + config.DOOR_H - 0.05,
                                          CEIL_Z[deck] - 0.04))
                blocked.extend({"comp": comp, "collider": h} for h in hits)
            results.append({
                "id": door["id"],
                "type": "bulkhead",
                "between": list(bulk["between"]),
                "deck": deck,
                "y": bulk["y"],
                "x": door["x"],
                "z": door["z"],
                "width_m": config.DOOR_W,
                "height_m": config.DOOR_H,
                "sill_m": round(door["z"] - config.DOOR_H * 0.5, 4),
                "aperture_blocked": blocked,
                "clear": not blocked,
            })
    for door in config.INTERIOR_DOORS:
        # interior doors are plain 0.68-0.72 x 1.96 cabin doors; check the
        # threshold is not blocked by furniture.
        z = door["z"]
        blocked = _collider_hits(door["comp"], door["x"], door["y"],
                                 z - door["h"] * 0.5 + 0.10,
                                 z - door["h"] * 0.5 + 1.80)
        results.append({
            "id": door["id"],
            "type": "interior",
            "comp": door["comp"],
            "y": door["y"],
            "x": door["x"],
            "z": z,
            "width_m": door["w"],
            "height_m": door["h"],
            "sill_m": round(z - door["h"] * 0.5, 4),
            "aperture_blocked": blocked,
            "clear": not blocked,
        })
    return results


# ---------------------------------------------------------------------------
# Geometry raycast checks
# ---------------------------------------------------------------------------
def _comp_geometry(objects, comp):
    verts = []
    polys = []
    for ob in objects:
        if ob.get("comp") != comp:
            continue
        base = len(verts)
        for v in ob.data.vertices:
            verts.append(v.co.copy())
        for poly in ob.data.polygons:
            polys.append(tuple(base + i for i in poly.vertices))
    if not polys:
        return None
    return BVHTree.FromPolygons(verts, polys, all_triangles=False)


def _cast(bvh, origin, direction, distance):
    hit = bvh.ray_cast(Vector(origin), Vector(direction), distance)
    if hit is None or hit[0] is None:
        return None
    return hit[0]


def geometry_checks(objects):
    """Cast rays through walk paths and stations to find holes.

    * floor: a downward ray from 0.6 m above the deck must hit plating between
      0.25 m below and 0.10 m above the deck (furniture cannot mask a hole).
    * overhead: an upward ray from 0.10 m above the deck finds the first
      obstruction; clearance must be at least 2.0 m away from doorways.
    * sides: horizontal rays outboard at 1.0 m above the deck must hit the
      shell or fitted structure within 4.6 m.
    """
    bvh = {comp: _comp_geometry(objects, comp) for comp in config.COMP_ORDER}
    floor_misses = []
    overhead_low = []
    ceiling_misses = []
    side_misses = []
    path_rows = []

    for path in config.WALK_PATHS:
        deck = path["deck"]
        z = DECK_Z[deck]
        floor_n = floor_ok = 0
        min_overhead = 99.0
        min_clear_overhead = 99.0
        min_door_overhead = 99.0
        low = []
        for x, y in _samples(path["points"], 0.25):
            comp = comp_at_y(y)
            if comp is None or deck not in config.COMPARTMENTS[comp]["decks"]:
                continue
            tree = bvh.get(comp)
            if tree is None:
                continue
            floor_n += 1
            floor_hit = _cast(tree, (x, y, z + 0.60), (0, 0, -1), 0.90)
            if floor_hit is not None and z - 0.25 <= floor_hit.z <= z + 0.10:
                floor_ok += 1
            else:
                floor_misses.append({
                    "path": path["name"], "comp": comp,
                    "x": round(x, 2), "y": round(y, 2),
                    "hit_z": None if floor_hit is None else round(floor_hit.z, 3),
                })
            up = _cast(tree, (x, y, z + 0.10), (0, 0, 1), 6.00)
            if up is None:
                ceiling_misses.append({"path": path["name"], "comp": comp,
                                       "x": round(x, 2), "y": round(y, 2)})
            else:
                clearance = up.z - z
                min_overhead = min(min_overhead, clearance)
                if _near_bulkhead(y):
                    min_door_overhead = min(min_door_overhead, clearance)
                else:
                    min_clear_overhead = min(min_clear_overhead, clearance)
                    if clearance < config.REQUIRED_HEADROOM:
                        low.append({"x": round(x, 2), "y": round(y, 2),
                                    "comp": comp, "z": round(up.z, 3),
                                    "clearance_m": round(clearance, 3)})
            for side in (-1, 1):
                side_hit = _cast(tree, (x, y, z + 1.0),
                                 (side, 0, 0), 9.00)
                if side_hit is None:
                    side_misses.append({"path": path["name"], "comp": comp,
                                        "x": round(x, 2), "y": round(y, 2),
                                        "side": "port" if side < 0 else "stbd"})
        if low:
            overhead_low.extend({"path": path["name"], **item}
                                for item in low)
        path_rows.append({
            "name": path["name"],
            "deck": deck,
            "floor_samples": floor_n,
            "floor_hits": floor_ok,
            "min_overhead_m": (round(min_overhead, 3)
                               if min_overhead < 90 else None),
            "min_clear_overhead_m": (round(min_clear_overhead, 3)
                                     if min_clear_overhead < 90 else None),
            "min_door_overhead_m": (round(min_door_overhead, 3)
                                    if min_door_overhead < 90 else None),
            "low_overhead_samples": len(low),
        })

    station_rows = []
    for name, comp, pos, look in config.STATIONS:
        x, y, z = pos
        deck = "lower" if z < -1.2 else "upper"
        z0 = DECK_Z[deck]
        tree = bvh.get(comp)
        row = {"name": name, "comp": comp, "min_overhead_m": None,
               "floor_ok": None, "sides_ok": None}
        if tree is not None:
            down = _cast(tree, (x, y, z0 + 0.60), (0, 0, -1), 0.90)
            row["floor_ok"] = bool(down is not None
                                   and z0 - 0.25 <= down.z <= z0 + 0.10)
            up = _cast(tree, (x, y, z0 + 0.10), (0, 0, 1), 6.00)
            if up is not None:
                row["min_overhead_m"] = round(up.z - z0, 3)
            sides = []
            for side in (-1, 1):
                hit = _cast(tree, (x, y, z0 + 1.0), (side, 0, 0), 9.00)
                sides.append(hit is not None)
            row["sides_ok"] = all(sides)
        station_rows.append(row)

    return {
        "walk_rays": path_rows,
        "station_rays": station_rows,
        "floor_misses": floor_misses[:30],
        "floor_miss_count": len(floor_misses),
        "ceiling_misses": ceiling_misses[:30],
        "ceiling_miss_count": len(ceiling_misses),
        "side_misses": side_misses[:30],
        "side_miss_count": len(side_misses),
        "overhead_low": overhead_low[:30],
        "overhead_low_count": len(overhead_low),
        "station_overhead_low": [
            row for row in station_rows
            if row.get("min_overhead_m") is not None
            and row["min_overhead_m"] < config.REQUIRED_HEADROOM
        ],
    }


def run_all(objects):
    return {
        "walk_paths": walk_path_checks(),
        "stations": station_checks(),
        "ladders": ladder_checks(),
        "doors": door_checks(),
        "geometry": geometry_checks(objects),
        "limits": {
            "walk_radius_m": config.WALK_RADIUS,
            "required_headroom_m": config.REQUIRED_HEADROOM,
            "door_width_m": config.DOOR_W,
            "door_height_m": config.DOOR_H,
        },
    }
