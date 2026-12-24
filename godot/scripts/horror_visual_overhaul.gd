extends Node3D

const SURFACE_ATLAS: Texture2D = preload("res://assets/motel_surface_atlas.jpg")

var wall_material: ShaderMaterial
var floor_material: ShaderMaterial
var carpet_material: ShaderMaterial
var wood_material: ShaderMaterial
var fabric_material: ShaderMaterial
var curtain_material: ShaderMaterial
var ceiling_material: ShaderMaterial
var trim_material: StandardMaterial3D
var brass_material: StandardMaterial3D
var glass_material: StandardMaterial3D
var window_glass_material: StandardMaterial3D
var night_sky_material: StandardMaterial3D
var night_silhouette_material: StandardMaterial3D
var night_window_light_material: StandardMaterial3D
var security_camera_material: StandardMaterial3D
var security_lens_material: StandardMaterial3D
var lamp_material: StandardMaterial3D
var flicker_lights: Array[OmniLight3D] = []
var flicker_time: float = 0.0
var graphics_quality: String = "medium"
var motel_root: Node3D

const SURFACE_SHADER := """
shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;

uniform vec4 base_color : source_color = vec4(0.28, 0.24, 0.18, 1.0);
uniform int surface_type = 0;
uniform float detail_scale = 1.0;
uniform sampler2D surface_atlas : source_color, filter_linear_mipmap, repeat_disable;
uniform vec4 atlas_rect = vec4(0.01, 0.01, 0.48, 0.48);
uniform bool use_surface_atlas = true;

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 345.45));
	p += dot(p, p + 34.345);
	return fract(p.x * p.y);
}

float value_noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	float a = hash21(i);
	float b = hash21(i + vec2(1.0, 0.0));
	float c = hash21(i + vec2(0.0, 1.0));
	float d = hash21(i + vec2(1.0, 1.0));
	return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
	float total = 0.0;
	float amplitude = 0.5;
	for (int i = 0; i < 4; i++) {
		total += value_noise(p) * amplitude;
		p = p * 2.03 + vec2(7.1, 3.7);
		amplitude *= 0.5;
	}
	return total;
}

void fragment() {
	vec2 uv = UV * detail_scale;
	float broad = fbm(uv * 2.4);
	float mid = fbm(uv * 19.0);
	float grain = hash21(floor(uv * 420.0));
	float stain = smoothstep(0.48, 0.82, fbm(uv * vec2(5.0, 8.0) + vec2(4.0, 1.0)));
	float roughness_noise = fbm(uv * 43.0);
	float bump_noise = fbm(uv * 67.0);
	vec3 col = base_color.rgb;
	float surface_height = broad * 0.035 + mid * 0.02 + bump_noise * 0.008;
	float bump_strength = 0.28;
	float roughness_base = 0.93;
	float roughness_span = 0.05;
	if (use_surface_atlas) {
		vec2 local_uv = fract(uv);
		vec2 atlas_uv = atlas_rect.xy + local_uv * atlas_rect.zw;
		vec3 sampled_surface = texture(surface_atlas, atlas_uv).rgb;
		sampled_surface = min(sampled_surface * 1.22, vec3(1.0));
		col = mix(base_color.rgb, sampled_surface, 0.78);
	}

	if (surface_type == 0) {
		// Old wallpaper: nicotine stains, faded floral repeats and worn patches.
		float motif = pow(max(0.0, sin(uv.x * 23.0) * sin(uv.y * 19.0)), 8.0);
		float vine = abs(sin(uv.x * 11.5 + sin(uv.y * 5.0) * 0.8));
		col *= 0.70 + broad * 0.43 + mid * 0.10;
		col *= 1.0 - stain * 0.34;
		col += vec3(0.055, 0.043, 0.023) * motif * 0.23;
		col *= 0.94 + vine * 0.045;
		surface_height = broad * 0.075 + mid * 0.055 + bump_noise * 0.012 - stain * 0.045 + motif * 0.012;
		bump_strength = 0.34;
		roughness_base = 0.945;
		roughness_span = 0.045;
	} else if (surface_type == 1) {
		// Worn carpet: dense fibres, faded diamonds and dark traffic lanes.
		float weave = 0.5 + 0.5 * sin(uv.x * 360.0 + sin(uv.y * 170.0) * 0.7);
		float diamond = abs(fract((uv.x + uv.y) * 9.0) - 0.5);
		float edge = smoothstep(0.02, 0.20, diamond);
		col *= 0.66 + broad * 0.43 + weave * 0.12 + grain * 0.06;
		col *= 0.78 + edge * 0.22;
		col *= 1.0 - stain * 0.40;
		surface_height = broad * 0.035 + mid * 0.026 + bump_noise * 0.009 + grain * 0.007;
		bump_strength = 0.18;
		roughness_base = 0.985;
		roughness_span = 0.012;
	} else if (surface_type == 2) {
		// Aged timber with long grain and rubbed edges.
		float lines = 0.5 + 0.5 * sin(uv.y * 170.0 + fbm(uv * vec2(7.0, 2.0)) * 13.0);
		float scratches = smoothstep(0.93, 0.995, hash21(floor(uv * vec2(48.0, 180.0))));
		col *= 0.69 + broad * 0.35 + lines * 0.14;
		col += vec3(0.065, 0.035, 0.014) * scratches;
		col *= 1.0 - stain * 0.20;
		surface_height = broad * 0.04 + lines * 0.02 + bump_noise * 0.016 + scratches * 0.045 - stain * 0.025;
		bump_strength = 0.42;
		roughness_base = 0.82;
		roughness_span = 0.12;
	} else if (surface_type == 3) {
		// Ceiling: old paint with water damage and fine plaster grain.
		float crack = 1.0 - smoothstep(0.0, 0.018, abs(fbm(uv * 31.0) - 0.49));
		col *= 0.70 + broad * 0.45 + grain * 0.04;
		col *= 1.0 - stain * 0.38;
		col *= 1.0 - crack * 0.13;
		surface_height = broad * 0.065 + mid * 0.02 + bump_noise * 0.018 + crack * 0.07 - stain * 0.04;
		bump_strength = 0.38;
		roughness_base = 0.955;
		roughness_span = 0.04;
	} else {
		// Upholstery and mattresses.
		float thread = 0.5 + 0.5 * sin((uv.x + uv.y) * 280.0);
		col *= 0.72 + broad * 0.38 + thread * 0.10 + grain * 0.035;
		col *= 1.0 - stain * 0.22;
		surface_height = broad * 0.03 + thread * 0.025 + bump_noise * 0.009 - stain * 0.02;
		bump_strength = 0.20;
		roughness_base = 0.94;
		roughness_span = 0.04;
	}

	col *= 0.94 + grain * 0.075;
	ALBEDO = clamp(col, vec3(0.006), vec3(0.88));

	// Derivative-based bump mapping keeps the shader self-contained while making
	// stains, carpet fibres, wood grain and plaster cracks react to real lights.
	vec3 base_normal = normalize(NORMAL);
	vec3 position_dx = dFdx(VERTEX);
	vec3 position_dy = dFdy(VERTEX);
	vec3 r1 = cross(position_dy, base_normal);
	vec3 r2 = cross(base_normal, position_dx);
	float determinant = dot(position_dx, r1);
	float determinant_sign = determinant < 0.0 ? -1.0 : 1.0;
	vec3 surface_gradient = determinant_sign * (dFdx(surface_height) * r1 + dFdy(surface_height) * r2);
	NORMAL = normalize(max(abs(determinant), 0.0001) * base_normal - surface_gradient * bump_strength);

	ROUGHNESS = clamp(roughness_base + (roughness_noise - 0.5) * roughness_span + stain * 0.025, 0.68, 1.0);
	AO = clamp(1.0 - stain * 0.16, 0.76, 1.0);
	AO_LIGHT_AFFECT = 0.10;
	SPECULAR = 0.18;
}
"""

const POST_SHADER := """
shader_type canvas_item;
uniform sampler2D screen_texture : hint_screen_texture, repeat_disable, filter_linear;

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 345.45));
	p += dot(p, p + 34.345);
	return fract(p.x * p.y);
}

void fragment() {
	vec2 uv = SCREEN_UV;
	vec3 scene = texture(screen_texture, uv).rgb;
	float radius = length((uv - vec2(0.5)) * vec2(1.0, 0.78));
	float vignette = 1.0 - smoothstep(0.22, 0.76, radius) * 0.43;
	float grain = hash21(floor(uv * vec2(1280.0, 720.0)) + floor(TIME * 22.0)) - 0.5;
	float scanline = sin(uv.y * 720.0) * 0.003;
	scene *= vignette;
	scene += vec3(grain * 0.025 + scanline);
	scene = pow(max(scene, vec3(0.0)), vec3(0.96));
	COLOR = vec4(scene, 1.0);
}
"""

func _ready() -> void:
	call_deferred("_apply_overhaul")

func _process(delta: float) -> void:
	flicker_time += delta
	for index in range(flicker_lights.size()):
		var lamp := flicker_lights[index]
		if not is_instance_valid(lamp):
			continue
		var pulse := 0.965 + sin(flicker_time * (1.4 + index * 0.17) + index) * 0.025
		if sin(flicker_time * 7.0 + index * 3.0) > 0.998:
			pulse *= 0.72
		lamp.light_energy = lamp.get_meta("base_energy", 0.42) * pulse

func _apply_overhaul() -> void:
	var motel := get_parent()
	if not is_instance_valid(motel):
		return
	motel_root = motel as Node3D
	_load_graphics_quality()
	_create_materials()
	_style_existing_geometry(motel)
	_style_environment(motel)
	_add_corridor_details(motel)
	_add_room_details(motel)
	_add_post_processing(motel)
	_style_hud(motel)
	_apply_quality_settings()

func _create_materials() -> void:
	wall_material = _surface_material(Color(0.34, 0.29, 0.21), 0, 2.8)
	floor_material = _surface_material(Color(0.17, 0.145, 0.112), 2, 5.0)
	carpet_material = _surface_material(Color(0.22, 0.055, 0.043), 1, 5.0)
	wood_material = _surface_material(Color(0.19, 0.105, 0.057), 2, 3.0)
	ceiling_material = _surface_material(Color(0.19, 0.18, 0.145), 3, 3.0)
	fabric_material = _surface_material(Color(0.31, 0.27, 0.21), 4, 3.0)
	curtain_material = _surface_material(Color(0.105, 0.043, 0.038), 4, 2.4)

	trim_material = StandardMaterial3D.new()
	trim_material.albedo_color = Color(0.105, 0.069, 0.044)
	trim_material.roughness = 0.9

	brass_material = StandardMaterial3D.new()
	brass_material.albedo_color = Color(0.34, 0.235, 0.105)
	brass_material.metallic = 0.42
	brass_material.roughness = 0.55

	glass_material = StandardMaterial3D.new()
	glass_material.albedo_color = Color(0.035, 0.065, 0.082)
	glass_material.roughness = 0.22
	glass_material.metallic = 0.1
	glass_material.emission_enabled = true
	glass_material.emission = Color(0.018, 0.035, 0.052)
	glass_material.emission_energy_multiplier = 0.32

	window_glass_material = StandardMaterial3D.new()
	window_glass_material.albedo_color = Color(0.38, 0.48, 0.52, 0.19)
	window_glass_material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	window_glass_material.roughness = 0.16
	window_glass_material.metallic = 0.04
	window_glass_material.emission_enabled = true
	window_glass_material.emission = Color(0.018, 0.036, 0.05)
	window_glass_material.emission_energy_multiplier = 0.24

	night_sky_material = StandardMaterial3D.new()
	night_sky_material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	night_sky_material.albedo_color = Color(0.012, 0.022, 0.036)
	night_sky_material.emission_enabled = true
	night_sky_material.emission = Color(0.018, 0.034, 0.058)
	night_sky_material.emission_energy_multiplier = 0.34

	night_silhouette_material = StandardMaterial3D.new()
	night_silhouette_material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	night_silhouette_material.albedo_color = Color(0.006, 0.009, 0.013)
	night_silhouette_material.roughness = 1.0

	night_window_light_material = StandardMaterial3D.new()
	night_window_light_material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	night_window_light_material.albedo_color = Color(0.30, 0.23, 0.12)
	night_window_light_material.emission_enabled = true
	night_window_light_material.emission = Color(0.26, 0.15, 0.055)
	night_window_light_material.emission_energy_multiplier = 0.6

	security_camera_material = StandardMaterial3D.new()
	security_camera_material.albedo_color = Color(0.035, 0.042, 0.042)
	security_camera_material.roughness = 0.72
	security_camera_material.metallic = 0.12

	security_lens_material = StandardMaterial3D.new()
	security_lens_material.albedo_color = Color(0.012, 0.035, 0.048)
	security_lens_material.roughness = 0.16
	security_lens_material.metallic = 0.22
	security_lens_material.emission_enabled = true
	security_lens_material.emission = Color(0.008, 0.025, 0.04)
	security_lens_material.emission_energy_multiplier = 0.25

	lamp_material = StandardMaterial3D.new()
	lamp_material.albedo_color = Color(0.94, 0.70, 0.39)
	lamp_material.emission_enabled = true
	lamp_material.emission = Color(1.0, 0.48, 0.17)
	lamp_material.emission_energy_multiplier = 1.25
	lamp_material.roughness = 0.6

func _surface_material(color: Color, kind: int, repeat: float) -> ShaderMaterial:
	var shader := Shader.new()
	shader.code = SURFACE_SHADER
	var material := ShaderMaterial.new()
	material.shader = shader
	material.set_shader_parameter("base_color", color)
	material.set_shader_parameter("surface_type", kind)
	material.set_shader_parameter("detail_scale", repeat)
	material.set_shader_parameter("surface_atlas", SURFACE_ATLAS)
	material.set_shader_parameter("use_surface_atlas", kind < 4)
	var atlas_rect := Vector4(0.01, 0.01, 0.48, 0.48)
	match kind:
		1:
			atlas_rect = Vector4(0.01, 0.51, 0.48, 0.48)
		2:
			atlas_rect = Vector4(0.51, 0.51, 0.48, 0.48)
		3:
			atlas_rect = Vector4(0.51, 0.01, 0.48, 0.48)
	material.set_shader_parameter("atlas_rect", atlas_rect)
	return material

func _style_existing_geometry(root: Node) -> void:
	var nodes: Array[Node] = [root]
	while not nodes.is_empty():
		var current: Node = nodes.pop_back()
		for child in current.get_children():
			nodes.append(child)
		if not current is MeshInstance3D:
			continue
		var mesh_instance := current as MeshInstance3D
		var object_name := str(mesh_instance.name)
		var parent_name := str(mesh_instance.get_parent().name) if mesh_instance.get_parent() else ""
		var key := (object_name + " " + parent_name).to_lower()

		if "ковров" in key or "ковёр" in key:
			mesh_instance.material_override = carpet_material
		elif "штора" in key or "одеяло" in key:
			mesh_instance.material_override = curtain_material
		elif "покрывал" in key or "матрас" in key or "подушка" in key:
			mesh_instance.material_override = fabric_material
		elif "потолок" in key:
			mesh_instance.material_override = ceiling_material
		elif "монитор" in key or "экран" in key:
			mesh_instance.material_override = glass_material
		elif "журнал" in key or "лист_журнала" in key or "телефон_клавиши" in key:
			mesh_instance.material_override = fabric_material
		elif "ручка" in key or "замок" in key or "звонок" in key or "лампы" in key or "лампы" in object_name.to_lower():
			mesh_instance.material_override = brass_material
		elif "абажур" in key:
			mesh_instance.material_override = lamp_material
		elif "кресло" in key:
			mesh_instance.material_override = fabric_material
		elif "ресепшен" in key or "стойка" in key or "столешница" in key or "ящик_ресепшен" in key or "кассовая_коробка" in key:
			mesh_instance.material_override = wood_material
		elif "стена" in key:
			mesh_instance.material_override = wall_material
		elif "коридор_пол" in key or "номер_" in key and "_пол" in key:
			mesh_instance.material_override = floor_material
		elif "дверь_" in parent_name.to_lower() or "кровать" in key or "тумба" in key:
			mesh_instance.material_override = wood_material

		mesh_instance.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON

func _style_environment(root: Node) -> void:
	var worlds := root.find_children("*", "WorldEnvironment", true, false)
	for world_node in worlds:
		var world := world_node as WorldEnvironment
		if not is_instance_valid(world) or world.environment == null:
			continue
		var environment := world.environment
		environment.background_color = Color(0.009, 0.012, 0.014)
		environment.ambient_light_color = Color(0.31, 0.30, 0.25)
		environment.ambient_light_energy = 0.22
		environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC
		environment.tonemap_exposure = 0.88
		environment.tonemap_white = 1.18
		environment.adjustment_enabled = true
		environment.adjustment_brightness = 0.94
		environment.adjustment_contrast = 1.14
		environment.adjustment_saturation = 0.68
		environment.fog_enabled = true
		environment.fog_light_color = Color(0.17, 0.19, 0.20)
		environment.fog_sky_affect = 0.0

	var lights := root.find_children("*", "OmniLight3D", true, false)
	for index in range(lights.size()):
		var lamp := lights[index] as OmniLight3D
		if not is_instance_valid(lamp):
			continue
		if lamp.omni_range >= 3.5:
			lamp.shadow_enabled = false
			lamp.light_energy *= 0.86
			lamp.light_color = Color(1.0, 0.67, 0.39)
			lamp.set_meta("base_energy", lamp.light_energy)
			flicker_lights.append(lamp)

	var directional := root.find_children("*", "DirectionalLight3D", true, false)
	for node in directional:
		var sun := node as DirectionalLight3D
		sun.light_energy = 0.16
		sun.light_color = Color(0.42, 0.49, 0.59)

	_apply_quality_settings()


func _load_graphics_quality() -> void:
	var config := ConfigFile.new()
	if config.load("user://motel_settings.cfg") == OK:
		graphics_quality = str(config.get_value("display", "graphics_quality", "medium"))
	if not ["low", "medium", "high"].has(graphics_quality):
		graphics_quality = "medium"


func set_graphics_quality(value: String) -> void:
	if not ["low", "medium", "high"].has(value):
		return
	graphics_quality = value
	_apply_quality_settings()


func _quality_shadow_limit() -> int:
	match graphics_quality:
		"low":
			return 0
		"high":
			return 4
	return 2


func _apply_quality_settings() -> void:
	if not is_instance_valid(motel_root):
		return
	var high_quality := graphics_quality == "high"
	var low_quality := graphics_quality == "low"
	var worlds := motel_root.find_children("*", "WorldEnvironment", true, false)
	for world_node in worlds:
		var world := world_node as WorldEnvironment
		if world.environment == null:
			continue
		var environment := world.environment
		environment.glow_enabled = not low_quality
		environment.glow_intensity = 0.30 if high_quality else 0.22
		environment.glow_bloom = 0.05 if high_quality else 0.035
		environment.fog_density = 0.010 if low_quality else (0.018 if high_quality else 0.014)
		environment.ambient_light_energy = 0.20 if low_quality else (0.24 if high_quality else 0.22)

	var shadow_slots := 0
	var shadow_limit := _quality_shadow_limit()
	var lights := motel_root.find_children("*", "OmniLight3D", true, false)
	for light_node in lights:
		var lamp := light_node as OmniLight3D
		if lamp.omni_range < 3.5:
			lamp.shadow_enabled = false
			continue
		lamp.shadow_enabled = shadow_slots < shadow_limit
		if lamp.shadow_enabled:
			shadow_slots += 1

func _add_corridor_details(root: Node3D) -> void:
	# Continuous skirting and upper timber trim give the corridor a finished scale.
	_add_box(root, "Плинтус_Л", Vector3(0.085, 0.20, 21.7), Vector3(-2.08, 0.11, 0.0), wood_material)
	_add_box(root, "Плинтус_П", Vector3(0.085, 0.20, 21.7), Vector3(2.08, 0.11, 0.0), wood_material)
	_add_box(root, "Верхний_карниз_Л", Vector3(0.11, 0.14, 21.7), Vector3(-2.08, 2.91, 0.0), trim_material)
	_add_box(root, "Верхний_карниз_П", Vector3(0.11, 0.14, 21.7), Vector3(2.08, 2.91, 0.0), trim_material)
	_add_box(root, "Поручень_Л", Vector3(0.09, 0.07, 21.7), Vector3(-2.075, 1.04, 0.0), brass_material)
	_add_box(root, "Поручень_П", Vector3(0.09, 0.07, 21.7), Vector3(2.075, 1.04, 0.0), brass_material)

	for z in [-8.0, -4.0, 0.0, 4.0, 8.0]:
		_add_box(root, "Балка_Потолка", Vector3(4.25, 0.13, 0.16), Vector3(0.0, 3.02, z), trim_material)

	# Exposed old utility pipes run above the lamps.
	for side in [-1.0, 1.0]:
		var pipe := MeshInstance3D.new()
		pipe.name = "Старая_труба"
		var cylinder := CylinderMesh.new()
		cylinder.top_radius = 0.042
		cylinder.bottom_radius = 0.055
		cylinder.height = 21.0
		pipe.mesh = cylinder
		pipe.material_override = brass_material
		pipe.position = Vector3(side * 1.88, 2.79, 0.0)
		pipe.rotation.x = PI * 0.5
		root.add_child(pipe)

	# Door casings and a small wall light at each end of the hall.
	var door_data: Array[Dictionary] = [
		{"number": "01", "side": -1.0, "z": 7.5},
		{"number": "02", "side": 1.0, "z": 3.5},
		{"number": "03", "side": -1.0, "z": -0.5},
		{"number": "04", "side": 1.0, "z": -4.5},
		{"number": "05", "side": -1.0, "z": -8.5}
	]
	for data in door_data:
		var side := float(data["side"])
		var z := float(data["z"])
		var x := side * 2.055
		_add_box(root, "Дверная_обналичка", Vector3(0.13, 2.34, 0.095), Vector3(x, 1.16, z - 0.89), wood_material)
		_add_box(root, "Дверная_обналичка", Vector3(0.13, 2.34, 0.095), Vector3(x, 1.16, z + 0.89), wood_material)
		_add_box(root, "Верх_дверной_рамы", Vector3(0.13, 0.13, 1.86), Vector3(x, 2.31, z), wood_material)
		_add_box(root, "Защита_двери", Vector3(0.045, 0.26, 0.72), Vector3(x, 0.26, z), brass_material)
		var peephole := _add_cylinder(root, "Глазок_двери", 0.038, 0.035, brass_material, Vector3(x, 1.68, z - 0.18))
		peephole.rotation.z = PI * 0.5

	for side in [-1.0, 1.0]:
		_add_wall_lamp(root, Vector3(side * 2.0, 2.15, -5.8 + side * 0.4))
		_add_wall_lamp(root, Vector3(side * 2.0, 2.15, 5.6 - side * 0.4))

	_add_security_camera(root, "Камера_Коридор_Вход", Vector3(1.72, 2.78, 10.15), Vector3(0.0, 1.15, 0.0))
	_add_security_camera(root, "Камера_Коридор_Дальняя", Vector3(-1.72, 2.78, -10.15), Vector3(0.0, 1.15, 0.0))

	# Service equipment on empty wall segments, away from the guest doors.
	for side in [-1.0, 1.0]:
		var service_positions: Array[float] = []
		if side < 0.0:
			service_positions.append(-5.0)
			service_positions.append(4.0)
		else:
			service_positions.append(-8.0)
			service_positions.append(7.0)
		for service_z in service_positions:
			_add_box(root, "Электрощит_мотеля", Vector3(0.12, 0.62, 0.46),
				Vector3(side * 2.08, 1.43, service_z), trim_material)
			_add_box(root, "Крышка_электрощита", Vector3(0.035, 0.48, 0.34),
				Vector3(side * 2.005, 1.43, service_z), wood_material)
			_add_box(root, "Замок_электрощита", Vector3(0.045, 0.085, 0.055),
				Vector3(side * 1.98, 1.43, service_z), brass_material)

	# Recessed ventilation grilles add small readable ceiling details.
	for vent_z in [-6.0, -2.0, 2.0, 6.0]:
		_add_box(root, "Вентиляционная_решётка", Vector3(0.76, 0.035, 0.42),
			Vector3(0.0, 3.08, vent_z), trim_material)
		for slat in range(5):
			_add_box(root, "Ламель_вентиляции", Vector3(0.66, 0.012, 0.025),
				Vector3(0.0, 3.105, vent_z - 0.14 + float(slat) * 0.07), brass_material)

func _add_wall_lamp(root: Node3D, pos: Vector3) -> void:
	_add_box(root, "Бра_основание", Vector3(0.10, 0.34, 0.24), pos + Vector3(-signf(pos.x) * 0.03, 0.0, 0.0), trim_material)
	_add_box(root, "Бра_свет", Vector3(0.14, 0.22, 0.34), pos + Vector3(-signf(pos.x) * 0.11, 0.0, 0.0), lamp_material)
	var light := OmniLight3D.new()
	light.name = "Тёплый_свет_бра"
	light.position = pos + Vector3(-signf(pos.x) * 0.22, 0.0, 0.0)
	light.light_color = Color(1.0, 0.55, 0.28)
	light.light_energy = 0.25
	light.omni_range = 3.2
	light.shadow_enabled = false
	root.add_child(light)
	light.set_meta("base_energy", light.light_energy)
	flicker_lights.append(light)

func _add_room_details(root: Node3D) -> void:
	var rooms: Array[Dictionary] = [
		{"number": "01", "side": -1.0, "z": 7.5},
		{"number": "02", "side": 1.0, "z": 3.5},
		{"number": "03", "side": -1.0, "z": -0.5},
		{"number": "04", "side": 1.0, "z": -4.5},
		{"number": "05", "side": -1.0, "z": -8.5}
	]
	for data in rooms:
		var number := str(data["number"])
		var side := float(data["side"])
		var z := float(data["z"])
		# Aged wardrobe, low dresser and a simple chair: functional motel-room dressing.
		_add_box(root, "Шкаф_" + number, Vector3(0.92, 2.10, 0.72), Vector3(side * 6.55, 1.05, z + 1.78), wood_material)
		_add_box(root, "Дверца_шкафа_" + number, Vector3(0.055, 1.92, 0.31), Vector3(side * 6.28, 1.05, z + 1.78), trim_material)
		_add_box(root, "Дверца_шкафа_" + number, Vector3(0.055, 1.92, 0.31), Vector3(side * 6.81, 1.05, z + 1.78), trim_material)
		_add_box(root, "Ручка_шкафа_" + number, Vector3(0.035, 0.10, 0.035), Vector3(side * 6.38, 1.0, z + 1.78), brass_material)
		_add_box(root, "Комод_" + number, Vector3(0.85, 0.72, 0.46), Vector3(side * 4.30, 0.38, z + 1.72), wood_material)
		_add_box(root, "Столешница_комода_" + number, Vector3(0.93, 0.07, 0.53), Vector3(side * 4.30, 0.78, z + 1.72), trim_material)
		_add_box(root, "Стул_сиденье_" + number, Vector3(0.52, 0.12, 0.52), Vector3(side * 4.15, 0.52, z - 1.75), wood_material)
		_add_box(root, "Стул_спинка_" + number, Vector3(0.52, 0.62, 0.10), Vector3(side * 4.15, 0.87, z - 2.0), wood_material)

		for leg_x in [-0.20, 0.20]:
			for leg_z in [-0.20, 0.20]:
				_add_box(root, "Ножка_стула", Vector3(0.055, 0.50, 0.055),
					Vector3(side * 4.15 + leg_x, 0.25, z - 1.75 + leg_z), trim_material)

		# A real window opening looks onto a quiet, abstract night skyline.
		var window_x := side * 6.10
		var window_z := z + 2.43
		var exterior_z := z + 2.55 + 0.20
		var night_panel := _add_box(root, "Ночная_панорама_" + number, Vector3(1.32, 0.98, 0.025),
			Vector3(window_x, 1.92, exterior_z), night_sky_material)
		night_panel.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

		# Distant low-rise silhouettes and a few warm windows; purely environmental dressing.
		var skyline: Array[Dictionary] = [
			{"offset": -0.49, "width": 0.30, "height": 0.42},
			{"offset": -0.18, "width": 0.22, "height": 0.30},
			{"offset": 0.16, "width": 0.25, "height": 0.48},
			{"offset": 0.47, "width": 0.28, "height": 0.34}
		]
		for building in skyline:
			var building_height := float(building["height"])
			var building_mesh := _add_box(root, "Ночной_силуэт_" + number,
				Vector3(float(building["width"]), building_height, 0.035),
				Vector3(window_x + float(building["offset"]), 1.41 + building_height * 0.5, exterior_z - 0.03),
				night_silhouette_material)
			building_mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

		var tree_mesh := _add_cone(root, "Ночное_дерево_" + number, 0.15, 0.58, night_silhouette_material,
			Vector3(window_x - 0.46, 1.70, exterior_z - 0.06))
		tree_mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		var moon_mesh := _add_sphere(root, "Лунный_свет_" + number, 0.075, night_window_light_material,
			Vector3(window_x + 0.36, 2.23, exterior_z - 0.075))
		moon_mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		_add_box(root, "Дальний_огонёк_" + number, Vector3(0.055, 0.07, 0.012),
			Vector3(window_x - 0.16, 1.67, exterior_z - 0.075), night_window_light_material)
		_add_box(root, "Дальний_огонёк_" + number, Vector3(0.045, 0.055, 0.012),
			Vector3(window_x + 0.17, 1.73, exterior_z - 0.075), night_window_light_material)

		var glass_pane := _add_box(root, "Оконное_стекло_" + number, Vector3(1.35, 1.02, 0.035),
			Vector3(window_x, 1.92, window_z), window_glass_material)
		glass_pane.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

		var cold_fill := OmniLight3D.new()
		cold_fill.name = "Холодный_свет_из_окна_" + number
		cold_fill.position = Vector3(window_x, 1.95, exterior_z - 0.20)
		cold_fill.light_color = Color(0.38, 0.52, 0.72)
		cold_fill.light_energy = 0.11
		cold_fill.omni_range = 3.1
		cold_fill.shadow_enabled = false
		root.add_child(cold_fill)
		_add_box(root, "Оконная_рама_" + number, Vector3(0.10, 1.18, 0.10),
			Vector3(window_x - 0.70, 1.92, window_z - 0.025), wood_material)
		_add_box(root, "Оконная_рама_" + number, Vector3(0.10, 1.18, 0.10),
			Vector3(window_x + 0.70, 1.92, window_z - 0.025), wood_material)
		_add_box(root, "Оконная_рама_" + number, Vector3(1.42, 0.10, 0.10),
			Vector3(window_x, 2.48, window_z - 0.025), wood_material)
		_add_box(root, "Оконная_рама_" + number, Vector3(1.42, 0.10, 0.10),
			Vector3(window_x, 1.36, window_z - 0.025), wood_material)
		_add_box(root, "Перекладина_окна_" + number, Vector3(0.06, 1.0, 0.05),
			Vector3(window_x, 1.92, window_z - 0.05), brass_material)

		# Bedside lamp is decorative; it adds a visible practical light source.
		_add_cylinder(root, "Основание_настольной_лампы", 0.15, 0.045, brass_material,
			Vector3(side * 6.62, 0.91, z + 1.45))
		_add_cylinder(root, "Абажур_настольной_лампы", 0.09, 0.22, lamp_material,
			Vector3(side * 6.62, 1.04, z + 1.45))
		var bedside := OmniLight3D.new()
		bedside.position = Vector3(side * 6.62, 1.14, z + 1.45)
		bedside.light_color = Color(1.0, 0.56, 0.30)
		bedside.light_energy = 0.18
		bedside.omni_range = 2.8
		bedside.shadow_enabled = false
		root.add_child(bedside)

		# Picture frames are abstract and contain no story or readable text.
		_add_box(root, "Рамка_картины_" + number, Vector3(0.07, 0.72, 0.90),
			Vector3(side * 7.22, 2.10, z + 0.80), trim_material)
		_add_box(root, "Полотно_картины_" + number, Vector3(0.035, 0.58, 0.76),
			Vector3(side * 7.175, 2.10, z + 0.80), fabric_material)

		_add_security_camera(root, "Камера_Номер_" + number,
			Vector3(side * 6.85, 2.55, z + 1.60), Vector3(side * 4.55, 1.0, z - 0.60))

		# Bedding, curtains and everyday room objects add scale and lived-in detail.
		_add_box(root, "Изголовье_" + number, Vector3(0.18, 0.88, 1.52),
			Vector3(side * 6.58, 0.78, z - 0.55), wood_material)
		_add_box(root, "Подушка_" + number, Vector3(0.76, 0.14, 0.46),
			Vector3(side * 5.55, 0.67, z - 1.0), fabric_material)
		_add_box(root, "Шов_подушки_" + number, Vector3(0.56, 0.014, 0.014),
			Vector3(side * 5.55, 0.744, z - 1.0), trim_material)
		_add_box(root, "Сложенное_одеяло_" + number, Vector3(1.72, 0.09, 0.34),
			Vector3(side * 5.55, 0.68, z - 0.02), curtain_material)

		# A dark curtain frame breaks up the flat window opening.
		_add_box(root, "Штора_Л_" + number, Vector3(0.34, 1.05, 0.09),
			Vector3(window_x - 0.53, 1.91, window_z - 0.08), curtain_material)
		_add_box(root, "Штора_П_" + number, Vector3(0.34, 1.05, 0.09),
			Vector3(window_x + 0.53, 1.91, window_z - 0.08), curtain_material)
		_add_box(root, "Карниз_штор_" + number, Vector3(1.62, 0.035, 0.035),
			Vector3(window_x, 2.52, window_z - 0.08), brass_material)

		# Simple telephone and waste bin are decorative, with no narrative interaction.
		_add_box(root, "Телефон_" + number, Vector3(0.24, 0.075, 0.17),
			Vector3(side * 4.30, 0.86, z + 1.69), trim_material)
		_add_box(root, "Динамик_телефона_" + number, Vector3(0.16, 0.025, 0.10),
			Vector3(side * 4.30, 0.908, z + 1.69), brass_material)
		_add_cylinder(root, "Корзина_" + number, 0.16, 0.34, trim_material,
			Vector3(side * 4.96, 0.18, z + 1.93))

func _add_box(root: Node3D, node_name: String, size: Vector3, pos: Vector3, material: Material) -> MeshInstance3D:
	return _make_box(root, node_name, size, pos, material)

func _make_box(root: Node3D, node_name: String, size: Vector3, pos: Vector3, material: Material) -> MeshInstance3D:
	var mesh := BoxMesh.new()
	mesh.size = size
	var instance := MeshInstance3D.new()
	instance.name = node_name
	instance.mesh = mesh
	instance.material_override = material
	instance.position = pos
	instance.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	root.add_child(instance)
	return instance

func _add_cylinder(root: Node3D, node_name: String, radius: float, height: float, material: Material, pos: Vector3) -> MeshInstance3D:
	var mesh := CylinderMesh.new()
	mesh.top_radius = radius
	mesh.bottom_radius = radius * 1.12
	mesh.height = height
	var instance := MeshInstance3D.new()
	instance.name = node_name
	instance.mesh = mesh
	instance.material_override = material
	instance.position = pos
	root.add_child(instance)
	return instance

func _add_cone(root: Node3D, node_name: String, radius: float, height: float, material: Material, pos: Vector3) -> MeshInstance3D:
	var mesh := CylinderMesh.new()
	mesh.top_radius = 0.008
	mesh.bottom_radius = radius
	mesh.height = height
	mesh.radial_segments = 5
	var instance := MeshInstance3D.new()
	instance.name = node_name
	instance.mesh = mesh
	instance.material_override = material
	instance.position = pos
	root.add_child(instance)
	return instance

func _add_sphere(root: Node3D, node_name: String, radius: float, material: Material, pos: Vector3) -> MeshInstance3D:
	var mesh := SphereMesh.new()
	mesh.radius = radius
	mesh.height = radius * 2.0
	mesh.radial_segments = 12
	mesh.rings = 8
	var instance := MeshInstance3D.new()
	instance.name = node_name
	instance.mesh = mesh
	instance.material_override = material
	instance.position = pos
	root.add_child(instance)
	return instance

func _add_security_camera(root: Node3D, node_name: String, pos: Vector3, target: Vector3) -> void:
	var mount := Node3D.new()
	mount.name = node_name
	mount.position = pos
	root.add_child(mount)
	mount.look_at(target, Vector3.UP)
	_add_box(mount, node_name + "_Корпус", Vector3(0.28, 0.12, 0.18), Vector3.ZERO, security_camera_material)
	_add_box(mount, node_name + "_Крепление", Vector3(0.08, 0.16, 0.08), Vector3(0.0, 0.10, 0.025), trim_material)
	var lens := _add_sphere(mount, node_name + "_Объектив", 0.047, security_lens_material, Vector3(0.0, 0.0, -0.105))
	lens.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var indicator := _add_sphere(mount, node_name + "_Индикатор", 0.012, night_window_light_material, Vector3(0.105, 0.025, -0.094))
	indicator.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func _add_post_processing(root: Node) -> void:
	var player := root.get_node_or_null("Player")
	if player == null:
		var found := root.get_tree().get_nodes_in_group("player")
		if not found.is_empty():
			player = found[0]
	if player == null:
		return

	var layer := CanvasLayer.new()
	layer.name = "HorrorPostProcessing"
	layer.layer = 0
	player.add_child(layer)

	var overlay := ColorRect.new()
	overlay.name = "FilmGrainAndVignette"
	overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var shader := Shader.new()
	shader.code = POST_SHADER
	var material := ShaderMaterial.new()
	material.shader = shader
	overlay.material = material
	layer.add_child(overlay)


func _style_hud(root: Node) -> void:
	var player := root.get_node_or_null("Player")
	if player == null:
		var players := root.get_tree().get_nodes_in_group("player")
		if not players.is_empty():
			player = players[0]
	if player == null:
		return
	var hud := player.get_node_or_null("HUD") as CanvasLayer
	if hud == null:
		return

	for label_name in ["Objective", "MotelStatus", "Hint", "GuestDecision", "DeathScreen"]:
		var label := hud.get_node_or_null(label_name) as Control
		if label == null:
			continue
		var panel := Panel.new()
		panel.name = label_name + "Frame"
		panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
		panel.anchor_left = label.anchor_left
		panel.anchor_top = label.anchor_top
		panel.anchor_right = label.anchor_right
		panel.anchor_bottom = label.anchor_bottom
		panel.offset_left = label.offset_left - 12.0
		panel.offset_top = label.offset_top - 8.0
		panel.offset_right = label.offset_right + 12.0
		panel.offset_bottom = label.offset_bottom + 8.0
		panel.visible = label.visible

		var style := StyleBoxFlat.new()
		style.bg_color = Color(0.012, 0.015, 0.015, 0.82)
		style.border_color = Color(0.34, 0.27, 0.18, 0.86)
		style.border_width_left = 2
		style.border_width_top = 1
		style.border_width_right = 1
		style.border_width_bottom = 1
		style.corner_radius_top_left = 2
		style.corner_radius_top_right = 2
		style.corner_radius_bottom_left = 2
		style.corner_radius_bottom_right = 2
		style.content_margin_left = 12.0
		style.content_margin_right = 12.0
		style.content_margin_top = 7.0
		style.content_margin_bottom = 7.0
		panel.add_theme_stylebox_override("panel", style)

		hud.add_child(panel)
		hud.move_child(panel, label.get_index())
		label.visibility_changed.connect(_sync_panel_visibility.bind(label, panel))
		label.add_theme_color_override("font_color", Color(0.82, 0.76, 0.64))
		label.add_theme_color_override("font_shadow_color", Color(0.0, 0.0, 0.0, 0.95))
		label.add_theme_constant_override("shadow_offset_x", 2)
		label.add_theme_constant_override("shadow_offset_y", 2)

func _sync_panel_visibility(label: Control, panel: Panel) -> void:
	if is_instance_valid(label) and is_instance_valid(panel):
		panel.visible = label.visible
