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
	skin.albedo_color = Color(0.009, 0.008, 0.009)
	skin.roughness = 1.0
	eye_material = StandardMaterial3D.new()
	eye_material.albedo_color = Color(0.55, 0.025, 0.012)
	eye_material.emission_enabled = true
	eye_material.emission = Color(0.8, 0.018, 0.006)
	eye_material.emission_energy_multiplier = 1.8
	_add_capsule(Vector3(0.0, 1.12, 0.0), 0.39, 1.62, skin)
	_add_sphere(Vector3(0.0, 2.08, 0.0), 0.30, skin)
	_add_capsule(Vector3(-0.43, 1.18, 0.015), 0.13, 1.30, skin, Vector3(0.0, 0.0, -0.13))
	_add_capsule(Vector3(0.43, 1.18, 0.015), 0.13, 1.30, skin, Vector3(0.0, 0.0, 0.13))
	_add_capsule(Vector3(-0.19, 0.40, 0.0), 0.16, 0.92, skin)
	_add_capsule(Vector3(0.19, 0.40, 0.0), 0.16, 0.92, skin)
	_add_sphere(Vector3(-0.115, 2.105, -0.255), 0.052, eye_material)
	_add_sphere(Vector3(0.115, 2.105, -0.255), 0.052, eye_material)

func _add_capsule(pos: Vector3, radius: float, height: float, material: Material, tilt: Vector3 = Vector3.ZERO) -> void:
	var mesh := CapsuleMesh.new()
	mesh.radius = radius
	mesh.height = height
	var instance := MeshInstance3D.new()
	instance.mesh = mesh
	instance.material_override = material
	instance.position = pos
	instance.rotation = tilt
	body_root.add_child(instance)

func _add_sphere(pos: Vector3, radius: float, material: Material) -> void:
	var mesh := SphereMesh.new()
	mesh.radius = radius
	mesh.height = radius * 2.0
	var instance := MeshInstance3D.new()
	instance.mesh = mesh
	instance.material_override = material
	instance.position = pos
	body_root.add_child(instance)

func _vanish() -> void:
	hunt_enabled = false
	var fade := create_tween()
	fade.set_trans(Tween.TRANS_BACK)
	fade.set_ease(Tween.EASE_IN)
	fade.tween_property(self, "scale", Vector3(0.02, 0.02, 0.02), 0.24)
	fade.tween_callback(queue_free)
