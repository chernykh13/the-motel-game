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
@onready var status_label: Label = $HUD/Status
@onready var objective_label: Label = $HUD/Objective
@onready var patrol_label: Label = $HUD/PatrolStatus
@onready var inspection_label: Label = $HUD/Inspection
@onready var room_report_label: Label = $HUD/RoomReport
@onready var room_journal_label: Label = $HUD/RoomJournal

const ROOM_LAYOUT: Array[Dictionary] = [
	{"number": "01", "side": -1.0, "x": -4.75, "z": 7.5},
	{"number": "02", "side": 1.0, "x": 4.75, "z": 3.5},
	{"number": "03", "side": -1.0, "x": -4.75, "z": -0.5},
	{"number": "04", "side": 1.0, "x": 4.75, "z": -4.5},
	{"number": "05", "side": -1.0, "x": -4.75, "z": -8.5}
]

var mouse_captured: bool = false
var camera_rest_position: Vector3
var bob_time: float = 0.0
var idle_time: float = 0.0
var flashlight_tween: Tween
var reticle_tween: Tween
var hint_tween: Tween
var current_interaction_id: int = 0
var current_room_number: String = ""
var room_report_open: bool = false
var room_journal_open: bool = false

func _ready() -> void:
	camera_rest_position = camera.position
	camera.fov = base_fov
	# Keep basic controls quietly visible; interaction prompts brighten on focus.
	hint.modulate.a = 0.58
	reticle.pivot_offset = reticle.size * 0.5
	_set_mouse_captured(true)
	flashlight.visible = true
	status_label.text = MotelState.get_status_summary()
	MotelState.status_changed.connect(_on_motel_status_changed)
	MotelState.room_state_changed.connect(_on_room_state_changed)
	room_journal_label.visible = false
	_update_patrol_ui()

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

	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_R:
		_toggle_room_report()
		get_viewport().set_input_as_handled()
		return
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_J:
		_toggle_room_journal()
		get_viewport().set_input_as_handled()
		return
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_P:
		_register_patrol_checkpoint()
		get_viewport().set_input_as_handled()
		return

	if event.is_action_pressed("flashlight"):
		_toggle_flashlight()
		get_viewport().set_input_as_handled()
	elif event.is_action_pressed("interact"):
		_interact()
		get_viewport().set_input_as_handled()
	elif event.is_action_pressed("inspect"):
		_inspect_target()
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
	_update_room_report_context()
	_update_camera_feedback(delta, sprinting, input_dir)
	_update_hint(delta)

func _update_camera_feedback(delta: float, sprinting: bool, input_dir: Vector2) -> void:
	var horizontal_speed := Vector2(velocity.x, velocity.z).length()
	var moving := is_on_floor() and horizontal_speed > 0.12
	var target_y := camera_rest_position.y
	var target_x := camera_rest_position.x
	var target_roll := 0.0

	if moving:
		var frequency := 10.0 if sprinting else 8.0
		var amplitude := sprint_bob_amount if sprinting else walk_bob_amount
		bob_time += delta * frequency
		target_y += absf(sin(bob_time)) * amplitude
		target_x += cos(bob_time * 0.5) * amplitude * 0.24
		target_roll = -clampf(input_dir.x, -1.0, 1.0) * 0.018
	else:
		bob_time = 0.0
		idle_time += delta
		target_y += sin(idle_time * 1.25) * 0.006

	camera.position.y = lerp(camera.position.y, target_y, minf(1.0, delta * 8.0))
	camera.position.x = lerp(camera.position.x, target_x, minf(1.0, delta * 7.0))
	camera.rotation.z = lerp_angle(camera.rotation.z, target_roll, minf(1.0, delta * 5.5))
	var target_fov := sprint_fov if sprinting and moving else base_fov
	camera.fov = lerp(camera.fov, target_fov, minf(1.0, delta * 3.8))

func _toggle_flashlight() -> void:
	if is_instance_valid(flashlight_tween):
		flashlight_tween.kill()
	if flashlight.visible:
		flashlight_tween = create_tween()
		flashlight_tween.set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN)
		flashlight_tween.tween_property(flashlight, "light_energy", 0.0, 0.16)
		flashlight_tween.tween_callback(func() -> void: flashlight.visible = false)
	else:
		flashlight.visible = true
		flashlight.light_energy = 0.0
		flashlight_tween = create_tween()
		flashlight_tween.set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
		flashlight_tween.tween_property(flashlight, "light_energy", 2.1, 0.22)

func _set_mouse_captured(captured: bool) -> void:
	mouse_captured = captured
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED if captured else Input.MOUSE_MODE_VISIBLE

func _update_hint(delta: float) -> void:
	ray.force_raycast_update()
	var reticle_smoothing := 1.0 - exp(-delta * 13.0)
	if ray.is_colliding():
		var target := ray.get_collider()
		if target is Node and target.is_in_group("interactable"):
			var target_id := target.get_instance_id()
			if target_id != current_interaction_id:
				current_interaction_id = target_id
				_animate_interaction_focus(true)
			reticle.modulate = reticle.modulate.lerp(Color(1.0, 0.78, 0.48), reticle_smoothing)
			if target.has_method("get_interaction_prompt"):
				hint.text = str(target.call("get_interaction_prompt"))
				if target.has_method("get_inspection_text"):
					hint.text += "   •   Q — осмотреть"
				if not current_room_number.is_empty():
					hint.text += "   •   R — отчёт комнаты   •   J — журнал"
			else:
				hint.text = str(target.get_meta("prompt", "Нажми E для взаимодействия"))
			if not MotelState.patrol_finished:
				hint.text += "   •   P — отметка обхода"
			return

	if current_interaction_id != 0:
		current_interaction_id = 0
		_animate_interaction_focus(false)
	reticle.modulate = reticle.modulate.lerp(Color(0.78, 0.80, 0.82), reticle_smoothing)
	var flashlight_state := "включён" if flashlight.visible else "выключен"
	hint.text = "WASD — движение   •   мышь — осмотр   •   E — действие   •   F — фонарик (" + flashlight_state + ")   •   J — журнал"
	if not current_room_number.is_empty():
		hint.text += "   •   R — отчёт комнаты"
	if not MotelState.patrol_finished:
		hint.text += "   •   P — отметка обхода"

func _animate_interaction_focus(focused: bool) -> void:
	if is_instance_valid(reticle_tween):
		reticle_tween.kill()
	if is_instance_valid(hint_tween):
		hint_tween.kill()
	reticle_tween = create_tween()
	reticle_tween.set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	reticle_tween.tween_property(reticle, "scale", Vector2.ONE * (1.22 if focused else 1.0), 0.16)
	var alpha := 1.0 if focused else 0.58
	hint_tween = create_tween()
	hint_tween.set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
	hint_tween.tween_property(hint, "modulate:a", alpha, 0.18)

func _interact() -> void:
	ray.force_raycast_update()
	if not ray.is_colliding():
		return

	var target := ray.get_collider()
	if target is Node and target.is_in_group("interactable") and target.has_method("interact"):
		target.call("interact")

func _on_motel_status_changed(summary: String) -> void:
	status_label.text = summary

func _get_patrol_zone() -> String:
	var px := global_position.x
	var pz := global_position.z
	if absf(px) <= 7.0 and pz >= 11.0 and pz <= 18.2:
		return "lobby"
	for room_data in ROOM_LAYOUT:
		var room_x := float(room_data["x"])
		var room_z := float(room_data["z"])
		var side := float(room_data["side"])
		if absf(px - room_x) <= 2.25 and absf(pz - room_z) <= 2.25 and px * side > 2.45:
			return "room_" + str(room_data["number"])
	if absf(px) <= 3.7 and pz >= -17.0 and pz <= -11.3:
		return "service"
	if absf(px) <= 17.5 and pz >= 21.0 and pz <= 40.0:
		return "parking"
	return ""

func _register_patrol_checkpoint() -> void:
	var zone := _get_patrol_zone()
	if not MotelState.patrol_started and not MotelState.patrol_finished:
		if zone != "lobby":
			return
		MotelState.start_patrol()
		_update_patrol_ui()
	var stop := MotelState.get_patrol_current_stop()
	if stop.is_empty() or zone != str(stop.get("id", "")):
		return
	if zone.begins_with("room_"):
		MotelState.mark_room_inspected(zone.trim_prefix("room_"))
	MotelState.complete_patrol_stop(zone)
	_update_patrol_ui()

func _update_patrol_ui() -> void:
	patrol_label.text = MotelState.get_patrol_summary()
	if MotelState.patrol_finished:
		objective_label.text = "ОБХОД ЗАВЕРШЁН  •  МОТЕЛЬ ПРОВЕРЕН"
	elif MotelState.patrol_started:
		var stop := MotelState.get_patrol_current_stop()
		objective_label.text = "НОЧНОЕ ДЕЖУРСТВО  •  " + str(stop.get("name", "ОБХОД"))
	else:
		objective_label.text = "НОЧНОЕ ДЕЖУРСТВО  •  НАЧАТЬ У РЕСЕПШЕНА"

func _update_room_report_context() -> void:
	var detected_room := ""
	for room_data in ROOM_LAYOUT:
		var room_x := float(room_data["x"])
		var room_z := float(room_data["z"])
		var side := float(room_data["side"])
		var within_room_x := absf(global_position.x - room_x) <= 2.25
		var within_room_z := absf(global_position.z - room_z) <= 2.25
		var on_correct_side := global_position.x * side > 2.45
		if within_room_x and within_room_z and on_correct_side:
			detected_room = str(room_data["number"])
			break

	if detected_room == current_room_number:
		return
	current_room_number = detected_room
	if current_room_number.is_empty():
		room_report_open = false
		room_report_label.visible = false
	elif room_report_open:
		_refresh_room_report()

func _toggle_room_report() -> void:
	if current_room_number.is_empty():
		return
	room_report_open = not room_report_open
	room_report_label.visible = room_report_open
	if room_report_open:
		MotelState.mark_room_inspected(current_room_number)
		_refresh_room_report()

func _toggle_room_journal() -> void:
	room_journal_open = not room_journal_open
	room_journal_label.visible = room_journal_open
	if room_journal_open:
		_refresh_room_journal()

func _refresh_room_journal() -> void:
	room_journal_label.text = MotelState.get_all_rooms_report()

func _refresh_room_report() -> void:
	if current_room_number.is_empty():
		return
	room_report_label.text = MotelState.get_room_report(current_room_number)

func _on_room_state_changed(room_number: String, _property_name: String, _value: bool) -> void:
	if room_report_open and room_number == current_room_number:
		_refresh_room_report()
	if room_journal_open:
		_refresh_room_journal()

func _inspect_target() -> void:
	if inspection_label.visible:
		inspection_label.visible = false
		return
	ray.force_raycast_update()
	if not ray.is_colliding():
		return
	var target := ray.get_collider()
	if target is Node and target.has_method("get_inspection_text"):
		inspection_label.text = str(target.call("get_inspection_text")) + "\n\nQ — закрыть"
		inspection_label.visible = true
