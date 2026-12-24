extends StaticBody3D

var room_number: String = "01"
var task_type: String = "clean"
var motel_manager: Node
var completed: bool = false
var is_working: bool = false
var work_elapsed: float = 0.0
var work_duration: float = 2.4
var active_player: Node

func setup(number: String, kind: String, manager: Node) -> void:
	room_number = number
	task_type = kind
	motel_manager = manager

func _ready() -> void:
	add_to_group("interactable")
	add_to_group("room_service_task")
	collision_layer = 1
	collision_mask = 0
	_build_service_prop()

func get_interaction_prompt() -> String:
	if is_working:
		return "ОБСЛУЖИВАНИЕ НОМЕРА " + room_number + "..."
	if task_type == "clean":
		return "УБОРКА НОМЕРА " + room_number + "  •  E — начать (2,4 сек.)"
	return "РЕМОНТ НОМЕРА " + room_number + "  •  E — начать (3,6 сек.)"

func interact() -> void:
	if completed or is_working or not is_instance_valid(motel_manager):
		return
	if not motel_manager.has_method("resolve_room_service_task"):
		return
	var players := get_tree().get_nodes_in_group("player")
	if players.is_empty():
		return
	active_player = players[0]
	if not is_instance_valid(active_player) or not active_player.has_method("begin_service_action"):
		active_player = null
		return
	work_elapsed = 0.0
	work_duration = 2.4 if task_type == "clean" else 3.6
	is_working = true
	var action_title := "УБОРКА  •  НОМЕР " + room_number if task_type == "clean" else "РЕМОНТ  •  НОМЕР " + room_number
	active_player.call("begin_service_action", action_title)


func _process(delta: float) -> void:
	if not is_working:
		return
	if not is_instance_valid(active_player) or bool(active_player.get("is_dead")):
		_cancel_service_action()
		return
	work_elapsed += delta
	if active_player.has_method("update_service_action"):
		active_player.call("update_service_action", work_elapsed / work_duration)
	if work_elapsed < work_duration:
		return

	is_working = false
	var success := bool(motel_manager.call("resolve_room_service_task", room_number, task_type))
	if active_player.has_method("finish_service_action"):
		active_player.call("finish_service_action")
	active_player = null
	if not success:
		return
	completed = true
	var tween := create_tween()
	tween.set_trans(Tween.TRANS_BACK)
	tween.set_ease(Tween.EASE_IN)
	tween.tween_property(self, "scale", Vector3(0.01, 0.01, 0.01), 0.2)
	tween.tween_callback(queue_free)


func _cancel_service_action() -> void:
	is_working = false
	if is_instance_valid(active_player) and active_player.has_method("finish_service_action"):
		active_player.call("finish_service_action")
	active_player = null


func _exit_tree() -> void:
	_cancel_service_action()

func _build_service_prop() -> void:
	var body_material := StandardMaterial3D.new()
	var accent_material := StandardMaterial3D.new()
	var metal_material := StandardMaterial3D.new()
	metal_material.metallic = 0.65
	metal_material.roughness = 0.38

	if task_type == "clean":
		body_material.albedo_color = Color(0.12, 0.22, 0.24)
		accent_material.albedo_color = Color(0.72, 0.54, 0.30)
	else:
		body_material.albedo_color = Color(0.18, 0.12, 0.085)
		accent_material.albedo_color = Color(0.72, 0.34, 0.12)

	var base := BoxMesh.new()
	base.size = Vector3(0.48, 0.28, 0.36)
	var base_instance := MeshInstance3D.new()
	base_instance.mesh = base
	base_instance.material_override = body_material
	base_instance.position.y = 0.16
	add_child(base_instance)

	var top := BoxMesh.new()
	top.size = Vector3(0.50, 0.055, 0.38)
	var top_instance := MeshInstance3D.new()
	top_instance.mesh = top
	top_instance.material_override = accent_material
	top_instance.position.y = 0.325
	add_child(top_instance)

	if task_type == "clean":
		var handle_mesh := CapsuleMesh.new()
		handle_mesh.radius = 0.025
		handle_mesh.height = 0.92
		var handle := MeshInstance3D.new()
		handle.mesh = handle_mesh
		handle.material_override = metal_material
		handle.position = Vector3(0.22, 0.75, 0.05)
		handle.rotation.z = -0.15
		add_child(handle)
		var mop_head := BoxMesh.new()
		mop_head.size = Vector3(0.30, 0.07, 0.14)
		var mop := MeshInstance3D.new()
		mop.mesh = mop_head
		mop.material_override = accent_material
		mop.position = Vector3(0.29, 0.30, 0.05)
		add_child(mop)
	else:
		var handle_mesh := CylinderMesh.new()
		handle_mesh.top_radius = 0.045
		handle_mesh.bottom_radius = 0.045
		handle_mesh.height = 0.16
		var handle := MeshInstance3D.new()
		handle.mesh = handle_mesh
		handle.material_override = metal_material
		handle.position.y = 0.43
		add_child(handle)

	var label := Label3D.new()
	label.text = "УБОРКА" if task_type == "clean" else "РЕМОНТ"
	label.position.y = 1.18
	label.font_size = 24
	label.pixel_size = 0.0045
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	label.modulate = Color(0.86, 0.77, 0.61)
	add_child(label)

	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(0.7, 1.2, 0.7)
	collision.shape = shape
	collision.position.y = 0.58
	add_child(collision)
