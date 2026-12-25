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

def bevel(obj, width=0.025, segments=3):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if width > 0:
        mod = obj.modifiers.new("Soft_Worn_Edges", "BEVEL")
        mod.width = width
        mod.segments = segments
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
