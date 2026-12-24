extends Node3D

const PLAYER_SCENE := preload("res://scenes/player.tscn")
const DOOR_SCRIPT := preload("res://scripts/interactable_door.gd")
const ENTITY_SCRIPT := preload("res://scripts/corridor_entity.gd")
const GUEST_SCRIPT := preload("res://scripts/guest_visitor.gd")
const NIGHT_INCIDENT_SCRIPT := preload("res://scripts/night_incident.gd")
const ROOM_SERVICE_SCRIPT := preload("res://scripts/room_service_task.gd")
const RECEPTION_SCRIPT := preload("res://scripts/reception_desk.gd")
const VISUAL_OVERHAUL_SCRIPT := preload("res://scripts/horror_visual_overhaul.gd")
const SAVE_PATH := "user://motel_save.json"
const SAVE_VERSION := 2
const CLEANING_BUNDLE_PRICE: int = 45
const PARTS_BUNDLE_PRICE: int = 60
const SUPPLY_BUNDLE_SIZE: int = 2
const MAX_SUPPLY_STOCK: int = 10

const CORRIDOR_HALF_LENGTH: float = 11.0
const ROOM_HALF_DEPTH: float = 2.55
const DOOR_GAP_HALF: float = 0.82

var corridor_lights: Array[OmniLight3D] = []
var guest_index: int = 0
var accepted_guests: int = 0
var refused_guests: int = 0
var danger_level: int = 0
var shift_phase: String = "day"
var player_ref: Node
var night_incident_index: int = 0
var night_incidents_inspected: int = 0
var room_states: Dictionary = {}
var cash_balance: int = 180
var cleaning_supplies: int = 2
var spare_parts: int = 2
var total_checkins: int = 0
var total_checkouts: int = 0
var total_revenue: int = 0
var day_number: int = 1
var resume_night: bool = false
var resume_next_day: bool = false

const DOORS: Array[Dictionary] = [
	{"number": "01", "side": -1.0, "z": 7.5},
	{"number": "02", "side": 1.0, "z": 3.5},
	{"number": "03", "side": -1.0, "z": -0.5},
	{"number": "04", "side": 1.0, "z": -4.5},
	{"number": "05", "side": -1.0, "z": -8.5}
]

func _ready() -> void:
	_initialize_room_states()
	_load_motel_state()
	_build_environment()
	_build_corridor()
	_build_rooms()
	_build_doors()
	_build_reception_desk()
	_build_room_service_tasks()
	_setup_first_encounter()
	_spawn_player()
	_refresh_motel_status()
	if resume_next_day:
		_advance_to_next_day()
	elif resume_night:
		_set_night_lighting()
		if night_incidents_inspected >= 2:
			_finish_night_shift()
		else:
			_spawn_night_incident()
	else:
		_start_guest_sequence()
	var visual_overhaul := Node3D.new()
	visual_overhaul.name = "HorrorVisualOverhaul"
	visual_overhaul.set_script(VISUAL_OVERHAUL_SCRIPT)
	add_child(visual_overhaul)

func _initialize_room_states() -> void:
	for door_data in DOORS:
		var room_number := str(door_data["number"])
		room_states[room_number] = {
			"occupied": false,
			"cleanliness": 100,
			"condition": 100,
			"guest": ""
		}
	room_states["02"]["cleanliness"] = 35
	room_states["04"]["condition"] = 45


func _load_motel_state() -> void:
	if not FileAccess.file_exists(SAVE_PATH):
		return
	var file := FileAccess.open(SAVE_PATH, FileAccess.READ)
	if file == null:
		push_warning("Не удалось открыть сохранение мотеля.")
		return
	var parser := JSON.new()
	var parse_error := parser.parse(file.get_as_text())
	file.close()
	if parse_error != OK or typeof(parser.data) != TYPE_DICTIONARY:
		push_warning("Файл сохранения мотеля повреждён; используются начальные значения.")
		return
	var data: Dictionary = parser.data
	var loaded_version := int(data.get("version", 0))
	if loaded_version < 1 or loaded_version > SAVE_VERSION:
		push_warning("Версия сохранения не поддерживается; используются начальные значения.")
		return

	day_number = maxi(1, int(data.get("day_number", 1)))
	guest_index = clampi(int(data.get("guest_index", 0)), 0, 3)
	accepted_guests = maxi(0, int(data.get("accepted_guests", 0)))
	refused_guests = maxi(0, int(data.get("refused_guests", 0)))
	danger_level = maxi(0, int(data.get("danger_level", 0)))
	night_incidents_inspected = clampi(int(data.get("night_incidents_inspected", 0)), 0, 2)
	var saved_phase := str(data.get("shift_phase", "day"))
	resume_night = saved_phase == "night"
	resume_next_day = saved_phase == "morning"
	if resume_night:
		shift_phase = "night"
		night_incident_index = night_incidents_inspected
	elif resume_next_day:
		shift_phase = "morning"
		guest_index = 0
	else:
		shift_phase = "day"

	cash_balance = maxi(0, int(data.get("cash_balance", cash_balance)))
	cleaning_supplies = clampi(int(data.get("cleaning_supplies", cleaning_supplies)), 0, MAX_SUPPLY_STOCK)
	spare_parts = clampi(int(data.get("spare_parts", spare_parts)), 0, MAX_SUPPLY_STOCK)
	total_checkins = maxi(0, int(data.get("total_checkins", total_checkins)))
	total_checkouts = maxi(0, int(data.get("total_checkouts", total_checkouts)))
	total_revenue = maxi(0, int(data.get("total_revenue", total_revenue)))
	var saved_rooms: Dictionary = data.get("rooms", {})
	for room_number in room_states.keys():
		if not saved_rooms.has(room_number):
			continue
		if typeof(saved_rooms[room_number]) != TYPE_DICTIONARY:
			continue
		var room: Dictionary = room_states[room_number]
		var saved_room: Dictionary = saved_rooms[room_number]
		room["occupied"] = bool(saved_room.get("occupied", false))
		room["cleanliness"] = clampi(int(saved_room.get("cleanliness", 100)), 0, 100)
		room["condition"] = clampi(int(saved_room.get("condition", 100)), 0, 100)
		room["guest"] = str(saved_room.get("guest", ""))


func _save_motel_state() -> bool:
	var payload := {
		"version": SAVE_VERSION,
		"day_number": day_number,
		"guest_index": guest_index,
		"shift_phase": shift_phase,
		"accepted_guests": accepted_guests,
		"refused_guests": refused_guests,
		"danger_level": danger_level,
		"night_incident_index": night_incident_index,
		"night_incidents_inspected": night_incidents_inspected,
		"cash_balance": cash_balance,
		"cleaning_supplies": cleaning_supplies,
		"spare_parts": spare_parts,
		"total_checkins": total_checkins,
		"total_checkouts": total_checkouts,
		"total_revenue": total_revenue,
		"rooms": room_states
	}
	var file := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if file == null:
		push_warning("Не удалось сохранить состояние мотеля.")
		return false
	file.store_string(JSON.stringify(payload, "\t"))
	file.flush()
	file.close()
	return true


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


func _decoration_box(parent: Node3D, size: Vector3, pos: Vector3, material: Material, node_name: String) -> MeshInstance3D:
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
	var carpet_mat := _material(Color(0.115, 0.038, 0.032))
	var carpet_edge_mat := _material(Color(0.34, 0.22, 0.12))

	_box(self, Vector3(4.4, 0.2, CORRIDOR_HALF_LENGTH * 2.0), Vector3(0.0, -0.1, 0.0), floor_mat, "Коридор_Пол")
	_decoration_box(self, Vector3(1.58, 0.025, 19.5), Vector3(0.0, 0.014, 0.0), carpet_mat, "Ковровая_дорожка")
	_decoration_box(self, Vector3(0.035, 0.008, 19.3), Vector3(-0.74, 0.031, 0.0), carpet_edge_mat, "Край_ковра_Л")
	_decoration_box(self, Vector3(0.035, 0.008, 19.3), Vector3(0.74, 0.031, 0.0), carpet_edge_mat, "Край_ковра_П")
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
		corridor_lights.append(lamp)
		_box(self, Vector3(0.48, 0.06, 0.22), Vector3(0.0, 2.94, z), trim_mat, "Плафон")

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
	var rug_material := _material(Color(0.105, 0.034, 0.030))
	var brass_material := _material(Color(0.42, 0.29, 0.13), 0.55)

	for door_data in DOORS:
		var side := float(door_data["side"])
		var room_z := float(door_data["z"])
		var number := str(door_data["number"])
		var center_x := side * 4.75

		_box(self, Vector3(5.1, 0.2, 5.1), Vector3(center_x, -0.1, room_z), room_floor, "Номер_" + number + "_Пол")
		_decoration_box(self, Vector3(2.65, 0.025, 2.0), Vector3(center_x, 0.014, room_z - 0.35), rug_material, "Ковёр_номера_" + number)
		_box(self, Vector3(5.1, 0.2, 5.1), Vector3(center_x, 3.2, room_z), room_ceiling, "Номер_" + number + "_Потолок")
		_box(self, Vector3(0.2, 3.2, 5.1), Vector3(side * 7.35, 1.5, room_z), room_wall, "Номер_" + number + "_Внешняя_Стена")
		_box(self, Vector3(5.1, 3.2, 0.2), Vector3(center_x, 1.5, room_z - ROOM_HALF_DEPTH), room_wall, "Номер_" + number + "_Стена_A")
		_build_room_back_wall(center_x, room_z, side, room_wall, number)

		_box(self, Vector3(2.0, 0.45, 1.35), Vector3(side * 5.55, 0.23, room_z - 0.55), bed_base, "Кровать_" + number)
		_box(self, Vector3(1.92, 0.16, 1.28), Vector3(side * 5.55, 0.53, room_z - 0.55), bed_cover, "Покрывало_" + number)
		_box(self, Vector3(0.9, 0.82, 0.48), Vector3(side * 6.62, 0.41, room_z + 1.45), wood, "Тумба_" + number)
		_box(self, Vector3(0.72, 0.95, 0.07), Vector3(side * 7.23, 1.8, room_z - 0.75), mirror, "Зеркало_" + number)
		_decoration_box(self, Vector3(0.22, 0.045, 0.22), Vector3(side * 6.62, 0.86, room_z + 1.45), brass_material, "Основание_лампы_" + number)
		_decoration_box(self, Vector3(0.15, 0.20, 0.15), Vector3(side * 6.62, 0.99, room_z + 1.45), room_ceiling, "Абажур_" + number)

		var lamp := OmniLight3D.new()
		lamp.position = Vector3(center_x, 2.55, room_z + 1.2)
		lamp.light_color = Color(1.0, 0.62, 0.36)
		lamp.light_energy = 0.52
		lamp.omni_range = 4.4
		lamp.shadow_enabled = false
		add_child(lamp)

func _build_room_back_wall(center_x: float, room_z: float, side: float, material: Material, room_number: String) -> void:
	# The rear wall has a real opening so the room window is not a dark panel
	# placed in front of solid geometry.
	var wall_left_x := center_x - ROOM_HALF_DEPTH
	var wall_right_x := center_x + ROOM_HALF_DEPTH
	var window_center_x := side * 6.10
	var window_half_width := 0.675
	var window_left_x := window_center_x - window_half_width
	var window_right_x := window_center_x + window_half_width
	var wall_z := room_z + ROOM_HALF_DEPTH

	var left_width := window_left_x - wall_left_x
	if left_width > 0.05:
		_box(self, Vector3(left_width, 3.2, 0.2),
			Vector3(wall_left_x + left_width * 0.5, 1.5, wall_z),
			material, "Номер_" + room_number + "_Стена_B_Left")

	var right_width := wall_right_x - window_right_x
	if right_width > 0.05:
		_box(self, Vector3(right_width, 3.2, 0.2),
			Vector3(window_right_x + right_width * 0.5, 1.5, wall_z),
			material, "Номер_" + room_number + "_Стена_B_Right")

	var window_width := window_half_width * 2.0
	var window_bottom := 1.41
	var window_top := 2.43
	var lower_height := window_bottom
	var upper_height := 3.1 - window_top
	_box(self, Vector3(window_width, lower_height, 0.2),
		Vector3(window_center_x, lower_height * 0.5, wall_z),
		material, "Номер_" + room_number + "_Подоконная_Стена")
	_box(self, Vector3(window_width, upper_height, 0.2),
		Vector3(window_center_x, window_top + upper_height * 0.5, wall_z),
		material, "Номер_" + room_number + "_Верхняя_Стена")


func _build_doors() -> void:
	var door_material := _material(Color(0.105, 0.065, 0.04))
	var trim_material := _material(Color(0.31, 0.21, 0.12))
	var sign_material := _material(Color(0.035, 0.045, 0.052))
	var inset_material := _material(Color(0.055, 0.033, 0.024))
	var hardware_material := _material(Color(0.40, 0.30, 0.16), 0.46)
	var hinge_material := _material(Color(0.23, 0.21, 0.17), 0.52)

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
		door.call("setup", number, self)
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

		# Two recessed wood panels give every room door a real door-leaf profile.
		for panel_data in [
			{"y": 1.52, "height": 0.88, "width": 0.82},
			{"y": 0.48, "height": 0.48, "width": 0.82}
		]:
			var panel_mesh := BoxMesh.new()
			panel_mesh.size = Vector3(0.025, float(panel_data["height"]), float(panel_data["width"]))
			var panel := MeshInstance3D.new()
			panel.name = "Дверная_филёнка"
			panel.mesh = panel_mesh
			panel.material_override = inset_material
			panel.position = Vector3(-side * 0.058, float(panel_data["y"]), 0.625)
			door.add_child(panel)

		# Brass peephole, lock plate and handle are attached to the door so they move with it.
		var lock_plate_mesh := BoxMesh.new()
		lock_plate_mesh.size = Vector3(0.025, 0.22, 0.11)
		var lock_plate := MeshInstance3D.new()
		lock_plate.name = "Планка_замка"
		lock_plate.mesh = lock_plate_mesh
		lock_plate.material_override = hardware_material
		lock_plate.position = Vector3(-side * 0.065, 1.08, 1.00)
		door.add_child(lock_plate)

		var knob_mesh := SphereMesh.new()
		knob_mesh.radius = 0.045
		knob_mesh.height = 0.09
		knob_mesh.radial_segments = 10
		knob_mesh.rings = 6
		var knob := MeshInstance3D.new()
		knob.name = "Дверная_ручка"
		knob.mesh = knob_mesh
		knob.material_override = hardware_material
		knob.position = Vector3(-side * 0.10, 1.08, 1.00)
		door.add_child(knob)

		var peephole_mesh := CylinderMesh.new()
		peephole_mesh.top_radius = 0.035
		peephole_mesh.bottom_radius = 0.035
		peephole_mesh.height = 0.028
		var peephole := MeshInstance3D.new()
		peephole.name = "Глазок"
		peephole.mesh = peephole_mesh
		peephole.material_override = hardware_material
		peephole.rotation.z = PI * 0.5
		peephole.position = Vector3(-side * 0.065, 1.78, 0.42)
		door.add_child(peephole)

		# Hinges sit on the jamb side of the door leaf.
		for hinge_y in [0.26, 1.10, 1.94]:
			var hinge_mesh := BoxMesh.new()
			hinge_mesh.size = Vector3(0.035, 0.16, 0.12)
			var hinge := MeshInstance3D.new()
			hinge.name = "Петля"
			hinge.mesh = hinge_mesh
			hinge.material_override = hinge_material
			hinge.position = Vector3(side * 0.035, hinge_y, 0.12)
			door.add_child(hinge)

		_box(
			self,
			Vector3(0.035, 0.20, 0.46),
			Vector3(side * 1.94, 2.48, room_z),
			trim_material,
			"Номерная_Табличка"
		)
		var number_label := Label3D.new()
		number_label.text = number
		number_label.position = Vector3(side * 1.91, 2.48, room_z)
		number_label.font_size = 42
		number_label.pixel_size = 0.004
		number_label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		number_label.modulate = Color(0.88, 0.76, 0.55)
		add_child(number_label)

func get_guest_ledger() -> String:
	var phase_label := "ДНЕВНАЯ СМЕНА" if shift_phase == "day" else ("НОЧНОЕ ДЕЖУРСТВО" if shift_phase == "night" else "РАССВЕТ")
	var report := "ДЕНЬ " + str(day_number).pad_zeros(2) + "  •  " + phase_label + "\n"
	report += "КАССА: " + str(cash_balance) + " ₽\n"
	report += "СРЕДСТВА ДЛЯ УБОРКИ: " + str(cleaning_supplies) + "/" + str(MAX_SUPPLY_STOCK) + "\n"
	report += "ЗАПАСНЫЕ ДЕТАЛИ: " + str(spare_parts) + "/" + str(MAX_SUPPLY_STOCK) + "\n"
	report += "ПОПОЛНЕНИЕ: уборка ×2 — " + str(CLEANING_BUNDLE_PRICE) + " ₽  •  детали ×2 — " + str(PARTS_BUNDLE_PRICE) + " ₽\n"
	report += "ЗАСЕЛЕНИЯ: " + str(total_checkins) + "  •  ВЫСЕЛЕНИЯ: " + str(total_checkouts) + "\n"
	report += "ВЫРУЧКА ЗА ПРОЖИВАНИЕ: " + str(total_revenue) + " ₽\n\n"
	report += "СОСТОЯНИЕ НОМЕРОВ\n"
	for door_data in DOORS:
		var room_number := str(door_data["number"])
		var room: Dictionary = room_states[room_number]
		report += "НОМЕР " + room_number + "  —  " + get_room_status(room_number) + "\n"
		if bool(room["occupied"]):
			report += "   ГОСТЬ: " + str(room.get("guest", "—")) + "\n"
		else:
			report += "   ГОСТЬ: —\n"
	return report


func _build_reception_desk() -> void:
	var desk := StaticBody3D.new()
	desk.name = "Ресепшен"
	desk.set_script(RECEPTION_SCRIPT)
	desk.call("setup", self)
	desk.position = Vector3(1.25, 0.0, 9.55)
	add_child(desk)


func _build_room_service_tasks() -> void:
	for room_number in room_states.keys():
		_ensure_room_service_tasks(str(room_number))


func _ensure_room_service_tasks(room_number: String) -> void:
	if not room_states.has(room_number):
		return
	var room: Dictionary = room_states[room_number]
	if bool(room.get("occupied", false)):
		return
	if int(room.get("cleanliness", 100)) < 70 and not _has_room_service_task(room_number, "clean"):
		_spawn_room_service_task(room_number, "clean")
	if int(room.get("condition", 100)) < 70 and not _has_room_service_task(room_number, "repair"):
		_spawn_room_service_task(room_number, "repair")


func _has_room_service_task(room_number: String, task_type: String) -> bool:
	for task in get_tree().get_nodes_in_group("room_service_task"):
		if is_instance_valid(task) and str(task.get("room_number")) == room_number and str(task.get("task_type")) == task_type:
			return true
	return false


func _spawn_room_service_task(room_number: String, task_type: String) -> void:
	if _has_room_service_task(room_number, task_type):
		return
	for door_data in DOORS:
		if str(door_data["number"]) != room_number:
			continue
		var task := StaticBody3D.new()
		task.set_script(ROOM_SERVICE_SCRIPT)
		task.call("setup", room_number, task_type, self)
		var side := float(door_data["side"])
		var task_x := 3.10 if task_type == "clean" else 3.82
		task.position = Vector3(side * task_x, 0.0, float(door_data["z"]) + 1.0)
		add_child(task)
		return


func get_available_rooms() -> Array[String]:
	var available: Array[String] = []
	for door_data in DOORS:
		var room_number := str(door_data["number"])
		if get_room_status(room_number) == "ГОТОВ":
			available.append(room_number)
	return available


func get_room_status(room_number: String) -> String:
	if not room_states.has(room_number):
		return "НЕИЗВЕСТЕН"
	var room: Dictionary = room_states[room_number]
	if bool(room["occupied"]):
		return "ЗАНЯТ"
	if int(room["cleanliness"]) < 70:
		return "НУЖНА УБОРКА"
	if int(room["condition"]) < 70:
		return "НУЖЕН РЕМОНТ"
	return "ГОТОВ"


func get_room_door_position(room_number: String) -> Vector3:
	for door_data in DOORS:
		if str(door_data["number"]) == room_number:
			return Vector3(float(door_data["side"]) * 1.32, 0.0, float(door_data["z"]))
	return Vector3.ZERO


func get_occupied_rooms() -> Array[String]:
	var occupied: Array[String] = []
	for door_data in DOORS:
		var room_number := str(door_data["number"])
		var room: Dictionary = room_states.get(room_number, {})
		if bool(room.get("occupied", false)):
			occupied.append(room_number)
	return occupied


func get_room_guest_name(room_number: String) -> String:
	if not room_states.has(room_number):
		return ""
	var room: Dictionary = room_states[room_number]
	return str(room.get("guest", ""))


func checkout_room(room_number: String) -> bool:
	if not room_states.has(room_number):
		return false
	var room: Dictionary = room_states[room_number]
	if not bool(room.get("occupied", false)):
		return false
	room["occupied"] = false
	room["guest"] = ""
	room["cleanliness"] = maxi(0, int(room.get("cleanliness", 100)) - 35)
	room["condition"] = maxi(0, int(room.get("condition", 100)) - 5)
	room_states[room_number] = room
	total_checkouts += 1
	_ensure_room_service_tasks(room_number)
	_refresh_motel_status()
	_save_motel_state()
	if is_instance_valid(player_ref) and player_ref.has_method("set_objective"):
		player_ref.call("set_objective", "ГОСТЬ ВЫЕХАЛ  •  НОМЕР " + room_number + " НУЖДАЕТСЯ В ПРОВЕРКЕ")
	return true


func resolve_room_service_task(room_number: String, task_type: String) -> bool:
	if not room_states.has(room_number):
		return false
	var room: Dictionary = room_states[room_number]
	if bool(room.get("occupied", false)):
		return false
	if task_type == "clean":
		if int(room.get("cleanliness", 100)) >= 70 or cleaning_supplies <= 0:
			if player_ref and player_ref.has_method("set_objective"):
				player_ref.call("set_objective", "СРЕДСТВА ДЛЯ УБОРКИ ЗАКОНЧИЛИСЬ")
			return false
		cleaning_supplies -= 1
		room["cleanliness"] = 100
	elif task_type == "repair":
		if int(room.get("condition", 100)) >= 70 or spare_parts <= 0:
			if player_ref and player_ref.has_method("set_objective"):
				player_ref.call("set_objective", "ЗАПАСНЫЕ ДЕТАЛИ ЗАКОНЧИЛИСЬ")
			return false
		spare_parts -= 1
		room["condition"] = 100
	else:
		return false
	_refresh_motel_status()
	_save_motel_state()
	if player_ref and player_ref.has_method("set_objective"):
		player_ref.call("set_objective", "НОМЕР " + room_number + " ПОДГОТОВЛЕН")
	return true


func purchase_cleaning_supplies() -> bool:
	if cash_balance < CLEANING_BUNDLE_PRICE or cleaning_supplies >= MAX_SUPPLY_STOCK:
		return false
	cash_balance -= CLEANING_BUNDLE_PRICE
	cleaning_supplies = mini(cleaning_supplies + SUPPLY_BUNDLE_SIZE, MAX_SUPPLY_STOCK)
	_refresh_motel_status()
	_save_motel_state()
	return true


func purchase_spare_parts() -> bool:
	if cash_balance < PARTS_BUNDLE_PRICE or spare_parts >= MAX_SUPPLY_STOCK:
		return false
	cash_balance -= PARTS_BUNDLE_PRICE
	spare_parts = mini(spare_parts + SUPPLY_BUNDLE_SIZE, MAX_SUPPLY_STOCK)
	_refresh_motel_status()
	_save_motel_state()
	return true


func _refresh_motel_status() -> void:
	var occupied := 0
	for room_variant in room_states.values():
		var room: Dictionary = room_variant
		if bool(room["occupied"]):
			occupied += 1
	if player_ref and is_instance_valid(player_ref) and player_ref.has_method("set_motel_status"):
		var status := "ДЕНЬ " + str(day_number).pad_zeros(2) + "  •  КАССА  " + str(cash_balance) + " ₽\n"
		status += "ГОТОВЫЕ НОМЕРА  " + str(get_available_rooms().size()) + "/5\n"
		status += "ЗАНЯТО  " + str(occupied) + "\n"
		status += "УБОРКА  " + str(cleaning_supplies) + "   •   ДЕТАЛИ  " + str(spare_parts)
		player_ref.call("set_motel_status", status)


func _spawn_player() -> void:
	player_ref = PLAYER_SCENE.instantiate()
	player_ref.position = Vector3(0.0, 0.1, 9.0)
	add_child(player_ref)


func _start_guest_sequence() -> void:
	if shift_phase != "day":
		return
	if player_ref and player_ref.has_method("set_objective"):
		player_ref.call("set_objective", "ДЕНЬ " + str(day_number).pad_zeros(2) + "  •  ОЖИДАНИЕ ПОСЕТИТЕЛЕЙ")
	await get_tree().create_timer(3.0).timeout
	_spawn_next_guest()


func _spawn_next_guest() -> void:
	if shift_phase != "day":
		return
	var guests: Array[Dictionary] = [
		{"name": "Илья", "detail": "Мне нужен номер на одну ночь. Заплачу наличными.", "clue": "Он нервно оглядывается на вход, но отвечает на вопросы.", "suspicious": false},
		{"name": "Женщина в сером", "detail": "Я уже была здесь. Дайте мне тот же номер, что и в прошлый раз.", "clue": "Она называет номер комнаты, хотя ты ещё не спрашивал.", "suspicious": true},
		{"name": "Мужчина без багажа", "detail": "Моя жена уже ждёт внутри. Просто откройте дверь.", "clue": "В журнале заселения нет его жены. Он смотрит не на тебя, а чуть левее.", "suspicious": true}
	]
	if guest_index >= guests.size():
		_begin_night_shift()
		return
	var visitor := StaticBody3D.new()
	visitor.set_script(GUEST_SCRIPT)
	visitor.call("setup", guests[guest_index], self)
	visitor.position = Vector3(0.0, 0.0, -10.0)
	add_child(visitor)
	visitor.call("arrive_to", 6.65, 4.5)
	if player_ref and player_ref.has_method("set_objective"):
		player_ref.call("set_objective", "ДЕНЬ " + str(day_number).pad_zeros(2) + "  •  ПОСЕТИТЕЛЬ " + str(guest_index + 1) + "/3")


func on_guest_decision(visitor: Node, accepted: bool, room_number: String = "") -> void:
	if accepted:
		if room_number.is_empty() or not room_states.has(room_number) or not get_available_rooms().has(room_number):
			accepted = false
		else:
			var assigned_room: Dictionary = room_states[room_number]
			assigned_room["occupied"] = true
			assigned_room["guest"] = str(visitor.get("guest_name"))
			room_states[room_number] = assigned_room
			cash_balance += 80
			total_checkins += 1
			total_revenue += 80
	var message := "ПОСЕТИТЕЛЬ УШЁЛ"
	if accepted:
		accepted_guests += 1
		if bool(visitor.get("suspicious")):
			danger_level += 1
			message = "ТЫ ВПУСТИЛ КОГО-ТО ПОДОЗРИТЕЛЬНОГО…"
		else:
			message = "ГОСТЬ ЗАСЕЛЁН"
	else:
		refused_guests += 1
		if not bool(visitor.get("suspicious")):
			message = "ТЫ ОТКАЗАЛ ОБЫЧНОМУ ПОСЕТИТЕЛЮ"
		else:
			message = "ПОДОЗРИТЕЛЬНЫЙ ПОСЕТИТЕЛЬ УШЁЛ"
	guest_index += 1
	_refresh_motel_status()
	_save_motel_state()
	if player_ref and player_ref.has_method("set_objective"):
		player_ref.call("set_objective", message)
	_continue_guest_sequence()


func _continue_guest_sequence() -> void:
	await get_tree().create_timer(randf_range(7.0, 12.0)).timeout
	_spawn_next_guest()


func _begin_night_shift() -> void:
	if shift_phase != "day":
		return
	shift_phase = "night"
	_set_night_lighting()
	_save_motel_state()
	if player_ref and player_ref.has_method("set_objective"):
		player_ref.call("set_objective", "НОЧНОЕ ДЕЖУРСТВО  •  РИСК: " + str(danger_level) + "  •  ОСМОТРИ 2 ПОДОЗРИТЕЛЬНЫХ МЕСТА")
	if player_ref and player_ref.has_method("show_horror_message"):
		player_ref.call("show_horror_message", "ГОСТИ РАЗМЕЩЕНЫ. НОЧЬЮ ЛУЧШЕ НЕ ОСТАВАТЬСЯ НА РЕСЕПШЕНЕ…")
	await get_tree().create_timer(4.0).timeout
	_spawn_night_incident()


func _set_night_lighting() -> void:
	for lamp in corridor_lights:
		lamp.light_energy = 0.19
		lamp.light_color = Color(0.42, 0.48, 0.62)


func _spawn_night_incident() -> void:
	if shift_phase != "night" or night_incident_index >= 2:
		return
	var incidents: Array[Dictionary] = [
		{"room": "03", "side": -1.0, "z": -0.5, "title": "Стук из номера", "detail": "Три удара. Потом кто-то тихо произнёс твоё имя из-за двери."},
		{"room": "05", "side": -1.0, "z": -8.5, "title": "Следы у двери", "detail": "На полу мокрые следы. Они заканчиваются у стены, а не у двери."}
	]
	var data: Dictionary = incidents[night_incident_index]
	var marker := StaticBody3D.new()
	marker.set_script(NIGHT_INCIDENT_SCRIPT)
	marker.call("setup", data, self)
	marker.position = Vector3(float(data["side"]) * 1.35, 0.0, float(data["z"]))
	add_child(marker)
	night_incident_index += 1
	_save_motel_state()
	if player_ref and player_ref.has_method("set_objective"):
		player_ref.call("set_objective", "НОЧНОЕ ДЕЖУРСТВО  •  НАЙДИ МЕСТО У НОМЕРА " + str(data["room"]))


func on_night_incident_inspected(marker: Node, detail: String, room_number: String) -> void:
	night_incidents_inspected += 1
	_save_motel_state()
	if player_ref and player_ref.has_method("show_horror_message"):
		player_ref.call("show_horror_message", detail)
	if night_incidents_inspected == 2 and danger_level > 0:
		_spawn_night_figure()
	if night_incidents_inspected >= 2:
		_finish_night_shift()
	else:
		if player_ref and player_ref.has_method("set_objective"):
			player_ref.call("set_objective", "ОСМОТРЕНО 1/2  •  ИДИ К НОМЕРУ 05")
		await get_tree().create_timer(5.0).timeout
		_spawn_night_incident()


func _spawn_night_figure() -> void:
	_flicker_corridor_lights()
	var entity := Node3D.new()
	entity.set_script(ENTITY_SCRIPT)
	entity.position = Vector3(0.0, 0.0, -9.65)
	entity.rotation.y = PI
	entity.set("hunt_enabled", true)
	add_child(entity)
	if player_ref and player_ref.has_method("show_horror_message"):
		player_ref.call("show_horror_message", "ТЫ СЛЫШИШЬ ШАГИ ЗА СПИНОЙ. НЕ ОБОРАЧИВАЙСЯ…")


func _finish_night_shift() -> void:
	if shift_phase != "night":
		return
	shift_phase = "morning"
	_save_motel_state()
	if player_ref and player_ref.has_method("set_objective"):
		player_ref.call("set_objective", "РАССВЕТ  •  ТЫ ПЕРЕЖИЛ ЭТУ НОЧЬ")
	if player_ref and player_ref.has_method("show_horror_message"):
		player_ref.call("show_horror_message", "СМЕНА ОКОНЧЕНА. НО В ЖУРНАЛЕ ПОЯВИЛАСЬ ЛИШНЯЯ ЗАПИСЬ…")
	_start_next_day()


func _start_next_day() -> void:
	await get_tree().create_timer(7.0).timeout
	if shift_phase != "morning":
		return
	_advance_to_next_day()


func _advance_to_next_day() -> void:
	checkout_all_guests()
	day_number += 1
	guest_index = 0
	danger_level = 0
	night_incident_index = 0
	night_incidents_inspected = 0
	resume_night = false
	resume_next_day = false
	shift_phase = "day"
	for lamp in corridor_lights:
		if is_instance_valid(lamp):
			lamp.light_energy = 0.58
			lamp.light_color = Color(1.0, 0.56, 0.27)
	_refresh_motel_status()
	_save_motel_state()
	if player_ref and player_ref.has_method("set_objective"):
		player_ref.call("set_objective", "ДЕНЬ " + str(day_number).pad_zeros(2) + "  •  НОВАЯ СМЕНА")
	_start_guest_sequence()


func checkout_all_guests() -> int:
	var checked_out_count := 0
	for room_number in get_occupied_rooms():
		if checkout_room(room_number):
			checked_out_count += 1
	return checked_out_count


func _setup_first_encounter() -> void:
	var trigger := Area3D.new()
	trigger.name = "Событие_в_конце_коридора"
	trigger.position = Vector3(0.0, 1.0, -6.8)
	trigger.collision_layer = 0
	trigger.collision_mask = 1
	trigger.monitoring = true
	var trigger_shape := CollisionShape3D.new()
	var sphere := SphereShape3D.new()
	sphere.radius = 1.35
	trigger_shape.shape = sphere
	trigger.add_child(trigger_shape)
	trigger.body_entered.connect(_on_first_encounter_triggered.bind(trigger))
	add_child(trigger)


func _on_first_encounter_triggered(body: Node3D, trigger: Area3D) -> void:
	if not body.is_in_group("player"):
		return
	trigger.set_deferred("monitoring", false)
	_flicker_corridor_lights()
	var entity := Node3D.new()
	entity.set_script(ENTITY_SCRIPT)
	entity.position = Vector3(0.0, 0.0, -9.65)
	entity.rotation.y = PI
	add_child(entity)
	if body.has_method("show_horror_message"):
		body.call("show_horror_message", "В КОНЦЕ КОРИДОРА КТО-ТО СТОИТ…")


func _flicker_corridor_lights() -> void:
	for pulse in range(9):
		var dimmed := pulse % 2 == 0
		for lamp in corridor_lights:
			lamp.light_energy = 0.035 if dimmed else 0.58
		await get_tree().create_timer(0.075 if dimmed else 0.12).timeout
	for lamp in corridor_lights:
		lamp.light_energy = 0.58
