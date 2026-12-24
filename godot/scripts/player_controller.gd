extends CharacterBody3D

@export var walk_speed: float = 2.35
@export var sprint_speed: float = 3.65
@export var mouse_sensitivity: float = 0.0018
@export var gravity: float = 18.0

@onready var head: Node3D = $Head
@onready var ray: RayCast3D = $Head/Camera3D/InteractionRay
@onready var hint: Label = $HUD/Hint
@onready var flashlight: SpotLight3D = $Head/Camera3D/Flashlight
@onready var objective: Label = $HUD/Objective

var mouse_captured: bool = false

func _ready() -> void:
	add_to_group("player")
	_set_mouse_captured(true)
	flashlight.visible = true

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and event.keycode == KEY_ESCAPE:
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
	var speed := sprint_speed if Input.is_action_pressed("sprint") else walk_speed

	velocity.x = direction.x * speed
	velocity.z = direction.z * speed

	if not is_on_floor():
		velocity.y -= gravity * delta
	else:
		velocity.y = 0.0

	move_and_slide()
	_update_hint()

func _set_mouse_captured(captured: bool) -> void:
	mouse_captured = captured
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED if captured else Input.MOUSE_MODE_VISIBLE

func _update_hint() -> void:
	ray.force_raycast_update()
	if ray.is_colliding():
		var target := ray.get_collider()
		if target is Node and target.is_in_group("interactable"):
			if target.has_method("get_interaction_prompt"):
				hint.text = str(target.call("get_interaction_prompt"))
			else:
				hint.text = str(target.get_meta("prompt", "Нажми E для взаимодействия"))
			return

	var flashlight_state := "включён" if flashlight.visible else "выключен"
	hint.text = "WASD — движение   •   мышь — осмотр   •   E — действие   •   F — фонарик (" + flashlight_state + ")"

func show_horror_message(message: String) -> void:
	objective.text = message
	var tween := create_tween()
	tween.tween_interval(4.0)
	tween.tween_callback(func() -> void:
		objective.text = "СМЕНА 01  •  ОСМОТРЕТЬ МОТЕЛЬ"
	)


func _interact() -> void:
	ray.force_raycast_update()
	if not ray.is_colliding():
		return

	var target := ray.get_collider()
	if target is Node and target.is_in_group("interactable") and target.has_method("interact"):
		target.call("interact")
