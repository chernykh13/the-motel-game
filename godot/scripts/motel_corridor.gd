extends Node3D

var motel_environment: WorldEnvironment
var night_light: DirectionalLight3D
var day_light: DirectionalLight3D
var shift_visual_tween: Tween
var corridor_art_scene: PackedScene
var corridor_art_available: bool = false

const PLAYER_SCENE := preload("res://scenes/player.tscn")
const DOOR_SCRIPT := preload("res://scripts/interactable_door.gd")
const LIGHT_SWITCH_SCRIPT := preload("res://scripts/room_light_switch.gd")
const DRAWER_SCRIPT := preload("res://scripts/room_drawer.gd")
const SUPPLY_TERMINAL_SCRIPT := preload("res://scripts/supply_shop_terminal.gd")
const SUPPLY_TASK_SCRIPT := preload("res://scripts/supply_maintenance_task.gd")
const WEATHERED_SURFACE_SHADER := preload("res://shaders/weathered_surface.gdshader")
const AMBIENT_AUDIO_SCRIPT := preload("res://scripts/ambient_audio.gd")
const REGISTRATION_TERMINAL_SCRIPT := preload("res://scripts/registration_terminal.gd")
const PATROL_TABLET_SCRIPT := preload("res://scripts/patrol_tablet_pickup.gd")
const WALLPAPER_TEXTURE := preload("res://textures/motel_wallpaper.svg")
const CARPET_TEXTURE := preload("res://textures/motel_carpet.svg")
const WOOD_TEXTURE := preload("res://textures/motel_wood.svg")
const TILE_TEXTURE := preload("res://textures/motel_tile.svg")
const ASPHALT_TEXTURE := preload("res://textures/motel_asphalt.svg")
const CONCRETE_TEXTURE := preload("res://textures/motel_concrete.svg")
const FABRIC_TEXTURE := preload("res://textures/motel_fabric.svg")

const CORRIDOR_HALF_LENGTH: float = 11.0
const ROOM_HALF_DEPTH: float = 2.55
const DOOR_GAP_HALF: float = 0.82

const DOORS: Array[Dictionary] = [
	{"number": "01", "side": -1.0, "z": 7.5},
	{"number": "02", "side": 1.0, "z": 3.5},
	{"number": "03", "side": -1.0, "z": -0.5},
	{"number": "04", "side": 1.0, "z": -4.5},
	{"number": "05", "side": -1.0, "z": -8.5}
]

func _ready() -> void:
	var room_numbers: Array[String] = []
	for door_data in DOORS:
		room_numbers.append(str(door_data["number"]))
	MotelState.initialize_rooms(room_numbers)
	_build_environment()
	MotelState.shift_changed.connect(_on_motel_shift_changed)
	_apply_shift_visuals(MotelState.shift_phase, false)
	_build_corridor()
	_build_corridor_details()
	_build_rooms()
	_build_doors()
	_build_door_details()
	_build_service_room()
	_build_lobby()
	_build_parking_and_exterior()
	_build_dust_particles()
	_spawn_player()
	_build_ambient_audio()
	_start_ambient_animations()
	if OS.get_cmdline_user_args().has("--visual-qa"):
		call_deferred("_run_visual_qa")


func _reset_state_for_visual_qa() -> void:
	MotelState.cash_balance = 500
	MotelState.day_number = 1
	MotelState.shift_phase = "day"
	MotelState.shift_running = false
	MotelState.shift_elapsed_seconds = 0.0
	MotelState.next_arrival_at = 14.0
	MotelState.arrivals_handled = 0
	MotelState.arrival_pending = false
	MotelState.day_income = 0
	MotelState.day_expenses = 0
	MotelState.total_checkins = 0
	MotelState.total_revenue = 0
	MotelState.total_operating_costs = 0
	MotelState.reputation = 50
	MotelState.last_day_number = 0
	MotelState.last_day_income = 0
	MotelState.last_day_expenses = 0
	MotelState.last_day_balance = 500
	MotelState.last_day_checkins = 0
	MotelState.upgrades = {"battery_efficiency": false, "storage_rack": false}
	MotelState.supply_inventory = {
		"flashlight_battery": 1,
		"cleaning_kit": 1,
		"light_bulb": 1,
		"first_aid_kit": 0
	}
	MotelState.completed_supply_tasks = {
		"service_spill": false,
		"service_light": false,
		"room_clean_01": true,
		"room_clean_02": true,
		"room_clean_03": true,
		"room_clean_04": true,
		"room_clean_05": true,
		"parking_cleanup": false
	}
	MotelState.patrol_started = false
	MotelState.patrol_finished = false
	MotelState.patrol_index = 0
	MotelState.rooms.clear()
	var room_numbers: Array[String] = []
	for door_data in DOORS:
		room_numbers.append(str(door_data["number"]))
	MotelState.initialize_rooms(room_numbers)
	MotelState.save_game()


func _run_visual_qa() -> void:
	const output_dir := "/tmp/motel-visual"
	DirAccess.make_dir_recursive_absolute(output_dir)
	DisplayServer.window_set_size(Vector2i(1280, 720))
	_reset_state_for_visual_qa()
	_apply_shift_visuals("day", false)
	await get_tree().create_timer(0.75, true).timeout

	var player := get_node_or_null("Player")
	if not is_instance_valid(player):
		push_error("Visual QA: Player node was not created.")
		get_tree().quit(1)
		return

	var failures: Array[String] = []
	var screenshots := [
		"00-main-menu.png",
		"01-live-motel.png",
		"02-settings.png",
		"03-registration.png",
		"04-supplies.png",
		"05-night-patrol-tablet.png",
		"06-room-interior.png",
		"07-reception-lobby.png"
	]

	await _capture_visual_qa_image(output_dir.path_join(screenshots[0]), failures)
	player.call("_start_game")
	await get_tree().create_timer(0.65, true).timeout
		await _capture_visual_qa_image(output_dir.path_join(screenshots[1]), failures)

	# Capture actual first-person views inside authored spaces, not only UI overlays.
	player.position = Vector3(-3.05, 0.1, 7.5)
	player.rotation.y = PI * 0.5
	await get_tree().create_timer(0.35, true).timeout
	await _capture_visual_qa_image(output_dir.path_join(screenshots[6]), failures)

	player.position = Vector3(0.0, 0.1, 12.0)
	player.rotation.y = PI
	await get_tree().create_timer(0.35, true).timeout
	await _capture_visual_qa_image(output_dir.path_join(screenshots[7]), failures)

	player.position = Vector3(0.0, 0.1, 9.0)
	player.rotation.y = 0.0
	await get_tree().create_timer(0.25, true).timeout

	player.call("_open_pause_menu")
	await get_tree().create_timer(0.35, true).timeout
	player.call("_show_pause_settings", true)
	await get_tree().create_timer(0.35, true).timeout
	await _capture_visual_qa_image(output_dir.path_join(screenshots[2]), failures)
	player.call("_show_pause_settings", false)
	player.call("_resume_game")
	await get_tree().create_timer(0.3, true).timeout

	MotelState.shift_phase = "day"
	MotelState.shift_running = false
	MotelState.arrival_pending = true
	MotelState.arrivals_handled = 0
	_apply_shift_visuals("day", false)
	player.call("_update_patrol_ui")
	player.call("_on_motel_status_changed", MotelState.get_status_summary())
	player.call("open_registration_desk")
	await get_tree().create_timer(0.4, true).timeout
	await _capture_visual_qa_image(output_dir.path_join(screenshots[3]), failures)
	player.call("_close_registration_desk")
	await get_tree().create_timer(0.25, true).timeout

	player.call("open_supply_shop")
	await get_tree().create_timer(0.4, true).timeout
	await _capture_visual_qa_image(output_dir.path_join(screenshots[4]), failures)
	player.call("_close_supply_shop")
	await get_tree().create_timer(0.25, true).timeout

	MotelState.shift_phase = "night"
	MotelState.shift_running = false
	MotelState.arrival_pending = false
	MotelState.patrol_started = false
	MotelState.patrol_finished = false
	MotelState.patrol_index = 0
	_apply_shift_visuals("night", false)
	player.call("_update_patrol_ui")
	player.call("_on_motel_status_changed", MotelState.get_status_summary())
	player.call("open_patrol_tablet")
	await get_tree().create_timer(0.45, true).timeout
	await _capture_visual_qa_image(output_dir.path_join(screenshots[5]), failures)

	var actual_count := 0
	for file_name in screenshots:
		if FileAccess.file_exists(output_dir.path_join(file_name)):
			actual_count += 1
	if actual_count != screenshots.size():
		failures.append("Expected %d screenshots, found %d." % [screenshots.size(), actual_count])

	if failures.is_empty():
		print("Visual QA passed: six desktop screenshots saved to " + output_dir)
		get_tree().quit(0)
	else:
		for failure in failures:
			push_error("Visual QA: " + failure)
		get_tree().quit(1)


func _capture_visual_qa_image(output_path: String, failures: Array[String]) -> void:
	await RenderingServer.frame_post_draw
	var viewport_image: Image = get_viewport().get_texture().get_image()
	if viewport_image.is_empty():
		failures.append("Screenshot is empty: " + output_path.get_file())
		return
	if viewport_image.get_width() < 1200 or viewport_image.get_height() < 650:
		failures.append("Screenshot is below 1200x650: " + output_path.get_file())
		return
	var error := viewport_image.save_png(output_path)
	if error != OK:
		failures.append("Could not save " + output_path.get_file() + ": " + error_string(error))
		return
	print("VISUAL_QA_SCREENSHOT " + output_path + " %dx%d" % [viewport_image.get_width(), viewport_image.get_height()])


func _build_dust_particles() -> void:
	var dust_mesh := SphereMesh.new()
	dust_mesh.radius = 0.009
	dust_mesh.height = 0.018
	dust_mesh.radial_segments = 5
	dust_mesh.rings = 3
	var dust_material := StandardMaterial3D.new()
	dust_material.albedo_color = Color(0.68, 0.72, 0.61, 0.34)
	dust_material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	dust_material.roughness = 1.0
	dust_mesh.material = dust_material

	var zones: Array[Dictionary] = [
		{"name": "Пыль_Коридора", "position": Vector3(0.0, 1.45, 0.0), "extent": Vector3(1.75, 1.05, 9.2), "amount": 28},
		{"name": "Пыль_Холла", "position": Vector3(0.0, 1.45, 14.7), "extent": Vector3(6.6, 1.0, 3.2), "amount": 22}
	]

	for zone in zones:
		var particles := GPUParticles3D.new()
		particles.name = str(zone["name"])
		particles.position = zone["position"]
		var extent: Vector3 = zone["extent"]
		particles.amount = int(zone["amount"])
		particles.lifetime = 13.0
		particles.preprocess = 13.0
		particles.speed_scale = 0.42
		particles.local_coords = false
		particles.visibility_aabb = AABB(-extent, extent * 2.0)

		var process := ParticleProcessMaterial.new()
		process.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
		process.emission_box_extents = extent
		process.direction = Vector3(0.28, 0.08, 0.12)
		process.spread = 180.0
		process.initial_velocity_min = 0.012
		process.initial_velocity_max = 0.055
		process.gravity = Vector3(0.0, 0.006, 0.0)
		process.damping_min = 0.005
		process.damping_max = 0.025
		process.scale_min = 0.45
		process.scale_max = 1.0
		particles.process_material = process
		particles.draw_pass_1 = dust_mesh
		add_child(particles)


func _material(color: Color, roughness: float = 0.92) -> StandardMaterial3D:
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	material.roughness = roughness
	return material

func _weathered_material(color: Color, roughness: float = 0.92, stain_scale: float = 0.42, wear_strength: float = 0.20, wetness: float = 0.0, pattern_strength: float = 0.0, pattern_scale: float = 12.0) -> ShaderMaterial:
	var material := ShaderMaterial.new()
	material.shader = WEATHERED_SURFACE_SHADER
	material.set_shader_parameter("base_color", color)
	material.set_shader_parameter("surface_roughness", roughness)
	material.set_shader_parameter("stain_scale", stain_scale)
	material.set_shader_parameter("wear_strength", wear_strength)
	material.set_shader_parameter("wetness", wetness)
	material.set_shader_parameter("surface_pattern", WALLPAPER_TEXTURE)
	material.set_shader_parameter("pattern_strength", pattern_strength)
	material.set_shader_parameter("pattern_scale", pattern_scale)
	return material


func _textured_weathered_material(color: Color, texture: Texture2D, roughness: float = 0.92, wear: float = 0.20, wetness: float = 0.0, pattern_strength: float = 0.65, pattern_scale: float = 5.0) -> ShaderMaterial:
	var material := ShaderMaterial.new()
	material.shader = WEATHERED_SURFACE_SHADER
	material.set_shader_parameter("base_color", color)
	material.set_shader_parameter("surface_roughness", roughness)
	material.set_shader_parameter("stain_scale", 0.58)
	material.set_shader_parameter("wear_strength", wear)
	material.set_shader_parameter("wetness", wetness)
	material.set_shader_parameter("surface_pattern", texture)
	material.set_shader_parameter("pattern_strength", pattern_strength)
	material.set_shader_parameter("pattern_scale", pattern_scale)
	return material


func _box(parent: Node3D, size: Vector3, pos: Vector3, material: Material, node_name: String) -> MeshInstance3D:
	var body := StaticBody3D.new()
	body.name = node_name + "_Body"
	body.position = pos
	parent.add_child(body)

	var mesh := BoxMesh.new()
	mesh.size = size

	var instance := MeshInstance3D.new()
	instance.name = node_name
	instance.mesh = mesh
	instance.material_override = material
	body.add_child(instance)

	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = size
	collision.shape = shape
	body.add_child(collision)
	return instance

func _visual_box(parent: Node3D, size: Vector3, pos: Vector3, material: Material, node_name: String) -> MeshInstance3D:
	var mesh := BoxMesh.new()
	mesh.size = size
	var instance := MeshInstance3D.new()
	instance.name = node_name
	instance.mesh = mesh
	instance.material_override = material
	instance.position = pos
	parent.add_child(instance)
	return instance

func _build_environment() -> void:
	var world := WorldEnvironment.new()
	motel_environment = world
	var environment := Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = Color(0.012, 0.014, 0.018)
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color(0.12, 0.17, 0.15)
	environment.ambient_light_energy = 0.23
	environment.fog_enabled = true
	environment.fog_mode = Environment.FOG_MODE_EXPONENTIAL
	environment.fog_light_color = Color(0.055, 0.085, 0.075)
	environment.fog_light_energy = 0.72
	environment.fog_density = 0.012
	environment.fog_aerial_perspective = 0.16
	environment.fog_sky_affect = 0.0
	environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	environment.adjustment_enabled = true
	environment.adjustment_brightness = 0.94
	environment.adjustment_contrast = 1.12
	environment.adjustment_saturation = 0.72
	environment.glow_enabled = true
	environment.glow_intensity = 0.46
	environment.glow_bloom = 0.06
	world.environment = environment
	add_child(world)

	var moon := DirectionalLight3D.new()
	moon.rotation_degrees = Vector3(-38.0, -25.0, 0.0)
	moon.light_color = Color(0.39, 0.52, 0.49)
	moon.light_energy = 0.20
	moon.shadow_enabled = false
	add_child(moon)
	night_light = moon

	var sun := DirectionalLight3D.new()
	sun.name = "Дневной_Свет"
	sun.rotation_degrees = Vector3(-48.0, 28.0, 0.0)
	sun.light_color = Color(0.80, 0.78, 0.68)
	sun.light_energy = 0.0
	sun.shadow_enabled = true
	add_child(sun)
	day_light = sun


func _on_motel_shift_changed(phase: String, _day_number: int) -> void:
	_apply_shift_visuals(phase, true)


func _apply_shift_visuals(phase: String, animate: bool) -> void:
	if not is_instance_valid(motel_environment) or motel_environment.environment == null:
		return
	var environment := motel_environment.environment
	var target_background := Color(0.012, 0.014, 0.018)
	var target_ambient := Color(0.12, 0.17, 0.15)
	var target_ambient_energy := 0.23
	var target_fog := Color(0.055, 0.085, 0.075)
	var target_fog_density := 0.012
	var target_brightness := 0.94
	var target_contrast := 1.12
	var target_saturation := 0.72
	var target_moon_energy := 0.20
	var target_sun_energy := 0.0

	match phase:
		"day":
			target_background = Color(0.16, 0.18, 0.17)
			target_ambient = Color(0.54, 0.56, 0.51)
			target_ambient_energy = 1.05
			target_fog = Color(0.18, 0.21, 0.19)
			target_fog_density = 0.0035
			target_brightness = 1.06
			target_contrast = 1.02
			target_saturation = 0.82
			target_moon_energy = 0.0
			target_sun_energy = 1.05
		"morning":
			target_background = Color(0.065, 0.078, 0.078)
			target_ambient = Color(0.25, 0.29, 0.26)
			target_ambient_energy = 0.38
			target_fog = Color(0.10, 0.13, 0.12)
			target_fog_density = 0.008
			target_brightness = 0.98
			target_contrast = 1.09
			target_saturation = 0.76
			target_moon_energy = 0.04
			target_sun_energy = 0.30

	if is_instance_valid(shift_visual_tween):
		shift_visual_tween.kill()
	if not animate:
		environment.background_color = target_background
		environment.ambient_light_color = target_ambient
		environment.ambient_light_energy = target_ambient_energy
		environment.fog_light_color = target_fog
		environment.fog_density = target_fog_density
		environment.adjustment_brightness = target_brightness
		environment.adjustment_contrast = target_contrast
		environment.adjustment_saturation = target_saturation
		night_light.light_energy = target_moon_energy
		day_light.light_energy = target_sun_energy
		return

	shift_visual_tween = create_tween()
	shift_visual_tween.set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	shift_visual_tween.tween_property(environment, "background_color", target_background, 3.2)
	shift_visual_tween.parallel().tween_property(environment, "ambient_light_color", target_ambient, 3.2)
	shift_visual_tween.parallel().tween_property(environment, "ambient_light_energy", target_ambient_energy, 3.2)
	shift_visual_tween.parallel().tween_property(environment, "fog_light_color", target_fog, 3.2)
	shift_visual_tween.parallel().tween_property(environment, "fog_density", target_fog_density, 3.2)
	shift_visual_tween.parallel().tween_property(environment, "adjustment_brightness", target_brightness, 3.2)
	shift_visual_tween.parallel().tween_property(environment, "adjustment_contrast", target_contrast, 3.2)
	shift_visual_tween.parallel().tween_property(environment, "adjustment_saturation", target_saturation, 3.2)
	shift_visual_tween.parallel().tween_property(night_light, "light_energy", target_moon_energy, 3.2)
	shift_visual_tween.parallel().tween_property(day_light, "light_energy", target_sun_energy, 3.2)


func _build_corridor() -> void:
	corridor_art_scene = load("res://assets/motel_corridor_art.glb") as PackedScene if ResourceLoader.exists("res://assets/motel_corridor_art.glb") else null
	corridor_art_available = corridor_art_scene != null
	var floor_mat := _weathered_material(Color(0.105, 0.095, 0.083), 0.94, 0.48, 0.25)
	var wall_mat := _weathered_material(Color(0.19, 0.17, 0.145), 0.96, 0.30, 0.22, 0.0, 0.28, 12.0)
	var ceiling_mat := _weathered_material(Color(0.075, 0.073, 0.068), 0.98, 0.36, 0.16)
	var trim_mat := _textured_weathered_material(Color(0.54, 0.39, 0.26), WOOD_TEXTURE, 0.72, 0.18, 0.0, 0.72, 7.0)

	var floor_visual := _box(self, Vector3(4.4, 0.2, CORRIDOR_HALF_LENGTH * 2.0), Vector3(0.0, -0.1, 0.0), floor_mat, "Коридор_Пол")
	var ceiling_visual := _box(self, Vector3(4.4, 0.2, CORRIDOR_HALF_LENGTH * 2.0), Vector3(0.0, 3.2, 0.0), ceiling_mat, "Коридор_Потолок")
	floor_visual.visible = not corridor_art_available
	ceiling_visual.visible = not corridor_art_available

	_build_side_wall(-1.0, wall_mat)
	_build_side_wall(1.0, wall_mat)

	for z in [-7.0, -1.0, 5.0, 9.0]:
		var lamp := OmniLight3D.new()
		lamp.position = Vector3(0.0, 2.72, z)
		lamp.light_color = Color(1.0, 0.56, 0.27)
		lamp.light_energy = 0.88
		lamp.omni_range = 5.4
		lamp.omni_attenuation = 1.8
		lamp.shadow_enabled = false
		add_child(lamp)
		lamp.add_to_group("ambient_flicker")
		var ceiling_fixture := _box(self, Vector3(0.48, 0.06, 0.22), Vector3(0.0, 2.94, z), trim_mat, "Плафон")
		ceiling_fixture.visible = not corridor_art_available

func _build_corridor_details() -> void:
	if corridor_art_available and is_instance_valid(corridor_art_scene):
		var corridor_art := corridor_art_scene.instantiate()
		corridor_art.name = "Corridor_Authored_Art"
		add_child(corridor_art)
		_apply_corridor_art_materials(corridor_art)
		return

	var carpet_mat := _textured_weathered_material(Color(0.62, 0.48, 0.43), CARPET_TEXTURE, 0.98, 0.18, 0.0, 0.92, 18.0)
	var carpet_border := _textured_weathered_material(Color(0.62, 0.48, 0.32), WOOD_TEXTURE, 0.82, 0.16, 0.0, 0.75, 8.0)
	var baseboard_mat := _textured_weathered_material(Color(0.48, 0.34, 0.23), WOOD_TEXTURE, 0.78, 0.22, 0.0, 0.82, 9.0)
	var fixture_mat := _textured_weathered_material(Color(0.35, 0.24, 0.16), WOOD_TEXTURE, 0.55, 0.12, 0.0, 0.72, 2.0)

	_visual_box(self, Vector3(2.12, 0.025, 20.7), Vector3(0.0, 0.016, 0.0), carpet_mat, "Ковровая_Дорожка")
	_visual_box(self, Vector3(0.055, 0.009, 20.7), Vector3(-1.035, 0.034, 0.0), carpet_border, "Край_Ковра_Л")
	_visual_box(self, Vector3(0.055, 0.009, 20.7), Vector3(1.035, 0.034, 0.0), carpet_border, "Край_Ковра_П")

	for side in [-1.0, 1.0]:
		_visual_box(self, Vector3(0.055, 0.32, 21.7), Vector3(side * 2.075, 0.20, 0.0), baseboard_mat, "Плинтус")
		_visual_box(self, Vector3(0.07, 0.07, 21.7), Vector3(side * 2.07, 2.72, 0.0), baseboard_mat, "Верхняя_Отделка")

	for z in [-7.0, -1.0, 5.0, 9.0]:
		_visual_box(self, Vector3(0.62, 0.10, 0.34), Vector3(0.0, 2.88, z), fixture_mat, "Корпус_Светильника")
		var diffuser := _material(Color(0.82, 0.57, 0.31))
		diffuser.emission_enabled = true
		diffuser.emission = Color(0.72, 0.34, 0.12)
		diffuser.emission_energy_multiplier = 0.35
		_visual_box(self, Vector3(0.48, 0.025, 0.22), Vector3(0.0, 2.82, z), diffuser, "Стекло_Светильника")



	_build_corridor_wall_finish()


func _apply_corridor_art_materials(root: Node) -> void:
	var plaster := _weathered_material(Color(0.25, 0.235, 0.205), 0.96, 0.34, 0.20, 0.0, 0.30, 12.0)
	var wood := _textured_weathered_material(Color(0.40, 0.27, 0.17), WOOD_TEXTURE, 0.78, 0.22, 0.0, 0.82, 7.0)
	var dark_wood := _textured_weathered_material(Color(0.22, 0.14, 0.095), WOOD_TEXTURE, 0.84, 0.24, 0.0, 0.78, 6.0)
	var carpet := _textured_weathered_material(Color(0.48, 0.34, 0.32), CARPET_TEXTURE, 0.98, 0.18, 0.0, 0.90, 8.0)
	var fabric := _textured_weathered_material(Color(0.48, 0.31, 0.30), FABRIC_TEXTURE, 0.96, 0.14, 0.0, 0.86, 5.0)
	var tile := _textured_weathered_material(Color(0.58, 0.55, 0.47), TILE_TEXTURE, 0.52, 0.14, 0.04, 0.78, 5.0)
	var porcelain := _material(Color(0.72, 0.70, 0.63), 0.30)
	var metal := _material(Color(0.20, 0.22, 0.22), 0.48)
	var screen := _material(Color(0.025, 0.035, 0.04), 0.18)
	var foliage := _material(Color(0.10, 0.18, 0.12), 0.95)
	var floor := _textured_weathered_material(Color(0.38, 0.35, 0.30), CONCRETE_TEXTURE, 0.88, 0.22, 0.0, 0.72, 4.0)
	var brass := _material(Color(0.48, 0.34, 0.18), 0.38)
	var canvas := _textured_weathered_material(Color(0.38, 0.34, 0.27), WALLPAPER_TEXTURE, 0.96, 0.28, 0.0, 0.38, 2.0)
	var glass := _material(Color(0.76, 0.62, 0.42), 0.32)
	glass.emission_enabled = true
	glass.emission = Color(0.42, 0.20, 0.08)
	glass.emission_energy_multiplier = 0.20

	for child in root.find_children("*", "MeshInstance3D", true, false):
		var mesh_instance := child as MeshInstance3D
		var mesh_name := mesh_instance.name.to_lower()
		if mesh_instance.mesh != null and mesh_instance.mesh.get_surface_count() > 0:
			var source_material := mesh_instance.mesh.surface_get_material(0)
			if source_material != null:
				mesh_name += " " + source_material.resource_name.to_lower()
		if "carpet" in mesh_name or "rug" in mesh_name or "room_floor" in mesh_name:
			mesh_instance.material_override = carpet
		elif "floor" in mesh_name:
			mesh_instance.material_override = tile if "bathroom" in mesh_name else floor
		elif "tile" in mesh_name:
			mesh_instance.material_override = tile
		elif "plant_canopy" in mesh_name:
			mesh_instance.material_override = foliage
		elif "pillow" in mesh_name or "fabric" in mesh_name or "sofa" in mesh_name or "cushion" in mesh_name or "mattress" in mesh_name or "upholstery" in mesh_name or "towel" in mesh_name or "seat" in mesh_name:
			mesh_instance.material_override = fabric
		elif "porcelain" in mesh_name or "toilet" in mesh_name or "shower_tray" in mesh_name or "basin" in mesh_name or "air_conditioner" in mesh_name:
			mesh_instance.material_override = porcelain
		elif "tv_screen" in mesh_name or "tv_glass" in mesh_name or "vending_display" in mesh_name or "screen" in mesh_name:
			mesh_instance.material_override = screen
		elif "canvas" in mesh_name or "painting" in mesh_name:
			mesh_instance.material_override = canvas
		elif "glass" in mesh_name or "diffuser" in mesh_name or "globe" in mesh_name:
			mesh_instance.material_override = glass
		elif "brass" in mesh_name or "bead" in mesh_name or "vent_slat" in mesh_name or "towel_rail" in mesh_name:
			mesh_instance.material_override = brass
		elif "wall" in mesh_name or "ceiling" in mesh_name or "plaster" in mesh_name:
			mesh_instance.material_override = plaster
		elif "dark" in mesh_name or "inset" in mesh_name:
			mesh_instance.material_override = dark_wood
		elif "metal" in mesh_name or "radiator" in mesh_name or "vending_body" in mesh_name or "tv_frame" in mesh_name:
			mesh_instance.material_override = metal
		elif "trim" in mesh_name or "wood" in mesh_name or "walnut" in mesh_name or "frame" in mesh_name or "sconce" in mesh_name or "wainscot" in mesh_name or "desk" in mesh_name or "bed_base" in mesh_name or "headboard" in mesh_name or "bedside_table" in mesh_name or "sofa_base" in mesh_name or "armchair_base" in mesh_name:
			mesh_instance.material_override = wood


func _hide_legacy_meshes_since(first_child_index: int) -> void:
	for index in range(first_child_index, get_child_count()):
		var root := get_child(index)
		if root.is_in_group("interactable") or root.is_in_group("ambient_sway"):
			continue
		_hide_legacy_meshes_recursive(root)


func _hide_legacy_meshes_recursive(node: Node) -> void:
	if node.is_in_group("ambient_sway"):
		return
	if node is MeshInstance3D:
		(node as MeshInstance3D).visible = false
	for child in node.get_children():
		_hide_legacy_meshes_recursive(child)


func _build_corridor_wall_finish() -> void:
	var panel_wood := _textured_weathered_material(Color(0.24, 0.15, 0.105), WOOD_TEXTURE, 0.76, 0.20, 0.0, 0.72, 2.2)
	var panel_inset := _textured_weathered_material(Color(0.18, 0.12, 0.095), WOOD_TEXTURE, 0.82, 0.24, 0.0, 0.68, 2.8)
	var brass := _material(Color(0.48, 0.34, 0.18), 0.38)
	var canvas := _textured_weathered_material(Color(0.38, 0.34, 0.27), WALLPAPER_TEXTURE, 0.96, 0.28, 0.0, 0.36, 2.0)

	var panel_centers := {
		-1.0: [-10.15, -4.5, 3.5, 9.25],
		1.0: [-8.15, -0.5, 7.65]
	}
	for side in [-1.0, 1.0]:
		# Continuous chair rail and lower dado panels break up the long corridor walls.
		_visual_box(self, Vector3(0.085, 0.10, 21.3), Vector3(side * 2.075, 1.02, 0.0), brass, "Латунный_Поручень")
		_visual_box(self, Vector3(0.075, 0.075, 21.3), Vector3(side * 2.075, 0.24, 0.0), panel_wood, "Нижний_Плинтус")
		for center in panel_centers[side]:
			var panel := _visual_box(self, Vector3(0.045, 0.66, 1.12), Vector3(side * 2.078, 0.62, center), panel_inset, "Деревянная_Панель")
			panel.rotation.y = 0.0
			_visual_box(self, Vector3(0.035, 0.70, 0.055), Vector3(side * 2.045, 0.62, center - 0.57), brass, "Рамка_Панели")
			_visual_box(self, Vector3(0.035, 0.70, 0.055), Vector3(side * 2.045, 0.62, center + 0.57), brass, "Рамка_Панели")
			_visual_box(self, Vector3(0.035, 0.055, 1.18), Vector3(side * 2.045, 0.97, center), brass, "Рамка_Панели")
			_visual_box(self, Vector3(0.035, 0.055, 1.18), Vector3(side * 2.045, 0.27, center), brass, "Рамка_Панели")

	# Framed, abstract wall art: decorative set dressing only, no story clues.
	for entry in [
		{"side": -1.0, "z": -4.5},
		{"side": -1.0, "z": 3.5},
		{"side": 1.0, "z": -8.15},
		{"side": 1.0, "z": -0.5},
		{"side": 1.0, "z": 7.65}
	]:
		var side: float = entry["side"]
		var z: float = entry["z"]
		_visual_box(self, Vector3(0.09, 0.82, 0.70), Vector3(side * 2.08, 2.05, z), panel_wood, "Рама_Картины_Коридор")
		_visual_box(self, Vector3(0.035, 0.68, 0.56), Vector3(side * 2.025, 2.05, z), canvas, "Холст_Картины_Коридор")
		_visual_box(self, Vector3(0.018, 0.38, 0.16), Vector3(side * 2.002, 2.10, z - 0.08), brass, "Абстрактный_Орнамент")
		_visual_box(self, Vector3(0.018, 0.15, 0.25), Vector3(side * 2.001, 1.92, z + 0.11), panel_inset, "Абстрактный_Орнамент")

	# Warm wall sconces create pools of light across the worn wallpaper.
	for entry in [
		{"side": -1.0, "z": -10.0},
		{"side": -1.0, "z": 2.5},
		{"side": -1.0, "z": 9.5},
		{"side": 1.0, "z": -9.0},
		{"side": 1.0, "z": -2.0},
		{"side": 1.0, "z": 5.5},
		{"side": 1.0, "z": 10.0}
	]:
		var side: float = entry["side"]
		var z: float = entry["z"]
		_visual_box(self, Vector3(0.10, 0.34, 0.24), Vector3(side * 2.08, 2.24, z), panel_wood, "Основание_Бра")
		var shade := CylinderMesh.new()
		shade.top_radius = 0.075
		shade.bottom_radius = 0.12
		shade.height = 0.27
		shade.radial_segments = 12
		var shade_instance := MeshInstance3D.new()
		shade_instance.mesh = shade
		shade_instance.material_override = _material(Color(0.77, 0.61, 0.40))
		shade_instance.position = Vector3(side * 1.94, 2.26, z)
		add_child(shade_instance)
		var glow := _material(Color(0.95, 0.68, 0.40), 0.3)
		glow.emission_enabled = true
		glow.emission = Color(0.92, 0.45, 0.18)
		glow.emission_energy_multiplier = 0.65
		var bulb := MeshInstance3D.new()
		var bulb_mesh := SphereMesh.new()
		bulb_mesh.radius = 0.045
		bulb.mesh = bulb_mesh
		bulb.material_override = glow
		bulb.position = Vector3(side * 1.90, 2.22, z)
		add_child(bulb)
		var light := OmniLight3D.new()
		light.position = Vector3(side * 1.82, 2.22, z)
		light.light_color = Color(1.0, 0.66, 0.42)
		light.light_energy = 0.28
		light.omni_range = 4.4
		light.omni_attenuation = 1.8
		light.shadow_enabled = false
		add_child(light)
		light.add_to_group("ambient_flicker")


func _build_side_wall(side: float, material: Material) -> void:
	var centers: Array[float] = []
	for door_data in DOORS:
		if float(door_data["side"]) == side:
			centers.append(float(door_data["z"]))
	centers.sort()

	var cursor := -CORRIDOR_HALF_LENGTH
	for center in centers:
		var gap_start := center - DOOR_GAP_HALF
		var gap_end := center + DOOR_GAP_HALF
		if gap_start > cursor:
			var segment_length := gap_start - cursor
			var wall_visual := _box(
				self,
				Vector3(0.2, 3.2, segment_length),
				Vector3(side * 2.2, 1.5, cursor + segment_length * 0.5),
				material,
				"Боковая_Стена"
			)
			wall_visual.visible = not corridor_art_available
		cursor = gap_end

	if cursor < CORRIDOR_HALF_LENGTH:
		var segment_length := CORRIDOR_HALF_LENGTH - cursor
		var wall_visual := _box(
			self,
			Vector3(0.2, 3.2, segment_length),
			Vector3(side * 2.2, 1.5, cursor + segment_length * 0.5),
			material,
			"Боковая_Стена"
		)
		wall_visual.visible = not corridor_art_available

func _build_rooms() -> void:
	var legacy_start := get_child_count()
	var room_floor := _textured_weathered_material(Color(0.46, 0.34, 0.31), CARPET_TEXTURE, 0.98, 0.20, 0.0, 0.82, 8.0)
	var room_wall := _weathered_material(Color(0.22, 0.19, 0.155), 0.96, 0.34, 0.19, 0.0, 0.32, 12.0)
	var room_ceiling := _weathered_material(Color(0.09, 0.085, 0.075), 0.98, 0.40, 0.14)
	var bed_base := _textured_weathered_material(Color(0.27, 0.20, 0.15), WOOD_TEXTURE, 0.84, 0.18, 0.0, 0.62, 6.0)
	var wood := _textured_weathered_material(Color(0.43, 0.29, 0.18), WOOD_TEXTURE, 0.78, 0.20, 0.0, 0.76, 8.0)
	var mirror := _material(Color(0.08, 0.11, 0.13), 0.28)
	var accents: Array[Color] = [
		Color(0.31, 0.16, 0.14),
		Color(0.18, 0.24, 0.22),
		Color(0.27, 0.22, 0.14),
		Color(0.20, 0.19, 0.27),
		Color(0.30, 0.23, 0.18)
	]

	for door_data in DOORS:
		var side := float(door_data["side"])
		var room_z := float(door_data["z"])
		var number := str(door_data["number"])
		var center_x := side * 4.75
		var accent := _material(accents[(int(number) - 1) % accents.size()])

		_box(self, Vector3(5.1, 0.2, 5.1), Vector3(center_x, -0.1, room_z), room_floor, "Номер_" + number + "_Пол")
		_box(self, Vector3(5.1, 0.2, 5.1), Vector3(center_x, 3.2, room_z), room_ceiling, "Номер_" + number + "_Потолок")
		_build_room_exterior_wall(side, room_z, number, room_wall)
		_box(self, Vector3(5.1, 3.2, 0.2), Vector3(center_x, 1.5, room_z - ROOM_HALF_DEPTH), room_wall, "Номер_" + number + "_Стена_A")
		_box(self, Vector3(5.1, 3.2, 0.2), Vector3(center_x, 1.5, room_z + ROOM_HALF_DEPTH), room_wall, "Номер_" + number + "_Стена_B")

		# Bed zone: layered frame, mattress, pillows, headboard and a proper rug.
		_visual_box(self, Vector3(2.55, 0.025, 2.05), Vector3(side * 5.50, 0.018, room_z + 0.15), accent, "Ковёр_Номера_" + number)
		_box(self, Vector3(2.08, 0.45, 1.48), Vector3(side * 5.55, 0.23, room_z + 0.18), bed_base, "Кровать_" + number)
		_box(self, Vector3(2.00, 0.16, 1.40), Vector3(side * 5.55, 0.53, room_z + 0.18), _material(Color(0.33, 0.30, 0.26)), "Матрас_" + number)
		_visual_box(self, Vector3(0.95, 0.13, 0.44), Vector3(side * 5.97, 0.64, room_z - 0.24), _material(Color(0.78, 0.72, 0.62)), "Подушка_1_" + number)
		_visual_box(self, Vector3(0.95, 0.13, 0.44), Vector3(side * 5.13, 0.64, room_z - 0.24), _material(Color(0.72, 0.67, 0.58)), "Подушка_2_" + number)
		_visual_box(self, Vector3(0.88, 0.05, 0.72), Vector3(side * 5.55, 0.66, room_z + 0.60), accent, "Плед_" + number)
		_visual_box(self, Vector3(0.14, 1.05, 1.66), Vector3(side * 6.62, 0.94, room_z + 0.18), wood, "Изголовье_" + number)

		# Bedside furniture and working drawer.
		_box(self, Vector3(0.72, 0.82, 0.72), Vector3(side * 6.93, 0.41, room_z + 0.18), wood, "Тумба_" + number)
		_build_room_drawer(side, room_z, number)
		_visual_box(self, Vector3(0.34, 0.035, 0.34), Vector3(side * 6.92, 0.84, room_z + 0.18), _material(Color(0.28, 0.21, 0.15)), "Книга_На_Тумбе_" + number)
		var bedside_light := OmniLight3D.new()
		bedside_light.position = Vector3(side * 6.90, 1.18, room_z + 0.18)
		bedside_light.light_color = Color(1.0, 0.66, 0.37)
		bedside_light.light_energy = 0.22
		bedside_light.omni_range = 1.8
		bedside_light.shadow_enabled = false
		add_child(bedside_light)
		_visual_box(self, Vector3(0.18, 0.26, 0.18), Vector3(side * 6.90, 1.04, room_z + 0.18), _material(Color(0.25, 0.17, 0.10)), "Основание_Лампы_" + number)

		# Window opening in the outer wall, curtains and radiator below it.
		_build_room_window(side, room_z, number)
		_box(self, Vector3(0.25, 0.48, 1.22), Vector3(side * 6.99, 0.40, room_z - 0.70), _material(Color(0.31, 0.32, 0.31)), "Радиатор_" + number)
		for vent in range(5):
			_visual_box(self, Vector3(0.015, 0.34, 0.035), Vector3(side * 6.85, 0.40, room_z - 1.16 + float(vent) * 0.22), _material(Color(0.16, 0.17, 0.17)), "Ребро_Радиатора_" + number)

		# TV, luggage stand and a compact work surface by the entry end.
		_visual_box(self, Vector3(0.07, 0.62, 1.05), Vector3(side * 2.32, 1.88, room_z + 0.20), _material(Color(0.025, 0.03, 0.035), 0.22), "Телевизор_" + number)
		_visual_box(self, Vector3(0.025, 0.53, 0.93), Vector3(side * 2.275, 1.88, room_z + 0.20), _material(Color(0.10, 0.14, 0.16), 0.16), "Экран_Телевизора_" + number)
		_visual_box(self, Vector3(1.12, 0.10, 0.58), Vector3(side * 3.55, 0.70, room_z - 1.72), wood, "Письменный_Стол_" + number)
		for leg_x in [-0.47, 0.47]:
			for leg_z in [-0.21, 0.21]:
				_visual_box(self, Vector3(0.07, 0.66, 0.07), Vector3(side * 3.55 + leg_x, 0.34, room_z - 1.72 + leg_z), wood, "Ножка_Стола_" + number)
		_visual_box(self, Vector3(0.48, 0.07, 0.38), Vector3(side * 3.55, 0.80, room_z - 1.72), _material(Color(0.08, 0.085, 0.09), 0.35), "Папка_На_Столе_" + number)
		_visual_box(self, Vector3(0.68, 0.10, 0.60), Vector3(side * 3.55, 0.52, room_z - 0.95), wood, "Сиденье_Стула_" + number)
		_visual_box(self, Vector3(0.68, 0.72, 0.10), Vector3(side * 3.55, 0.87, room_z - 0.67), wood, "Спинка_Стул_" + number)

		# En-suite bathroom separated from the sleeping area by a half-height wall.
		_build_room_bathroom(side, room_z, number)
		_build_room_cleaning_task(side, room_z, number)

		# A wall mirror and an air-conditioning unit finish the room silhouette.
		_visual_box(self, Vector3(0.055, 0.90, 0.58), Vector3(side * 2.34, 1.78, room_z - 1.82), mirror, "Зеркало_" + number)
		_visual_box(self, Vector3(0.86, 0.30, 0.34), Vector3(center_x, 2.72, room_z - 2.30), _material(Color(0.72, 0.70, 0.65)), "Кондиционер_" + number)
		_visual_box(self, Vector3(0.72, 0.025, 0.08), Vector3(center_x, 2.62, room_z - 2.30), _material(Color(0.23, 0.24, 0.24)), "Решётка_Кондиционера_" + number)
		_build_room_decor(side, room_z, number, accent)

		var lamp := OmniLight3D.new()
		lamp.position = Vector3(center_x, 2.55, room_z + 0.70)
		lamp.light_color = Color(1.0, 0.62, 0.36)
		lamp.light_energy = 0.56
		lamp.omni_range = 4.8
		lamp.shadow_enabled = false
		add_child(lamp)
		_build_room_light_switch(side, room_z, number, lamp)

	if corridor_art_available:
		_hide_legacy_meshes_since(legacy_start)


func _build_room_decor(side: float, room_z: float, number: String, accent: Material) -> void:
	# Small furniture details add depth without adding heavy imported assets.
	var dark_wood := _material(Color(0.075, 0.052, 0.036), 0.78)
	var brass := _material(Color(0.48, 0.33, 0.16), 0.42)
	var fabric := _material(Color(0.42, 0.37, 0.30), 0.96)

	# Bed feet and understated stitched folds on the folded cover.
	for bed_x in [-0.82, 0.82]:
		for bed_z in [-0.48, 0.82]:
			_visual_box(self, Vector3(0.12, 0.20, 0.12), Vector3(side * 5.55 + bed_x, 0.10, room_z + 0.18 + bed_z), dark_wood, "Ножка_Кровати_" + number)
	for fold in range(3):
		var fold_line := _visual_box(
			self,
			Vector3(0.68 - float(fold) * 0.08, 0.012, 0.025),
			Vector3(side * 5.55, 0.692 + float(fold) * 0.002, room_z + 0.38 + float(fold) * 0.20),
			fabric,
			"Складка_Пледа_" + number
		)
		fold_line.rotation.y = -0.035 if fold % 2 == 0 else 0.035

	# Framed abstract wall art: decorative only, with no narrative clues or text.
	var art_z := room_z + 1.48
	_visual_box(self, Vector3(0.075, 0.78, 0.68), Vector3(side * 7.22, 2.12, art_z), dark_wood, "Рама_Картины_" + number)
	_visual_box(self, Vector3(0.025, 0.66, 0.56), Vector3(side * 7.175, 2.12, art_z), _material(Color(0.10, 0.12, 0.12)), "Холст_Картины_" + number)
	_visual_box(self, Vector3(0.018, 0.34, 0.18), Vector3(side * 7.155, 2.18, art_z - 0.10), accent, "Абстрактная_Форма_Картины_" + number)
	_visual_box(self, Vector3(0.018, 0.16, 0.26), Vector3(side * 7.15, 1.98, art_z + 0.12), brass, "Абстрактная_Линия_Картины_" + number)

	# Bedside lamp gets a shade and a visible warm bulb.
	var shade_mesh := CylinderMesh.new()
	shade_mesh.top_radius = 0.095
	shade_mesh.bottom_radius = 0.16
	shade_mesh.height = 0.22
	shade_mesh.radial_segments = 10
	var shade := MeshInstance3D.new()
	shade.mesh = shade_mesh
	shade.material_override = _material(Color(0.56, 0.43, 0.28), 0.9)
	shade.position = Vector3(side * 6.90, 1.30, room_z + 0.18)
	add_child(shade)
	var bulb_mesh := SphereMesh.new()
	bulb_mesh.radius = 0.055
	bulb_mesh.height = 0.11
	var bulb := MeshInstance3D.new()
	bulb.mesh = bulb_mesh
	bulb.material_override = _material(Color(0.95, 0.66, 0.34), 0.28)
	bulb.position = Vector3(side * 6.90, 1.20, room_z + 0.18)
	add_child(bulb)


func _build_room_cleaning_task(side: float, room_z: float, number: String) -> void:
	var task := StaticBody3D.new()
	task.name = "Уборка_Номера_" + number
	task.add_to_group("interactable")
	task.position = Vector3(side * 4.25, 0.10, room_z + 1.35)
	task.set_script(SUPPLY_TASK_SCRIPT)
	task.set("task_id", "room_clean_" + number)
	task.set("supply_id", "cleaning_kit")
	task.set("task_title", "убрать номер " + number)
	task.set("task_description", "ЗАГРЯЗНЕНИЕ В НОМЕРЕ " + number + "\nНужно привести участок пола в порядок. Для уборки требуется набор чистящих средств.")
	var stain_material := StandardMaterial3D.new()
	stain_material.albedo_color = Color(0.10, 0.065, 0.045, 0.92)
	stain_material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	stain_material.roughness = 1.0
	var stain_mesh := CylinderMesh.new()
	stain_mesh.top_radius = 0.30 + float(int(number) % 3) * 0.045
	stain_mesh.bottom_radius = 0.40 + float(int(number) % 3) * 0.045
	stain_mesh.height = 0.018
	var stain := MeshInstance3D.new()
	stain.name = "Пятно_На_Полу"
	stain.mesh = stain_mesh
	stain.material_override = stain_material
	task.add_child(stain)
	var paper_material := _material(Color(0.66, 0.62, 0.53))
	for piece in range(2):
		var paper_mesh := BoxMesh.new()
		paper_mesh.size = Vector3(0.10, 0.012, 0.065)
		var paper := MeshInstance3D.new()
		paper.position = Vector3(-0.18 + float(piece) * 0.34, 0.012, -0.16 + float(piece) * 0.20)
		paper.rotation.y = 0.35 * float(piece + 1)
		paper.mesh = paper_mesh
		paper.material_override = paper_material
		task.add_child(paper)
	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(0.82, 0.25, 0.82)
	collision.shape = shape
	task.add_child(collision)
	add_child(task)


func _build_room_exterior_wall(side: float, room_z: float, number: String, wall_material: Material) -> void:
	var window_width := 1.55
	var window_center_z := room_z - 0.70
	var left_edge := window_center_z - window_width * 0.5
	var right_edge := window_center_z + window_width * 0.5
	var left_length := left_edge - (room_z - ROOM_HALF_DEPTH)
	var right_length := (room_z + ROOM_HALF_DEPTH) - right_edge

	_box(self, Vector3(0.2, 3.2, left_length), Vector3(side * 7.35, 1.5, room_z - ROOM_HALF_DEPTH + left_length * 0.5), wall_material, "Номер_" + number + "_Наружная_Стена_Л")
	_box(self, Vector3(0.2, 3.2, right_length), Vector3(side * 7.35, 1.5, right_edge + right_length * 0.5), wall_material, "Номер_" + number + "_Наружная_Стена_П")
	_box(self, Vector3(0.2, 1.28, window_width), Vector3(side * 7.35, 0.64, window_center_z), wall_material, "Подоконная_Стена_" + number)
	_box(self, Vector3(0.2, 0.76, window_width), Vector3(side * 7.35, 2.82, window_center_z), wall_material, "Верхняя_Стена_Окна_" + number)


func _build_room_window(side: float, room_z: float, number: String) -> void:
	var window_z := room_z - 0.70
	var glass := StandardMaterial3D.new()
	glass.albedo_color = Color(0.12, 0.18, 0.22, 0.40)
	glass.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	glass.roughness = 0.18
	glass.metallic = 0.12
	var frame := _material(Color(0.12, 0.085, 0.055), 0.52)
	var curtain := _material(Color(0.24, 0.19, 0.16))
	var inside_x := side * 7.22

	_box(self, Vector3(0.045, 1.08, 1.42), Vector3(inside_x, 1.86, window_z), glass, "Стекло_Окна_" + number)
	_visual_box(self, Vector3(0.10, 0.09, 1.72), Vector3(inside_x - side * 0.025, 2.42, window_z), frame, "Верхняя_Рама_Окна_" + number)
	_visual_box(self, Vector3(0.10, 0.10, 1.72), Vector3(inside_x - side * 0.025, 1.30, window_z), frame, "Подоконник_" + number)
	for offset in [-0.82, 0.82]:
		_visual_box(self, Vector3(0.10, 1.22, 0.10), Vector3(inside_x - side * 0.025, 1.86, window_z + offset), frame, "Боковая_Рама_Окна_" + number)
		var curtain_panel := _visual_box(self, Vector3(0.12, 1.38, 0.22), Vector3(inside_x - side * 0.12, 1.88, window_z + offset * 0.72), curtain, "Штора_" + number)
		curtain_panel.add_to_group("ambient_sway")
	_visual_box(self, Vector3(0.06, 0.07, 1.58), Vector3(inside_x - side * 0.08, 2.51, window_z), frame, "Карниз_" + number)
	_visual_box(self, Vector3(0.035, 1.05, 0.04), Vector3(inside_x - side * 0.06, 1.85, window_z), frame, "Перемычка_Окна_" + number)
	var exterior_x := side * 7.47
	_visual_box(self, Vector3(0.08, 0.10, 1.72), Vector3(exterior_x, 2.43, window_z), frame, "Наружная_Рама_Окна_" + number)
	_visual_box(self, Vector3(0.08, 0.10, 1.72), Vector3(exterior_x, 1.28, window_z), frame, "Наружный_Подоконник_" + number)
	for offset in [-0.82, 0.82]:
		_visual_box(self, Vector3(0.08, 1.20, 0.10), Vector3(exterior_x, 1.86, window_z + offset), frame, "Наружная_Боковая_Рама_" + number)


func _build_room_bathroom(side: float, room_z: float, number: String) -> void:
	var tile := _textured_weathered_material(Color(0.72, 0.68, 0.58), TILE_TEXTURE, 0.42, 0.12, 0.08, 0.86, 5.0)
	var wood := _textured_weathered_material(Color(0.43, 0.29, 0.18), WOOD_TEXTURE, 0.78, 0.20, 0.0, 0.76, 2.6)
	var porcelain := _material(Color(0.76, 0.75, 0.69), 0.28)
	var chrome := _material(Color(0.42, 0.46, 0.46), 0.24)
	var glass := StandardMaterial3D.new()
	glass.albedo_color = Color(0.48, 0.61, 0.63, 0.23)
	glass.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	glass.roughness = 0.12

	# Tile floor and partition leave a clear doorway on the corridor-facing side.
	_visual_box(self, Vector3(2.15, 0.025, 1.78), Vector3(side * 6.20, 0.018, room_z + 1.64), tile, "Плитка_Санузла_" + number)
	_box(self, Vector3(2.32, 2.15, 0.12), Vector3(side * 6.18, 1.075, room_z + 0.78), _material(Color(0.29, 0.27, 0.23)), "Перегородка_Санузла_" + number)
	_visual_box(self, Vector3(0.035, 2.12, 0.12), Vector3(side * 5.00, 1.06, room_z + 0.78), chrome, "Профиль_Санузла_" + number)

	# Shower tray, translucent screen and fixtures along the outer wall.
	_box(self, Vector3(1.55, 0.14, 0.78), Vector3(side * 5.95, 0.10, room_z + 2.12), porcelain, "Поддон_Душа_" + number)
	_visual_box(self, Vector3(0.045, 1.78, 0.78), Vector3(side * 5.20, 1.03, room_z + 2.10), glass, "Стекло_Душа_" + number)
	_visual_box(self, Vector3(0.07, 1.90, 0.07), Vector3(side * 5.18, 1.02, room_z + 2.10), chrome, "Стойка_Душа_" + number)
	_visual_box(self, Vector3(0.22, 0.06, 0.22), Vector3(side * 5.18, 1.85, room_z + 2.10), chrome, "Лейка_Душа_" + number)

	# Toilet with cistern.
	_box(self, Vector3(0.55, 0.38, 0.62), Vector3(side * 6.14, 0.24, room_z + 1.48), porcelain, "Основание_Унитаза_" + number)
	_visual_box(self, Vector3(0.55, 0.54, 0.18), Vector3(side * 6.14, 0.68, room_z + 1.16), porcelain, "Бачок_Унитаза_" + number)
	_visual_box(self, Vector3(0.58, 0.09, 0.64), Vector3(side * 6.14, 0.48, room_z + 1.50), chrome, "Сиденье_Унитаза_" + number)

	# Vanity, basin, mirror and towel rail.
	_box(self, Vector3(0.82, 0.75, 0.54), Vector3(side * 6.91, 0.38, room_z + 1.62), wood, "Тумба_Раковины_" + number)
	_visual_box(self, Vector3(0.88, 0.10, 0.62), Vector3(side * 6.91, 0.80, room_z + 1.62), porcelain, "Раковина_" + number)
	_visual_box(self, Vector3(0.52, 0.045, 0.44), Vector3(side * 6.91, 1.40, room_z + 1.15), glass, "Зеркало_Ванной_" + number)
	_visual_box(self, Vector3(0.38, 0.035, 0.055), Vector3(side * 6.48, 1.30, room_z + 1.98), chrome, "Полотенцедержатель_" + number)
	_visual_box(self, Vector3(0.34, 0.24, 0.045), Vector3(side * 6.48, 1.16, room_z + 1.98), _material(Color(0.77, 0.73, 0.65)), "Полотенце_" + number)
	_visual_box(self, Vector3(0.08, 0.05, 0.08), Vector3(side * 6.78, 1.19, room_z + 1.62), chrome, "Кран_" + number)


func _build_room_drawer(side: float, room_z: float, number: String) -> void:
	var drawer := StaticBody3D.new()
	drawer.name = "Ящик_Тумбы_Номера_" + number
	drawer.position = Vector3(side * 6.48, 0.63, room_z + 0.18)
	drawer.set_script(DRAWER_SCRIPT)
	drawer.set("room_number", number)
	drawer.set("slide_direction", -side)
	drawer.add_to_group("interactable")
	add_child(drawer)

	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(0.18, 0.28, 0.42)
	collision.shape = shape
	drawer.add_child(collision)

	var assembly := Node3D.new()
	assembly.name = "Выдвижная_Часть"
	drawer.add_child(assembly)
	drawer.set("drawer_visual", assembly)

	var drawer_wood := _material(Color(0.16, 0.095, 0.055))
	var dark_wood := _material(Color(0.055, 0.038, 0.027))
	var brass := _material(Color(0.58, 0.40, 0.19), 0.38)
	_visual_box(assembly, Vector3(0.07, 0.22, 0.40), Vector3(-side * 0.045, 0.0, 0.0), drawer_wood, "Фасад_Ящика")
	_visual_box(assembly, Vector3(0.025, 0.15, 0.30), Vector3(-side * 0.085, -0.02, 0.0), dark_wood, "Внутренность_Ящика")
	_visual_box(assembly, Vector3(0.025, 0.045, 0.12), Vector3(-side * 0.09, 0.0, 0.0), brass, "Ручка_Ящика")

func _build_room_light_switch(side: float, room_z: float, number: String, room_light: OmniLight3D) -> void:
	var switch := StaticBody3D.new()
	switch.name = "Выключатель_Номера_" + number
	switch.position = Vector3(side * 2.34, 1.35, room_z + 1.02)
	switch.set_script(LIGHT_SWITCH_SCRIPT)
	switch.set("room_number", number)
	switch.set("room_light", room_light)
	switch.add_to_group("interactable")
	add_child(switch)
	room_light.add_to_group("room_toggle_light")

	var plate_mesh := BoxMesh.new()
	plate_mesh.size = Vector3(0.07, 0.26, 0.18)
	var plate := MeshInstance3D.new()
	plate.mesh = plate_mesh
	plate.material_override = _material(Color(0.07, 0.075, 0.078), 0.45)
	switch.add_child(plate)

	var button_mesh := BoxMesh.new()
	button_mesh.size = Vector3(0.035, 0.09, 0.055)
	var button_visual := MeshInstance3D.new()
	button_visual.mesh = button_mesh
	button_visual.position = Vector3(-side * 0.045, 0.0, 0.0)
	button_visual.material_override = _material(Color(0.62, 0.52, 0.36), 0.4)
	switch.add_child(button_visual)
	switch.set("button_visual", button_visual)

	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(0.16, 0.32, 0.24)
	collision.shape = shape
	switch.add_child(collision)

func _build_doors() -> void:
	var door_material := _textured_weathered_material(Color(0.36, 0.23, 0.14), WOOD_TEXTURE, 0.72, 0.24, 0.0, 0.84, 6.0)
	var trim_material := _textured_weathered_material(Color(0.56, 0.40, 0.25), WOOD_TEXTURE, 0.62, 0.16, 0.0, 0.68, 6.0)
	var panel_material := _textured_weathered_material(Color(0.24, 0.15, 0.10), WOOD_TEXTURE, 0.78, 0.24, 0.0, 0.82, 5.0)
	var dark_panel_material := _textured_weathered_material(Color(0.13, 0.085, 0.06), WOOD_TEXTURE, 0.84, 0.22, 0.0, 0.74, 5.0)

	for door_data in DOORS:
		var side := float(door_data["side"])
		var room_z := float(door_data["z"])
		var number := str(door_data["number"])

		var door := AnimatableBody3D.new()
		door.name = "Дверь_" + number
		door.position = Vector3(side * 2.08, 0.0, room_z - 0.625)
		door.set_script(DOOR_SCRIPT)
		door.set("room_number", number)
		door.set("open_direction", side)
		door.add_to_group("interactable")
		add_child(door)

		var mesh := BoxMesh.new()
		mesh.size = Vector3(0.1, 2.2, 1.25)
		var visual := MeshInstance3D.new()
		visual.mesh = mesh
		visual.material_override = door_material
		visual.position = Vector3(0.0, 1.1, 0.625)
		door.add_child(visual)

		var collision := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = Vector3(0.12, 2.2, 1.25)
		collision.shape = shape
		collision.position = Vector3(0.0, 1.1, 0.625)
		door.add_child(collision)

		# Two recessed wood panels give each door a proper moulded profile.
		for panel_spec in [
			{"y": 1.62, "height": 0.78},
			{"y": 0.70, "height": 0.58}
		]:
			var panel_y: float = panel_spec["y"]
			var panel_height: float = panel_spec["height"]
			var panel_face := MeshInstance3D.new()
			var panel_mesh := BoxMesh.new()
			panel_mesh.size = Vector3(0.018, panel_height, 0.76)
			panel_face.mesh = panel_mesh
			panel_face.material_override = dark_panel_material
			panel_face.position = Vector3(side * 0.066, panel_y, 0.625)
			door.add_child(panel_face)
			for panel_edge in [-1.0, 1.0]:
				var stile := MeshInstance3D.new()
				var stile_mesh := BoxMesh.new()
				stile_mesh.size = Vector3(0.025, panel_height + 0.07, 0.035)
				stile.mesh = stile_mesh
				stile.material_override = trim_material
				stile.position = Vector3(side * 0.073, panel_y, 0.625 + panel_edge * 0.405)
				door.add_child(stile)
			for rail_edge in [-1.0, 1.0]:
				var rail := MeshInstance3D.new()
				var rail_mesh := BoxMesh.new()
				rail_mesh.size = Vector3(0.025, 0.035, 0.84)
				rail.mesh = rail_mesh
				rail.material_override = trim_material
				rail.position = Vector3(side * 0.073, panel_y + rail_edge * (panel_height * 0.5 + 0.035), 0.625)
				door.add_child(rail)
			var raised_panel := MeshInstance3D.new()
			var raised_mesh := BoxMesh.new()
			raised_mesh.size = Vector3(0.012, panel_height * 0.72, 0.66)
			raised_panel.mesh = raised_mesh
			raised_panel.material_override = panel_material
			raised_panel.position = Vector3(side * 0.078, panel_y, 0.625)
			door.add_child(raised_panel)

		_visual_box(
			self,
			Vector3(0.035, 0.20, 0.46),
			Vector3(side * 1.94, 2.48, room_z),
			trim_material,
			"Номерная_Табличка"
		)
		var handle_pivot := Node3D.new()
		handle_pivot.name = "Поворотная_Ручка"
		handle_pivot.position = Vector3(side * 0.062, 1.08, 0.43)
		door.add_child(handle_pivot)
		var handle_base := MeshInstance3D.new()
		var handle_base_mesh := SphereMesh.new()
		handle_base_mesh.radius = 0.052
		handle_base_mesh.height = 0.09
		handle_base.mesh = handle_base_mesh
		handle_base.material_override = trim_material
		handle_pivot.add_child(handle_base)
		var handle_shaft := MeshInstance3D.new()
		var handle_shaft_mesh := CylinderMesh.new()
		handle_shaft_mesh.top_radius = 0.022
		handle_shaft_mesh.bottom_radius = 0.022
		handle_shaft_mesh.height = 0.16
		handle_shaft_mesh.radial_segments = 12
		handle_shaft.mesh = handle_shaft_mesh
		handle_shaft.material_override = trim_material
		handle_shaft.rotation_degrees.x = 90.0
		handle_shaft.position = Vector3(side * 0.012, 0.0, 0.075)
		handle_pivot.add_child(handle_shaft)
		var handle_end := MeshInstance3D.new()
		var handle_end_mesh := SphereMesh.new()
		handle_end_mesh.radius = 0.038
		handle_end.mesh = handle_end_mesh
		handle_end.material_override = trim_material
		handle_end.position = Vector3(side * 0.012, 0.0, 0.15)
		handle_pivot.add_child(handle_end)
		door.set("handle_visual", handle_pivot)

func _build_door_details() -> void:
	var frame_mat := _material(Color(0.30, 0.19, 0.105))
	var plaque_mat := _material(Color(0.045, 0.052, 0.056), 0.55)

	for door_data in DOORS:
		var side := float(door_data["side"])
		var room_z := float(door_data["z"])
		var number := str(door_data["number"])

		if not corridor_art_available:
			_visual_box(self, Vector3(0.12, 2.32, 0.10), Vector3(side * 2.075, 1.16, room_z - 0.80), frame_mat, "Дверная_Обналичка")
			_visual_box(self, Vector3(0.12, 2.32, 0.10), Vector3(side * 2.075, 1.16, room_z + 0.80), frame_mat, "Дверная_Обналичка")
			_visual_box(self, Vector3(0.12, 0.12, 1.72), Vector3(side * 2.075, 2.32, room_z), frame_mat, "Верхняя_Перемычка")
			_visual_box(self, Vector3(0.06, 0.34, 0.52), Vector3(side * 1.99, 2.57, room_z), plaque_mat, "Табличка_Номера")

		var room_label := Label3D.new()
		room_label.name = "Номер_На_Табличке_" + number
		room_label.text = number
		room_label.font_size = 40
		room_label.outline_size = 5
		room_label.modulate = Color(0.88, 0.72, 0.48)
		room_label.outline_modulate = Color(0.025, 0.022, 0.018)
		room_label.position = Vector3(side * 1.955, 2.48, room_z)
		room_label.rotation_degrees.y = side * 90.0
		add_child(room_label)

func _spawn_player() -> void:
	var player := PLAYER_SCENE.instantiate()
	player.name = "Player"
	player.position = Vector3(0.0, 0.1, 9.0)
	add_child(player)


func _build_ambient_audio() -> void:
	var ambience := Node.new()
	ambience.name = "MotelAmbientAudio"
	ambience.set_script(AMBIENT_AUDIO_SCRIPT)
	ambience.set("listener", get_node_or_null("Player"))
	add_child(ambience)
	MotelState.shift_changed.connect(Callable(ambience, "set_shift_phase"))
	ambience.call_deferred("set_shift_phase", MotelState.shift_phase, MotelState.day_number)


func _build_service_room() -> void:
	var floor_mat := _textured_weathered_material(Color(0.54, 0.50, 0.42), TILE_TEXTURE, 0.76, 0.26, 0.0, 0.84, 5.0)
	var wall_mat := _weathered_material(Color(0.16, 0.17, 0.16), 0.96, 0.34, 0.20)
	var metal := _material(Color(0.31, 0.33, 0.32), 0.48)
	var dark_metal := _material(Color(0.09, 0.105, 0.105), 0.5)
	var white := _material(Color(0.67, 0.66, 0.60))
	var wood := _textured_weathered_material(Color(0.40, 0.28, 0.18), WOOD_TEXTURE, 0.76, 0.22, 0.0, 0.78, 7.0)

	_box(self, Vector3(8.0, 0.2, 6.2), Vector3(0.0, -0.1, -14.1), floor_mat, "Служебное_Помещение_Пол")
	_box(self, Vector3(8.0, 0.2, 6.2), Vector3(0.0, 3.2, -14.1), wall_mat, "Служебное_Помещение_Потолок")
	_box(self, Vector3(0.2, 3.2, 6.2), Vector3(-4.0, 1.5, -14.1), wall_mat, "Служебная_Стена_Л")
	_box(self, Vector3(0.2, 3.2, 6.2), Vector3(4.0, 1.5, -14.1), wall_mat, "Служебная_Стена_П")
	_box(self, Vector3(8.0, 3.2, 0.2), Vector3(0.0, 1.5, -17.2), wall_mat, "Служебная_Задняя_Стена")
	_box(self, Vector3(2.9, 3.2, 0.2), Vector3(-2.55, 1.5, -11.0), wall_mat, "Служебный_Проём_Л")
	_box(self, Vector3(2.9, 3.2, 0.2), Vector3(2.55, 1.5, -11.0), wall_mat, "Служебный_Проём_П")
	_box(self, Vector3(8.0, 0.52, 0.2), Vector3(0.0, 2.94, -11.0), wall_mat, "Служебный_Проём_Верх")
	for x in [-1.12, 1.12]:
		_visual_box(self, Vector3(0.12, 2.25, 0.12), Vector3(x, 1.12, -10.88), wood, "Обналичка_Служебной_Двери")
	_visual_box(self, Vector3(2.35, 0.08, 0.28), Vector3(0.0, 2.35, -10.88), metal, "Табличка_Служебная")

	# Shelving and labelled storage bins.
	for shelf_y in [0.75, 1.55, 2.35]:
		_visual_box(self, Vector3(3.0, 0.08, 0.42), Vector3(-2.35, shelf_y, -16.65), metal, "Полка_Склада")
	for bin_x in [-3.35, -2.35, -1.35]:
		for bin_y in [1.05, 1.85]:
			_visual_box(self, Vector3(0.66, 0.42, 0.36), Vector3(bin_x, bin_y, -16.55), _material(Color(0.34, 0.36, 0.33)), "Контейнер_Склада")
			_visual_box(self, Vector3(0.42, 0.035, 0.018), Vector3(bin_x, bin_y + 0.02, -16.35), white, "Этикетка_Контейнера")

	# Laundry machines with doors and control panels.
	for x in [0.0, 1.35]:
		_box(self, Vector3(1.05, 1.35, 0.85), Vector3(x, 0.68, -16.45), white, "Стиральная_Машина")
		_visual_box(self, Vector3(0.66, 0.66, 0.06), Vector3(x, 0.62, -15.99), dark_metal, "Люк_Стиральной_Машины")
		_visual_box(self, Vector3(0.72, 0.10, 0.06), Vector3(x, 1.20, -15.98), metal, "Панель_Стиральной_Машины")
		_visual_box(self, Vector3(0.10, 0.10, 0.07), Vector3(x + 0.34, 1.20, -15.93), _material(Color(0.65, 0.40, 0.17)), "Индикатор_Машины")
	_visual_box(self, Vector3(1.1, 0.28, 0.9), Vector3(2.65, 1.95, -16.4), metal, "Водонагреватель")
	_visual_box(self, Vector3(0.08, 1.65, 0.08), Vector3(3.12, 1.10, -16.4), dark_metal, "Труба_Водонагревателя")
	_visual_box(self, Vector3(0.08, 1.65, 0.08), Vector3(2.18, 1.10, -16.4), dark_metal, "Труба_Водонагревателя")

	# Cleaning trolley, mop and buckets.
	_visual_box(self, Vector3(1.10, 0.12, 0.52), Vector3(-1.85, 0.72, -13.1), metal, "Тележка_Уборки")
	for wheel_x in [-2.25, -1.45]:
		for wheel_z in [-0.20, 0.20]:
			var wheel := CylinderMesh.new()
			wheel.top_radius = 0.09
			wheel.bottom_radius = 0.09
			wheel.height = 0.07
			var wheel_instance := MeshInstance3D.new()
			wheel_instance.mesh = wheel
			wheel_instance.material_override = dark_metal
			wheel_instance.position = Vector3(wheel_x, 0.48, -13.1 + wheel_z)
			wheel_instance.rotation_degrees.z = 90.0
			add_child(wheel_instance)
	_visual_box(self, Vector3(0.62, 0.70, 0.42), Vector3(-1.85, 1.12, -13.1), _material(Color(0.42, 0.39, 0.30)), "Корзина_Тележки")
	_visual_box(self, Vector3(0.45, 0.58, 0.42), Vector3(-3.1, 0.30, -12.55), _material(Color(0.22, 0.31, 0.34)), "Ведро")
	_visual_box(self, Vector3(0.06, 1.70, 0.06), Vector3(-3.1, 1.12, -12.55), wood, "Швабра")
	var service_light := OmniLight3D.new()
	service_light.position = Vector3(0.0, 2.75, -14.2)
	service_light.light_color = Color(0.78, 0.84, 0.78)
	service_light.light_energy = 0.0
	service_light.visible = false
	service_light.omni_range = 7.0
	add_child(service_light)
	_visual_box(self, Vector3(1.3, 0.08, 0.32), Vector3(0.0, 2.90, -14.2), white, "Светильник_Служебный")
	_build_service_maintenance_tasks(service_light)



func _build_service_maintenance_tasks(service_light: OmniLight3D) -> void:
	var spill := StaticBody3D.new()
	spill.name = "Загрязнение_Служебного_Помещения"
	spill.position = Vector3(2.15, 0.10, -13.35)
	spill.set_script(SUPPLY_TASK_SCRIPT)
	spill.set("task_id", "service_spill")
	spill.set("supply_id", "cleaning_kit")
	spill.set("task_title", "убрать загрязнение")
	spill.set("task_description", "ПЯТНО НА ПОЛУ\nНужно очистить участок пола в служебном помещении.")
	var stain_material := StandardMaterial3D.new()
	stain_material.albedo_color = Color(0.075, 0.055, 0.038, 0.92)
	stain_material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	stain_material.roughness = 1.0
	var stain_mesh := CylinderMesh.new()
	stain_mesh.top_radius = 0.46
	stain_mesh.bottom_radius = 0.56
	stain_mesh.height = 0.018
	var stain := MeshInstance3D.new()
	stain.name = "Пятно"
	stain.mesh = stain_mesh
	stain.material_override = stain_material
	spill.add_child(stain)
	var spill_collision := CollisionShape3D.new()
	var spill_shape := BoxShape3D.new()
	spill_shape.size = Vector3(0.95, 0.25, 0.95)
	spill_collision.shape = spill_shape
	spill.add_child(spill_collision)
	add_child(spill)

	var lamp_task := StaticBody3D.new()
	lamp_task.name = "Неисправная_Лампа_Служебного_Помещения"
	lamp_task.position = Vector3(3.68, 1.32, -14.2)
	lamp_task.set_script(SUPPLY_TASK_SCRIPT)
	lamp_task.set("task_id", "service_light")
	lamp_task.set("supply_id", "light_bulb")
	lamp_task.set("task_title", "заменить лампу")
	lamp_task.set("task_description", "СЛУЖЕБНОЕ ОСВЕЩЕНИЕ\nЛампа перегорела. Для восстановления света нужна запасная лампочка.")
	lamp_task.set("target_light", service_light)
	var panel_mesh := BoxMesh.new()
	panel_mesh.size = Vector3(0.10, 0.48, 0.34)
	var panel := MeshInstance3D.new()
	panel.mesh = panel_mesh
	panel.material_override = _material(Color(0.075, 0.085, 0.085), 0.48)
	lamp_task.add_child(panel)
	var bulb_mesh := SphereMesh.new()
	bulb_mesh.radius = 0.095
	bulb_mesh.height = 0.19
	var bulb := MeshInstance3D.new()
	bulb.position = Vector3(-0.075, 0.0, 0.0)
	bulb.mesh = bulb_mesh
	bulb.material_override = _material(Color(0.26, 0.28, 0.27), 0.3)
	lamp_task.add_child(bulb)
	var lamp_collision := CollisionShape3D.new()
	var lamp_shape := BoxShape3D.new()
	lamp_shape.size = Vector3(0.28, 0.58, 0.44)
	lamp_collision.shape = lamp_shape
	lamp_task.add_child(lamp_collision)
	add_child(lamp_task)


func _build_lobby() -> void:
	var legacy_start := get_child_count()
	var floor_mat := _textured_weathered_material(Color(0.72, 0.67, 0.57), TILE_TEXTURE, 0.48, 0.16, 0.0, 0.72, 3.5)
	var wall_mat := _weathered_material(Color(0.24, 0.22, 0.19), 0.95, 0.32, 0.16, 0.0, 0.18, 12.0)
	var trim := _textured_weathered_material(Color(0.48, 0.34, 0.22), WOOD_TEXTURE, 0.68, 0.18, 0.0, 0.76, 7.0)
	var wood := _textured_weathered_material(Color(0.32, 0.21, 0.14), WOOD_TEXTURE, 0.76, 0.22, 0.0, 0.84, 8.0)
	var upholstery := _textured_weathered_material(Color(0.48, 0.31, 0.30), FABRIC_TEXTURE, 0.96, 0.14, 0.0, 0.86, 5.0)
	var brass := _material(Color(0.62, 0.43, 0.20), 0.4)
	var screen := _material(Color(0.035, 0.055, 0.065), 0.25)
	var vending_glass := _material(Color(0.10, 0.21, 0.23), 0.2)
	vending_glass.emission_enabled = true
	vending_glass.emission = Color(0.025, 0.11, 0.13)

	_box(self, Vector3(15.0, 0.2, 7.6), Vector3(0.0, -0.1, 14.8), floor_mat, "Холл_Пол")
	_box(self, Vector3(15.0, 0.2, 7.6), Vector3(0.0, 3.2, 14.8), _material(Color(0.10, 0.095, 0.085)), "Холл_Потолок")
	_box(self, Vector3(0.2, 3.2, 7.6), Vector3(-7.5, 1.5, 14.8), wall_mat, "Холл_Стена_Л")
	_box(self, Vector3(0.2, 3.2, 7.6), Vector3(7.5, 1.5, 14.8), wall_mat, "Холл_Стена_П")
	# Front wall is split around the main entrance; the player can walk through to the lot.
	_box(self, Vector3(5.7, 3.2, 0.2), Vector3(-4.65, 1.5, 18.6), wall_mat, "Фасад_Л")
	_box(self, Vector3(5.7, 3.2, 0.2), Vector3(4.65, 1.5, 18.6), wall_mat, "Фасад_П")
	_box(self, Vector3(15.0, 0.52, 0.2), Vector3(0.0, 2.94, 18.6), wall_mat, "Фасадный_Козырёк")

	# Exterior facade articulation: layered trim, window surrounds and a sheltered entrance.
	var facade_trim := _textured_weathered_material(Color(0.25, 0.18, 0.12), WOOD_TEXTURE, 0.82, 0.26, 0.0, 0.78, 7.0)
	var facade_stone := _textured_weathered_material(Color(0.60, 0.56, 0.48), CONCRETE_TEXTURE, 0.90, 0.18, 0.0, 0.90, 4.0)
	var facade_glass := StandardMaterial3D.new()
	facade_glass.albedo_color = Color(0.045, 0.095, 0.105, 0.72)
	facade_glass.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	facade_glass.roughness = 0.22
	facade_glass.metallic = 0.08
	var facade_warm_glass := StandardMaterial3D.new()
	facade_warm_glass.albedo_color = Color(0.23, 0.19, 0.13, 0.78)
	facade_warm_glass.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	facade_warm_glass.roughness = 0.28
	facade_warm_glass.emission_enabled = true
	facade_warm_glass.emission = Color(0.12, 0.065, 0.025)
	facade_warm_glass.emission_energy_multiplier = 0.42

	# Continuous cornice and a darker lower band make the motel read as one building.
	_visual_box(self, Vector3(15.2, 0.16, 0.30), Vector3(0.0, 2.68, 18.48), facade_trim, "Карниз_Фасада")
	_visual_box(self, Vector3(15.0, 0.48, 0.055), Vector3(0.0, 0.34, 18.485), facade_stone, "Цоколь_Фасада")
	_visual_box(self, Vector3(15.0, 0.07, 0.08), Vector3(0.0, 0.61, 18.47), trim, "Пояс_Фасада")
	for x in [-7.38, -1.98, 1.98, 7.38]:
		_visual_box(self, Vector3(0.12, 2.62, 0.16), Vector3(x, 1.31, 18.46), facade_trim, "Вертикальная_Лопатка_Фасада")

	# Two broad lobby windows with mullions and recessed-looking frames.
	for window_x in [-4.62, 4.62]:
		_visual_box(self, Vector3(2.62, 1.48, 0.045), Vector3(window_x, 1.78, 18.475), facade_glass, "Окно_Фасада")
		_visual_box(self, Vector3(2.82, 0.10, 0.12), Vector3(window_x, 2.56, 18.43), facade_trim, "Верхняя_Рама_Фасада")
		_visual_box(self, Vector3(2.82, 0.12, 0.12), Vector3(window_x, 1.00, 18.43), facade_trim, "Подоконник_Фасада")
		for mullion_x in [-1.30, 0.0, 1.30]:
			_visual_box(self, Vector3(0.075, 1.48, 0.10), Vector3(window_x + mullion_x, 1.78, 18.43), facade_trim, "Переплёт_Фасада")
		_visual_box(self, Vector3(2.42, 0.055, 0.035), Vector3(window_x, 1.76, 18.405), facade_warm_glass, "Отражение_В_Окне")

	# Canopy fascia, underside ribs and warm recessed downlights.
	_visual_box(self, Vector3(4.38, 0.22, 0.12), Vector3(0.0, 2.58, 17.90), facade_trim, "Лицевая_Планка_Козырька")
	for rib_x in [-1.72, -0.86, 0.0, 0.86, 1.72]:
		_visual_box(self, Vector3(0.045, 0.035, 1.05), Vector3(rib_x, 2.765, 18.03), brass, "Ребро_Козырька")
	for light_x in [-1.35, 0.0, 1.35]:
		var canopy_light := OmniLight3D.new()
		canopy_light.position = Vector3(light_x, 2.67, 18.12)
		canopy_light.light_color = Color(1.0, 0.68, 0.39)
		canopy_light.light_energy = 0.34
		canopy_light.omni_range = 2.7
		canopy_light.omni_attenuation = 2.0
		canopy_light.shadow_enabled = false
		add_child(canopy_light)
		var downlight := _material(Color(0.82, 0.67, 0.43))
		downlight.emission_enabled = true
		downlight.emission = Color(0.72, 0.42, 0.19)
		_visual_box(self, Vector3(0.28, 0.025, 0.18), Vector3(light_x, 2.665, 18.12), downlight, "Встроенный_Светильник_Козырька")

	for x in [-1.92, 1.92]:
		_visual_box(self, Vector3(0.16, 2.5, 0.18), Vector3(x, 1.25, 18.48), trim, "Колонна_Входа")
	_visual_box(self, Vector3(4.1, 0.16, 1.25), Vector3(0.0, 2.85, 18.0), trim, "Козырёк_Входа")
	_visual_box(self, Vector3(4.15, 0.08, 0.18), Vector3(0.0, 2.74, 17.91), brass, "Полоса_Козырька")

	# Floor zoning and reception counter.
	_visual_box(self, Vector3(7.6, 0.025, 3.25), Vector3(0.0, 0.018, 13.0), _material(Color(0.13, 0.11, 0.095)), "Ковёр_Холла")
	for x in [-3.2, -1.6, 0.0, 1.6, 3.2]:
		_visual_box(self, Vector3(0.025, 0.012, 6.7), Vector3(x, 0.018, 14.8), trim, "Шов_Плитки_Холла")
	_box(self, Vector3(4.1, 1.02, 0.34), Vector3(0.0, 0.54, 15.05), wood, "Стойка_Регистрации")
	_box(self, Vector3(4.35, 0.13, 1.08), Vector3(0.0, 1.10, 14.95), trim, "Столешница_Регистрации")
	_visual_box(self, Vector3(0.18, 0.18, 0.06), Vector3(0.0, 1.20, 14.36), brass, "Эмблема_Стойки")
	_visual_box(self, Vector3(0.72, 0.48, 0.10), Vector3(-0.88, 1.48, 15.10), screen, "Монитор_Регистрации")
	_build_supply_shop_terminal()
	_build_registration_terminal()
	_build_patrol_tablet()
	_visual_box(self, Vector3(0.56, 0.04, 0.38), Vector3(-0.88, 1.22, 15.13), screen, "Подставка_Монитора")
	_visual_box(self, Vector3(0.38, 0.07, 0.28), Vector3(0.15, 1.20, 15.15), screen, "Клавиатура_Регистрации")
	_visual_box(self, Vector3(0.30, 0.05, 0.22), Vector3(1.10, 1.20, 15.12), brass, "Подставка_Телефона")
	_visual_box(self, Vector3(0.28, 0.22, 0.20), Vector3(1.10, 1.34, 15.12), wood, "Телефон_Регистрации")

	# Backdrop and reception signage.
	_visual_box(self, Vector3(5.0, 1.20, 0.12), Vector3(0.0, 2.15, 17.20), wood, "Панель_За_Стойкой")
	var reception_label := Label3D.new()
	reception_label.text = "RECEPTION"
	reception_label.font_size = 56
	reception_label.modulate = Color(0.82, 0.68, 0.48)
	reception_label.outline_size = 8
	reception_label.outline_modulate = Color(0.035, 0.025, 0.018)
	reception_label.position = Vector3(0.0, 2.10, 17.11)
	add_child(reception_label)

	# Waiting area with two sofas, tables, wall lights and plants.
	for side in [-1.0, 1.0]:
		var sofa_x: float = float(side) * 5.0
		_box(self, Vector3(2.25, 0.44, 0.92), Vector3(sofa_x, 0.45, 13.65), upholstery, "Диван_Холла")
		_box(self, Vector3(2.25, 0.62, 0.22), Vector3(sofa_x, 0.86, 14.02), upholstery, "Спинка_Дивана")
		for arm_x in [-1.05, 1.05]:
			_visual_box(self, Vector3(0.20, 0.65, 0.92), Vector3(sofa_x + arm_x, 0.60, 13.65), wood, "Подлокотник_Дивана")
		_visual_box(self, Vector3(1.25, 0.38, 0.75), Vector3(sofa_x, 0.30, 15.45), wood, "Журнальный_Столик")
		_visual_box(self, Vector3(1.17, 0.035, 0.67), Vector3(sofa_x, 0.52, 15.45), trim, "Столешница_Журнального_Столика")
		_build_potted_plant(Vector3(side * 6.55, 0.0, 12.2), "Растение_Холла")
		_visual_box(self, Vector3(0.68, 1.32, 0.42), Vector3(side * 6.95, 0.68, 16.65), _material(Color(0.12, 0.14, 0.15)), "Автомат_Напитков")
		_visual_box(self, Vector3(0.48, 0.74, 0.035), Vector3(side * 6.95, 0.86, 16.42), vending_glass, "Стекло_Автомата")
		var vending_light := OmniLight3D.new()
		vending_light.position = Vector3(side * 6.95, 0.92, 16.12)
		vending_light.light_color = Color(0.28, 0.68, 0.66)
		vending_light.light_energy = 0.20
		vending_light.omni_range = 2.6
		vending_light.omni_attenuation = 2.0
		vending_light.shadow_enabled = false
		add_child(vending_light)
		vending_light.add_to_group("ambient_flicker")
		for shelf_y in [0.68, 0.96, 1.24]:
			_visual_box(self, Vector3(0.38, 0.025, 0.08), Vector3(side * 6.95, shelf_y, 16.38), brass, "Полка_Автомата")

	# Small office storage behind the desk, with an open route behind reception.
	_visual_box(self, Vector3(0.12, 2.15, 3.1), Vector3(-3.15, 1.07, 17.0), trim, "Перегородка_Офиса_Л")
	_visual_box(self, Vector3(0.12, 2.15, 3.1), Vector3(3.15, 1.07, 17.0), trim, "Перегородка_Офиса_П")
	_visual_box(self, Vector3(1.45, 0.85, 0.55), Vector3(4.9, 0.43, 17.4), wood, "Шкаф_Ресепшена")
	_visual_box(self, Vector3(0.045, 0.58, 0.50), Vector3(4.55, 1.25, 17.4), brass, "Ручка_Шкафа")

	# Warm ceiling fixtures and entrance lighting.
	for x in [-4.7, 0.0, 4.7]:
		var lobby_light := OmniLight3D.new()
		lobby_light.position = Vector3(x, 2.75, 14.65)
		lobby_light.light_color = Color(1.0, 0.70, 0.43)
		lobby_light.light_energy = 0.56
		lobby_light.omni_range = 5.5
		lobby_light.shadow_enabled = false
		add_child(lobby_light)
		_visual_box(self, Vector3(0.62, 0.07, 0.28), Vector3(x, 2.94, 14.65), _material(Color(0.78, 0.62, 0.40)), "Плафон_Холла")
	for x in [-1.5, 1.5]:
		var entrance_light := OmniLight3D.new()
		entrance_light.position = Vector3(x, 2.5, 18.0)
		entrance_light.light_color = Color(1.0, 0.72, 0.45)
		entrance_light.light_energy = 0.7
		entrance_light.omni_range = 4.0
		add_child(entrance_light)

	if corridor_art_available:
		_hide_legacy_meshes_since(legacy_start)


func _build_registration_terminal() -> void:
	var terminal := StaticBody3D.new()
	terminal.name = "Журнал_Регистрации"
	terminal.position = Vector3(1.62, 1.245, 15.10)
	terminal.set_script(REGISTRATION_TERMINAL_SCRIPT)
	terminal.add_to_group("interactable")
	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(0.86, 0.28, 0.58)
	collision.shape = shape
	terminal.add_child(collision)
	var cover := _material(Color(0.12, 0.075, 0.045), 0.92)
	var paper := _material(Color(0.62, 0.56, 0.43), 0.96)
	var brass := _material(Color(0.50, 0.36, 0.18), 0.52)
	_visual_box(terminal, Vector3(0.62, 0.07, 0.42), Vector3.ZERO, cover, "Обложка_Журнала")
	_visual_box(terminal, Vector3(0.52, 0.012, 0.34), Vector3(0.0, 0.041, -0.015), paper, "Страница_Журнала")
	_visual_box(terminal, Vector3(0.035, 0.014, 0.35), Vector3(-0.29, 0.046, 0.0), brass, "Корешок_Журнала")
	var label := Label3D.new()
	label.name = "Надпись_Журнала"
	label.text = "GUEST REGISTER"
	label.font_size = 24
	label.pixel_size = 0.0025
	label.modulate = Color(0.72, 0.66, 0.52)
	label.position = Vector3(0.0, 0.052, -0.02)
	terminal.add_child(label)
	add_child(terminal)


func _build_patrol_tablet() -> void:
	var tablet := StaticBody3D.new()
	tablet.name = "Планшет_Ночного_Обхода"
	tablet.position = Vector3(0.48, 1.265, 14.48)
	tablet.set_script(PATROL_TABLET_SCRIPT)
	tablet.add_to_group("interactable")
	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(0.68, 0.20, 0.82)
	collision.shape = shape
	tablet.add_child(collision)
	var body_material := _material(Color(0.035, 0.055, 0.058), 0.45)
	var screen_material := StandardMaterial3D.new()
	screen_material.albedo_color = Color(0.055, 0.16, 0.15)
	screen_material.emission_enabled = true
	screen_material.emission = Color(0.035, 0.22, 0.17)
	screen_material.emission_energy_multiplier = 0.48
	_visual_box(tablet, Vector3(0.58, 0.065, 0.72), Vector3.ZERO, body_material, "Корпус_Планшета")
	_visual_box(tablet, Vector3(0.49, 0.012, 0.60), Vector3(0.0, 0.039, 0.0), screen_material, "Экран_Планшета")
	var label := Label3D.new()
	label.name = "Экранная_Надпись"
	label.text = "MOTEL\nSECURITY"
	label.font_size = 26
	label.pixel_size = 0.0026
	label.modulate = Color(0.56, 0.91, 0.78)
	label.position = Vector3(0.0, 0.048, 0.0)
	tablet.add_child(label)
	add_child(tablet)


func _build_supply_shop_terminal() -> void:
	var terminal := StaticBody3D.new()
	terminal.name = "Компьютер_Заказа_Расходников"
	terminal.position = Vector3(-0.88, 1.48, 15.10)
	terminal.set_script(SUPPLY_TERMINAL_SCRIPT)
	terminal.add_to_group("interactable")
	add_child(terminal)
	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(0.88, 0.62, 0.20)
	collision.shape = shape
	terminal.add_child(collision)
	var screen_label := Label3D.new()
	screen_label.name = "Экран_Компьютера"
	screen_label.text = "MOTEL\nSUPPLY"
	screen_label.font_size = 34
	screen_label.pixel_size = 0.0035
	screen_label.modulate = Color(0.48, 0.84, 0.76)
	screen_label.outline_size = 5
	screen_label.outline_modulate = Color(0.015, 0.035, 0.035)
	screen_label.position = Vector3(0.0, 0.015, -0.106)
	terminal.add_child(screen_label)

func _build_parking_and_exterior() -> void:
	var asphalt := _textured_weathered_material(Color(0.52, 0.55, 0.56), ASPHALT_TEXTURE, 0.38, 0.26, 0.46, 0.92, 8.0)
	var concrete := _textured_weathered_material(Color(0.72, 0.69, 0.61), CONCRETE_TEXTURE, 0.88, 0.18, 0.0, 0.88, 4.0)
	var line_mat := _material(Color(0.72, 0.68, 0.54))
	var grass := _material(Color(0.055, 0.095, 0.07))
	var dark_metal := _material(Color(0.075, 0.085, 0.09), 0.45)

	_box(self, Vector3(36.0, 0.2, 22.0), Vector3(0.0, -0.12, 30.0), asphalt, "Парковка_Асфальт")
	_box(self, Vector3(15.0, 0.16, 1.15), Vector3(0.0, -0.01, 19.15), concrete, "Тротуар_Перед_Мотелем")
	_box(self, Vector3(42.0, 0.25, 6.5), Vector3(0.0, -0.20, 43.8), asphalt, "Подъездная_Дорога")
	_box(self, Vector3(36.0, 0.16, 1.0), Vector3(0.0, -0.02, 41.0), concrete, "Бордюр_Дороги")
	_box(self, Vector3(2.5, 0.12, 22.0), Vector3(-19.0, -0.10, 30.0), grass, "Газон_Л")
	_box(self, Vector3(2.5, 0.12, 22.0), Vector3(19.0, -0.10, 30.0), grass, "Газон_П")

	# Painted parking bays and the access lane.
	for index in range(11):
		var x := -15.5 + float(index) * 3.1
		_visual_box(self, Vector3(0.055, 0.014, 5.8), Vector3(x, -0.012, 25.0), line_mat, "Разметка_Парковки")
	_visual_box(self, Vector3(31.0, 0.014, 0.055), Vector3(0.0, -0.012, 27.9), line_mat, "Линия_Парковки")
	_visual_box(self, Vector3(31.0, 0.014, 0.055), Vector3(0.0, -0.012, 22.1), line_mat, "Линия_Парковки")

	# Parked vehicles are intentionally low-poly and non-blocking for exploration.
	_build_parked_car(Vector3(-10.0, 0.0, 25.0), Color(0.19, 0.23, 0.27), "Седан_Л")
	_build_parked_car(Vector3(-3.3, 0.0, 25.0), Color(0.33, 0.12, 0.10), "Седан_Красный")
	_build_parked_car(Vector3(4.0, 0.0, 25.0), Color(0.31, 0.30, 0.26), "Седан_Светлый")
	_build_parked_car(Vector3(11.0, 0.0, 25.0), Color(0.12, 0.15, 0.14), "Универсал")

	# Lamp posts illuminate both the parking row and the walkway.
	_build_lamp_post(Vector3(-15.5, 0.0, 25.5), "Фонарь_Л")
	_build_lamp_post(Vector3(15.5, 0.0, 25.5), "Фонарь_П")
	_build_lamp_post(Vector3(0.0, 0.0, 35.5), "Фонарь_Дальний")

	# Entrance sign and exterior service corner.
	_visual_box(self, Vector3(2.55, 1.55, 0.18), Vector3(-12.8, 3.0, 17.4), dark_metal, "Щит_Вывески_Мотеля")
	var sign_label := Label3D.new()
	sign_label.text = "MOTEL"
	sign_label.font_size = 72
	sign_label.modulate = Color(0.86, 0.69, 0.46)
	sign_label.outline_size = 9
	sign_label.outline_modulate = Color(0.02, 0.025, 0.025)
	sign_label.position = Vector3(-12.8, 3.05, 17.28)
	sign_label.rotation_degrees.y = 180.0
	add_child(sign_label)
	var sign_glow := OmniLight3D.new()
	sign_glow.name = "Подсветка_Вывески"
	sign_glow.position = Vector3(-12.8, 3.0, 16.65)
	sign_glow.light_color = Color(0.88, 0.48, 0.24)
	sign_glow.light_energy = 0.62
	sign_glow.omni_range = 5.8
	sign_glow.omni_attenuation = 1.8
	sign_glow.shadow_enabled = false
	add_child(sign_glow)
	sign_glow.add_to_group("ambient_flicker")
	_visual_box(self, Vector3(0.18, 3.6, 0.18), Vector3(-12.8, 1.8, 17.4), dark_metal, "Стойка_Вывески")
	_visual_box(self, Vector3(2.1, 0.45, 0.08), Vector3(-12.8, 2.05, 17.27), _material(Color(0.19, 0.26, 0.23)), "Нижняя_Плашка_Вывески")

	_box(self, Vector3(2.5, 1.35, 1.25), Vector3(-9.4, 0.68, 15.2), dark_metal, "Контейнер_Для_Мусора")
	_visual_box(self, Vector3(2.58, 0.10, 1.32), Vector3(-9.4, 1.38, 15.2), _material(Color(0.13, 0.15, 0.15)), "Крышка_Контейнера")
	_visual_box(self, Vector3(1.65, 0.78, 0.06), Vector3(-9.4, 0.77, 14.55), _material(Color(0.16, 0.19, 0.19)), "Дверца_Контейнера")
	_visual_box(self, Vector3(0.08, 0.45, 0.07), Vector3(-8.72, 0.78, 14.49), concrete, "Ручка_Контейнера")

	# Low landscaping frames the entrance and side edges.
	for x in [-6.6, 6.6]:
		_box(self, Vector3(1.7, 0.34, 0.8), Vector3(x, 0.07, 19.55), concrete, "Клумба_Входа")
		_build_potted_plant(Vector3(x, 0.24, 19.55), "Куст_У_Входа")
	for x in [-17.2, 17.2]:
		for z in [22.0, 31.0, 38.0]:
			_visual_box(self, Vector3(0.42, 0.30, 0.42), Vector3(x, 0.04, z), grass, "Куст_По_Краю")
	_build_parking_maintenance_task()
	_build_wet_puddles()
	_build_parking_rain()


func _build_wet_puddles() -> void:
	var puddle_material := StandardMaterial3D.new()
	puddle_material.albedo_color = Color(0.035, 0.052, 0.055, 0.82)
	puddle_material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	puddle_material.roughness = 0.16
	puddle_material.metallic = 0.12

	var puddle_specs: Array[Dictionary] = [
		{"position": Vector3(-13.0, -0.012, 28.5), "scale": Vector3(1.8, 0.006, 0.58), "rotation": 0.24},
		{"position": Vector3(-6.0, -0.012, 34.0), "scale": Vector3(1.15, 0.005, 0.42), "rotation": -0.36},
		{"position": Vector3(2.5, -0.012, 29.0), "scale": Vector3(2.1, 0.006, 0.62), "rotation": 0.12},
		{"position": Vector3(9.0, -0.012, 36.0), "scale": Vector3(1.45, 0.005, 0.48), "rotation": -0.18},
		{"position": Vector3(14.0, -0.012, 27.0), "scale": Vector3(1.1, 0.005, 0.38), "rotation": 0.48},
		{"position": Vector3(-1.5, -0.012, 39.0), "scale": Vector3(2.5, 0.006, 0.52), "rotation": -0.08}
	]
	for spec in puddle_specs:
		var puddle_mesh := SphereMesh.new()
		puddle_mesh.radius = 1.0
		puddle_mesh.height = 2.0
		puddle_mesh.radial_segments = 20
		puddle_mesh.rings = 8
		var puddle := MeshInstance3D.new()
		puddle.mesh = puddle_mesh
		puddle.material_override = puddle_material
		var puddle_position: Vector3 = spec["position"]
		var puddle_scale: Vector3 = spec["scale"]
		var puddle_rotation: float = spec["rotation"]
		puddle.position = puddle_position
		puddle.scale = puddle_scale
		puddle.rotation.y = puddle_rotation
		puddle.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(puddle)


func _build_parking_rain() -> void:
	var rain_quad := QuadMesh.new()
	rain_quad.size = Vector2(0.012, 0.22)
	var rain_material := StandardMaterial3D.new()
	rain_material.albedo_color = Color(0.58, 0.68, 0.70, 0.30)
	rain_material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	rain_material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	rain_material.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	rain_quad.material = rain_material

	var rain := GPUParticles3D.new()
	rain.name = "Дождь_На_Парковке"
	rain.position = Vector3(0.0, 6.8, 30.0)
	rain.amount = 170
	rain.lifetime = 1.65
	rain.preprocess = 1.65
	rain.speed_scale = 0.88
	rain.local_coords = true
	rain.visibility_aabb = AABB(Vector3(-20.0, -9.0, -14.0), Vector3(40.0, 18.0, 28.0))
	var rain_process := ParticleProcessMaterial.new()
	rain_process.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	rain_process.emission_box_extents = Vector3(17.0, 3.8, 10.5)
	rain_process.direction = Vector3(-0.035, -1.0, 0.018)
	rain_process.spread = 3.0
	rain_process.initial_velocity_min = 3.8
	rain_process.initial_velocity_max = 5.2
	rain_process.gravity = Vector3(0.0, -0.45, 0.0)
	rain_process.damping_min = 0.0
	rain_process.damping_max = 0.08
	rain_process.scale_min = 0.65
	rain_process.scale_max = 1.0
	rain.process_material = rain_process
	rain.draw_pass_1 = rain_quad
	add_child(rain)


func _build_parking_maintenance_task() -> void:
	var task := StaticBody3D.new()
	task.name = "Уборка_Парковки"
	task.position = Vector3(-15.2, 0.10, 30.5)
	task.set_script(SUPPLY_TASK_SCRIPT)
	task.set("task_id", "parking_cleanup")
	task.set("supply_id", "cleaning_kit")
	task.set("task_title", "убрать мусор на парковке")
	task.set("task_description", "МУСОР У КРАЯ ПАРКОВКИ\nНужно убрать загрязнённый участок и собрать оставленный мусор. Потребуется набор уборки.")
	var stain_material := StandardMaterial3D.new()
	stain_material.albedo_color = Color(0.095, 0.072, 0.048, 0.94)
	stain_material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	stain_material.roughness = 1.0
	var stain_mesh := CylinderMesh.new()
	stain_mesh.top_radius = 0.43
	stain_mesh.bottom_radius = 0.55
	stain_mesh.height = 0.018
	var stain := MeshInstance3D.new()
	stain.name = "Загрязнение_Асфальта"
	stain.mesh = stain_mesh
	stain.material_override = stain_material
	task.add_child(stain)
	var litter_material := _material(Color(0.62, 0.59, 0.49))
	for piece in range(3):
		var litter_mesh := BoxMesh.new()
		litter_mesh.size = Vector3(0.12, 0.018, 0.08)
		var litter := MeshInstance3D.new()
		litter.position = Vector3(-0.25 + float(piece) * 0.24, 0.018, 0.12 if piece % 2 == 0 else -0.13)
		litter.rotation.y = float(piece) * 0.65
		litter.mesh = litter_mesh
		litter.material_override = litter_material
		task.add_child(litter)
	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(1.05, 0.28, 1.05)
	collision.shape = shape
	task.add_child(collision)
	add_child(task)


func _build_parked_car(center: Vector3, body_color: Color, car_name: String) -> void:
	var car := StaticBody3D.new()
	car.name = car_name
	car.position = center
	add_child(car)
	var car_collision := CollisionShape3D.new()
	var car_shape := BoxShape3D.new()
	car_shape.size = Vector3(2.0, 1.45, 4.15)
	car_collision.shape = car_shape
	car_collision.position = Vector3(0.0, 0.78, 0.0)
	car.add_child(car_collision)
	var body_mat := _material(body_color, 0.36)
	var glass := StandardMaterial3D.new()
	glass.albedo_color = Color(0.045, 0.075, 0.085, 0.82)
	glass.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	glass.roughness = 0.16
	var rubber := _material(Color(0.025, 0.028, 0.03))
	var chrome := _material(Color(0.42, 0.43, 0.42), 0.25)
	var headlight := _material(Color(0.82, 0.73, 0.51))
	headlight.emission_enabled = true
	headlight.emission = Color(0.45, 0.30, 0.12)
	var tail := _material(Color(0.42, 0.045, 0.03))
	var dark_trim := _material(Color(0.035, 0.041, 0.043), 0.48)
	var rubber_trim := _material(Color(0.055, 0.061, 0.061), 0.72)
	var plate_mat := _material(Color(0.58, 0.57, 0.51), 0.68)
	var rear_lamp := _material(Color(0.36, 0.035, 0.025))
	rear_lamp.emission_enabled = true
	rear_lamp.emission = Color(0.16, 0.012, 0.008)
	_visual_box(car, Vector3(1.88, 0.62, 4.05), Vector3(0.0, 0.72, 0.0), body_mat, "Кузов")
	_visual_box(car, Vector3(1.42, 0.66, 2.08), Vector3(0.0, 1.30, 0.02), body_mat, "Крыша")
	_visual_box(car, Vector3(1.30, 0.42, 1.82), Vector3(0.0, 1.34, 0.02), glass, "Остекление")

	# Separate windscreens and side windows break up the large glass block.
	_visual_box(car, Vector3(1.18, 0.39, 0.035), Vector3(0.0, 1.34, -1.055), glass, "Лобовое_Стекло")
	_visual_box(car, Vector3(1.16, 0.34, 0.035), Vector3(0.0, 1.34, 1.095), glass, "Заднее_Стекло")
	for side in [-1.0, 1.0]:
		_visual_box(car, Vector3(0.035, 0.34, 0.78), Vector3(side * 0.724, 1.34, -0.48), glass, "Боковое_Стекло_Переднее")
		_visual_box(car, Vector3(0.035, 0.34, 0.70), Vector3(side * 0.724, 1.34, 0.55), glass, "Боковое_Стекло_Заднее")
		# Window pillars, lower sills and door outlines.
		for pillar_z in [-0.94, -0.02, 1.00]:
			_visual_box(car, Vector3(0.055, 0.52, 0.075), Vector3(side * 0.735, 1.34, pillar_z), dark_trim, "Стойка_Окна")
		_visual_box(car, Vector3(0.055, 0.13, 2.45), Vector3(side * 0.948, 0.48, 0.0), rubber_trim, "Боковой_Порог")
		for seam_z in [-0.82, 0.98]:
			_visual_box(car, Vector3(0.018, 0.48, 0.018), Vector3(side * 0.951, 0.79, seam_z), dark_trim, "Шов_Двери")
		for handle_z in [-0.48, 0.58]:
			_visual_box(car, Vector3(0.035, 0.045, 0.22), Vector3(side * 0.972, 0.98, handle_z), chrome, "Ручка_Двери")
		_visual_box(car, Vector3(0.16, 0.12, 0.22), Vector3(side * 1.025, 1.23, -0.78), dark_trim, "Корпус_Зеркала")
		_visual_box(car, Vector3(0.035, 0.095, 0.17), Vector3(side * 1.105, 1.24, -0.78), chrome, "Стекло_Зеркала")

	# Front and rear detailing: grille, plates, lamps and a subtle maker badge.
	_visual_box(car, Vector3(0.82, 0.19, 0.035), Vector3(0.0, 0.61, -2.065), dark_trim, "Решётка_Радиатора")
	for grille_bar in range(5):
		_visual_box(car, Vector3(0.025, 0.13, 0.012), Vector3(-0.30 + float(grille_bar) * 0.15, 0.61, -2.09), chrome, "Планка_Решётки")
	_visual_box(car, Vector3(0.42, 0.10, 0.025), Vector3(0.0, 0.43, -2.115), plate_mat, "Передний_Номер")
	_visual_box(car, Vector3(0.42, 0.10, 0.025), Vector3(0.0, 0.48, 2.115), plate_mat, "Задний_Номер")
	_visual_box(car, Vector3(0.24, 0.07, 0.025), Vector3(0.0, 0.90, -2.065), chrome, "Эмблема")
	_visual_box(car, Vector3(0.54, 0.10, 0.035), Vector3(0.0, 0.83, 2.065), dark_trim, "Накладка_Багажника")
	_visual_box(car, Vector3(0.54, 0.13, 0.045), Vector3(0.0, 0.82, 2.095), rear_lamp, "Стоп_Сигнал")
	_visual_box(car, Vector3(1.86, 0.15, 0.16), Vector3(0.0, 0.39, -2.02), chrome, "Передний_Бампер")
	_visual_box(car, Vector3(1.86, 0.15, 0.16), Vector3(0.0, 0.39, 2.02), chrome, "Задний_Бампер")
	for x in [-0.58, 0.58]:
		_visual_box(car, Vector3(0.34, 0.18, 0.06), Vector3(x, 0.82, -2.055), headlight, "Фара")
		_visual_box(car, Vector3(0.34, 0.18, 0.06), Vector3(x, 0.82, 2.055), tail, "Задний_Фонарь")
		_visual_box(car, Vector3(0.11, 0.10, 0.04), Vector3(x, 0.59, -2.065), dark_trim, "Противотуманка")
	for x in [-1.0, 1.0]:
		for z in [-1.28, 1.28]:
			var wheel_mesh := CylinderMesh.new()
			wheel_mesh.top_radius = 0.34
			wheel_mesh.bottom_radius = 0.34
			wheel_mesh.height = 0.22
			wheel_mesh.radial_segments = 12
			var wheel := MeshInstance3D.new()
			wheel.mesh = wheel_mesh
			wheel.material_override = rubber
			wheel.position = Vector3(x, 0.40, z)
			wheel.rotation_degrees.z = 90.0
			car.add_child(wheel)
			var hub := CylinderMesh.new()
			hub.top_radius = 0.16
			hub.bottom_radius = 0.16
			hub.height = 0.23
			hub.radial_segments = 12
			var hub_instance := MeshInstance3D.new()
			hub_instance.mesh = hub
			hub_instance.material_override = chrome
			hub_instance.position = Vector3(x * 1.008, 0.40, z)
			hub_instance.rotation_degrees.z = 90.0
			car.add_child(hub_instance)


func _build_lamp_post(position: Vector3, post_name: String) -> void:
	var metal := _material(Color(0.075, 0.085, 0.085), 0.52)
	var lamp_mat := _material(Color(0.85, 0.66, 0.38))
	lamp_mat.emission_enabled = true
	lamp_mat.emission = Color(0.68, 0.40, 0.16)
	var base := CylinderMesh.new()
	base.top_radius = 0.28
	base.bottom_radius = 0.34
	base.height = 0.25
	var base_instance := MeshInstance3D.new()
	base_instance.mesh = base
	base_instance.material_override = metal
	base_instance.position = position + Vector3(0.0, 0.12, 0.0)
	add_child(base_instance)
	var pole := CylinderMesh.new()
	pole.top_radius = 0.075
	pole.bottom_radius = 0.12
	pole.height = 5.3
	var pole_instance := MeshInstance3D.new()
	pole_instance.mesh = pole
	pole_instance.material_override = metal
	pole_instance.position = position + Vector3(0.0, 2.8, 0.0)
	add_child(pole_instance)
	_visual_box(self, Vector3(0.80, 0.12, 0.48), position + Vector3(0.0, 5.5, 0.0), metal, "Корпус_Фонаря")
	_visual_box(self, Vector3(0.62, 0.045, 0.30), position + Vector3(0.0, 5.42, 0.0), lamp_mat, "Плафон_Фонаря")
	var light := OmniLight3D.new()
	light.position = position + Vector3(0.0, 5.25, 0.0)
	light.light_color = Color(1.0, 0.70, 0.42)
	light.light_energy = 1.15
	light.omni_range = 11.0
	light.omni_attenuation = 1.7
	light.shadow_enabled = false
	add_child(light)
	light.add_to_group("ambient_flicker")


func _build_potted_plant(position: Vector3, plant_name: String) -> void:
	var pot := _material(Color(0.18, 0.12, 0.085))
	var soil := _material(Color(0.07, 0.055, 0.035))
	var leaves := _material(Color(0.10, 0.20, 0.12))
	_visual_box(self, Vector3(0.48, 0.42, 0.48), position + Vector3(0.0, 0.21, 0.0), pot, plant_name + "_Кашпо")
	_visual_box(self, Vector3(0.42, 0.035, 0.42), position + Vector3(0.0, 0.43, 0.0), soil, plant_name + "_Земля")
	for offset in [Vector3(0.0, 0.78, 0.0), Vector3(0.18, 0.70, 0.08), Vector3(-0.18, 0.70, -0.08), Vector3(0.08, 0.88, -0.14), Vector3(-0.12, 0.86, 0.14)]:
		var leaf := SphereMesh.new()
		leaf.radius = 0.24
		leaf.height = 0.72
		leaf.radial_segments = 8
		leaf.rings = 5
		var leaf_instance := MeshInstance3D.new()
		leaf_instance.mesh = leaf
		leaf_instance.material_override = leaves
		leaf_instance.position = position + offset
		leaf_instance.scale = Vector3(0.82, 1.0, 0.72)
		add_child(leaf_instance)
		leaf_instance.add_to_group("ambient_sway")

func _start_ambient_animations() -> void:
	# Subtle, irregular light fluctuations give the motel a lived-in night atmosphere.
	# Only dedicated ambient lights flicker. Room lights are controlled by switches,
	# so they must not have a second Tween competing for light_energy.
	for node in get_tree().get_nodes_in_group("ambient_flicker"):
		if node is OmniLight3D:
			var light := node as OmniLight3D
			var original_energy := light.light_energy
			var tween := create_tween()
			tween.set_loops()
			tween.tween_interval(randf_range(3.0, 8.0))
			tween.tween_property(light, "light_energy", original_energy * randf_range(0.62, 0.80), 0.055)
			tween.tween_property(light, "light_energy", original_energy * randf_range(0.91, 1.03), randf_range(0.08, 0.14))
			tween.tween_property(light, "light_energy", original_energy, randf_range(0.16, 0.28))
	# Plants and curtains move only slightly, as if air is circulating through the building.
	for node in get_tree().get_nodes_in_group("ambient_sway"):
		if node is Node3D:
			var visual := node as Node3D
			var start_rotation := visual.rotation
			var sway := create_tween()
			sway.set_loops()
			sway.set_trans(Tween.TRANS_SINE)
			sway.set_ease(Tween.EASE_IN_OUT)
			sway.tween_property(visual, "rotation:z", start_rotation.z + randf_range(0.012, 0.028), randf_range(2.2, 3.8))
			sway.tween_property(visual, "rotation:z", start_rotation.z - randf_range(0.012, 0.028), randf_range(2.2, 3.8))
			sway.tween_property(visual, "rotation:z", start_rotation.z, randf_range(2.2, 3.8))

