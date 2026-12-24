extends CharacterBody3D

@export var walk_speed: float = 2.7
@export var sprint_speed: float = 4.15
@export var mouse_sensitivity: float = 0.0018
@export var gravity: float = 18.0
@export var ground_acceleration: float = 14.0
@export var ground_deceleration: float = 18.0
@export var walk_bob_amount: float = 0.018
@export var sprint_bob_amount: float = 0.034
@export var base_fov: float = 76.0
@export var sprint_fov: float = 80.0

@onready var head: Node3D = $Head
@onready var camera: Camera3D = $Head/Camera3D
@onready var ray: RayCast3D = $Head/Camera3D/InteractionRay
@onready var hint: Label = $HUD/Hint
@onready var reticle: Label = $HUD/Reticle
@onready var flashlight: SpotLight3D = $Head/Camera3D/Flashlight

var mouse_captured: bool = false
var camera_rest_position: Vector3
var bob_time: float = 0.0

func _ready() -> void:
	camera_rest_position = camera.position
	camera.fov = base_fov
	_set_mouse_captured(true)
	flashlight.visible = true

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_ESCAPE:
		_set_mouse_captured(not mouse_captured)
		get_viewport().set_input_as_handled()
		return

	if event is InputEventMouseButton and event.pressed and not mouse_captured:
		_set_mouse_captured(true)
		get_viewport().set_input_as_handled()
		return

	if event is InputEventMouseMotion and mouse_captured:
		rotate_y(-event.relative.x * mouse_sensitivity)
		head.rotate_x(-event.relative.y * mouse_sensitivity)
		head.rotation.x = clamp(head.rotation.x, deg_to_rad(-78.0), deg_to_rad(78.0))
		return

	if event.is_action_pressed("flashlight"):
		flashlight.visible = not flashlight.visible
		get_viewport().set_input_as_handled()
	elif event.is_action_pressed("interact"):
		_interact()
		get_viewport().set_input_as_handled()

func _physics_process(delta: float) -> void:
	var input_dir := Input.get_vector("move_left", "move_right", "move_forward", "move_backward")
	var direction := (transform.basis * Vector3(input_dir.x, 0.0, input_dir.y)).normalized()
	var sprinting := Input.is_action_pressed("sprint") and input_dir.length() > 0.1
	var speed := sprint_speed if sprinting else walk_speed
	var target_velocity := direction * speed
	var acceleration := ground_acceleration if input_dir.length() > 0.1 else ground_deceleration

	velocity.x = move_toward(velocity.x, target_velocity.x, acceleration * delta)
	velocity.z = move_toward(velocity.z, target_velocity.z, acceleration * delta)

	if not is_on_floor():
		velocity.y -= gravity * delta
	else:
		velocity.y = 0.0

	move_and_slide()
	_update_camera_feedback(delta, sprinting)
	_update_hint()

func _update_camera_feedback(delta: float, sprinting: bool) -> void:
	var horizontal_speed := Vector2(velocity.x, velocity.z).length()
	var moving := is_on_floor() and horizontal_speed > 0.12
	var target_y := camera_rest_position.y

	if moving:
		var frequency := 10.0 if sprinting else 8.0
		var amplitude := sprint_bob_amount if sprinting else walk_bob_amount
		bob_time += delta * frequency
		target_y += sin(bob_time) * amplitude
	else:
		bob_time = 0.0

	camera.position.y = lerp(camera.position.y, target_y, minf(1.0, delta * 10.0))
	var target_fov := sprint_fov if sprinting and moving else base_fov
	camera.fov = lerp(camera.fov, target_fov, minf(1.0, delta * 5.0))

func _set_mouse_captured(captured: bool) -> void:
	mouse_captured = captured
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED if captured else Input.MOUSE_MODE_VISIBLE

func _update_hint() -> void:
	ray.force_raycast_update()
	if ray.is_colliding():
		var target := ray.get_collider()
		if target is Node and target.is_in_group("interactable"):
			reticle.modulate = Color(1.0, 0.78, 0.48)
			if target.has_method("get_interaction_prompt"):
				hint.text = str(target.call("get_interaction_prompt"))
			else:
				hint.text = str(target.get_meta("prompt", "Нажми E для взаимодействия"))
			return

	reticle.modulate = Color(0.78, 0.80, 0.82)
	var flashlight_state := "включён" if flashlight.visible else "выключен"
	hint.text = "WASD — движение   •   мышь — осмотр   •   E — действие   •   F — фонарик (" + flashlight_state + ")"

func _interact() -> void:
	ray.force_raycast_update()
	if not ray.is_colliding():
		return

	var target := ray.get_collider()
	if target is Node and target.is_in_group("interactable") and target.has_method("interact"):
		target.call("interact")
