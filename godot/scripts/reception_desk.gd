extends StaticBody3D

var motel_manager: Node

func setup(manager: Node) -> void:
	motel_manager = manager

func _ready() -> void:
	add_to_group("interactable")
	collision_layer = 1
	collision_mask = 0
	_build_desk()

func get_interaction_prompt() -> String:
	return "ОТКРЫТЬ ЖУРНАЛ МОТЕЛЯ  •  E"

func interact() -> void:
	if not is_instance_valid(motel_manager) or not motel_manager.has_method("get_guest_ledger"):
		return
	var players := get_tree().get_nodes_in_group("player")
	if players.is_empty():
		return
	var player: Node = players[0]
	if player.has_method("show_ledger"):
		player.call("show_ledger", "ЖУРНАЛ МОТЕЛЯ", str(motel_manager.call("get_guest_ledger")))

func _build_desk() -> void:
	var wood := StandardMaterial3D.new()
	wood.albedo_color = Color(0.095, 0.052, 0.032)
	wood.roughness = 0.92
	var edge := StandardMaterial3D.new()
	edge.albedo_color = Color(0.28, 0.18, 0.095)
	edge.roughness = 0.72
	var screen := StandardMaterial3D.new()
	screen.albedo_color = Color(0.025, 0.055, 0.052)
	screen.emission_enabled = true
	screen.emission = Color(0.025, 0.11, 0.085)
	screen.emission_energy_multiplier = 0.35
	screen.roughness = 0.45
	var paper := StandardMaterial3D.new()
	paper.albedo_color = Color(0.66, 0.59, 0.43)
	paper.roughness = 0.98
	var metal := StandardMaterial3D.new()
	metal.albedo_color = Color(0.32, 0.26, 0.17)
	metal.metallic = 0.48
	metal.roughness = 0.5

	_add_box("Столешница_ресепшен", Vector3(1.78, 0.13, 0.82), Vector3(0.0, 1.02, 0.0), edge)
	_add_box("Тумба_левая", Vector3(0.56, 0.88, 0.74), Vector3(-0.56, 0.47, 0.02), wood)
	_add_box("Тумба_правая", Vector3(0.56, 0.88, 0.74), Vector3(0.56, 0.47, 0.02), wood)
	_add_box("Фасад_стола", Vector3(1.66, 0.62, 0.08), Vector3(0.0, 0.54, -0.37), wood)
	_add_box("Полоса_стола", Vector3(1.78, 0.035, 0.84), Vector3(0.0, 1.10, 0.0), metal)

	# Three inset drawer fronts with aged brass pulls.
	for drawer_x in [-0.52, 0.0, 0.52]:
		_add_box("Ящик_ресепшен", Vector3(0.44, 0.17, 0.035), Vector3(drawer_x, 0.76, -0.432), wood)
		_add_box("Ручка_ящика", Vector3(0.12, 0.025, 0.035), Vector3(drawer_x, 0.76, -0.46), metal)
	_add_box("Нижний_цоколь", Vector3(1.60, 0.10, 0.055), Vector3(0.0, 0.18, -0.405), edge)

	# Monitor faces the guest side of the counter.
	_add_box("Монитор", Vector3(0.56, 0.37, 0.065), Vector3(0.0, 1.36, 0.20), wood)
	_add_box("Экран", Vector3(0.49, 0.29, 0.018), Vector3(0.0, 1.37, 0.162), screen)
	_add_box("Подставка_монитора", Vector3(0.10, 0.13, 0.10), Vector3(0.0, 1.14, 0.21), metal)
	_add_box("Клавиатура", Vector3(0.42, 0.035, 0.16), Vector3(0.0, 1.115, -0.12), wood)
	_add_box("Журнал", Vector3(0.36, 0.045, 0.28), Vector3(-0.52, 1.115, -0.12), paper)
	_add_box("Обложка_журнала", Vector3(0.38, 0.025, 0.29), Vector3(-0.52, 1.14, -0.12), wood)
	_add_box("Лист_журнала", Vector3(0.29, 0.009, 0.20), Vector3(-0.52, 1.159, -0.12), paper)
	_add_box("Ручка_для_бумаг", Vector3(0.22, 0.018, 0.018), Vector3(-0.30, 1.17, -0.17), metal)
	_add_box("Телефон_основание", Vector3(0.30, 0.075, 0.22), Vector3(-0.72, 1.14, 0.23), wood)
	_add_box("Телефон_клавиши", Vector3(0.20, 0.012, 0.13), Vector3(-0.72, 1.185, 0.23), paper)
	_add_box("Телефон_трубка", Vector3(0.34, 0.055, 0.075), Vector3(-0.72, 1.225, 0.23), metal)
	_add_box("Кассовая_коробка", Vector3(0.28, 0.15, 0.22), Vector3(0.68, 1.19, -0.18), wood)
	_add_box("Крышка_кассы", Vector3(0.29, 0.025, 0.23), Vector3(0.68, 1.275, -0.18), metal)

	# A small service bell and desk lamp make the counter readable from the corridor.
	_add_cylinder("Основание_звонка", 0.105, 0.035, metal, Vector3(0.55, 1.13, -0.14))
	_add_sphere("Кнопка_звонка", 0.045, metal, Vector3(0.55, 1.18, -0.14))
	_add_cylinder("Основание_лампы", 0.12, 0.045, metal, Vector3(0.60, 1.13, 0.31))
	_add_cylinder("Абажур_лампы", 0.10, 0.18, edge, Vector3(0.60, 1.25, 0.31))
	var lamp := OmniLight3D.new()
	lamp.position = Vector3(0.60, 1.30, 0.30)
	lamp.light_color = Color(1.0, 0.58, 0.30)
	lamp.light_energy = 0.20
	lamp.omni_range = 2.2
	lamp.shadow_enabled = false
	add_child(lamp)

	# A padded staff chair sits behind the counter without blocking the corridor.
	var chair_material := StandardMaterial3D.new()
	chair_material.albedo_color = Color(0.055, 0.049, 0.041)
	chair_material.roughness = 0.98
	_add_box("Кресло_сиденье", Vector3(0.58, 0.13, 0.54), Vector3(0.0, 0.57, 0.68), chair_material)
	_add_box("Кресло_спинка", Vector3(0.60, 0.78, 0.13), Vector3(0.0, 1.00, 0.91), chair_material)
	_add_box("Кресло_подлокотник_Л", Vector3(0.10, 0.30, 0.48), Vector3(-0.34, 0.77, 0.72), wood)
	_add_box("Кресло_подлокотник_П", Vector3(0.10, 0.30, 0.48), Vector3(0.34, 0.77, 0.72), wood)
	for leg_x in [-0.20, 0.20]:
		for leg_z in [0.52, 0.84]:
			_add_cylinder("Ножка_кресла", 0.025, 0.48, metal, Vector3(leg_x, 0.25, leg_z))

	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(1.82, 1.20, 0.86)
	collision.shape = shape
	collision.position.y = 0.61
	add_child(collision)

func _add_box(node_name: String, size: Vector3, pos: Vector3, material: Material) -> void:
	var mesh := BoxMesh.new()
	mesh.size = size
	var instance := MeshInstance3D.new()
	instance.name = node_name
	instance.mesh = mesh
	instance.material_override = material
	instance.position = pos
	instance.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	add_child(instance)

func _add_cylinder(node_name: String, radius: float, height: float, material: Material, pos: Vector3) -> void:
	var mesh := CylinderMesh.new()
	mesh.top_radius = radius
	mesh.bottom_radius = radius
	mesh.height = height
	var instance := MeshInstance3D.new()
	instance.name = node_name
	instance.mesh = mesh
	instance.material_override = material
	instance.position = pos
	add_child(instance)

func _add_sphere(node_name: String, radius: float, material: Material, pos: Vector3) -> void:
	var mesh := SphereMesh.new()
	mesh.radius = radius
	mesh.height = radius * 2.0
	var instance := MeshInstance3D.new()
	instance.name = node_name
	instance.mesh = mesh
	instance.material_override = material
	instance.position = pos
	add_child(instance)
