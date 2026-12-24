extends Node3D

@export var hunt_enabled: bool = false

var player: CharacterBody3D
var flashlight: SpotLight3D
var camera: Camera3D
var elapsed: float = 0.0
var state: String = "stalking"
var state_timer: float = 0.0
var caught: bool = false
var body_root: Node3D
var eye_material: StandardMaterial3D

func _ready() -> void:
	_build_figure()
	var players := get_tree().get_nodes_in_group("player")
	if not players.is_empty():
		player = players[0] as CharacterBody3D
		flashlight = player.get_node_or_null("Head/Camera3D/Flashlight") as SpotLight3D
		camera = player.get_node_or_null("Head/Camera3D") as Camera3D
		look_at(Vector3(player.global_position.x, global_position.y, player.global_position.z), Vector3.UP)
	if hunt_enabled:
		state = "stalking"
		state_timer = 3.5
	else:
		var movement := create_tween()
		movement.set_trans(Tween.TRANS_CUBIC)
		movement.set_ease(Tween.EASE_IN)
		movement.tween_property(self, "position:z", position.z + 2.15, 1.45)
		movement.tween_callback(_vanish)

func _process(delta: float) -> void:
	elapsed += delta
	rotation.z = sin(elapsed * 2.2) * 0.025
	position.y = sin(elapsed * 3.1) * 0.035
	if is_instance_valid(body_root):
		body_root.rotation.y = sin(elapsed * 0.68) * 0.018
		body_root.rotation.z = sin(elapsed * 1.35) * 0.014
		body_root.scale = Vector3(1.0, 1.0 + sin(elapsed * 1.9) * 0.012, 1.0)
	if is_instance_valid(eye_material):
		eye_material.emission_energy_multiplier = 1.25 + (0.25 * (0.5 + 0.5 * sin(elapsed * 1.7)))
	if not hunt_enabled or caught or not is_instance_valid(player):
		return
	state_timer -= delta
	var to_player := player.global_position - global_position
	to_player.y = 0.0
	var distance := to_player.length()
	if distance <= 1.25:
		caught = true
		state = "attack"
		if player.has_method("trigger_death"):
			player.call("trigger_death")
		return
	var lit := _is_held_in_flashlight(distance)
	if lit:
		state = "repelled"
		state_timer = 1.35
		if distance > 0.01:
			global_position -= to_player.normalized() * 2.6 * delta
		return
	if state == "stalking":
		if state_timer <= 0.0:
			state = "hunting"
			state_timer = 0.0
	elif state == "repelled":
		if state_timer <= 0.0:
			state = "hunting"
	else:
		state = "hunting"
		if distance > 0.05:
			var speed := 2.45
			global_position += to_player.normalized() * speed * delta
			look_at(Vector3(player.global_position.x, global_position.y, player.global_position.z), Vector3.UP)

func _is_held_in_flashlight(distance: float) -> bool:
	if distance > 8.5 or not is_instance_valid(flashlight) or not flashlight.visible or not is_instance_valid(camera):
		return false
	var direction := (global_position - camera.global_position).normalized()
	var forward := -camera.global_transform.basis.z.normalized()
	return forward.dot(direction) > 0.82

func _build_figure() -> void:
	body_root = Node3D.new()
	add_child(body_root)

	var skin := StandardMaterial3D.new()
	skin.albedo_color = Color(0.006, 0.007, 0.009)
	skin.roughness = 1.0
	var cloth := StandardMaterial3D.new()
	cloth.albedo_color = Color(0.018, 0.022, 0.025)
	cloth.roughness = 1.0
	var torn_edge := StandardMaterial3D.new()
	torn_edge.albedo_color = Color(0.032, 0.027, 0.026)
	torn_edge.roughness = 1.0
	eye_material = StandardMaterial3D.new()
	eye_material.albedo_color = Color(0.42, 0.012, 0.008)
	eye_material.emission_enabled = true
	eye_material.emission = Color(0.78, 0.012, 0.004)
	eye_material.emission_energy_multiplier = 1.55
	eye_material.roughness = 0.25

	# A narrow, elongated silhouette with an uneven coat and unnaturally long arms.
	_add_capsule(Vector3(0.0, 1.08, 0.0), 0.33, 1.68, cloth)
	_add_box(Vector3(0.0, 1.05, -0.018), Vector3(0.61, 1.18, 0.24), cloth)
	_add_capsule(Vector3(0.0, 1.92, 0.0), 0.105, 0.42, skin)
	_add_sphere(Vector3(0.0, 2.25, 0.0), 0.255, skin, Vector3(0.78, 1.30, 0.72))

	_add_capsule(Vector3(-0.43, 1.32, 0.0), 0.105, 1.34, cloth, Vector3(0.0, 0.0, -0.15))
	_add_capsule(Vector3(0.43, 1.32, 0.0), 0.105, 1.34, cloth, Vector3(0.0, 0.0, 0.15))
	_add_capsule(Vector3(-0.54, 0.67, -0.015), 0.075, 0.92, skin, Vector3(0.0, 0.0, -0.10))
	_add_capsule(Vector3(0.54, 0.67, -0.015), 0.075, 0.92, skin, Vector3(0.0, 0.0, 0.10))
	_add_capsule(Vector3(-0.18, 0.37, 0.0), 0.14, 0.90, skin)
	_add_capsule(Vector3(0.18, 0.37, 0.0), 0.14, 0.90, skin)

	# Broken coat tails and long fingers break the perfectly human outline.
	_add_box(Vector3(-0.25, 0.52, -0.07), Vector3(0.19, 0.82, 0.09), torn_edge, Vector3(0.0, 0.0, -0.16))
	_add_box(Vector3(0.25, 0.48, -0.06), Vector3(0.18, 0.76, 0.08), torn_edge, Vector3(0.0, 0.0, 0.13))
	for finger_index in range(3):
		var finger_x := 0.0
		if finger_index == 0:
			finger_x = -0.035
		elif finger_index == 2:
			finger_x = 0.035
		_add_capsule(Vector3(-0.54 + finger_x, 0.16, 0.015), 0.025, 0.30, skin)
		_add_capsule(Vector3(0.54 + finger_x, 0.16, 0.015), 0.025, 0.30, skin)

	# Deep sockets and a faint red glint are visible only when the player looks toward it.
	_add_sphere(Vector3(-0.105, 2.28, -0.205), 0.050, torn_edge)
	_add_sphere(Vector3(0.105, 2.28, -0.205), 0.050, torn_edge)
	_add_sphere(Vector3(-0.105, 2.28, -0.238), 0.032, eye_material)
	_add_sphere(Vector3(0.105, 2.28, -0.238), 0.032, eye_material)
	var eye_glow := OmniLight3D.new()
	eye_glow.position = Vector3(0.0, 2.26, -0.30)
	eye_glow.light_color = Color(0.55, 0.025, 0.008)
	eye_glow.light_energy = 0.08
	eye_glow.omni_range = 1.4
	eye_glow.shadow_enabled = false
	body_root.add_child(eye_glow)

func _add_box(pos: Vector3, size: Vector3, material: Material, tilt: Vector3 = Vector3.ZERO) -> void:
	var mesh := BoxMesh.new()
	mesh.size = size
	var instance := MeshInstance3D.new()
	instance.mesh = mesh
	instance.material_override = material
	instance.position = pos
	instance.rotation = tilt
	body_root.add_child(instance)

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
	body_root.add_child(instance)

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
	body_root.add_child(instance)

func _vanish() -> void:
	hunt_enabled = false
	var fade := create_tween()
	fade.set_trans(Tween.TRANS_BACK)
	fade.set_ease(Tween.EASE_IN)
	fade.tween_property(self, "scale", Vector3(0.02, 0.02, 0.02), 0.24)
	fade.tween_callback(queue_free)
