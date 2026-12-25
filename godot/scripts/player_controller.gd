extends CharacterBody3D

const FILM_TREATMENT_SHADER := preload("res://shaders/film_treatment.gdshader")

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
var footstep_timer: float = 0.0
var idle_time: float = 0.0
var flashlight_tween: Tween
var reticle_tween: Tween
var hint_tween: Tween
var current_interaction_id: int = 0
var current_room_number: String = ""
var room_report_open: bool = false
var room_journal_open: bool = false
var patrol_tablet_taken: bool = false
var patrol_map_open: bool = false
var patrol_map_panel: PanelContainer
var patrol_map_text: Label
var patrol_map_view: Control
var carried_tablet: Node3D
var tablet_idle_tween: Tween
var patrol_map_tween: Tween
var patrol_feedback_tween: Tween
var patrol_feedback_label: Label
var supply_shop_open: bool = false
var supply_shop_panel: PanelContainer
var supply_shop_balance_label: Label
var supply_shop_inventory_label: Label
var supply_shop_items: VBoxContainer
var registration_open: bool = false
var registration_panel: PanelContainer
var registration_summary_label: Label
var registration_room_list: VBoxContainer
var registration_reject_button: Button
var day_transition_running: bool = false
var flashlight_battery_label: Label
var flashlight_charge: float = 100.0
const FLASHLIGHT_DRAIN_PER_SECOND: float = 0.30
const SETTINGS_PATH := "user://motel_settings.cfg"

var main_menu_open: bool = false
var main_menu_panel: PanelContainer
var pause_menu_open: bool = false
var pause_settings_open: bool = false
var pause_menu_panel: PanelContainer
var pause_backdrop: ColorRect
var pause_settings_panel: PanelContainer
var pause_tween: Tween
var master_volume_value: float = 1.0
var graphics_quality: String = "medium"

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_load_game_settings()
	camera_rest_position = camera.position
	camera.fov = base_fov
	# Keep controls readable without letting the bottom hint run beyond the viewport.
	hint.modulate.a = 0.72
	hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	hint.add_theme_font_size_override("font_size", 13)
	reticle.pivot_offset = reticle.size * 0.5
	_set_mouse_captured(true)
	add_to_group("player")
	_create_patrol_map_ui()
	_create_patrol_feedback_ui()
	_create_supply_shop_ui()
	_create_registration_ui()
	_create_pause_menu_ui()
	_create_flashlight_battery_hud()
	_create_horror_post_process()
	flashlight.visible = true
	status_label.text = MotelState.get_status_summary()
	MotelState.status_changed.connect(_on_motel_status_changed)
	MotelState.room_state_changed.connect(_on_room_state_changed)
	MotelState.arrival_available.connect(_on_arrival_available)
	MotelState.shift_changed.connect(_on_shift_changed)
	MotelState.economy_changed.connect(_on_economy_changed)
	room_journal_label.visible = false
	_update_patrol_ui()
	_apply_graphics_quality()
	_open_main_menu()

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_ESCAPE:
		if registration_open:
			_close_registration_desk()
		elif supply_shop_open:
			_close_supply_shop()
		elif patrol_map_open:
			_toggle_patrol_map()
		elif main_menu_open:
			if pause_settings_open:
				_show_pause_settings(false)
		elif pause_menu_open:
			if pause_settings_open:
				_show_pause_settings(false)
			else:
				_resume_game()
		else:
			_open_pause_menu()
		get_viewport().set_input_as_handled()
		return

	if event is InputEventMouseButton and event.pressed and not mouse_captured and not patrol_map_open and not supply_shop_open and not registration_open and not main_menu_open:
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
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_M and patrol_tablet_taken:
		_toggle_patrol_map()
		get_viewport().set_input_as_handled()
		return
	if patrol_map_open or supply_shop_open or registration_open:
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
	if get_tree().paused:
		return
	_update_flashlight_battery(delta)
	if patrol_map_open or supply_shop_open or registration_open:
		velocity.x = move_toward(velocity.x, 0.0, ground_deceleration * delta)
		velocity.z = move_toward(velocity.z, 0.0, ground_deceleration * delta)
		velocity.y = 0.0
		move_and_slide()
		return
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
	_update_footsteps(delta, sprinting)
	_update_room_report_context()
	_update_camera_feedback(delta, sprinting, input_dir)
	_update_hint(delta)
	_update_patrol_checkpoint_automatically()
	if patrol_map_open:
		_refresh_patrol_map()

func _update_footsteps(delta: float, sprinting: bool) -> void:
	var horizontal_speed := Vector2(velocity.x, velocity.z).length()
	if not is_on_floor() or horizontal_speed < 0.22:
		footstep_timer = minf(footstep_timer, 0.08)
		return
	footstep_timer -= delta
	if footstep_timer > 0.0:
		return
	var audio_node := get_tree().get_first_node_in_group("motel_audio")
	if is_instance_valid(audio_node) and audio_node.has_method("play_footstep"):
		audio_node.call("play_footstep", sprinting)
	footstep_timer = 0.36 if sprinting else 0.48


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
	if not flashlight.visible and flashlight_charge <= 0.0:
		if MotelState.consume_flashlight_battery():
			flashlight_charge = 100.0
		else:
			_show_patrol_feedback("НЕТ ЗАРЯДА", "Купи аккумулятор на компьютере ресепшена")
			return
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

func _create_horror_post_process() -> void:
	var overlay := ColorRect.new()
	overlay.name = "FilmTreatmentOverlay"
	overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	overlay.offset_left = 0.0
	overlay.offset_top = 0.0
	overlay.offset_right = 0.0
	overlay.offset_bottom = 0.0
	overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay.z_index = -100

	var film_material := ShaderMaterial.new()
	film_material.shader = FILM_TREATMENT_SHADER
	film_material.set_shader_parameter("vignette_strength", 0.38)
	film_material.set_shader_parameter("grain_strength", 0.028)
	film_material.set_shader_parameter("green_tint", 0.18)
	film_material.set_shader_parameter("scanline_strength", 0.012)
	film_material.set_shader_parameter("chromatic_offset", 0.00045)
	overlay.material = film_material
	$HUD.add_child(overlay)


func _create_pause_menu_ui() -> void:
	pause_backdrop = ColorRect.new()
	pause_backdrop.name = "PauseBackdrop"
	pause_backdrop.set_anchors_preset(Control.PRESET_FULL_RECT)
	pause_backdrop.color = Color(0.005, 0.008, 0.010, 0.72)
	pause_backdrop.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pause_backdrop.visible = false
	$HUD.add_child(pause_backdrop)

	pause_menu_panel = PanelContainer.new()
	pause_menu_panel.name = "PauseMenu"
	pause_menu_panel.visible = false
	pause_menu_panel.process_mode = Node.PROCESS_MODE_ALWAYS
	pause_menu_panel.set_anchors_preset(Control.PRESET_CENTER)
	pause_menu_panel.position = Vector2(-220.0, -205.0)
	pause_menu_panel.size = Vector2(440.0, 410.0)
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.025, 0.034, 0.038, 0.98)
	style.border_color = Color(0.42, 0.34, 0.23, 1.0)
	style.set_border_width_all(2)
	style.set_corner_radius_all(10)
	style.content_margin_left = 28.0
	style.content_margin_right = 28.0
	style.content_margin_top = 26.0
	style.content_margin_bottom = 24.0
	pause_menu_panel.add_theme_stylebox_override("panel", style)
	var menu_layout := VBoxContainer.new()
	menu_layout.add_theme_constant_override("separation", 13)
	pause_menu_panel.add_child(menu_layout)
	var title := Label.new()
	title.text = "THE MOTEL"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 28)
	title.add_theme_color_override("font_color", Color(0.84, 0.72, 0.53))
	menu_layout.add_child(title)
	var subtitle := Label.new()
	subtitle.text = "ПАУЗА  •  НОЧНАЯ СМЕНА"
	subtitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	subtitle.add_theme_font_size_override("font_size", 11)
	subtitle.add_theme_color_override("font_color", Color(0.52, 0.62, 0.59))
	menu_layout.add_child(subtitle)
	var separator := HSeparator.new()
	menu_layout.add_child(separator)
	var resume_button := Button.new()
	resume_button.text = "ПРОДОЛЖИТЬ"
	resume_button.custom_minimum_size = Vector2(0.0, 48.0)
	resume_button.pressed.connect(_resume_game)
	menu_layout.add_child(resume_button)
	var settings_button := Button.new()
	settings_button.text = "НАСТРОЙКИ"
	settings_button.custom_minimum_size = Vector2(0.0, 48.0)
	settings_button.pressed.connect(func() -> void: _show_pause_settings(true))
	menu_layout.add_child(settings_button)
	var quit_button := Button.new()
	quit_button.text = "СОХРАНИТЬ И ВЫЙТИ"
	quit_button.custom_minimum_size = Vector2(0.0, 48.0)
	quit_button.pressed.connect(_quit_to_desktop)
	menu_layout.add_child(quit_button)
	$HUD.add_child(pause_menu_panel)

	pause_settings_panel = PanelContainer.new()
	pause_settings_panel.name = "PauseSettings"
	pause_settings_panel.visible = false
	pause_settings_panel.process_mode = Node.PROCESS_MODE_ALWAYS
	pause_settings_panel.set_anchors_preset(Control.PRESET_CENTER)
	pause_settings_panel.position = Vector2(-250.0, -250.0)
	pause_settings_panel.size = Vector2(500.0, 500.0)
	pause_settings_panel.add_theme_stylebox_override("panel", style.duplicate())
	var settings_layout := VBoxContainer.new()
	settings_layout.add_theme_constant_override("separation", 12)
	pause_settings_panel.add_child(settings_layout)
	var settings_title := Label.new()
	settings_title.text = "НАСТРОЙКИ"
	settings_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	settings_title.add_theme_font_size_override("font_size", 22)
	settings_title.add_theme_color_override("font_color", Color(0.84, 0.72, 0.53))
	settings_layout.add_child(settings_title)

	var volume_label := Label.new()
	volume_label.text = "ГРОМКОСТЬ"
	volume_label.add_theme_font_size_override("font_size", 12)
	volume_label.add_theme_color_override("font_color", Color(0.70, 0.76, 0.72))
	settings_layout.add_child(volume_label)
	var volume_slider := HSlider.new()
	volume_slider.min_value = 0.0
	volume_slider.max_value = 1.0
	volume_slider.step = 0.01
	volume_slider.value = master_volume_value
	volume_slider.custom_minimum_size = Vector2(0.0, 28.0)
	volume_slider.value_changed.connect(_on_master_volume_changed)
	settings_layout.add_child(volume_slider)

	var sensitivity_label := Label.new()
	sensitivity_label.text = "ЧУВСТВИТЕЛЬНОСТЬ МЫШИ"
	sensitivity_label.add_theme_font_size_override("font_size", 12)
	sensitivity_label.add_theme_color_override("font_color", Color(0.70, 0.76, 0.72))
	settings_layout.add_child(sensitivity_label)
	var sensitivity_slider := HSlider.new()
	sensitivity_slider.min_value = 0.0007
	sensitivity_slider.max_value = 0.0035
	sensitivity_slider.step = 0.0001
	sensitivity_slider.value = mouse_sensitivity
	sensitivity_slider.custom_minimum_size = Vector2(0.0, 28.0)
	sensitivity_slider.value_changed.connect(_on_mouse_sensitivity_changed)
	settings_layout.add_child(sensitivity_slider)

	var quality_label := Label.new()
	quality_label.text = "КАЧЕСТВО ГРАФИКИ"
	quality_label.add_theme_font_size_override("font_size", 12)
	quality_label.add_theme_color_override("font_color", Color(0.70, 0.76, 0.72))
	settings_layout.add_child(quality_label)
	var quality_option := OptionButton.new()
	quality_option.custom_minimum_size = Vector2(0.0, 36.0)
	quality_option.add_item("НИЗКОЕ", 0)
	quality_option.add_item("СРЕДНЕЕ", 1)
	quality_option.add_item("ВЫСОКОЕ", 2)
	quality_option.select(maxi(0, ["low", "medium", "high"].find(graphics_quality)))
	quality_option.item_selected.connect(_on_graphics_quality_selected)
	settings_layout.add_child(quality_option)

	var fullscreen_toggle := CheckButton.new()
	fullscreen_toggle.text = "Полноэкранный режим"
	fullscreen_toggle.button_pressed = DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN
	fullscreen_toggle.toggled.connect(_on_fullscreen_toggled)
	settings_layout.add_child(fullscreen_toggle)
	var spacer := Control.new()
	spacer.size_flags_vertical = Control.SIZE_EXPAND_FILL
	settings_layout.add_child(spacer)
	var back_button := Button.new()
	back_button.text = "НАЗАД"
	back_button.custom_minimum_size = Vector2(0.0, 46.0)
	back_button.pressed.connect(func() -> void: _show_pause_settings(false))
	settings_layout.add_child(back_button)
	$HUD.add_child(pause_settings_panel)

	main_menu_panel = PanelContainer.new()
	main_menu_panel.name = "MainMenu"
	main_menu_panel.visible = false
	main_menu_panel.process_mode = Node.PROCESS_MODE_ALWAYS
	main_menu_panel.set_anchors_preset(Control.PRESET_CENTER)
	main_menu_panel.position = Vector2(-240.0, -225.0)
	main_menu_panel.size = Vector2(480.0, 450.0)
	main_menu_panel.add_theme_stylebox_override("panel", style.duplicate())
	var main_layout := VBoxContainer.new()
	main_layout.add_theme_constant_override("separation", 14)
	main_menu_panel.add_child(main_layout)
	var main_title := Label.new()
	main_title.text = "THE MOTEL"
	main_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	main_title.add_theme_font_size_override("font_size", 34)
	main_title.add_theme_color_override("font_color", Color(0.88, 0.75, 0.55))
	main_layout.add_child(main_title)
	var main_subtitle := Label.new()
	main_subtitle.text = "НОЧНАЯ СМЕНА"
	main_subtitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	main_subtitle.add_theme_font_size_override("font_size", 12)
	main_subtitle.add_theme_color_override("font_color", Color(0.58, 0.68, 0.63))
	main_layout.add_child(main_subtitle)
	var main_separator := HSeparator.new()
	main_layout.add_child(main_separator)
	var enter_button := Button.new()
	enter_button.text = "ВОЙТИ В МОТЕЛЬ"
	enter_button.custom_minimum_size = Vector2(0.0, 52.0)
	enter_button.pressed.connect(_start_game)
	main_layout.add_child(enter_button)
	var main_settings_button := Button.new()
	main_settings_button.text = "НАСТРОЙКИ"
	main_settings_button.custom_minimum_size = Vector2(0.0, 48.0)
	main_settings_button.pressed.connect(func() -> void: _show_pause_settings(true))
	main_layout.add_child(main_settings_button)
	var main_quit_button := Button.new()
	main_quit_button.text = "ВЫХОД"
	main_quit_button.custom_minimum_size = Vector2(0.0, 48.0)
	main_quit_button.pressed.connect(_quit_to_desktop)
	main_layout.add_child(main_quit_button)
	var controls := Label.new()
	controls.text = "WASD — движение   •   SHIFT — бег\nE — взаимодействие   •   F — фонарь\nQ — осмотр   •   M — карта обхода   •   ESC — пауза"
	controls.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	controls.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	controls.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	controls.add_theme_font_size_override("font_size", 11)
	controls.add_theme_color_override("font_color", Color(0.52, 0.61, 0.58))
	main_layout.add_child(controls)
	$HUD.add_child(main_menu_panel)


func _load_game_settings() -> void:
	var config := ConfigFile.new()
	if config.load(SETTINGS_PATH) == OK:
		mouse_sensitivity = clampf(float(config.get_value("settings", "mouse_sensitivity", mouse_sensitivity)), 0.0007, 0.0035)
		master_volume_value = clampf(float(config.get_value("settings", "master_volume", master_volume_value)), 0.0, 1.0)
		graphics_quality = str(config.get_value("settings", "graphics_quality", graphics_quality))
		var fullscreen := bool(config.get_value("settings", "fullscreen", false))
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN if fullscreen else DisplayServer.WINDOW_MODE_WINDOWED)
	if not ["low", "medium", "high"].has(graphics_quality):
		graphics_quality = "medium"
	_apply_master_volume()

func _save_game_settings() -> void:
	var config := ConfigFile.new()
	config.set_value("settings", "mouse_sensitivity", mouse_sensitivity)
	config.set_value("settings", "master_volume", master_volume_value)
	config.set_value("settings", "graphics_quality", graphics_quality)
	config.set_value("settings", "fullscreen", DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN)
	var error := config.save(SETTINGS_PATH)
	if error != OK:
		push_warning("Не удалось сохранить настройки игры: %s" % error)


func _apply_master_volume() -> void:
	var master_bus := AudioServer.get_bus_index("Master")
	if master_bus >= 0:
		AudioServer.set_bus_volume_db(master_bus, linear_to_db(maxf(master_volume_value, 0.001)))


func _on_master_volume_changed(value: float) -> void:
	master_volume_value = clampf(value, 0.0, 1.0)
	_apply_master_volume()


func _on_mouse_sensitivity_changed(value: float) -> void:
	mouse_sensitivity = clampf(value, 0.0007, 0.0035)


func _on_fullscreen_toggled(enabled: bool) -> void:
	DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN if enabled else DisplayServer.WINDOW_MODE_WINDOWED)


func _on_graphics_quality_selected(index: int) -> void:
	var levels := ["low", "medium", "high"]
	if index < 0 or index >= levels.size():
		return
	graphics_quality = levels[index]
	_apply_graphics_quality()
	_save_game_settings()


func _apply_graphics_quality() -> void:
	var motel_root := get_parent()
	if not is_instance_valid(motel_root):
		return
	var high_quality := graphics_quality == "high"
	var low_quality := graphics_quality == "low"
	for world_node in motel_root.find_children("*", "WorldEnvironment", true, false):
		var world := world_node as WorldEnvironment
		if world.environment == null:
			continue
		world.environment.glow_enabled = high_quality
		world.environment.glow_intensity = 0.40 if high_quality else 0.0
		world.environment.fog_enabled = not low_quality
		# Shift exposure and fog density are controlled by MotelCorridor.
		# Quality presets must not darken the daytime scene or flatten shift transitions.
	flashlight.shadow_enabled = not low_quality
	match graphics_quality:
		"low":
			get_viewport().msaa_3d = Viewport.MSAA_DISABLED
		"high":
			get_viewport().msaa_3d = Viewport.MSAA_4X
		_:
			get_viewport().msaa_3d = Viewport.MSAA_2X

func _set_game_hud_visible(visible: bool) -> void:
	status_label.visible = visible
	objective_label.visible = visible
	patrol_label.visible = visible and MotelState.shift_phase != "day"
	flashlight_battery_label.visible = visible
	hint.visible = visible
	reticle.visible = visible


func _set_interaction_hints_visible(visible: bool) -> void:
	hint.visible = visible
	reticle.visible = visible


func _open_pause_menu() -> void:
	if pause_menu_open:
		return
	pause_menu_open = true
	pause_settings_open = false
	MotelState.save_game()
	_set_game_hud_visible(false)
	get_tree().paused = true
	mouse_captured = false
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	pause_settings_panel.visible = false
	pause_backdrop.visible = true
	pause_menu_panel.visible = true
	pause_menu_panel.modulate.a = 0.0
	pause_menu_panel.scale = Vector2(0.96, 0.96)
	pause_tween = create_tween()
	pause_tween.set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	pause_tween.set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	pause_tween.tween_property(pause_menu_panel, "modulate:a", 1.0, 0.20)
	pause_tween.parallel().tween_property(pause_menu_panel, "scale", Vector2.ONE, 0.24)

func _show_pause_settings(show: bool) -> void:
	pause_settings_open = show
	if main_menu_open:
		main_menu_panel.visible = not show
	else:
		pause_menu_panel.visible = not show
	pause_settings_panel.visible = show
	if not show:
		_save_game_settings()


func _open_main_menu() -> void:
	main_menu_open = true
	pause_menu_open = false
	pause_settings_open = false
	_set_game_hud_visible(false)
	get_tree().paused = true
	mouse_captured = false
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	pause_backdrop.visible = true
	pause_menu_panel.visible = false
	pause_settings_panel.visible = false
	main_menu_panel.visible = true
	main_menu_panel.modulate.a = 0.0
	main_menu_panel.scale = Vector2(0.96, 0.96)
	pause_tween = create_tween()
	pause_tween.set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	pause_tween.set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	pause_tween.tween_property(main_menu_panel, "modulate:a", 1.0, 0.24)
	pause_tween.parallel().tween_property(main_menu_panel, "scale", Vector2.ONE, 0.28)

func _start_game() -> void:
	main_menu_open = false
	pause_settings_open = false
	get_tree().paused = false
	main_menu_panel.visible = false
	pause_settings_panel.visible = false
	pause_backdrop.visible = false
	_set_game_hud_visible(true)
	MotelState.start_day_clock()
	status_label.text = MotelState.get_status_summary()
	_update_patrol_ui()
	_set_mouse_captured(true)

func _resume_game() -> void:
	if pause_settings_open:
		_save_game_settings()
	pause_menu_open = false
	pause_settings_open = false
	get_tree().paused = false
	pause_menu_panel.visible = false
	pause_settings_panel.visible = false
	pause_backdrop.visible = false
	_set_game_hud_visible(true)
	_set_mouse_captured(true)

func _quit_to_desktop() -> void:
	_save_game_settings()
	MotelState.save_game()
	get_tree().quit()


func _create_flashlight_battery_hud() -> void:
	flashlight_battery_label = Label.new()
	flashlight_battery_label.name = "FlashlightBattery"
	flashlight_battery_label.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	flashlight_battery_label.position = Vector2(-270.0, 24.0)
	flashlight_battery_label.size = Vector2(245.0, 28.0)
	flashlight_battery_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	flashlight_battery_label.add_theme_font_size_override("font_size", 15)
	flashlight_battery_label.add_theme_color_override("font_color", Color(0.78, 0.84, 0.80))
	$HUD.add_child(flashlight_battery_label)
	_update_flashlight_battery_hud()

func _update_flashlight_battery(delta: float) -> void:
	if flashlight.visible and not supply_shop_open and not patrol_map_open and not registration_open:
		var drain_multiplier := MotelState.get_battery_drain_multiplier()
		flashlight_charge = maxf(0.0, flashlight_charge - FLASHLIGHT_DRAIN_PER_SECOND * drain_multiplier * delta)
		if flashlight_charge <= 0.0:
			if MotelState.consume_flashlight_battery():
				flashlight_charge = 100.0
				_show_patrol_feedback("АККУМУЛЯТОР ЗАМЕНЁН", "Запасной аккумулятор установлен автоматически")
			else:
				flashlight.visible = false
				flashlight.light_energy = 0.0
				_show_patrol_feedback("ФОНАРЬ РАЗРЯЖЕН", "На складе нет запасных аккумуляторов")
	_update_flashlight_battery_hud()

func _update_flashlight_battery_hud() -> void:
	if not is_instance_valid(flashlight_battery_label):
		return
	var percent := int(round(flashlight_charge))
	var reserves := MotelState.get_supply_count("flashlight_battery")
	flashlight_battery_label.text = "ФОНАРЬ  %d%%  •  ЗАПАС: %d" % [percent, reserves]
	flashlight_battery_label.add_theme_color_override("font_color", Color(0.88, 0.42, 0.32) if percent <= 20 else Color(0.78, 0.84, 0.80))

func _create_supply_shop_ui() -> void:
	supply_shop_panel = PanelContainer.new()
	supply_shop_panel.name = "SupplyShopPanel"
	supply_shop_panel.visible = false
	supply_shop_panel.set_anchors_preset(Control.PRESET_CENTER)
	supply_shop_panel.position = Vector2(-330.0, -310.0)
	supply_shop_panel.size = Vector2(660.0, 620.0)
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.035, 0.045, 0.048, 0.98)
	style.border_color = Color(0.43, 0.34, 0.22, 1.0)
	style.set_border_width_all(2)
	style.set_corner_radius_all(8)
	style.content_margin_left = 24.0
	style.content_margin_right = 24.0
	style.content_margin_top = 18.0
	style.content_margin_bottom = 16.0
	supply_shop_panel.add_theme_stylebox_override("panel", style)

	var layout := VBoxContainer.new()
	layout.add_theme_constant_override("separation", 10)
	supply_shop_panel.add_child(layout)

	var heading := Label.new()
	heading.text = "MOTEL SUPPLY  /  ЗАКАЗ РАСХОДНИКОВ"
	heading.add_theme_font_size_override("font_size", 19)
	heading.add_theme_color_override("font_color", Color(0.84, 0.72, 0.52))
	layout.add_child(heading)

	var subtitle := Label.new()
	subtitle.text = "СНАБЖЕНИЕ МОТЕЛЯ  •  ДОСТАВКА НА СКЛАД"
	subtitle.add_theme_font_size_override("font_size", 11)
	subtitle.add_theme_color_override("font_color", Color(0.52, 0.62, 0.59))
	layout.add_child(subtitle)
	layout.add_child(HSeparator.new())

	supply_shop_balance_label = Label.new()
	supply_shop_balance_label.add_theme_font_size_override("font_size", 17)
	supply_shop_balance_label.add_theme_color_override("font_color", Color(0.88, 0.83, 0.70))
	layout.add_child(supply_shop_balance_label)

	# One scroll region contains both purchase rows and the stock/maintenance report.
	# The close action stays outside the scroll so it is always available at 720p.
	var content_scroll := ScrollContainer.new()
	content_scroll.name = "SupplyContentScroll"
	content_scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	content_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	content_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	layout.add_child(content_scroll)

	var content := VBoxContainer.new()
	content.name = "SupplyContent"
	content.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	content.add_theme_constant_override("separation", 10)
	content_scroll.add_child(content)

	supply_shop_items = VBoxContainer.new()
	supply_shop_items.add_theme_constant_override("separation", 8)
	supply_shop_items.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	content.add_child(supply_shop_items)

	var stock_title := Label.new()
	stock_title.text = "ТЕКУЩИЕ ЗАПАСЫ И ЗАДАНИЯ СМЕНЫ"
	stock_title.add_theme_font_size_override("font_size", 12)
	stock_title.add_theme_color_override("font_color", Color(0.56, 0.70, 0.65))
	content.add_child(stock_title)

	supply_shop_inventory_label = Label.new()
	supply_shop_inventory_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	supply_shop_inventory_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	supply_shop_inventory_label.add_theme_font_size_override("font_size", 13)
	supply_shop_inventory_label.add_theme_color_override("font_color", Color(0.80, 0.84, 0.80))
	content.add_child(supply_shop_inventory_label)

	var footer := HBoxContainer.new()
	footer.alignment = BoxContainer.ALIGNMENT_END
	layout.add_child(footer)
	var close_button := Button.new()
	close_button.text = "ЗАКРЫТЬ  •  ESC"
	close_button.custom_minimum_size = Vector2(170.0, 42.0)
	close_button.pressed.connect(_close_supply_shop)
	footer.add_child(close_button)
	$HUD.add_child(supply_shop_panel)

func open_supply_shop() -> void:
	if supply_shop_open:
		return
	supply_shop_open = true
	supply_shop_panel.visible = true
	_set_interaction_hints_visible(false)
	_set_mouse_captured(false)
	_refresh_supply_shop()

func _close_supply_shop() -> void:
	supply_shop_open = false
	supply_shop_panel.visible = false
	_set_interaction_hints_visible(true)
	_set_mouse_captured(true)

func _refresh_supply_shop() -> void:
	if not is_instance_valid(supply_shop_panel):
		return
	supply_shop_balance_label.text = "БАЛАНС МОТЕЛЯ:  %d ₽" % MotelState.cash_balance
	for child in supply_shop_items.get_children():
		supply_shop_items.remove_child(child)
		child.queue_free()
	for item in MotelState.get_supply_catalog():
		var item_id := str(item["id"])
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 12)
		var details := VBoxContainer.new()
		details.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var name_label := Label.new()
		name_label.text = str(item["name"]) + "  •  В наличии: " + str(item["owned"])
		name_label.add_theme_font_size_override("font_size", 15)
		name_label.add_theme_color_override("font_color", Color(0.88, 0.89, 0.84))
		details.add_child(name_label)
		var description := Label.new()
		description.text = str(item["description"])
		description.add_theme_font_size_override("font_size", 11)
		description.add_theme_color_override("font_color", Color(0.58, 0.64, 0.61))
		details.add_child(description)
		row.add_child(details)
		var buy_button := Button.new()
		buy_button.text = "КУПИТЬ  •  %d ₽" % int(item["price"])
		buy_button.custom_minimum_size = Vector2(154.0, 44.0)
		buy_button.disabled = not MotelState.can_purchase_supply(item_id)
		buy_button.pressed.connect(func() -> void: _purchase_supply(item_id))
		row.add_child(buy_button)
		supply_shop_items.add_child(row)

	var upgrade_separator := HSeparator.new()
	supply_shop_items.add_child(upgrade_separator)
	var upgrades_heading := Label.new()
	upgrades_heading.text = "УЛУЧШЕНИЯ МОТЕЛЯ"
	upgrades_heading.add_theme_font_size_override("font_size", 12)
	upgrades_heading.add_theme_color_override("font_color", Color(0.68, 0.76, 0.70))
	supply_shop_items.add_child(upgrades_heading)
	for upgrade in MotelState.get_upgrade_catalog():
		var upgrade_id := str(upgrade["id"])
		var upgrade_row := HBoxContainer.new()
		upgrade_row.add_theme_constant_override("separation", 12)
		var upgrade_details := VBoxContainer.new()
		upgrade_details.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var upgrade_name := Label.new()
		upgrade_name.text = str(upgrade["name"]) + ("  •  УСТАНОВЛЕНО" if bool(upgrade["owned"]) else "")
		upgrade_name.add_theme_font_size_override("font_size", 14)
		upgrade_name.add_theme_color_override("font_color", Color(0.88, 0.89, 0.84))
		upgrade_details.add_child(upgrade_name)
		var upgrade_description := Label.new()
		upgrade_description.text = str(upgrade["description"])
		upgrade_description.add_theme_font_size_override("font_size", 10)
		upgrade_description.add_theme_color_override("font_color", Color(0.58, 0.64, 0.61))
		upgrade_details.add_child(upgrade_description)
		upgrade_row.add_child(upgrade_details)
		var upgrade_button := Button.new()
		upgrade_button.text = "УСТАНОВЛЕНО" if bool(upgrade["owned"]) else "УСТАНОВИТЬ  •  %d ₽" % int(upgrade["price"])
		upgrade_button.custom_minimum_size = Vector2(154.0, 44.0)
		upgrade_button.disabled = bool(upgrade["owned"]) or MotelState.cash_balance < int(upgrade["price"])
		upgrade_button.pressed.connect(func() -> void: _purchase_upgrade(upgrade_id))
		upgrade_row.add_child(upgrade_button)
		supply_shop_items.add_child(upgrade_row)
	supply_shop_inventory_label.text = MotelState.get_supply_inventory_report() + "\n\n" + MotelState.get_maintenance_report()
	_update_flashlight_battery_hud()

func _purchase_supply(item_id: String) -> void:
	if MotelState.purchase_supply(item_id):
		_refresh_supply_shop()
		_show_patrol_feedback("ЗАКАЗ ОФОРМЛЕН", "Материал добавлен на склад мотеля")
	else:
		_show_patrol_feedback("ПОКУПКА НЕДОСТУПНА", "Проверь баланс и вместимость склада")


func _purchase_upgrade(upgrade_id: String) -> void:
	if MotelState.purchase_upgrade(upgrade_id):
		_refresh_supply_shop()
		_show_patrol_feedback("УЛУЧШЕНИЕ УСТАНОВЛЕНО", "Новая возможность сохранена в профиле мотеля")
	else:
		_show_patrol_feedback("УЛУЧШЕНИЕ НЕДОСТУПНО", "Проверь баланс или статус установки")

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
			return

	if current_interaction_id != 0:
		current_interaction_id = 0
		_animate_interaction_focus(false)
	reticle.modulate = reticle.modulate.lerp(Color(0.78, 0.80, 0.82), reticle_smoothing)
	var flashlight_state := "включён" if flashlight.visible else "выключен"
	var first_line := "WASD — движение  •  мышь — обзор  •  E — действие  •  F — фонарь (" + flashlight_state + ")  •  Q — осмотр"
	var second_line := "J — журнал"
	if not current_room_number.is_empty():
		second_line += "  •  R — отчёт комнаты"
	if MotelState.shift_phase == "day":
		second_line += "  •  Журнал регистрации — на стойке"
	elif not patrol_tablet_taken:
		second_line += "  •  Планшет обхода — на стойке"
	elif patrol_map_open:
		second_line += "  •  M — закрыть карту"
	else:
		second_line += "  •  M — карта обхода"
	hint.text = first_line + "\n" + second_line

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

func _on_arrival_available(arrival_number: int) -> void:
	_update_patrol_ui()
	objective_label.text = "ДЕНЬ %02d  •  ЗАЯВКА %d/%d — РЕСЕПШЕН" % [MotelState.day_number, arrival_number, MotelState.MAX_DAILY_ARRIVALS]
	_show_patrol_feedback("НОВАЯ ЗАЯВКА НА ПРОЖИВАНИЕ", "Подойди к журналу регистрации на стойке")


func _on_shift_changed(phase: String, current_day: int) -> void:
	if phase == "night":
		if registration_open:
			_close_registration_desk()
		_show_patrol_feedback("ДНЕВНАЯ СМЕНА ЗАВЕРШЕНА", "Возьми планшет на стойке и начни ночной обход")
	elif phase == "morning":
		_show_patrol_feedback("ОБХОД ЗАВЕРШЁН", "Подготовка следующего дня")
	elif phase == "day":
		patrol_tablet_taken = false
		if is_instance_valid(carried_tablet):
			carried_tablet.queue_free()
			carried_tablet = null
		_show_patrol_feedback("ДЕНЬ %02d" % current_day, MotelState.get_day_report())
	_update_patrol_ui()
	status_label.text = MotelState.get_status_summary()


func _on_economy_changed() -> void:
	status_label.text = MotelState.get_status_summary()
	if supply_shop_open:
		_refresh_supply_shop()


func _create_registration_ui() -> void:
	registration_panel = PanelContainer.new()
	registration_panel.name = "RegistrationDeskPanel"
	registration_panel.visible = false
	registration_panel.set_anchors_preset(Control.PRESET_CENTER)
	registration_panel.position = Vector2(-310.0, -280.0)
	registration_panel.size = Vector2(620.0, 560.0)
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.025, 0.034, 0.038, 0.98)
	style.border_color = Color(0.42, 0.34, 0.23, 1.0)
	style.set_border_width_all(2)
	style.set_corner_radius_all(8)
	style.content_margin_left = 26.0
	style.content_margin_right = 26.0
	style.content_margin_top = 22.0
	style.content_margin_bottom = 20.0
	registration_panel.add_theme_stylebox_override("panel", style)
	var layout := VBoxContainer.new()
	layout.add_theme_constant_override("separation", 14)
	registration_panel.add_child(layout)
	var heading := Label.new()
	heading.text = "GUEST REGISTER  /  ЖУРНАЛ РЕГИСТРАЦИИ"
	heading.add_theme_font_size_override("font_size", 18)
	heading.add_theme_color_override("font_color", Color(0.84, 0.72, 0.53))
	layout.add_child(heading)
	var subheading := Label.new()
	subheading.text = "ВЫБЕРИ ПОДГОТОВЛЕННЫЙ НОМЕР ИЛИ ОТКЛОНИ ЗАЯВКУ"
	subheading.add_theme_font_size_override("font_size", 10)
	subheading.add_theme_color_override("font_color", Color(0.52, 0.62, 0.59))
	layout.add_child(subheading)
	var divider := HSeparator.new()
	layout.add_child(divider)
	registration_summary_label = Label.new()
	registration_summary_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	registration_summary_label.custom_minimum_size = Vector2(0.0, 86.0)
	registration_summary_label.add_theme_font_size_override("font_size", 14)
	registration_summary_label.add_theme_color_override("font_color", Color(0.83, 0.84, 0.78))
	layout.add_child(registration_summary_label)
	registration_room_list = VBoxContainer.new()
	registration_room_list.add_theme_constant_override("separation", 8)
	registration_room_list.size_flags_vertical = Control.SIZE_EXPAND_FILL
	layout.add_child(registration_room_list)
	var footer := HBoxContainer.new()
	footer.add_theme_constant_override("separation", 12)
	layout.add_child(footer)
	registration_reject_button = Button.new()
	registration_reject_button.text = "ОТКЛОНИТЬ ЗАЯВКУ"
	registration_reject_button.custom_minimum_size = Vector2(230.0, 46.0)
	registration_reject_button.pressed.connect(func() -> void: _resolve_registration(false, ""))
	footer.add_child(registration_reject_button)
	var close_button := Button.new()
	close_button.text = "ЗАКРЫТЬ  •  ESC"
	close_button.custom_minimum_size = Vector2(170.0, 46.0)
	close_button.pressed.connect(_close_registration_desk)
	footer.add_child(close_button)
	$HUD.add_child(registration_panel)


func open_registration_desk() -> void:
	if MotelState.shift_phase != "day" or not MotelState.arrival_pending:
		_show_patrol_feedback("ЗАЯВОК ПОКА НЕТ", "Новые заявки появляются постепенно в течение дневной смены")
		return
	registration_open = true
	_set_interaction_hints_visible(false)
	registration_panel.visible = true
	registration_panel.modulate.a = 0.0
	registration_panel.scale = Vector2(0.97, 0.97)
	_set_mouse_captured(false)
	_refresh_registration_desk()
	var tween := create_tween()
	tween.set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tween.tween_property(registration_panel, "modulate:a", 1.0, 0.18)
	tween.parallel().tween_property(registration_panel, "scale", Vector2.ONE, 0.22)


func _close_registration_desk() -> void:
	registration_open = false
	if is_instance_valid(registration_panel):
		registration_panel.visible = false
		registration_panel.scale = Vector2.ONE
	_set_interaction_hints_visible(true)
	_set_mouse_captured(true)


func _refresh_registration_desk() -> void:
	if not is_instance_valid(registration_panel):
		return
	registration_summary_label.text = MotelState.get_registration_summary()
	for child in registration_room_list.get_children():
		registration_room_list.remove_child(child)
		child.queue_free()
	var available_rooms := MotelState.get_available_rooms()
	for room_number in available_rooms:
		var row := HBoxContainer.new()
		var details := Label.new()
		details.text = "НОМЕР " + room_number + "  •  ГОТОВ К ЗАСЕЛЕНИЮ"
		details.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		details.add_theme_font_size_override("font_size", 13)
		details.add_theme_color_override("font_color", Color(0.78, 0.84, 0.78))
		row.add_child(details)
		var accept_button := Button.new()
		accept_button.text = "ЗАСЕЛИТЬ  •  +90 ₽"
		accept_button.custom_minimum_size = Vector2(190.0, 42.0)
		accept_button.pressed.connect(func() -> void: _resolve_registration(true, room_number))
		row.add_child(accept_button)
		registration_room_list.add_child(row)
	if available_rooms.is_empty():
		var empty_label := Label.new()
		empty_label.text = "Нет свободных подготовленных номеров. Можно отклонить заявку или закрыть журнал."
		empty_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		empty_label.add_theme_font_size_override("font_size", 13)
		empty_label.add_theme_color_override("font_color", Color(0.80, 0.67, 0.56))
		registration_room_list.add_child(empty_label)
	registration_reject_button.disabled = not MotelState.arrival_pending


func _resolve_registration(accept: bool, room_number: String) -> void:
	if not MotelState.resolve_arrival(accept, room_number):
		_refresh_registration_desk()
		_show_patrol_feedback("НЕ УДАЛОСЬ ОБРАБОТАТЬ ЗАЯВКУ", "Проверь состояние выбранного номера")
		return
	_close_registration_desk()
	if accept:
		_show_patrol_feedback("ЗАСЕЛЕНИЕ ОФОРМЛЕНО", "Номер " + room_number + "  •  +90 ₽")
	else:
		_show_patrol_feedback("ЗАЯВКА ОТКЛОНЕНА", "Ожидай следующую заявку")
	_update_patrol_ui()


func _get_patrol_zone() -> String:
	var px := global_position.x
	var pz := global_position.z
	if absf(px) <= 7.0 and pz >= 11.0 and pz <= 18.2:
		return "lobby_return"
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

func open_patrol_tablet() -> void:
	if patrol_tablet_taken:
		return
	if MotelState.shift_phase != "night":
		_show_patrol_feedback("ПЛАНШЕТ НЕДОСТУПЕН", "Сначала заверши дневную смену")
		return
	patrol_tablet_taken = true
	if not MotelState.patrol_started and not MotelState.patrol_finished:
		MotelState.start_patrol()
	_create_carried_tablet()
	_set_patrol_map_open(true)
	_update_patrol_ui()
	_refresh_patrol_map()

func _create_carried_tablet() -> void:
	carried_tablet = Node3D.new()
	carried_tablet.name = "Планшет_В_Руках"
	camera.add_child(carried_tablet)
	carried_tablet.position = Vector3(0.34, -0.62, -0.46)
	carried_tablet.rotation_degrees = Vector3(-28.0, -8.0, -8.0)
	var pickup_tween := create_tween()
	pickup_tween.set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	pickup_tween.tween_property(carried_tablet, "position", Vector3(0.34, -0.30, -0.56), 0.42)
	pickup_tween.parallel().tween_property(carried_tablet, "rotation_degrees", Vector3(-12.0, -8.0, -8.0), 0.42)
	pickup_tween.tween_callback(_start_tablet_idle_animation)
	var body_mesh := BoxMesh.new()
	body_mesh.size = Vector3(0.28, 0.018, 0.20)
	var body_material := StandardMaterial3D.new()
	body_material.albedo_color = Color(0.075, 0.085, 0.09)
	body_material.metallic = 0.55
	body_material.roughness = 0.38
	var body_instance := MeshInstance3D.new()
	body_instance.mesh = body_mesh
	body_instance.material_override = body_material
	carried_tablet.add_child(body_instance)
	var screen_mesh := BoxMesh.new()
	screen_mesh.size = Vector3(0.255, 0.004, 0.175)
	var screen_material := StandardMaterial3D.new()
	screen_material.albedo_color = Color(0.12, 0.22, 0.22)
	screen_material.emission_enabled = true
	screen_material.emission = Color(0.08, 0.20, 0.18)
	screen_material.emission_energy_multiplier = 0.55
	var screen_instance := MeshInstance3D.new()
	screen_instance.mesh = screen_mesh
	screen_instance.material_override = screen_material
	screen_instance.position.y = 0.011
	carried_tablet.add_child(screen_instance)

func _start_tablet_idle_animation() -> void:
	if not is_instance_valid(carried_tablet):
		return
	if is_instance_valid(tablet_idle_tween):
		tablet_idle_tween.kill()
	tablet_idle_tween = create_tween().set_loops()
	tablet_idle_tween.set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tablet_idle_tween.tween_property(carried_tablet, "position:y", -0.288, 1.65)
	tablet_idle_tween.parallel().tween_property(carried_tablet, "rotation_degrees:z", -7.0, 1.65)
	tablet_idle_tween.tween_property(carried_tablet, "position:y", -0.30, 1.65)
	tablet_idle_tween.parallel().tween_property(carried_tablet, "rotation_degrees:z", -8.0, 1.65)

func _create_patrol_feedback_ui() -> void:
	patrol_feedback_label = Label.new()
	patrol_feedback_label.name = "PatrolCheckpointFeedback"
	patrol_feedback_label.set_anchors_preset(Control.PRESET_TOP_WIDE)
	patrol_feedback_label.anchor_left = 0.5
	patrol_feedback_label.anchor_right = 0.5
	patrol_feedback_label.position = Vector2(-220.0, 34.0)
	patrol_feedback_label.size = Vector2(440.0, 58.0)
	patrol_feedback_label.pivot_offset = Vector2(220.0, 29.0)
	patrol_feedback_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	patrol_feedback_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	patrol_feedback_label.add_theme_font_size_override("font_size", 17)
	patrol_feedback_label.add_theme_color_override("font_color", Color(0.82, 0.94, 0.84))
	patrol_feedback_label.add_theme_color_override("font_shadow_color", Color(0.015, 0.025, 0.025, 0.95))
	patrol_feedback_label.add_theme_constant_override("shadow_offset_x", 1)
	patrol_feedback_label.add_theme_constant_override("shadow_offset_y", 2)
	patrol_feedback_label.modulate.a = 0.0
	patrol_feedback_label.visible = false
	$HUD.add_child(patrol_feedback_label)

func _show_patrol_feedback(title: String, detail: String) -> void:
	if not is_instance_valid(patrol_feedback_label):
		return
	if is_instance_valid(patrol_feedback_tween):
		patrol_feedback_tween.kill()
	patrol_feedback_label.text = title + "\n" + detail
	patrol_feedback_label.visible = true
	patrol_feedback_label.modulate.a = 0.0
	patrol_feedback_label.position.y = 26.0
	patrol_feedback_tween = create_tween()
	patrol_feedback_tween.set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	patrol_feedback_tween.tween_property(patrol_feedback_label, "modulate:a", 1.0, 0.22)
	patrol_feedback_tween.parallel().tween_property(patrol_feedback_label, "position:y", 42.0, 0.28)
	patrol_feedback_tween.tween_interval(1.7)
	patrol_feedback_tween.set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN)
	patrol_feedback_tween.tween_property(patrol_feedback_label, "modulate:a", 0.0, 0.38)
	patrol_feedback_tween.tween_callback(func() -> void: patrol_feedback_label.visible = false)

func _create_patrol_map_ui() -> void:
	patrol_map_panel = PanelContainer.new()
	patrol_map_panel.name = "PatrolTabletMap"
	patrol_map_panel.visible = false
	patrol_map_panel.set_anchors_preset(Control.PRESET_CENTER)
	patrol_map_panel.position = Vector2(-300.0, -310.0)
	patrol_map_panel.size = Vector2(600.0, 620.0)
	var panel_style := StyleBoxFlat.new()
	panel_style.bg_color = Color(0.035, 0.047, 0.052, 0.97)
	panel_style.border_color = Color(0.31, 0.43, 0.40, 1.0)
	panel_style.set_border_width_all(2)
	panel_style.set_corner_radius_all(8)
	panel_style.content_margin_left = 22.0
	panel_style.content_margin_right = 22.0
	panel_style.content_margin_top = 18.0
	panel_style.content_margin_bottom = 18.0
	patrol_map_panel.add_theme_stylebox_override("panel", panel_style)
	var layout := VBoxContainer.new()
	layout.add_theme_constant_override("separation", 12)
	patrol_map_panel.add_child(layout)
	var heading := Label.new()
	heading.text = "MOTEL SECURITY  /  НОЧНОЙ ОБХОД"
	heading.add_theme_color_override("font_color", Color(0.73, 0.82, 0.77))
	heading.add_theme_font_size_override("font_size", 16)
	layout.add_child(heading)
	var subtitle := Label.new()
	subtitle.text = "МАРШРУТ ПРОВЕРКИ  •  СМЕНА 01"
	subtitle.add_theme_color_override("font_color", Color(0.48, 0.60, 0.57))
	subtitle.add_theme_font_size_override("font_size", 11)
	layout.add_child(subtitle)
	var separator := HSeparator.new()
	layout.add_child(separator)
	patrol_map_text = Label.new()
	patrol_map_text.custom_minimum_size = Vector2(540.0, 54.0)
	patrol_map_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	patrol_map_text.add_theme_color_override("font_color", Color(0.86, 0.89, 0.85))
	patrol_map_text.add_theme_font_size_override("font_size", 14)
	layout.add_child(patrol_map_text)
	patrol_map_view = Control.new()
	patrol_map_view.set_script(load("res://scripts/patrol_map_view.gd"))
	patrol_map_view.custom_minimum_size = Vector2(550.0, 350.0)
	patrol_map_view.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	layout.add_child(patrol_map_view)
	var footer := Label.new()
	footer.text = "M — закрыть планшет   •   ESC — освободить курсор"
	footer.add_theme_color_override("font_color", Color(0.58, 0.65, 0.62))
	footer.add_theme_font_size_override("font_size", 11)
	layout.add_child(footer)
	$HUD.add_child(patrol_map_panel)
	patrol_map_panel.pivot_offset = patrol_map_panel.size * 0.5

func _set_patrol_map_open(open: bool) -> void:
	patrol_map_open = open
	if is_instance_valid(patrol_map_tween):
		patrol_map_tween.kill()
	_set_mouse_captured(not open)
	if open:
		_set_interaction_hints_visible(false)
		patrol_map_panel.visible = true
		patrol_map_panel.modulate.a = 0.0
		patrol_map_panel.scale = Vector2(0.94, 0.94)
		patrol_map_tween = create_tween()
		patrol_map_tween.set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
		patrol_map_tween.tween_property(patrol_map_panel, "modulate:a", 1.0, 0.20)
		patrol_map_tween.parallel().tween_property(patrol_map_panel, "scale", Vector2.ONE, 0.24)
		_refresh_patrol_map()
	else:
		patrol_map_tween = create_tween()
		patrol_map_tween.set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN)
		patrol_map_tween.tween_property(patrol_map_panel, "modulate:a", 0.0, 0.14)
		patrol_map_tween.parallel().tween_property(patrol_map_panel, "scale", Vector2(0.97, 0.97), 0.14)
		patrol_map_tween.tween_callback(func() -> void:
			patrol_map_panel.visible = false
			patrol_map_panel.scale = Vector2.ONE
			_set_interaction_hints_visible(true)
		)

func _toggle_patrol_map() -> void:
	_set_patrol_map_open(not patrol_map_open)

func _refresh_patrol_map() -> void:
	if not is_instance_valid(patrol_map_text):
		return
	var next_name := "ОБХОД ЗАВЕРШЁН"
	if not MotelState.patrol_finished:
		var next_stop := MotelState.get_patrol_current_stop()
		next_name = str(next_stop.get("name", "ПЛАНШЕТ НЕ АКТИВЕН"))
	var completed := mini(MotelState.patrol_index, MotelState.PATROL_STOPS.size())
	patrol_map_text.text = "ДЕНЬ %02d  •  НОЧНОЙ ОБХОД\nСЛЕДУЮЩАЯ ТОЧКА: %s\nПРОГРЕСС: %d / %d" % [
		MotelState.day_number,
		next_name,
		completed,
		MotelState.PATROL_STOPS.size()
	]
	if is_instance_valid(patrol_map_view):
		patrol_map_view.call("set_route_progress", MotelState.patrol_index, MotelState.patrol_started, MotelState.patrol_finished)

func _update_patrol_checkpoint_automatically() -> void:
	if not patrol_tablet_taken or not MotelState.patrol_started:
		return
	var zone := _get_patrol_zone()
	var stop := MotelState.get_patrol_current_stop()
	if stop.is_empty() or zone != str(stop.get("id", "")):
		return
	if zone.begins_with("room_"):
		MotelState.mark_room_inspected(zone.trim_prefix("room_"))
	var completed_stop := MotelState.complete_patrol_stop(zone)
	if completed_stop:
		if MotelState.patrol_finished:
			_show_patrol_feedback("ОБХОД ЗАВЕРШЁН", "Все контрольные точки проверены")
			if not day_transition_running:
				day_transition_running = true
				_finish_night_transition()
		else:
			var next_stop := MotelState.get_patrol_current_stop()
			_show_patrol_feedback("ТОЧКА ПРОВЕРЕНА", "Далее: " + str(next_stop.get("name", "следующая зона")))
	_update_patrol_ui()
	_refresh_patrol_map()


func _finish_night_transition() -> void:
	await get_tree().create_timer(4.0).timeout
	if MotelState.shift_phase == "morning":
		MotelState.advance_to_next_day()
	day_transition_running = false

func _update_patrol_ui() -> void:
	patrol_label.visible = MotelState.shift_phase != "day"
	patrol_label.text = MotelState.get_patrol_summary()
	match MotelState.shift_phase:
		"day":
			if MotelState.arrival_pending:
				objective_label.text = "НОВАЯ ЗАЯВКА — ЖУРНАЛ НА РЕСЕПШЕНЕ"
			else:
				objective_label.text = "ПРИЁМ ЗАЯВОК И ОБСЛУЖИВАНИЕ МОТЕЛЯ"
		"morning":
			objective_label.text = "РАССВЕТ  •  СВЕРКА ИТОГОВ СМЕНЫ"
		"night":
			if MotelState.patrol_finished:
				objective_label.text = "ОБХОД ЗАВЕРШЁН  •  МОТЕЛЬ ПРОВЕРЕН"
			elif MotelState.patrol_started:
				var stop := MotelState.get_patrol_current_stop()
				objective_label.text = "НОЧНОЕ ДЕЖУРСТВО  •  " + str(stop.get("name", "ОБХОД"))
			else:
				objective_label.text = "НОЧНОЕ ДЕЖУРСТВО  •  ВОЗЬМИ ПЛАНШЕТ НА РЕСЕПШЕНЕ"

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
