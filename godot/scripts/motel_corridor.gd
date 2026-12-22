extends Node3D

const PLAYER_SCENE := preload("res://scenes/player.tscn")

func _ready() -> void:
	_build_environment()
	_build_corridor()
	var player = PLAYER_SCENE.instantiate()
	player.position = Vector3(0, 0.1, 5.5)
	add_child(player)

func _material(color: Color) -> StandardMaterial3D:
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	material.roughness = 0.92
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
	moon.rotation_degrees = Vector3(-38, -25, 0)
	moon.light_color = Color(0.48, 0.55, 0.68)
	moon.light_energy = 0.22
	moon.shadow_enabled = false
	add_child(moon)

func _build_corridor() -> void:
	var floor_mat := _material(Color(0.105, 0.095, 0.083))
	var wall_mat := _material(Color(0.19, 0.17, 0.145))
	var ceiling_mat := _material(Color(0.075, 0.073, 0.068))
	var trim_mat := _material(Color(0.29, 0.19, 0.105))
	var door_mat := _material(Color(0.12, 0.075, 0.045))

	_box(self, Vector3(4.4, 0.2, 22), Vector3(0, -0.1, 0), floor_mat, "WornFloor")
	_box(self, Vector3(0.2, 3.2, 22), Vector3(-2.2, 1.5, 0), wall_mat, "LeftWall")
	_box(self, Vector3(0.2, 3.2, 22), Vector3(2.2, 1.5, 0), wall_mat, "RightWall")
	_box(self, Vector3(4.4, 0.2, 22), Vector3(0, 3.1, 0), ceiling_mat, "LowCeiling")
	_box(self, Vector3(4.4, 3.2, 0.2), Vector3(0, 1.5, -11), wall_mat, "EndWall")

	for i in range(5):
		var z := 7.5 - float(i) * 4.0
		var side := -1.0 if i % 2 == 0 else 1.0
		var door := StaticBody3D.new()
		door.name = "RoomDoor_%02d" % (i + 1)
		door.position = Vector3(side * 2.06, 1.1, z)
		door.set_meta("prompt", "Номер %02d — нажми E" % (i + 1))
		door.add_to_group("interactable")
		add_child(door)
		var door_mesh := BoxMesh.new()
		door_mesh.size = Vector3(0.09, 2.15, 1.25)
		var visual := MeshInstance3D.new()
		visual.mesh = door_mesh
		visual.material_override = door_mat
		door.add_child(visual)
		var collision := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = Vector3(0.12, 2.15, 1.25)
		collision.shape = shape
		door.add_child(collision)
		_box(self, Vector3(0.035, 0.22, 0.42), Vector3(side * 1.94, 2.48, z), trim_mat, "RoomSign")

	for z in [-6.0, 1.0, 8.0]:
		var lamp := OmniLight3D.new()
		lamp.position = Vector3(0, 2.75, z)
		lamp.light_color = Color(1.0, 0.56, 0.27)
		lamp.light_energy = 0.65
		lamp.omni_range = 5.0
		lamp.omni_attenuation = 2.0
		lamp.shadow_enabled = false
		add_child(lamp)
		_box(self, Vector3(0.5, 0.07, 0.24), Vector3(0, 2.94, z), trim_mat, "CeilingLamp")
