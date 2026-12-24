extends StaticBody3D

var guest_name: String = "Незнакомец"
var guest_detail: String = ""
var guest_clue: String = ""
var suspicious: bool = false
var manager: Node
var decided: bool = false
var visual_root: Node3D
var visual_time: float = 0.0
var walking: bool = false
var arrived: bool = false

func setup(data: Dictionary, motel_manager: Node) -> void:
	guest_name = str(data.get("name", "Незнакомец"))
	guest_detail = str(data.get("detail", "Просит номер на одну ночь."))
	guest_clue = str(data.get("clue", ""))
	suspicious = bool(data.get("suspicious", false))
	manager = motel_manager

func _ready() -> void:
	add_to_group("interactable")
	collision_layer = 1
	collision_mask = 0
	_build_visitor()

func get_interaction_prompt() -> String:
	if decided:
		return "Посетитель уже зарегистрирован"
	if not arrived:
		return "Посетитель подходит..."
	return "Поговорить с посетителем — " + guest_name + " (E)"

func _process(delta: float) -> void:
	if not is_instance_valid(visual_root):
		return
	visual_time += delta
	var breathing := sin(visual_time * 2.0) * 0.012
	var sway := sin(visual_time * 0.72) * 0.018
	if walking:
		var step_cycle := sin(visual_time * 9.0)
		visual_root.position.y = absf(step_cycle) * 0.028
		visual_root.rotation.x = step_cycle * 0.012
		visual_root.rotation.z = cos(visual_time * 9.0) * 0.018
	else:
		visual_root.position.y = breathing
		visual_root.rotation.x = 0.0
		visual_root.rotation.y = sway
		visual_root.rotation.z = sin(visual_time * 1.15) * 0.008

func arrive_to(target_z: float, duration: float = 4.5) -> void:
	arrived = false
	walking = true
	var tween := create_tween()
	tween.set_trans(Tween.TRANS_SINE)
	tween.set_ease(Tween.EASE_OUT)
	tween.tween_property(self, "position:z", target_z, duration)
	tween.finished.connect(func() -> void:
		walking = false
		arrived = true
	)

func interact() -> void:
	if decided or not arrived:
		return
	var players := get_tree().get_nodes_in_group("player")
	if players.is_empty():
		return
	var player: Node = players[0]
	if player.has_method("begin_guest_decision"):
		var available_rooms: Array = []
		if manager and manager.has_method("get_available_rooms"):
			available_rooms = manager.call("get_available_rooms")
		player.call("begin_guest_decision", self, guest_name, guest_detail, guest_clue, available_rooms)

func resolve_decision(accepted: bool, room_number: String = "") -> void:
	if decided:
		return
	decided = true
	walking = true
	if manager and manager.has_method("on_guest_decision"):
		manager.call("on_guest_decision", self, accepted, room_number)
	var tween := create_tween()
	tween.set_trans(Tween.TRANS_SINE)
	tween.set_ease(Tween.EASE_IN_OUT)
	if accepted and not room_number.is_empty() and manager and manager.has_method("get_room_door_position"):
		var target_position: Vector3 = manager.call("get_room_door_position", room_number)
		tween.tween_property(self, "position:x", target_position.x, 0.42)
		tween.tween_property(self, "position:z", target_position.z, 0.58)
	else:
		tween.tween_property(self, "position:z", position.z + 2.5, 0.5)
	tween.tween_property(self, "scale", Vector3(0.01, 0.01, 0.01), 0.22)
	tween.tween_callback(queue_free)

func _build_visitor() -> void:
	visual_root = Node3D.new()
	visual_root.name = "VisitorVisual"
	add_child(visual_root)

	var coat := StandardMaterial3D.new()
	coat.albedo_color = Color(0.075, 0.084, 0.088)
	coat.roughness = 0.98
	var coat_edge := StandardMaterial3D.new()
	coat_edge.albedo_color = Color(0.14, 0.135, 0.12)
	coat_edge.roughness = 0.96
	var shirt := StandardMaterial3D.new()
	shirt.albedo_color = Color(0.34, 0.31, 0.25)
	shirt.roughness = 0.96
	var skin := StandardMaterial3D.new()
	skin.albedo_color = Color(0.39, 0.31, 0.25)
	skin.roughness = 1.0
	var hair := StandardMaterial3D.new()
	hair.albedo_color = Color(0.025, 0.022, 0.019)
	hair.roughness = 1.0
	var eye_shadow := StandardMaterial3D.new()
	eye_shadow.albedo_color = Color(0.035, 0.026, 0.022)
	eye_shadow.roughness = 1.0
	var eye_glint := StandardMaterial3D.new()
	eye_glint.albedo_color = Color(0.42, 0.37, 0.29)
	eye_glint.roughness = 0.6
	var buttons := StandardMaterial3D.new()
	buttons.albedo_color = Color(0.36, 0.27, 0.15)
	buttons.metallic = 0.25
	buttons.roughness = 0.64
	var shoes := StandardMaterial3D.new()
	shoes.albedo_color = Color(0.025, 0.025, 0.024)
	shoes.roughness = 0.98

	# A layered coat silhouette with separate trousers, collar and lapels.
	_add_capsule(Vector3(0.0, 0.98, 0.0), 0.34, 1.35, coat)
	_add_sphere(Vector3(0.0, 1.82, 0.0), 0.24, skin, Vector3(0.95, 1.0, 0.88))
	_add_capsule(Vector3(0.0, 1.65, 0.0), 0.105, 0.28, skin)
	_add_capsule(Vector3(-0.43, 0.98, 0.0), 0.11, 0.95, coat, Vector3(0.0, 0.0, -0.08))
	_add_capsule(Vector3(0.43, 0.98, 0.0), 0.11, 0.95, coat, Vector3(0.0, 0.0, 0.08))
	_add_sphere(Vector3(-0.44, 0.48, 0.025), 0.095, skin)
	_add_sphere(Vector3(0.44, 0.48, 0.025), 0.095, skin)
	_add_capsule(Vector3(-0.15, 0.34, 0.0), 0.13, 0.74, coat_edge)
	_add_capsule(Vector3(0.15, 0.34, 0.0), 0.13, 0.74, coat_edge)
	_add_box(Vector3(-0.15, 0.075, 0.08), Vector3(0.28, 0.13, 0.40), shoes)
	_add_box(Vector3(0.15, 0.075, 0.08), Vector3(0.28, 0.13, 0.40), shoes)

	# Shirt front, coat lapels and small buttons add readable material layers.
	_add_box(Vector3(0.0, 1.39, 0.365), Vector3(0.18, 0.54, 0.045), shirt)
	_add_box(Vector3(-0.105, 1.52, 0.375), Vector3(0.15, 0.37, 0.055), coat_edge, Vector3(0.0, 0.0, -0.34))
	_add_box(Vector3(0.105, 1.52, 0.375), Vector3(0.15, 0.37, 0.055), coat_edge, Vector3(0.0, 0.0, 0.34))
	_add_box(Vector3(0.0, 1.35, 0.39), Vector3(0.055, 0.28, 0.035), coat_edge)
	for button_y in [1.50, 1.36, 1.22]:
		_add_sphere(Vector3(0.0, button_y, 0.405), 0.018, buttons)

	# Hair cap, shadowed sockets, tiny pupils, nose and mouth.
	_add_sphere(Vector3(0.0, 1.99, -0.005), 0.235, hair, Vector3(1.0, 0.47, 0.94))
	_add_box(Vector3(0.0, 1.91, 0.198), Vector3(0.30, 0.075, 0.095), hair, Vector3(0.0, 0.0, 0.03))
	for eye_x in [-0.085, 0.085]:
		_add_sphere(Vector3(eye_x, 1.855, 0.216), 0.031, eye_shadow)
		_add_sphere(Vector3(eye_x, 1.855, 0.239), 0.012, eye_glint)
	_add_sphere(Vector3(0.0, 1.80, 0.245), 0.035, skin, Vector3(0.72, 1.0, 1.25))
	_add_box(Vector3(0.0, 1.735, 0.239), Vector3(0.075, 0.012, 0.018), eye_shadow)

	var shape := CollisionShape3D.new()
	var capsule := CapsuleShape3D.new()
	capsule.radius = 0.38
	capsule.height = 1.95
	shape.shape = capsule
	shape.position.y = 0.98
	add_child(shape)

	var nameplate := Label3D.new()
	nameplate.text = guest_name
	nameplate.position = Vector3(0.0, 2.25, 0.0)
	nameplate.font_size = 30
	nameplate.pixel_size = 0.004
	nameplate.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	nameplate.modulate = Color(0.80, 0.74, 0.62)
	add_child(nameplate)

func _add_box(pos: Vector3, size: Vector3, material: Material, tilt: Vector3 = Vector3.ZERO) -> void:
	var mesh := BoxMesh.new()
	mesh.size = size
	var instance := MeshInstance3D.new()
	instance.mesh = mesh
	instance.material_override = material
	instance.position = pos
	instance.rotation = tilt
	visual_root.add_child(instance)

func _add_capsule(pos: Vector3, radius: float, height: float, material: Material, tilt: Vector3 = Vector3.ZERO) -> void:
	var mesh := CapsuleMesh.new()
	mesh.radius = radius
	mesh.height = height
	mesh.radial_segments = 8
	var instance := MeshInstance3D.new()
	instance.mesh = mesh
	instance.material_override = material
	instance.position = pos
	instance.rotation = tilt
	visual_root.add_child(instance)

func _add_sphere(pos: Vector3, radius: float, material: Material, visual_scale: Vector3 = Vector3.ONE) -> void:
	var mesh := SphereMesh.new()
	mesh.radius = radius
	mesh.height = radius * 2.0
	mesh.radial_segments = 10
	mesh.rings = 6
	var instance := MeshInstance3D.new()
	instance.mesh = mesh
	instance.material_override = material
	instance.position = pos
	instance.scale = visual_scale
	visual_root.add_child(instance)
