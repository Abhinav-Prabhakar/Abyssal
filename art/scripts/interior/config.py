"""Config for the ABYSSAL / RV Erebus interior build.

Coordinate system (Blender):
  +X starboard (right looking forward), +Y aft, +Z up.
  Ship forward is -Y.  Hull centreline is x=0.  Origin at hull centre,
  z=0 at the pressure-hull centreline.

glTF export is Y-up:  gltf (x, z, -y) == blender (x, y, z).
Runtime forward is +Z, up +Y.
"""

# ---------------------------------------------------------------------------
# Hull
# ---------------------------------------------------------------------------
HULL_R = 4.12          # pressure hull inner radius, midships
HULL_FRAME = 0.75      # frame spacing
LOWER_Z = -3.30        # lower deck walking surface
UPPER_Z = -0.90        # upper deck walking surface
CEIL_UPPER = 1.70      # upper deckhead (underside of insulation/plating)
CEIL_LOWER = -0.98     # underside of upper deck girders
DECK_T = 0.08          # deck plate thickness
BULK_T = 0.10          # bulkhead plate thickness

# Longitudinal radius profile of the inner shell.  Linear interpolation.
# Values chosen so the two decks fit and the bow/stern taper visibly.
RADIUS_PROFILE = [
    (-29.50, 0.36),
    (-29.20, 0.78),
    (-28.80, 1.28),
    (-28.20, 1.95),
    (-27.70, 2.55),
    (-27.20, 2.92),
    (-26.40, 3.32),
    (-25.20, 3.60),
    (-23.40, 3.82),
    (-21.60, 3.98),
    (-20.20, 4.08),
    (-19.80, 4.12),
    (21.00, 4.12),
    (22.30, 4.09),
    (23.80, 3.99),
    (25.20, 3.78),
    (26.40, 3.48),
    (27.40, 3.08),
    (28.10, 2.40),
    (28.50, 1.62),
]

COMPARTMENTS = {
    "torpedo": {
        "name": "Sonar & Torpedo Room",
        "range": (-29.5, -19.8),
        "decks": ("upper",),
        "floor": UPPER_Z,
        "ceiling": CEIL_UPPER,
    },
    "control": {
        "name": "Control Room",
        "range": (-19.8, -7.5),
        "decks": ("lower", "upper"),
        "floor": UPPER_Z,
        "ceiling": CEIL_UPPER,
    },
    "living": {
        "name": "Living Spaces",
        "range": (-7.5, 6.2),
        "decks": ("lower", "upper"),
        "floor": UPPER_Z,
        "ceiling": CEIL_UPPER,
    },
    "machinery": {
        "name": "Machinery & Battery",
        "range": (6.2, 21.0),
        "decks": ("lower", "upper"),
        "floor": UPPER_Z,
        "ceiling": CEIL_UPPER,
    },
    "aft": {
        "name": "Aft Tunnel",
        "range": (21.0, 28.5),
        "decks": ("upper",),
        "floor": UPPER_Z,
        "ceiling": 1.15,
    },
}

COMP_ORDER = ["torpedo", "control", "living", "machinery", "aft"]

# ---------------------------------------------------------------------------
# Ladders.  top/bottom are the walkable landing coordinates (deck levels).
# Ladders descend aft (+Y) unless noted; run ~1.0 m at 68 degrees.
# ---------------------------------------------------------------------------
LADDERS = [
    {
        "id": "control_forward",
        "comp": "control",
        "x": 1.15,
        "y_top": -16.35,
        "y_bottom": -15.38,
        "z_top": UPPER_Z,
        "z_bottom": LOWER_Z,
        "width": 0.55,
        "rungs": 11,
    },
    {
        "id": "control_aft",
        "comp": "control",
        "x": -1.25,
        "y_top": -9.25,
        "y_bottom": -8.28,
        "z_top": UPPER_Z,
        "z_bottom": LOWER_Z,
        "width": 0.55,
        "rungs": 11,
    },
    {
        "id": "living_aft",
        "comp": "living",
        "x": -0.95,
        "y_top": 3.55,
        "y_bottom": 4.52,
        "z_top": UPPER_Z,
        "z_bottom": LOWER_Z,
        "width": 0.55,
        "rungs": 11,
    },
    {
        "id": "machinery_port",
        "comp": "machinery",
        "x": -1.78,
        "y_top": 9.55,
        "y_bottom": 10.52,
        "z_top": UPPER_Z,
        "z_bottom": LOWER_Z,
        "width": 0.55,
        "rungs": 11,
    },
]

# Upper-deck hatch openings cut for each ladder.
LADDER_HATCHES = []
for _l in LADDERS:
    y0 = min(_l["y_top"], _l["y_bottom"])
    y1 = max(_l["y_top"], _l["y_bottom"])
    LADDER_HATCHES.append(
        {
            "id": _l["id"],
            "comp": _l["comp"],
            "x0": _l["x"] - 0.46,
            "x1": _l["x"] + 0.46,
            "y0": y0 - 0.30,
            "y1": y1 + 0.28,
            "coaming": True,
            "walk_floor": False,
        }
    )

# Lower-deck openings (battery bays and shaft inspection trench in machinery).
LOWER_HOLES = {
    "machinery": [
        {"id": "batt_port", "x0": -2.15, "x1": -0.88, "y0": 7.35, "y1": 11.55,
         "coaming": False, "walk_floor": True, "grating": True},
        {"id": "batt_stbd", "x0": 0.88, "x1": 2.15, "y0": 7.35, "y1": 11.55,
         "coaming": False, "walk_floor": True, "grating": True},
        {"id": "shaft_trench", "x0": -0.55, "x1": 0.55, "y0": 18.55, "y1": 20.92,
         "coaming": False, "walk_floor": True, "grating": True, "kind": "shaft"},
    ]
}

# ---------------------------------------------------------------------------
# Bulkhead doors.  Rounded-rectangle openings 1.55 x 1.05.
# ---------------------------------------------------------------------------
DOOR_W = 1.55
DOOR_H = 1.05
DOOR_R = 0.17
DOOR_Z_UPPER = UPPER_Z + DOOR_H / 2 + 0.015   # sill just above plate
DOOR_Z_LOWER = LOWER_Z + DOOR_H / 2 + 0.015

BULKHEADS = [
    {"y": -19.8, "between": ("torpedo", "control"),
     "doors": [{"id": "torp_control", "x": 0.0, "z": DOOR_Z_UPPER, "deck": "upper"}]},
    {"y": -7.5, "between": ("control", "living"),
     "doors": [
         {"id": "control_living_up", "x": 0.25, "z": DOOR_Z_UPPER, "deck": "upper"},
         {"id": "control_living_low", "x": 1.00, "z": DOOR_Z_LOWER, "deck": "lower"},
     ]},
    {"y": 6.2, "between": ("living", "machinery"),
     "doors": [
         {"id": "living_machinery_up", "x": 1.10, "z": DOOR_Z_UPPER, "deck": "upper"},
         {"id": "living_machinery_low", "x": -1.10, "z": DOOR_Z_LOWER, "deck": "lower"},
     ]},
    {"y": 21.0, "between": ("machinery", "aft"),
     "doors": [{"id": "machinery_aft", "x": 0.0, "z": DOOR_Z_UPPER, "deck": "upper"}]},
]

# Extra interior doors (cabins, head, stores).  Not between compartments.
INTERIOR_DOORS = [
    {"id": "captain_door", "comp": "living", "x": 1.55, "y": 3.30,
     "z": UPPER_Z + 0.98, "w": 0.72, "h": 1.96, "axis": "x", "open": True},
    {"id": "head_door", "comp": "living", "x": 1.55, "y": 5.02,
     "z": UPPER_Z + 0.98, "w": 0.72, "h": 1.96, "axis": "x", "open": True},
    {"id": "officer1_door", "comp": "living", "x": -1.55, "y": 3.10,
     "z": UPPER_Z + 0.98, "w": 0.68, "h": 1.96, "axis": "x", "open": True},
    {"id": "officer2_door", "comp": "living", "x": -1.55, "y": 4.92,
     "z": UPPER_Z + 0.98, "w": 0.68, "h": 1.96, "axis": "x", "open": True},
    {"id": "wet_room_door", "comp": "living", "x": 0.90, "y": 4.85,
     "z": LOWER_Z + 0.98, "w": 0.72, "h": 1.96, "axis": "y", "open": True},
]

# ---------------------------------------------------------------------------
# Portholes (y, z, comp).  Mirrored port/starboard.  Radius 0.23.
# ---------------------------------------------------------------------------
PORTHOLES = [
    (-26.20, 0.55, "torpedo"),
    (-13.30, 0.30, "control"),
    (-3.90, 0.38, "living"),
    (2.55, -1.95, "living"),
    (16.80, 0.20, "machinery"),
]
PORT_R = 0.23

# ---------------------------------------------------------------------------
# Stations / anchors.  Position at standing eye height is z=floor+1.62.
# look: unit direction in Blender space.
# ---------------------------------------------------------------------------
STATIONS = [
    # control upper
    ("helm", "control", (-2.30, -17.10, 0.70), (0, -1, 0)),
    ("dive", "control", (1.85, -17.05, 0.70), (0.5, -0.9, 0)),
    ("periscope", "control", (0.0, -12.75, 0.70), (0, -1, 0)),
    ("chart", "control", (-0.35, -9.32, 0.70), (0, -1, 0)),
    ("captain", "control", (1.05, -8.98, 0.72), (1, 0, 0)),
    ("radio", "control", (-2.95, -8.10, 0.70), (-0.6, -0.8, 0)),
    # control lower
    ("sonar", "control", (-1.00, -17.10, -1.68), (-1, 0, 0)),
    ("server", "control", (1.10, -13.30, -1.68), (1, 0, 0)),
    ("battery_aisle", "control", (0.0, -10.15, -1.68), (0, 1, 0)),
    # living upper
    ("wardroom", "living", (0.9, -4.30, 0.70), (-1, 0, 0)),
    ("galley", "living", (1.55, -0.20, 0.70), (1, 0, 0)),
    ("captain_cabin", "living", (2.10, 3.70, 0.70), (1, 0, 0)),
    ("officer_cabin", "living", (-2.20, 3.70, 0.70), (-1, 0, 0)),
    # living lower
    ("lower_mess", "living", (1.85, 3.00, -1.68), (-1, 0, 0)),
    ("berths", "living", (0.0, -4.10, -1.68), (1, 0, 0)),
    ("laundry", "living", (0.6, 5.55, -1.68), (1, 0, 0)),
    # machinery
    ("engine", "machinery", (1.45, 12.00, 0.72), (1, -0.2, 0)),
    ("switchboard", "machinery", (-2.55, 14.60, 0.70), (-1, 0, 0)),
    ("workshop", "machinery", (1.20, 17.20, 0.70), (1, 0, 0)),
    ("machinery_escape", "machinery", (-0.85, 20.35, 0.70), (-1, 0, 0.2)),
    ("motor_room", "machinery", (1.95, 15.90, -1.68), (-1, 0.2, 0)),
    ("battery_bay", "machinery", (0.0, 9.60, -1.68), (0, -1, 0)),
    # torpedo
    ("torpedo_control", "torpedo", (0.0, -20.55, 0.72), (0, -1, 0)),
    ("sonar_blister", "torpedo", (0.0, -26.35, 0.72), (0, -1, -0.2)),
    # aft
    ("aft_tiller", "aft", (0.0, 26.30, 0.72), (0, 1, 0)),
    ("aft_escape", "aft", (0.55, 23.85, 0.72), (1, 0, 0.4)),
]

# Ladder climbs are also useful anchors.
# ---------------------------------------------------------------------------
# Suggested walking routes for automated clearance checks (x, y, deck).
# ---------------------------------------------------------------------------
WALK_PATHS = [
    {
        "name": "upper_spine",
        "deck": "upper",
        "points": [(0.0, -19.7), (0.1, -18.7), (0.25, -17.6), (0.3, -16.6),
                   (0.3, -15.4), (0.85, -14.6), (1.4, -13.9), (1.5, -12.8),
                   (1.45, -11.6), (1.2, -10.4), (0.85, -9.35), (0.75, -8.8),
                   (0.45, -8.25), (0.25, -7.65),
                   (0.8, -6.6), (1.3, -5.0), (1.3, -3.0), (1.2, -2.0),
                   (0.8, -0.5), (0.6, 1.2), (0.4, 2.2), (0.6, 4.2),
                   (1.0, 6.1), (-0.2, 7.2),
                   (0.0, 9.0), (0.2, 11.0), (0.0, 13.5), (-0.4, 15.8),
                   (0.0, 18.2), (0.0, 20.9), (0.0, 22.3), (0.3, 24.2),
                   (0.0, 25.8), (0.0, 26.3)],
    },
    {
        "name": "lower_spine",
        "deck": "lower",
        "points": [(1.15, -15.3), (1.1, -14.3), (1.25, -13.2), (1.1, -12.3),
                   (0.5, -11.6), (0.2, -11.4), (-0.2, -9.8),
                   (0.2, -8.4), (1.0, -7.7),
                   (0.0, -6.2), (0.0, -4.0),
                   (0.0, -2.0), (0.0, 0.0), (0.2, 1.55),
                   (1.75, 1.85), (1.78, 3.90), (1.70, 4.15), (0.70, 4.35),
                   (0.90, 4.70), (0.90, 5.10), (0.20, 5.40), (-0.80, 5.70),
                   (-1.10, 6.15),
                   (-0.6, 7.4), (-1.2, 9.8), (0.0, 11.4), (0.0, 12.4),
                   (1.5, 12.8), (2.0, 13.4), (2.0, 14.6), (2.0, 16.2),
                   (1.9, 17.6), (1.9, 18.4), (1.9, 19.8), (1.4, 20.8)],
    },
    {
        "name": "torpedo_spine",
        "deck": "upper",
        "points": [(0.0, -19.90), (0.15, -20.60), (0.25, -21.60),
                   (0.25, -23.00), (0.25, -24.40), (0.25, -25.80),
                   (0.25, -26.35)],
    },
    {
        "name": "aft_spine",
        "deck": "upper",
        "points": [(0.0, 21.10), (0.15, 22.00), (0.15, 23.50),
                   (0.0, 24.50), (0.0, 25.60), (0.0, 26.30)],
    },
    # top landing and bottom landing boxes for each ladder
]

# Deck walks and headroom tests use this radius.
WALK_RADIUS = 0.22
EYE_HEIGHT = 1.62
REQUIRED_HEADROOM = 2.00

# ---------------------------------------------------------------------------
# Materials
# ---------------------------------------------------------------------------
MATERIAL_SPECS = {
    "int_paint":    dict(color=(0.215, 0.242, 0.265), rough=0.55, metal=0.25),
    "int_wall":     dict(color=(0.585, 0.565, 0.500), rough=0.56, metal=0.04),
    "int_floor":    dict(color=(0.130, 0.115, 0.090), rough=0.62, metal=0.02),
    "int_diamond":  dict(color=(0.105, 0.115, 0.125), rough=0.44, metal=0.62),
    "int_teak":     dict(color=(0.285, 0.150, 0.065), rough=0.52, metal=0.0),
    "int_laminate": dict(color=(0.360, 0.330, 0.265), rough=0.60, metal=0.02),
    "int_leather":  dict(color=(0.105, 0.118, 0.065), rough=0.72, metal=0.0),
    "int_brass":    dict(color=(0.540, 0.365, 0.110), rough=0.28, metal=1.0),
    "int_steel":    dict(color=(0.300, 0.320, 0.330), rough=0.36, metal=0.92),
    "int_black":    dict(color=(0.018, 0.020, 0.022), rough=0.48, metal=0.25),
    "int_glass":    dict(color=(0.025, 0.070, 0.080), rough=0.07, metal=0.35),
    "int_emissive": dict(color=(1.000, 0.780, 0.470), rough=0.50, metal=0.0,
                         emission=(1.0, 0.72, 0.38), strength=3.0),
    "int_red":      dict(color=(0.330, 0.040, 0.028), rough=0.52, metal=0.10),
    "int_paper":    dict(color=(0.720, 0.670, 0.545), rough=0.86, metal=0.0),
}

# Per-compartment material budget (also used to sanity check draw calls).
# Any paint specified in shared structure or props is remapped for compartments
# whose budget has no int_paint slot (the living spaces use cream laminate).
MATERIAL_REMAP = {
    "living": {"int_paint": "int_laminate"},
    "machinery": {"int_paper": "int_wall"},
    "aft": {"int_paper": "int_wall"},
}

MATERIALS_BY_COMP = {
    "torpedo": ["int_paint", "int_wall", "int_diamond", "int_steel", "int_black",
                "int_brass", "int_emissive", "int_red", "int_paper", "int_glass"],
    "control": ["int_paint", "int_wall", "int_floor", "int_teak", "int_leather",
                "int_brass", "int_steel", "int_black", "int_glass", "int_emissive",
                "int_red", "int_paper"],
    "living":  ["int_wall", "int_floor", "int_teak", "int_laminate", "int_leather",
                "int_brass", "int_steel", "int_black", "int_glass", "int_emissive",
                "int_red", "int_paper"],
    "machinery": ["int_paint", "int_wall", "int_floor", "int_diamond", "int_steel",
                  "int_brass", "int_black", "int_red", "int_emissive", "int_glass",
                  "int_teak", "int_laminate"],
    "aft": ["int_paint", "int_wall", "int_diamond", "int_steel", "int_black",
            "int_red", "int_brass", "int_emissive", "int_glass"],
}

# Budgets (soft). Total target 350-500k.
COMP_TRI_BUDGET = {
    "torpedo": (50_000, 95_000),
    "control": (90_000, 165_000),
    "living": (80_000, 150_000),
    "machinery": (60_000, 130_000),
    "aft": (15_000, 45_000),
}
