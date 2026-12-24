extends StaticBody3D

var guest_name: String = "Незнакомец"
var guest_detail: String = ""
var guest_clue: String = ""
var suspicious: bool = false
var manager: Node
var decided: bool = false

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
	return "Поговорить с посетителем — " + guest_name + " (E)"

func interact() -> void:
	if decided:
		return
	var players := get_tree().get_nodes_in_group("player")
	if players.is_empty():
		return
	var player: Node = players[0]
	if player.has_method("begin_guest_decision"):
		player.call("begin_guest_decision", self, guest_name, guest_detail, guest_clue)

func resolve_decision(accepted: bool) -> void:
	if decided:
		return
	decided = true
	if manager and manager.has_method("on_guest_decision"):
		manager.call("on_guest_decision", self, accepted)
	var tween := create_tween()
	tween.set_trans(Tween.TRANS_SINE)
	tween.tween_property(self, "scale", Vector3(0.01, 0.01, 0.01), 0.25)
	tween.tween_callback(queue_free)

func _build_visitor() -> void:
	var coat := StandardMaterial3D.new()
	coat.albedo_color = Color(0.12, 0.13, 0.15)
	coat.roughness = 0.96
	var skin := StandardMaterial3D.new()
	skin.albedo_color = Color(0.47, 0.36, 0.29)
	skin.roughness = 1.0
	var eyes := StandardMaterial3D.new()
	eyes.albedo_color = Color(0.035, 0.018, 0.012)
	eyes.roughness = 1.0

	_add_capsule(Vector3(0.0, 0.98, 0.0), 0.34, 1.35, coat)
	_add_sphere(Vector3(0.0, 1.82, 0.0), 0.24, skin)
	_add_capsule(Vector3(-0.43, 0.98, 0.0), 0.11, 0.95, coat, Vector3(0.0, 0.0, -0.08))
	_add_capsule(Vector3(0.43, 0.98, 0.0), 0.11, 0.95, coat, Vector3(0.0, 0.0, 0.08))
	_add_capsule(Vector3(-0.15, 0.30, 0.0), 0.13, 0.68, coat)
	_add_capsule(Vector3(0.15, 0.30, 0.0), 0.13, 0.68, coat)
	_add_sphere(Vector3(-0.085, 1.86, 0.215), 0.025, eyes)
	_add_sphere(Vector3(0.085, 1.86, 0.215), 0.025, eyes)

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
	nameplate.modulate = Color(0.88, 0.82, 0.70)
	add_child(nameplate)

func _add_capsule(pos: Vector3, radius: float, height: float, material: Material, tilt: Vector3 = Vector3.ZERO) -> void:
	var mesh := CapsuleMesh.new()
	mesh.radius = radius
	mesh.height = height
	var instance := MeshInstance3D.new()
	instance.mesh = mesh
	instance.material_override = material
	instance.position = pos
	instance.rotation = tilt
	add_child(instance)

func _add_sphere(pos: Vector3, radius: float, material: Material) -> void:
	var mesh := SphereMesh.new()
	mesh.radius = radius
	mesh.height = radius * 2.0
	var instance := MeshInstance3D.new()
	instance.mesh = mesh
	instance.material_override = material
	instance.position = pos
	add_child(instance)
