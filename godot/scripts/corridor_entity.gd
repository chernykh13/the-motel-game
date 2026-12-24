extends Node3D

var _elapsed: float = 0.0
var _moving: bool = false


func _ready() -> void:
	_build_figure()
	_moving = true
	var movement := create_tween()
	movement.set_trans(Tween.TRANS_CUBIC)
	movement.set_ease(Tween.EASE_IN)
	movement.tween_property(self, "position:z", position.z + 2.15, 1.45)
	movement.tween_callback(_vanish)


func _process(delta: float) -> void:
	if not _moving:
		return
	_elapsed += delta
	rotation.z = sin(_elapsed * 2.2) * 0.025
	position.y = sin(_elapsed * 3.1) * 0.035


func _build_figure() -> void:
	var skin := StandardMaterial3D.new()
	skin.albedo_color = Color(0.009, 0.008, 0.009)
	skin.roughness = 1.0

	var eye_material := StandardMaterial3D.new()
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


func _vanish() -> void:
	_moving = false
	var fade := create_tween()
	fade.set_trans(Tween.TRANS_BACK)
	fade.set_ease(Tween.EASE_IN)
	fade.tween_property(self, "scale", Vector3(0.02, 0.02, 0.02), 0.24)
	fade.tween_callback(queue_free)
