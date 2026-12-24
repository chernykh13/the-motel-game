extends CharacterBody3D

@export var walk_speed: float = 2.35
@export var sprint_speed: float = 3.65
@export var mouse_sensitivity: float = 0.0018
@export var gravity: float = 18.0

@onready var head: Node3D = $Head
@onready var camera: Camera3D = $Head/Camera3D
@onready var ray: RayCast3D = $Head/Camera3D/InteractionRay
@onready var hint: Label = $HUD/Hint
@onready var flashlight: SpotLight3D = $Head/Camera3D/Flashlight
@onready var objective: Label = $HUD/Objective
@onready var hud: CanvasLayer = $HUD

var mouse_captured: bool = false
var active_guest: Node = null
var decision_panel: Label
var death_panel: Label
var status_panel: Label
var guest_room_options: Array[String] = []
var is_dead: bool = false
var objective_text: String = "СМЕНА 01  •  ПРИЁМ ГОСТЕЙ"
var bob_phase: float = 0.0
var base_head_position: Vector3
var base_camera_fov: float = 76.0
var pause_menu: Node
var is_servicing: bool = false
var camera_monitor_active: bool = false
var service_panel: PanelContainer
var service_label: Label
var service_progress: ProgressBar
const PAUSE_MENU_SCRIPT = preload("res://scripts/pause_menu.gd")

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	add_to_group("player")
	base_head_position = head.position
	base_camera_fov = camera.fov
	pause_menu = PAUSE_MENU_SCRIPT.new()
	pause_menu.name = "PauseMenu"
	add_child(pause_menu)
	_set_mouse_captured(true)
	flashlight.visible = true
	decision_panel = Label.new()
	decision_panel.name = "GuestDecision"
	decision_panel.anchor_left = 0.5
	decision_panel.anchor_top = 0.5
	decision_panel.anchor_right = 0.5
	decision_panel.anchor_bottom = 0.5
	decision_panel.offset_left = -300.0
	decision_panel.offset_top = -115.0
	decision_panel.offset_right = 300.0
	decision_panel.offset_bottom = 115.0
	decision_panel.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	decision_panel.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	decision_panel.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	decision_panel.add_theme_font_size_override("font_size", 20)
	decision_panel.add_theme_color_override("font_color", Color(0.94, 0.89, 0.78))
	decision_panel.add_theme_color_override("font_shadow_color", Color(0.0, 0.0, 0.0, 0.9))
	decision_panel.add_theme_constant_override("shadow_offset_x", 2)
	decision_panel.add_theme_constant_override("shadow_offset_y", 2)
	decision_panel.visible = false
	hud.add_child(decision_panel)
	status_panel = Label.new()
	status_panel.name = "MotelStatus"
	status_panel.anchor_left = 1.0
	status_panel.anchor_right = 1.0
	status_panel.offset_left = -330.0
	status_panel.offset_top = 22.0
	status_panel.offset_right = -24.0
	status_panel.offset_bottom = 142.0
	status_panel.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	status_panel.vertical_alignment = VERTICAL_ALIGNMENT_TOP
	status_panel.add_theme_font_size_override("font_size", 14)
	status_panel.add_theme_color_override("font_color", Color(0.88, 0.81, 0.68))
	status_panel.add_theme_color_override("font_shadow_color", Color(0.0, 0.0, 0.0, 0.95))
	status_panel.add_theme_constant_override("shadow_offset_x", 2)
	status_panel.add_theme_constant_override("shadow_offset_y", 2)
	status_panel.text = "КАССА  180 ₽\nГОТОВЫЕ НОМЕРА  3/5\nЗАНЯТО  0\nУБОРКА  2   •   ДЕТАЛИ  2"
	hud.add_child(status_panel)
	death_panel = Label.new()
	death_panel.name = "DeathScreen"
	death_panel.anchor_left = 0.5
	death_panel.anchor_top = 0.5
	death_panel.anchor_right = 0.5
	death_panel.anchor_bottom = 0.5
	death_panel.offset_left = -330.0
	death_panel.offset_top = -150.0
	death_panel.offset_right = 330.0
	death_panel.offset_bottom = 150.0
	death_panel.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	death_panel.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	death_panel.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	death_panel.add_theme_font_size_override("font_size", 28)
	death_panel.add_theme_color_override("font_color", Color(0.86, 0.78, 0.68))
	death_panel.add_theme_color_override("font_shadow_color", Color(0.0, 0.0, 0.0, 1.0))
	death_panel.add_theme_constant_override("shadow_offset_x", 3)
	death_panel.add_theme_constant_override("shadow_offset_y", 3)
	death_panel.text = "ТЫ НЕ ДОЖИЛ ДО РАССВЕТА\\n\\nНажми R, чтобы попробовать снова"
	death_panel.visible = false
	hud.add_child(death_panel)
	_build_service_progress_ui()

func _unhandled_input(event: InputEvent) -> void:
	if is_dead:
		if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_R:
			get_tree().reload_current_scene()
			get_viewport().set_input_as_handled()
		return

	if camera_monitor_active:
		if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_ESCAPE:
			if pause_menu and pause_menu.has_method("return_to_ledger"):
				pause_menu.call("return_to_ledger")
			get_viewport().set_input_as_handled()
		return

	if active_guest != null and event is InputEventKey and event.pressed and not event.echo:
		if event.keycode >= KEY_1 and event.keycode <= KEY_5:
			var option_index := int(event.keycode - KEY_1)
			if option_index < guest_room_options.size():
				_resolve_guest_decision(true, guest_room_options[option_index])
			get_viewport().set_input_as_handled()
			return
		elif event.keycode == KEY_0:
			_resolve_guest_decision(false)
			get_viewport().set_input_as_handled()
			return
		elif event.keycode == KEY_ESCAPE:
			_resolve_guest_decision(false)
			get_viewport().set_input_as_handled()
			return

	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_ESCAPE:
		if pause_menu and pause_menu.has_method("toggle_pause"):
			pause_menu.call("toggle_pause")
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
	if get_tree().paused or is_dead or camera_monitor_active:
		velocity = Vector3.ZERO
		return
	if active_guest != null or is_servicing:
		velocity = Vector3.ZERO
		return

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

func _process(delta: float) -> void:
	if get_tree().paused or is_dead or camera_monitor_active or active_guest != null or is_servicing:
		head.position = head.position.lerp(base_head_position, minf(delta * 8.0, 1.0))
		camera.fov = lerpf(camera.fov, base_camera_fov, minf(delta * 5.0, 1.0))
		return
	var horizontal_speed := Vector2(velocity.x, velocity.z).length()
	var sprinting := Input.is_action_pressed("sprint") and horizontal_speed > 0.1
	var moving := is_on_floor() and horizontal_speed > 0.12
	var target_head_position := base_head_position
	if moving:
		bob_phase += delta * (11.5 if sprinting else 8.0)
		target_head_position.x += sin(bob_phase) * (0.014 if sprinting else 0.009)
		target_head_position.y += absf(sin(bob_phase * 2.0)) * (0.040 if sprinting else 0.026)
	head.position = head.position.lerp(target_head_position, minf(delta * 10.0, 1.0))
	var target_fov := base_camera_fov + (4.0 if sprinting else 0.0)
	camera.fov = lerpf(camera.fov, target_fov, 1.0 - exp(-delta * 5.5))

func set_mouse_captured(captured: bool) -> void:
	_set_mouse_captured(captured)

func _set_mouse_captured(captured: bool) -> void:
	mouse_captured = captured
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED if captured else Input.MOUSE_MODE_VISIBLE

func _build_service_progress_ui() -> void:
	service_panel = PanelContainer.new()
	service_panel.name = "ServiceProgressPanel"
	service_panel.anchor_left = 0.5
	service_panel.anchor_top = 1.0
	service_panel.anchor_right = 0.5
	service_panel.anchor_bottom = 1.0
	service_panel.offset_left = -215.0
	service_panel.offset_top = -184.0
	service_panel.offset_right = 215.0
	service_panel.offset_bottom = -112.0
	service_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	service_panel.visible = false

	var panel_style := StyleBoxFlat.new()
	panel_style.bg_color = Color(0.012, 0.015, 0.015, 0.86)
	panel_style.border_color = Color(0.34, 0.27, 0.18, 0.9)
	panel_style.set_border_width_all(1)
	panel_style.set_corner_radius_all(2)
	panel_style.content_margin_left = 18.0
	panel_style.content_margin_right = 18.0
	panel_style.content_margin_top = 8.0
	panel_style.content_margin_bottom = 8.0
	service_panel.add_theme_stylebox_override("panel", panel_style)

	var layout := VBoxContainer.new()
	layout.add_theme_constant_override("separation", 6)
	service_panel.add_child(layout)

	service_label = Label.new()
	service_label.text = "ОБСЛУЖИВАНИЕ НОМЕРА"
	service_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	service_label.add_theme_font_size_override("font_size", 11)
	service_label.add_theme_color_override("font_color", Color(0.82, 0.74, 0.60))
	layout.add_child(service_label)

	service_progress = ProgressBar.new()
	service_progress.min_value = 0.0
	service_progress.max_value = 1.0
	service_progress.value = 0.0
	service_progress.show_percentage = false
	service_progress.custom_minimum_size = Vector2(380.0, 12.0)
	var progress_style := StyleBoxFlat.new()
	progress_style.bg_color = Color(0.10, 0.095, 0.08, 1.0)
	progress_style.set_corner_radius_all(1)
	service_progress.add_theme_stylebox_override("background", progress_style)
	var fill_style := StyleBoxFlat.new()
	fill_style.bg_color = Color(0.61, 0.44, 0.25, 1.0)
	fill_style.set_corner_radius_all(1)
	service_progress.add_theme_stylebox_override("fill", fill_style)
	layout.add_child(service_progress)

	hud.add_child(service_panel)


func begin_service_action(action_title: String) -> void:
	if is_dead or active_guest != null or is_servicing:
		return
	is_servicing = true
	velocity = Vector3.ZERO
	service_label.text = action_title
	service_progress.value = 0.0
	service_panel.visible = true
	_update_hint()


func update_service_action(progress: float) -> void:
	if not is_servicing or not is_instance_valid(service_progress):
		return
	service_progress.value = clampf(progress, 0.0, 1.0)


func finish_service_action() -> void:
	is_servicing = false
	if is_instance_valid(service_panel):
		service_panel.visible = false
	if is_instance_valid(service_progress):
		service_progress.value = 0.0
	_update_hint()


func _update_hint() -> void:
	if is_servicing:
		hint.text = "ОБСЛУЖИВАНИЕ НОМЕРА — НЕ ОТХОДИ"
		return
	if active_guest != null:
		hint.text = "1–5 — выбрать номер   •   0 — отказать"
		return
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

func begin_guest_decision(guest: Node, guest_name: String, detail: String, clue: String, available_rooms: Array) -> void:
	if active_guest != null:
		return
	active_guest = guest
	guest_room_options.clear()
	for room_number in available_rooms:
		guest_room_options.append(str(room_number))
	var text := guest_name + "\n\n«" + detail + "»"
	if not clue.is_empty():
		text += "\n\n" + clue
	text += "\n\nВЫБЕРИ ГОТОВЫЙ НОМЕР:"
	if guest_room_options.is_empty():
		text += "\nНет свободных готовых номеров."
	else:
		for index in range(guest_room_options.size()):
			text += "\n" + str(index + 1) + " — НОМЕР " + guest_room_options[index]
	text += "\n\n0 — ОТКАЗАТЬ"
	decision_panel.text = text
	decision_panel.visible = true
	hint.text = "Выбери номер 1–5 или нажми 0"
	_set_mouse_captured(false)

func _resolve_guest_decision(accepted: bool, room_number: String = "") -> void:
	if active_guest == null:
		return
	var guest := active_guest
	active_guest = null
	guest_room_options.clear()
	decision_panel.visible = false
	_set_mouse_captured(true)
	if guest.has_method("resolve_decision"):
		guest.call("resolve_decision", accepted, room_number)

func trigger_death() -> void:
	if is_dead:
		return
	is_dead = true
	velocity = Vector3.ZERO
	active_guest = null
	decision_panel.visible = false
	hint.text = ""
	objective.text = ""
	death_panel.visible = true
	_set_mouse_captured(false)

func show_horror_message(message: String) -> void:
	var previous_objective := objective.text
	objective.text = message
	var tween := create_tween()
	tween.tween_interval(4.0)
	tween.tween_callback(func() -> void:
		if is_instance_valid(objective):
			objective.text = previous_objective
	)

func set_objective(message: String) -> void:
	objective_text = message
	objective.text = message


func set_motel_status(message: String) -> void:
	if is_instance_valid(status_panel):
		status_panel.text = message


func show_ledger(title: String, contents: String) -> void:
	if is_instance_valid(pause_menu) and pause_menu.has_method("show_ledger"):
		pause_menu.call("show_ledger", title, contents)


func _interact() -> void:
	ray.force_raycast_update()
	if not ray.is_colliding():
		return

	var target := ray.get_collider()
	if target is Node and target.is_in_group("interactable") and target.has_method("interact"):
		target.call("interact")
