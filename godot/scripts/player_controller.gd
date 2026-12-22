extends CharacterBody3D

@export var walk_speed := 2.35
@export var sprint_speed := 3.65
@export var mouse_sensitivity := 0.0018
@export var gravity := 18.0

@onready var head: Node3D = $Head
@onready var ray: RayCast3D = $Head/Camera3D/InteractionRay
@onready var hint: Label = $HUD/Hint

var mouse_captured := false

func _ready() -> void:
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	mouse_captured = true

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and event.keycode == KEY_ESCAPE:
		mouse_captured = not mouse_captured
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED if mouse_captured else Input.MOUSE_MODE_VISIBLE
	elif event is InputEventMouseButton and event.pressed and not mouse_captured:
		mouse_captured = true
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	elif event is InputEventMouseMotion and mouse_captured:
		rotate_y(-event.relative.x * mouse_sensitivity)
		head.rotate_x(-event.relative.y * mouse_sensitivity)
		head.rotation.x = clamp(head.rotation.x, deg_to_rad(-78), deg_to_rad(78))
	elif event.is_action_pressed("interact"):
		_interact()

func _physics_process(delta: float) -> void:
	var input_dir := Vector2(
		Input.get_action_strength("move_right") - Input.get_action_strength("move_left"),
		Input.get_action_strength("move_backward") - Input.get_action_strength("move_forward")
	).normalized()
	var direction := (transform.basis * Vector3(input_dir.x, 0, input_dir.y)).normalized()
	var speed := sprint_speed if Input.is_action_pressed("sprint") else walk_speed
	velocity.x = direction.x * speed
	velocity.z = direction.z * speed
	if not is_on_floor():
		velocity.y -= gravity * delta
	else:
		velocity.y = 0.0
	move_and_slide()
	_update_hint()

func _update_hint() -> void:
	ray.force_raycast_update()
	if ray.is_colliding():
		var target := ray.get_collider()
		if target is Node and target.is_in_group("interactable"):
			hint.text = str(target.get_meta("prompt", "Нажми E"))
			return
	hint.text = "WASD — идти   •   мышь — осмотр   •   E — взаимодействие   •   Esc — курсор"

func _interact() -> void:
	ray.force_raycast_update()
	if not ray.is_colliding():
		return
	var target := ray.get_collider()
	if target is Node and target.is_in_group("interactable"):
		var is_open := bool(target.get_meta("is_open", false))
		var angle := deg_to_rad(78.0) if not is_open else deg_to_rad(-78.0)
		target.rotate_y(angle)
		target.set_meta("is_open", not is_open)
		hint.text = "Дверь открыта." if not is_open else "Дверь закрыта."
