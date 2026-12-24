extends Node3D

const PLAYER_SCENE := preload("res://scenes/player.tscn")
const DOOR_SCRIPT := preload("res://scripts/interactable_door.gd")
const LIGHT_SWITCH_SCRIPT := preload("res://scripts/room_light_switch.gd")
const DRAWER_SCRIPT := preload("res://scripts/room_drawer.gd")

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
	_build_environment()
	_build_corridor()
	_build_corridor_details()
	_build_rooms()
	_build_doors()
	_build_door_details()
	_spawn_player()

func _material(color: Color, roughness: float = 0.92) -> StandardMaterial3D:
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	material.roughness = roughness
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
	var environment := Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = Color(0.012, 0.014, 0.018)
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color(0.12, 0.14, 0.17)
	environment.ambient_light_energy = 0.28
	environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	world.environment = environment
	add_child(world)

	var moon := DirectionalLight3D.new()
	moon.rotation_degrees = Vector3(-38.0, -25.0, 0.0)
	moon.light_color = Color(0.48, 0.55, 0.68)
	moon.light_energy = 0.22
	moon.shadow_enabled = false
	add_child(moon)

func _build_corridor() -> void:
	var floor_mat := _material(Color(0.105, 0.095, 0.083))
	var wall_mat := _material(Color(0.19, 0.17, 0.145))
	var ceiling_mat := _material(Color(0.075, 0.073, 0.068))
	var trim_mat := _material(Color(0.29, 0.19, 0.105))

	_box(self, Vector3(4.4, 0.2, CORRIDOR_HALF_LENGTH * 2.0), Vector3(0.0, -0.1, 0.0), floor_mat, "Коридор_Пол")
	_box(self, Vector3(4.4, 0.2, CORRIDOR_HALF_LENGTH * 2.0), Vector3(0.0, 3.2, 0.0), ceiling_mat, "Коридор_Потолок")
	_box(self, Vector3(4.4, 3.2, 0.2), Vector3(0.0, 1.5, -CORRIDOR_HALF_LENGTH), wall_mat, "Дальняя_Стена")
	_box(self, Vector3(4.4, 3.2, 0.2), Vector3(0.0, 1.5, CORRIDOR_HALF_LENGTH), wall_mat, "Входная_Стена")

	_build_side_wall(-1.0, wall_mat)
	_build_side_wall(1.0, wall_mat)

	for z in [-7.0, -1.0, 5.0, 9.0]:
		var lamp := OmniLight3D.new()
		lamp.position = Vector3(0.0, 2.72, z)
		lamp.light_color = Color(1.0, 0.56, 0.27)
		lamp.light_energy = 0.58
		lamp.omni_range = 4.8
		lamp.omni_attenuation = 2.0
		lamp.shadow_enabled = false
		add_child(lamp)
		_box(self, Vector3(0.48, 0.06, 0.22), Vector3(0.0, 2.94, z), trim_mat, "Плафон")

func _build_corridor_details() -> void:
	var carpet_mat := _material(Color(0.105, 0.025, 0.026))
	var carpet_border := _material(Color(0.34, 0.19, 0.105))
	var baseboard_mat := _material(Color(0.25, 0.16, 0.095))
	var fixture_mat := _material(Color(0.18, 0.13, 0.085), 0.48)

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
			_box(
				self,
				Vector3(0.2, 3.2, segment_length),
				Vector3(side * 2.2, 1.5, cursor + segment_length * 0.5),
				material,
				"Боковая_Стена"
			)
		cursor = gap_end

	if cursor < CORRIDOR_HALF_LENGTH:
		var segment_length := CORRIDOR_HALF_LENGTH - cursor
		_box(
			self,
			Vector3(0.2, 3.2, segment_length),
			Vector3(side * 2.2, 1.5, cursor + segment_length * 0.5),
			material,
			"Боковая_Стена"
		)

func _build_rooms() -> void:
	var room_floor := _material(Color(0.13, 0.115, 0.095))
	var room_wall := _material(Color(0.22, 0.19, 0.155))
	var room_ceiling := _material(Color(0.09, 0.085, 0.075))
	var bed_base := _material(Color(0.16, 0.12, 0.10))
	var bed_cover := _material(Color(0.28, 0.25, 0.21))
	var wood := _material(Color(0.20, 0.12, 0.075))
	var mirror := _material(Color(0.09, 0.12, 0.14), 0.35)

	for door_data in DOORS:
		var side := float(door_data["side"])
		var room_z := float(door_data["z"])
		var number := str(door_data["number"])
		var center_x := side * 4.75

		_box(self, Vector3(5.1, 0.2, 5.1), Vector3(center_x, -0.1, room_z), room_floor, "Номер_" + number + "_Пол")
		_box(self, Vector3(5.1, 0.2, 5.1), Vector3(center_x, 3.2, room_z), room_ceiling, "Номер_" + number + "_Потолок")
		_box(self, Vector3(0.2, 3.2, 5.1), Vector3(side * 7.35, 1.5, room_z), room_wall, "Номер_" + number + "_Внешняя_Стена")
		_box(self, Vector3(5.1, 3.2, 0.2), Vector3(center_x, 1.5, room_z - ROOM_HALF_DEPTH), room_wall, "Номер_" + number + "_Стена_A")
		_box(self, Vector3(5.1, 3.2, 0.2), Vector3(center_x, 1.5, room_z + ROOM_HALF_DEPTH), room_wall, "Номер_" + number + "_Стена_B")

		_box(self, Vector3(2.0, 0.45, 1.35), Vector3(side * 5.55, 0.23, room_z - 0.55), bed_base, "Кровать_" + number)
		_box(self, Vector3(1.92, 0.16, 1.28), Vector3(side * 5.55, 0.53, room_z - 0.55), bed_cover, "Покрывало_" + number)
		_box(self, Vector3(0.9, 0.82, 0.48), Vector3(side * 6.62, 0.41, room_z + 1.45), wood, "Тумба_" + number)
		_build_room_drawer(side, room_z, number)
		_box(self, Vector3(0.72, 0.95, 0.07), Vector3(side * 7.23, 1.8, room_z - 0.75), mirror, "Зеркало_" + number)

		var lamp := OmniLight3D.new()
		lamp.position = Vector3(center_x, 2.55, room_z + 1.2)
		lamp.light_color = Color(1.0, 0.62, 0.36)
		lamp.light_energy = 0.52
		lamp.omni_range = 4.4
		lamp.shadow_enabled = false
		add_child(lamp)
		_build_room_light_switch(side, room_z, number, lamp)


func _build_room_drawer(side: float, room_z: float, number: String) -> void:
	var drawer := StaticBody3D.new()
	drawer.name = "Ящик_Тумбы_Номера_" + number
	drawer.position = Vector3(side * 6.14, 0.63, room_z + 1.45)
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

	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(0.16, 0.32, 0.24)
	collision.shape = shape
	switch.add_child(collision)

func _build_doors() -> void:
	var door_material := _material(Color(0.105, 0.065, 0.04))
	var trim_material := _material(Color(0.31, 0.21, 0.12))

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

		var inlay := MeshInstance3D.new()
		var inlay_mesh := BoxMesh.new()
		inlay_mesh.size = Vector3(0.025, 1.32, 0.58)
		inlay.mesh = inlay_mesh
		inlay.material_override = trim_material
		inlay.position = Vector3(side * 0.058, 1.1, 0.625)
		door.add_child(inlay)

		_visual_box(
			self,
			Vector3(0.035, 0.20, 0.46),
			Vector3(side * 1.94, 2.48, room_z),
			trim_material,
			"Номерная_Табличка"
		)
		_visual_box(
			self,
			Vector3(0.04, 0.09, 0.10),
			Vector3(side * 1.92, 1.1, room_z + 0.44),
			trim_material,
			"Дверная_Ручка"
		)

func _build_door_details() -> void:
	var frame_mat := _material(Color(0.30, 0.19, 0.105))
	var plaque_mat := _material(Color(0.045, 0.052, 0.056), 0.55)

	for door_data in DOORS:
		var side := float(door_data["side"])
		var room_z := float(door_data["z"])
		var number := str(door_data["number"])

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
	player.position = Vector3(0.0, 0.1, 9.0)
	add_child(player)
