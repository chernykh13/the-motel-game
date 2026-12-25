import bpy
import math
import os
from mathutils import Matrix

# THE MOTEL — authored corridor environment, metre scale.
# The scene is deliberately built as bevelled, material-rich game geometry,
# not as a stack of unmodified primitive boxes.

ROOT = os.path.dirname(os.path.abspath(__file__))
OUTPUT = os.path.normpath(os.path.join(ROOT, "..", "assets", "motel_corridor_art.glb"))
os.makedirs(os.path.dirname(OUTPUT), exist_ok=True)

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

def make_material(name, color, roughness=0.8, metallic=0.0, noise_scale=None, bump_strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1.0)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if noise_scale:
        tex = nodes.new("ShaderNodeTexNoise")
        tex.inputs["Scale"].default_value = noise_scale
        tex.inputs["Detail"].default_value = 4.0
        tex.inputs["Roughness"].default_value = 0.72
        ramp = nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.22
        ramp.color_ramp.elements[0].color = (*(c * 0.72 for c in color), 1.0)
        ramp.color_ramp.elements[1].position = 0.78
        ramp.color_ramp.elements[1].color = (*(min(1.0, c * 1.18) for c in color), 1.0)
        coord = nodes.new("ShaderNodeTexCoord")
        links.new(coord.outputs["Generated"], tex.inputs["Vector"])
        links.new(tex.outputs["Fac"], ramp.inputs["Fac"])
        links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
        if bump_strength > 0.0:
            bump = nodes.new("ShaderNodeBump")
            bump.inputs["Strength"].default_value = bump_strength
            bump.inputs["Distance"].default_value = 0.018
            links.new(tex.outputs["Fac"], bump.inputs["Height"])
            links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat

def make_wood(name, color):
    mat = make_material(name, color, 0.62, 0.0)
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    wave = nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "X"
    wave.inputs["Scale"].default_value = 4.2
    wave.inputs["Distortion"].default_value = 3.5
    wave.inputs["Detail"].default_value = 3.0
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (color[0] * 0.52, color[1] * 0.48, color[2] * 0.45, 1.0)
    ramp.color_ramp.elements[1].color = (min(1.0, color[0] * 1.22), min(1.0, color[1] * 1.18), min(1.0, color[2] * 1.12), 1.0)
    coord = nodes.new("ShaderNodeTexCoord")
    links.new(coord.outputs["Generated"], wave.inputs["Vector"])
    links.new(wave.outputs["Color"], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.12
    bump.inputs["Distance"].default_value = 0.012
    links.new(wave.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat

plaster = make_material("ENV_Worn_Olive_Plaster", (0.25, 0.235, 0.205), 0.94, noise_scale=5.5, bump_strength=0.16)
ceiling_mat = make_material("ENV_Aged_Ceiling", (0.105, 0.10, 0.09), 0.98, noise_scale=7.0, bump_strength=0.08)
floor_mat = make_material("ENV_Dark_Stone_Floor", (0.17, 0.16, 0.145), 0.86, noise_scale=38.0, bump_strength=0.10)
carpet_mat = make_material("ENV_Oxblood_Woven_Carpet", (0.105, 0.035, 0.043), 0.98, noise_scale=145.0, bump_strength=0.20)
wood = make_wood("PROP_Old_Walnut", (0.18, 0.105, 0.062))
wood_dark = make_wood("PROP_Dark_Walnut", (0.095, 0.052, 0.032))
brass = make_material("PROP_Aged_Brass", (0.40, 0.265, 0.115), 0.36, 0.72, noise_scale=24.0, bump_strength=0.04)
canvas = make_material("PROP_Faded_Canvas", (0.31, 0.275, 0.225), 0.98, noise_scale=22.0, bump_strength=0.08)
glass = make_material("PROP_Frosted_Amber_Glass", (0.63, 0.48, 0.30), 0.32)
glass_bsdf = glass.node_tree.nodes.get("Principled BSDF")
glass_bsdf.inputs["Emission Color"].default_value = (0.42, 0.20, 0.07, 1.0)
glass_bsdf.inputs["Emission Strength"].default_value = 0.24
black_metal = make_material("PROP_Blackened_Metal", (0.035, 0.043, 0.045), 0.42, 0.62)
fabric_mat = make_material("PROP_Faded_Upholstery", (0.25, 0.12, 0.13), 0.96, noise_scale=90.0, bump_strength=0.16)
tile_mat = make_material("ENV_Bathroom_Tile", (0.46, 0.44, 0.39), 0.48, noise_scale=18.0, bump_strength=0.08)
porcelain = make_material("PROP_Aged_Porcelain", (0.68, 0.66, 0.59), 0.30)
screen_mat = make_material("PROP_TV_Glass", (0.018, 0.028, 0.033), 0.18, metallic=0.08)
accent_mats = [
    make_material("PROP_Room_Accent_01", (0.30, 0.13, 0.12), 0.9),
    make_material("PROP_Room_Accent_02", (0.15, 0.22, 0.19), 0.9),
    make_material("PROP_Room_Accent_03", (0.27, 0.20, 0.12), 0.9),
    make_material("PROP_Room_Accent_04", (0.16, 0.16, 0.25), 0.9),
    make_material("PROP_Room_Accent_05", (0.28, 0.19, 0.15), 0.9)
]

def bevel(obj, width=0.025, segments=3):
    if width < 0.012:
        return obj
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    mod = obj.modifiers.new("Soft_Worn_Edges", "BEVEL")
    mod.width = width
    mod.segments = min(segments, 2)
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(28)
    normal = obj.modifiers.new("Weighted_Corner_Normals", "WEIGHTED_NORMAL")
    normal.keep_sharp = True
    obj.select_set(False)
    return obj

def cube(name, loc, dims, mat, edge=0.025):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dims
    if mat:
        obj.data.materials.append(mat)
    bevel(obj, edge, 3)
    return obj

def cylinder(name, loc, radius, depth, mat, rotation=(0, 0, 0), vertices=24, edge=0.006):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc, rotation=rotation)
    obj = bpy.context.object
    obj.name = name
    if mat:
        obj.data.materials.append(mat)
    bevel(obj, edge, 2)
    return obj

def sphere(name, loc, scale, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=1.0, location=loc)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    if mat:
        obj.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    bevel(obj, 0.0)
    return obj

def curtain_panel(name, side, window_z, start_z, width, material):
    vertices = []
    faces = []
    columns = 18
    rows = 8
    for row in range(rows + 1):
        v = row / rows
        y = 2.40 - v * 1.48
        for column in range(columns + 1):
            u = column / columns
            fold = math.sin(u * math.pi * 8.0) * 0.035
            gathered = math.sin(u * math.pi * 4.0) * 0.018
            x = side * (7.12 + fold + gathered)
            z = start_z + u * width
            vertices.append((x, y - abs(math.sin(u * math.pi * 8.0)) * 0.018, z))
    for row in range(rows):
        for column in range(columns):
            a = row * (columns + 1) + column
            b = a + 1
            c = b + columns + 1
            d = a + columns + 1
            faces.append((a, b, c, d))
    mesh = bpy.data.meshes.new(name + "_Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(material)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    solidify = obj.modifiers.new("Curtain_Thickness", "SOLIDIFY")
    solidify.thickness = 0.018
    return obj

# Floor, ceiling and long architectural shell.
cube("ENV_Corridor_Floor", (0, -0.13, 0), (4.4, 0.22, 22.0), floor_mat, 0.018)
cube("ENV_Corridor_Ceiling", (0, 3.20, 0), (4.4, 0.22, 22.0), ceiling_mat, 0.018)
cube("ENV_Carpet_Runner", (0, 0.012, 0), (2.14, 0.035, 20.7), carpet_mat, 0.008)
for side in (-1.0, 1.0):
    cube("ENV_Carpet_Binding", (side * 1.045, 0.036, 0), (0.045, 0.014, 20.7), brass, 0.004)

doors = [
    (-1.0, 7.5), (-1.0, -0.5), (-1.0, -8.5),
    (1.0, 3.5), (1.0, -4.5)
]
for side in (-1.0, 1.0):
    centers = sorted([z for s, z in doors if s == side])
    cursor = -11.0
    segments = []
    for center in centers:
        start, end = center - 0.82, center + 0.82
        if start > cursor:
            segments.append((cursor, start))
        cursor = end
    if cursor < 11.0:
        segments.append((cursor, 11.0))
    for start, end in segments:
        length = end - start
        center_z = (start + end) * 0.5
        cube("ENV_Wall_Plaster", (side * 2.2, 1.5, center_z), (0.2, 3.2, length), plaster, 0.035)
        # Recessed lower wall field, baseboard and a continuous brass chair rail.
        cube("TRIM_Wainscot_Base", (side * 2.075, 0.20, center_z), (0.075, 0.28, length), wood_dark, 0.018)
        cube("TRIM_Wainscot_Rail", (side * 2.075, 1.02, center_z), (0.085, 0.105, length), brass, 0.012)
        cube("TRIM_Cornice", (side * 2.075, 2.72, center_z), (0.075, 0.10, length), wood, 0.015)
        # Individual raised panels are sized to each uninterrupted wall section.
        panel_count = max(1, int(length // 1.45))
        panel_spacing = length / panel_count
        for index in range(panel_count):
            z = start + panel_spacing * (index + 0.5)
            if panel_spacing < 0.92:
                continue
            cube("PROP_Wainscot_Inset", (side * 2.085, 0.62, z), (0.045, 0.58, panel_spacing * 0.72), wood_dark, 0.012)
            for edge_z in (-1.0, 1.0):
                cube("TRIM_Panel_Stile", (side * 2.052, 0.62, z + edge_z * panel_spacing * 0.39), (0.028, 0.62, 0.035), brass, 0.006)
            for edge_y in (-1.0, 1.0):
                cube("TRIM_Panel_Rail", (side * 2.052, 0.62 + edge_y * 0.31, z), (0.028, 0.035, panel_spacing * 0.78), brass, 0.006)

# Layered door surrounds. The animated door leaves are supplied by Godot.
for side, z in doors:
    for edge_z in (-0.84, 0.84):
        cube("TRIM_Door_Jamb", (side * 2.075, 1.15, z + edge_z), (0.13, 2.34, 0.13), wood, 0.022)
    cube("TRIM_Door_Header", (side * 2.075, 2.34, z), (0.13, 0.14, 1.80), wood, 0.022)
    cube("TRIM_Door_Inner_Bead", (side * 2.005, 1.14, z - 0.82), (0.035, 2.22, 0.035), brass, 0.006)
    cube("TRIM_Door_Inner_Bead", (side * 2.005, 1.14, z + 0.82), (0.035, 2.22, 0.035), brass, 0.006)

# Framed abstract paintings: environmental dressing, no narrative content.
art_positions = [
    (-1.0, -4.5), (-1.0, 3.5),
    (1.0, -8.15), (1.0, -0.5), (1.0, 7.65)
]
for side, z in art_positions:
    cube("PROP_Picture_Frame", (side * 2.075, 2.02, z), (0.11, 0.82, 0.72), wood_dark, 0.025)
    cube("PROP_Picture_Liner", (side * 2.012, 2.02, z), (0.018, 0.70, 0.60), brass, 0.004)
    cube("PROP_Picture_Canvas", (side * 1.999, 2.02, z), (0.012, 0.64, 0.54), canvas, 0.002)
    # Muted abstract brushwork, kept decorative and deliberately non-literal.
    cube("PROP_Painting_Field_A", (side * 1.989, 2.12, z - 0.09), (0.008, 0.29, 0.11), wood, 0.002)
    cube("PROP_Painting_Field_B", (side * 1.988, 1.92, z + 0.10), (0.008, 0.12, 0.24), wood_dark, 0.002)

# Warm wall lamps with a real backplate, projecting arm, shade and frosted globe.
sconce_positions = [
    (-1.0, -10.0), (-1.0, 2.5), (-1.0, 9.5),
    (1.0, -9.0), (1.0, -2.0), (1.0, 5.5), (1.0, 10.0)
]
for side, z in sconce_positions:
    cube("PROP_Sconce_Backplate", (side * 2.075, 2.25, z), (0.075, 0.31, 0.22), wood_dark, 0.018)
    cylinder("PROP_Sconce_Arm", (side * 1.95, 2.25, z), 0.025, 0.24, brass, rotation=(0, math.pi / 2, 0), vertices=16)
    cylinder("PROP_Sconce_Collar", (side * 1.86, 2.25, z), 0.065, 0.045, brass, rotation=(0, math.pi / 2, 0), vertices=20)
    sphere("PROP_Sconce_Globe", (side * 1.82, 2.28, z), (0.105, 0.16, 0.105), glass)

# Ceiling coffers, recessed light housings and diffusers.
for z in (-7.0, -1.0, 5.0, 9.0):
    cube("TRIM_Ceiling_Coffer", (0, 3.045, z), (0.82, 0.07, 0.52), wood_dark, 0.025)
    cube("PROP_Ceiling_Light_Rim", (0, 3.005, z), (0.62, 0.045, 0.34), brass, 0.018)
    cube("PROP_Ceiling_Diffuser", (0, 2.975, z), (0.50, 0.028, 0.22), glass, 0.012)

# Small architectural vents and utility details add scale without story cues.
for side, z in [(-1.0, -6.0), (1.0, 1.0), (-1.0, 5.0)]:
    cube("PROP_Wall_Vent_Frame", (side * 2.075, 1.34, z), (0.06, 0.26, 0.46), black_metal, 0.012)
    for slat in range(5):
        cube("PROP_Wall_Vent_Slat", (side * 2.035, 1.25 + slat * 0.045, z), (0.018, 0.012, 0.38), brass, 0.003)

# Reception lobby: a coherent front desk, waiting area and entrance architecture.
cube("ENV_Lobby_Floor", (0, -0.13, 14.8), (15.0, 0.22, 7.6), floor_mat, 0.018)
cube("ENV_Lobby_Ceiling", (0, 3.20, 14.8), (15.0, 0.22, 7.6), ceiling_mat, 0.018)
for side in (-1.0, 1.0):
    cube("ENV_Lobby_Side_Wall", (side * 7.5, 1.5, 14.8), (0.2, 3.2, 7.6), plaster, 0.035)
cube("ENV_Lobby_Facade_Left", (-4.65, 1.5, 18.6), (5.7, 3.2, 0.2), plaster, 0.035)
cube("ENV_Lobby_Facade_Right", (4.65, 1.5, 18.6), (5.7, 3.2, 0.2), plaster, 0.035)
cube("ENV_Lobby_Entrance_Header", (0, 2.94, 18.6), (15.0, 0.52, 0.2), ceiling_mat, 0.025)
cube("TRIM_Lobby_Cornice", (0, 2.72, 18.47), (15.2, 0.16, 0.30), wood_dark, 0.025)
cube("TRIM_Lobby_Base", (0, 0.34, 18.485), (15.0, 0.48, 0.055), brass, 0.012)
for window_x in (-4.62, 4.62):
    cube("PROP_Lobby_Window_Glass", (window_x, 1.78, 18.475), (2.62, 1.48, 0.045), glass, 0.008)
    for x_offset in (-1.30, 0.0, 1.30):
        cube("TRIM_Lobby_Window_Mullion", (window_x + x_offset, 1.78, 18.43), (0.075, 1.48, 0.10), wood_dark, 0.012)
    cube("TRIM_Lobby_Window_Head", (window_x, 2.56, 18.43), (2.82, 0.10, 0.12), wood, 0.012)
    cube("TRIM_Lobby_Window_Sill", (window_x, 1.00, 18.43), (2.82, 0.12, 0.12), wood, 0.012)
for x in (-7.38, -1.98, 1.98, 7.38):
    cube("TRIM_Lobby_Facade_Pilaster", (x, 1.31, 18.46), (0.12, 2.62, 0.16), wood_dark, 0.018)

# Reception counter: bevelled joinery, inset panels, brass reveals and a stone top.
cube("PROP_Reception_Desk_Body", (0.0, 0.62, 15.18), (4.35, 1.12, 0.88), wood_dark, 0.065)
cube("PROP_Reception_Desk_Front", (0.0, 0.62, 15.65), (4.08, 0.88, 0.055), wood, 0.025)
cube("TRIM_Reception_Desk_Countertop", (0.0, 1.22, 15.16), (4.62, 0.14, 1.10), brass, 0.035)
cube("PROP_Reception_Desk_Surface", (0.0, 1.30, 15.16), (4.48, 0.055, 0.98), wood, 0.025)
for x in (-1.42, 0.0, 1.42):
    cube("PROP_Reception_Desk_Inset", (x, 0.63, 15.615), (1.12, 0.58, 0.028), wood_dark, 0.018)
    for z in (15.585, 15.645):
        cube("TRIM_Reception_Desk_Detail", (x, 0.63, z), (1.16, 0.025, 0.025), brass, 0.006)
cube("PROP_Reception_Desk_Kickplate", (0.0, 0.13, 15.67), (3.85, 0.12, 0.035), brass, 0.012)
cube("PROP_Reception_Desk_Sign", (0.0, 1.405, 15.15), (1.55, 0.035, 0.12), black_metal, 0.012)

# Waiting area: upholstered sofa, armchairs, coffee table and a worn rug.
cube("ENV_Lobby_Waiting_Rug", (-4.65, 0.018, 14.55), (3.4, 0.025, 2.45), carpet_mat, 0.01)
cube("PROP_Lobby_Sofa_Base", (-4.70, 0.38, 14.45), (2.55, 0.62, 0.92), wood_dark, 0.10)
cube("PROP_Lobby_Sofa_Seat", (-4.70, 0.72, 14.45), (2.30, 0.28, 0.78), fabric_mat, 0.12)
cube("PROP_Lobby_Sofa_Back", (-4.70, 1.12, 14.02), (2.42, 0.90, 0.22), fabric_mat, 0.12)
for x in (-5.85, -3.55):
    cube("PROP_Lobby_Sofa_Arm", (x, 0.78, 14.45), (0.24, 0.84, 0.94), fabric_mat, 0.11)
for x in (-5.42, -4.70, -3.98):
    cube("PROP_Lobby_Sofa_Cushion", (x, 0.88, 14.40), (0.64, 0.16, 0.66), accent_mats[0], 0.10)
cube("PROP_Lobby_Armchair_Base", (-4.65, 0.38, 16.25), (1.18, 0.58, 0.92), wood_dark, 0.09)
cube("PROP_Lobby_Armchair_Seat", (-4.65, 0.70, 16.25), (1.02, 0.24, 0.72), fabric_mat, 0.10)
cube("PROP_Lobby_Armchair_Back", (-4.65, 1.05, 16.62), (1.08, 0.82, 0.18), fabric_mat, 0.10)
for x in (-5.16, -4.14):
    cube("PROP_Lobby_Armchair_Arm", (x, 0.76, 16.25), (0.16, 0.72, 0.80), fabric_mat, 0.08)
cube("PROP_Lobby_Coffee_Table_Top", (-2.85, 0.48, 15.30), (1.35, 0.10, 0.82), wood, 0.045)
for x in (-3.38, -2.32):
    for z in (14.98, 15.62):
        cube("PROP_Lobby_Coffee_Table_Leg", (x, 0.24, z), (0.08, 0.45, 0.08), wood_dark, 0.018)

# Vending machine and tall plant containers finish the lobby silhouette.
cube("PROP_Lobby_Vending_Body", (6.20, 1.15, 12.35), (1.05, 2.30, 0.72), black_metal, 0.065)
cube("PROP_Lobby_Vending_Glass", (6.20, 1.36, 11.975), (0.82, 1.28, 0.035), glass, 0.025)
cube("PROP_Lobby_Vending_Display", (6.20, 2.12, 11.955), (0.55, 0.18, 0.025), screen_mat, 0.012)
for x in (6.6, -6.4):
    cylinder("PROP_Lobby_Plant_Pot", (x, 0.35, 17.35), 0.38, 0.62, wood_dark, vertices=24, edge=0.035)
    sphere("PROP_Lobby_Plant_Canopy", (x, 1.20, 17.35), (0.58, 0.95, 0.58), fabric_mat)

# Five guest rooms. The corridor-facing wall is intentionally open at each existing door.
room_doors = [(-1.0, 7.5), (-1.0, -0.5), (-1.0, -8.5), (1.0, 3.5), (1.0, -4.5)]
for room_index, (side, room_z) in enumerate(room_doors):
    center_x = side * 4.75
    accent = accent_mats[room_index]
    cube("ENV_Room_Floor", (center_x, -0.13, room_z), (5.1, 0.22, 5.1), carpet_mat, 0.018)
    cube("ENV_Room_Ceiling", (center_x, 3.20, room_z), (5.1, 0.22, 5.1), ceiling_mat, 0.018)
    cube("ENV_Room_Side_Wall", (center_x, 1.5, room_z - 2.55), (5.1, 3.2, 0.2), plaster, 0.035)
    cube("ENV_Room_Side_Wall", (center_x, 1.5, room_z + 2.55), (5.1, 3.2, 0.2), plaster, 0.035)
    window_z = room_z - 0.70
    left_edge, right_edge = window_z - 0.775, window_z + 0.775
    left_length = left_edge - (room_z - 2.55)
    right_length = (room_z + 2.55) - right_edge
    cube("ENV_Room_Outer_Wall", (side * 7.35, 1.5, room_z - 2.55 + left_length * 0.5), (0.2, 3.2, left_length), plaster, 0.035)
    cube("ENV_Room_Outer_Wall", (side * 7.35, 1.5, right_edge + right_length * 0.5), (0.2, 3.2, right_length), plaster, 0.035)
    cube("ENV_Room_Window_Lower_Wall", (side * 7.35, 0.64, window_z), (0.2, 1.28, 1.55), plaster, 0.025)
    cube("ENV_Room_Window_Upper_Wall", (side * 7.35, 2.82, window_z), (0.2, 0.76, 1.55), plaster, 0.025)
    cube("PROP_Room_Window_Glass", (side * 7.22, 1.86, window_z), (0.045, 1.08, 1.42), glass, 0.008)
    cube("TRIM_Room_Window_Head", (side * 7.22, 2.42, window_z), (0.10, 0.09, 1.72), wood, 0.012)
    cube("TRIM_Room_Window_Sill", (side * 7.22, 1.30, window_z), (0.10, 0.10, 1.72), wood, 0.012)
    for offset in (-0.82, 0.82):
        cube("TRIM_Room_Window_Jamb", (side * 7.22, 1.86, window_z + offset), (0.10, 1.22, 0.10), wood, 0.012)
    cylinder("PROP_Room_Curtain_Rod", (side * 7.10, 2.48, window_z), 0.024, 1.86, brass, vertices=20, edge=0.004)
    for end in (-0.94, 0.94):
        sphere("PROP_Room_Curtain_Rod_End", (side * 7.10, 2.48, window_z + end), (0.055, 0.055, 0.055), brass)
    curtain_panel("PROP_Room_Curtain_Left", side, window_z, window_z - 0.80, 0.43, fabric_mat)
    curtain_panel("PROP_Room_Curtain_Right", side, window_z, window_z + 0.37, 0.43, accent)
    cube("PROP_Room_Radiator", (side * 6.99, 0.40, window_z), (0.25, 0.48, 1.22), black_metal, 0.035)
    for fin in range(7):
        cube("PROP_Room_Radiator_Fin", (side * 6.84, 0.40, window_z - 0.48 + fin * 0.16), (0.035, 0.36, 0.055), brass, 0.008)

    cube("PROP_Room_Bed_Base", (side * 5.55, 0.23, room_z + 0.18), (2.08, 0.45, 1.48), wood_dark, 0.065)
    cube("PROP_Room_Mattress", (side * 5.55, 0.53, room_z + 0.18), (2.00, 0.16, 1.40), fabric_mat, 0.085)
    cube("PROP_Room_Pillow", (side * 5.97, 0.64, room_z - 0.24), (0.95, 0.13, 0.44), porcelain, 0.10)
    cube("PROP_Room_Pillow", (side * 5.13, 0.64, room_z - 0.24), (0.95, 0.13, 0.44), porcelain, 0.10)
    cube("PROP_Room_Blanket", (side * 5.55, 0.66, room_z + 0.60), (0.88, 0.05, 0.72), accent, 0.035)
    cube("PROP_Room_Headboard", (side * 6.62, 0.94, room_z + 0.18), (0.14, 1.05, 1.66), wood, 0.045)
    for seam in (-0.45, 0.0, 0.45):
        cube("TRIM_Room_Headboard_Seam", (side * 6.535, 0.94, room_z + 0.18 + seam), (0.025, 0.78, 0.025), brass, 0.006)
    cube("PROP_Room_Bedside_Table", (side * 6.93, 0.41, room_z + 0.18), (0.72, 0.82, 0.72), wood_dark, 0.045)
    cube("TRIM_Room_Bedside_Top", (side * 6.93, 0.84, room_z + 0.18), (0.78, 0.06, 0.78), wood, 0.025)
    cylinder("PROP_Room_Lamp_Base", (side * 6.90, 0.98, room_z + 0.18), 0.11, 0.08, brass, vertices=20)
    cylinder("PROP_Room_Lamp_Stem", (side * 6.90, 1.13, room_z + 0.18), 0.025, 0.24, brass, vertices=16)
    cylinder("PROP_Room_Lamp_Shade", (side * 6.90, 1.31, room_z + 0.18), 0.16, 0.22, glass, vertices=20)

    cube("PROP_Room_Desk_Top", (side * 3.55, 0.70, room_z - 1.72), (1.12, 0.10, 0.58), wood, 0.035)
    for leg_x in (-0.47, 0.47):
        for leg_z in (-0.21, 0.21):
            cube("PROP_Room_Desk_Leg", (side * 3.55 + leg_x, 0.34, room_z - 1.72 + leg_z), (0.07, 0.66, 0.07), wood_dark, 0.015)
    cube("PROP_Room_Desk_Folder", (side * 3.55, 0.80, room_z - 1.72), (0.48, 0.07, 0.38), black_metal, 0.015)
    cube("PROP_Room_Chair_Seat", (side * 3.55, 0.52, room_z - 0.95), (0.68, 0.10, 0.60), fabric_mat, 0.055)
    cube("PROP_Room_Chair_Back", (side * 3.55, 0.87, room_z - 0.67), (0.68, 0.72, 0.10), wood, 0.045)
    cube("PROP_Room_TV_Frame", (side * 2.32, 1.88, room_z + 0.20), (0.07, 0.62, 1.05), black_metal, 0.025)
    cube("PROP_Room_TV_Screen", (side * 2.275, 1.88, room_z + 0.20), (0.025, 0.53, 0.93), screen_mat, 0.008)

    cube("ENV_Room_Bathroom_Tile", (side * 6.20, 0.018, room_z + 1.64), (2.15, 0.025, 1.78), tile_mat, 0.008)
    cube("ENV_Room_Bathroom_Partition", (side * 6.18, 1.075, room_z + 0.78), (2.32, 2.15, 0.12), plaster, 0.025)
    cube("PROP_Room_Shower_Tray", (side * 5.95, 0.10, room_z + 2.12), (1.55, 0.14, 0.78), porcelain, 0.035)
    cube("PROP_Room_Shower_Glass", (side * 5.20, 1.03, room_z + 2.10), (0.045, 1.78, 0.78), glass, 0.012)
    cube("PROP_Room_Shower_Riser", (side * 5.18, 1.02, room_z + 2.10), (0.07, 1.90, 0.07), brass, 0.012)
    cube("PROP_Room_Toilet_Base", (side * 6.14, 0.24, room_z + 1.48), (0.55, 0.38, 0.62), porcelain, 0.10)
    cube("PROP_Room_Toilet_Cistern", (side * 6.14, 0.68, room_z + 1.16), (0.55, 0.54, 0.18), porcelain, 0.045)
    cube("PROP_Room_Toilet_Seat", (side * 6.14, 0.48, room_z + 1.50), (0.58, 0.09, 0.64), black_metal, 0.035)
    cube("PROP_Room_Vanity", (side * 6.91, 0.38, room_z + 1.62), (0.82, 0.75, 0.54), wood_dark, 0.045)
    cube("PROP_Room_Vanity_Basin", (side * 6.91, 0.80, room_z + 1.62), (0.88, 0.10, 0.62), porcelain, 0.08)
    cube("PROP_Room_Bath_Mirror", (side * 6.91, 1.40, room_z + 1.15), (0.52, 0.045, 0.44), glass, 0.012)
    cube("PROP_Room_Towel_Rail", (side * 6.48, 1.30, room_z + 1.98), (0.38, 0.035, 0.055), brass, 0.012)
    cube("PROP_Room_Towel", (side * 6.48, 1.16, room_z + 1.98), (0.34, 0.24, 0.045), porcelain, 0.02)

    cube("PROP_Room_Air_Conditioner", (center_x, 2.72, room_z - 2.30), (0.86, 0.30, 0.34), porcelain, 0.035)
    cube("PROP_Room_Air_Conditioner_Vent", (center_x, 2.62, room_z - 2.30), (0.72, 0.025, 0.08), black_metal, 0.008)
    cube("PROP_Room_Picture_Frame", (side * 7.22, 2.12, room_z + 1.48), (0.075, 0.78, 0.68), wood_dark, 0.025)
    cube("PROP_Room_Picture_Canvas", (side * 7.175, 2.12, room_z + 1.48), (0.025, 0.66, 0.56), canvas, 0.008)
    cube("PROP_Room_Picture_Accent", (side * 7.155, 2.18, room_z + 1.38), (0.018, 0.34, 0.18), accent, 0.004)

# Apply modifiers in one batch, then merge static meshes by their authored material.
# This keeps the exported scene light enough for mid-range PCs and fast Godot imports.
bpy.ops.object.select_all(action="DESELECT")
mesh_objects = [obj for obj in bpy.data.objects if obj.type == "MESH"]
for obj in mesh_objects:
    obj.select_set(True)
if mesh_objects:
    bpy.context.view_layer.objects.active = mesh_objects[0]
    bpy.ops.object.convert(target="MESH")

for material in list(bpy.data.materials):
    group = [obj for obj in bpy.data.objects if obj.type == "MESH" and any(slot.material == material for slot in obj.material_slots)]
    if not group:
        continue
    bpy.ops.object.select_all(action="DESELECT")
    for obj in group:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = group[0]
    if len(group) > 1:
        bpy.ops.object.join()
    bpy.context.view_layer.objects.active.name = "MAT_" + material.name
    bpy.context.view_layer.objects.active.select_set(False)

# Convert the Y-up authoring coordinates to Blender Z-up before glTF applies its Y-up export conversion.
# This preserves the Godot scene coordinates instead of turning the corridor on its side.
orientation_fix = Matrix.Rotation(math.radians(90.0), 4, "X")
for obj in list(bpy.data.objects):
    obj.matrix_world = orientation_fix @ obj.matrix_world

# Remove the default collection's orphaned camera/light and export a clean static GLB.
for obj in list(bpy.data.objects):
    if obj.type in {"CAMERA", "LIGHT"}:
        bpy.data.objects.remove(obj, do_unlink=True)

bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(
    filepath=OUTPUT,
    export_format="GLB",
    export_apply=True,
    export_materials="EXPORT",
    export_cameras=False,
    export_lights=False,
    export_yup=True
)
print("MOTEL_CORRIDOR_GLB", OUTPUT, os.path.getsize(OUTPUT))
