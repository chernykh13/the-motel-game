extends CanvasLayer

const SETTINGS_PATH := "user://motel_settings.cfg"

var player: Node
var camera: Camera3D
var overlay: ColorRect
var panel: PanelContainer
var sensitivity_slider: HSlider
var fov_slider: HSlider
var sensitivity_label: Label
var fov_label: Label
var master_volume_label: Label
var master_volume_slider: HSlider
var music_volume_label: Label
var music_volume_slider: HSlider
var sfx_volume_label: Label
var sfx_volume_slider: HSlider
var resolution_option: OptionButton
var vsync_option: OptionButton
var fullscreen_button: Button
var graphics_option: OptionButton
var graphics_quality: String = "medium"
var resolution_index: int = 0
var vsync_enabled: bool = true
var master_volume: float = 0.8
var music_volume: float = 0.7
var sfx_volume: float = 0.8
const RESOLUTIONS: Array[Vector2i] = [Vector2i(1280, 720), Vector2i(1600, 900), Vector2i(1920, 1080)]
const AUDIO_BUSES: Array[String] = ["Music", "SFX"]
var is_open: bool = false
var ledger_panel: PanelContainer
var ledger_title: Label
var ledger_content: Label
var ledger_status: Label
var ledger_actions: VBoxContainer
var next_shift_button: Button
var camera_panel: PanelContainer
var camera_viewport: SubViewport
var camera_rig: Node3D
var monitor_camera: Camera3D
var camera_label: Label
var camera_counter: Label
var camera_feed_index: int = 0

const CAMERA_FEEDS: Array[Dictionary] = [
	{"title": "КОРИДОР — ВХОД", "position": Vector3(1.72, 2.78, 10.15), "target": Vector3(0.0, 1.15, 0.0)},
	{"title": "КОРИДОР — ДАЛЬНЯЯ СТОРОНА", "position": Vector3(-1.72, 2.78, -10.15), "target": Vector3(0.0, 1.15, 0.0)},
	{"title": "НОМЕР 01", "position": Vector3(-6.85, 2.55, 9.1), "target": Vector3(-4.55, 1.0, 6.9)},
	{"title": "НОМЕР 02", "position": Vector3(6.85, 2.55, 5.1), "target": Vector3(4.55, 1.0, 2.9)},
	{"title": "НОМЕР 03", "position": Vector3(-6.85, 2.55, 1.1), "target": Vector3(-4.55, 1.0, -1.1)},
	{"title": "НОМЕР 04", "position": Vector3(6.85, 2.55, -2.9), "target": Vector3(4.55, 1.0, -5.1)},
	{"title": "НОМЕР 05", "position": Vector3(-6.85, 2.55, -6.9), "target": Vector3(-4.55, 1.0, -9.1)}
]

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	layer = 20
	player = get_parent()
	if not is_instance_valid(player):
		return
	camera = player.get_node_or_null("Head/Camera3D") as Camera3D
	_ensure_audio_buses()
	_load_settings()
	_build_ui()
	_apply_graphics_quality()
	_apply_audio_settings()

func _load_settings() -> void:
	var config := ConfigFile.new()
	if config.load(SETTINGS_PATH) != OK:
		return
	player.set("mouse_sensitivity", clampf(float(config.get_value("controls", "mouse_sensitivity", player.get("mouse_sensitivity"))), 0.0006, 0.0040))
	graphics_quality = str(config.get_value("display", "graphics_quality", "medium"))
	if not ["low", "medium", "high"].has(graphics_quality):
		graphics_quality = "medium"
	var saved_fov := clampf(float(config.get_value("display", "field_of_view", camera.fov)), 65.0, 90.0)
	camera.fov = saved_fov
	player.set("base_camera_fov", saved_fov)
	var fullscreen := bool(config.get_value("display", "fullscreen", false))
	resolution_index = clampi(int(config.get_value("display", "resolution_index", 0)), 0, RESOLUTIONS.size() - 1)
	vsync_enabled = bool(config.get_value("display", "vsync", true))
	master_volume = clampf(float(config.get_value("audio", "master", 0.8)), 0.0, 1.0)
	music_volume = clampf(float(config.get_value("audio", "music", 0.7)), 0.0, 1.0)
	sfx_volume = clampf(float(config.get_value("audio", "sfx", 0.8)), 0.0, 1.0)
	DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN if fullscreen else DisplayServer.WINDOW_MODE_WINDOWED)
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_ENABLED if vsync_enabled else DisplayServer.VSYNC_DISABLED)
	if not fullscreen:
		DisplayServer.window_set_size(RESOLUTIONS[resolution_index])

func _save_settings() -> void:
	var config := ConfigFile.new()
	config.set_value("controls", "mouse_sensitivity", player.get("mouse_sensitivity"))
	config.set_value("display", "field_of_view", camera.fov)
	config.set_value("display", "fullscreen", DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN)
	config.set_value("display", "graphics_quality", graphics_quality)
	config.set_value("display", "resolution_index", resolution_index)
	config.set_value("display", "vsync", vsync_enabled)
	config.set_value("audio", "master", master_volume)
	config.set_value("audio", "music", music_volume)
	config.set_value("audio", "sfx", sfx_volume)
	var error := config.save(SETTINGS_PATH)
	if error != OK:
		push_warning("Не удалось сохранить настройки игры.")

func _build_ui() -> void:
	overlay = ColorRect.new()
	overlay.name = "PauseOverlay"
	overlay.color = Color(0.0, 0.0, 0.0, 0.79)
	overlay.mouse_filter = Control.MOUSE_FILTER_STOP
	overlay.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	overlay.visible = false
	add_child(overlay)

	panel = PanelContainer.new()
	panel.name = "PausePanel"
	panel.anchor_left = 0.5
	panel.anchor_top = 0.5
	panel.anchor_right = 0.5
	panel.anchor_bottom = 0.5
	panel.offset_left = -285.0
	panel.offset_top = -330.0
	panel.offset_right = 285.0
	panel.offset_bottom = 330.0
	var panel_style := StyleBoxFlat.new()
	panel_style.bg_color = Color(0.035, 0.038, 0.035, 0.99)
	panel_style.border_color = Color(0.42, 0.33, 0.21, 0.95)
	panel_style.set_border_width_all(1)
	panel_style.set_corner_radius_all(3)
	panel_style.content_margin_left = 28.0
	panel_style.content_margin_right = 28.0
	panel_style.content_margin_top = 24.0
	panel_style.content_margin_bottom = 22.0
	panel.add_theme_stylebox_override("panel", panel_style)
	overlay.add_child(panel)

	var scroll := ScrollContainer.new()
	scroll.name = "SettingsScroll"
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	panel.add_child(scroll)
	var layout := VBoxContainer.new()
	layout.custom_minimum_size = Vector2(510, 0)
	layout.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	layout.add_theme_constant_override("separation", 8)
	scroll.add_child(layout)

	var heading := Label.new()
	heading.text = "THE MOTEL"
	heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	heading.add_theme_font_size_override("font_size", 28)
	heading.add_theme_color_override("font_color", Color(0.82, 0.72, 0.54))
	layout.add_child(heading)

	var subtitle := Label.new()
	subtitle.text = "ПАУЗА  /  НАСТРОЙКИ"
	subtitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	subtitle.add_theme_font_size_override("font_size", 11)
	subtitle.add_theme_color_override("font_color", Color(0.55, 0.53, 0.46))
	layout.add_child(subtitle)

	var divider_line := ColorRect.new()
	divider_line.custom_minimum_size = Vector2(0, 1)
	divider_line.color = Color(0.34, 0.27, 0.18, 0.8)
	layout.add_child(divider_line)

	sensitivity_label = _add_label(layout, "ЧУВСТВИТЕЛЬНОСТЬ МЫШИ")
	sensitivity_slider = HSlider.new()
	sensitivity_slider.min_value = 0.0006
	sensitivity_slider.max_value = 0.0040
	sensitivity_slider.step = 0.0001
	sensitivity_slider.value = float(player.get("mouse_sensitivity"))
	sensitivity_slider.custom_minimum_size = Vector2(390, 24)
	sensitivity_slider.value_changed.connect(_on_sensitivity_changed)
	layout.add_child(sensitivity_slider)
	_update_sensitivity_label(sensitivity_slider.value)

	fov_label = _add_label(layout, "УГОЛ ОБЗОРА")
	fov_slider = HSlider.new()
	fov_slider.min_value = 65.0
	fov_slider.max_value = 90.0
	fov_slider.step = 1.0
	fov_slider.value = camera.fov
	fov_slider.custom_minimum_size = Vector2(390, 24)
	fov_slider.value_changed.connect(_on_fov_changed)
	layout.add_child(fov_slider)
	_update_fov_label(fov_slider.value)

	_add_label(layout, "КАЧЕСТВО ГРАФИКИ")
	graphics_option = OptionButton.new()
	graphics_option.add_item("НИЗКОЕ — БЕЗ ДИНАМИЧЕСКИХ ТЕНЕЙ", 0)
	graphics_option.add_item("СРЕДНЕЕ — БАЛАНС", 1)
	graphics_option.add_item("ВЫСОКОЕ — БОЛЬШЕ ТЕНЕЙ", 2)
	graphics_option.custom_minimum_size = Vector2(390, 34)
	graphics_option.select(_graphics_quality_index())
	graphics_option.item_selected.connect(_on_graphics_quality_selected)
	layout.add_child(graphics_option)

	master_volume_label = _add_label(layout, "ОБЩАЯ ГРОМКОСТЬ")
	master_volume_slider = _make_volume_slider(layout, master_volume, _on_master_volume_changed)
	music_volume_label = _add_label(layout, "МУЗЫКА")
	music_volume_slider = _make_volume_slider(layout, music_volume, _on_music_volume_changed)
	sfx_volume_label = _add_label(layout, "ЭФФЕКТЫ И ОКРУЖЕНИЕ")
	sfx_volume_slider = _make_volume_slider(layout, sfx_volume, _on_sfx_volume_changed)
	_update_volume_labels()

	_add_label(layout, "РАЗРЕШЕНИЕ ЭКРАНА")
	resolution_option = OptionButton.new()
	for resolution in RESOLUTIONS:
		resolution_option.add_item(str(resolution.x) + " × " + str(resolution.y))
	resolution_option.custom_minimum_size = Vector2(490, 34)
	resolution_option.select(resolution_index)
	resolution_option.item_selected.connect(_on_resolution_selected)
	layout.add_child(resolution_option)

	_add_label(layout, "ВЕРТИКАЛЬНАЯ СИНХРОНИЗАЦИЯ")
	vsync_option = OptionButton.new()
	vsync_option.add_item("ВКЛЮЧЕНА", 0)
	vsync_option.add_item("ВЫКЛЮЧЕНА", 1)
	vsync_option.custom_minimum_size = Vector2(490, 34)
	vsync_option.select(0 if vsync_enabled else 1)
	vsync_option.item_selected.connect(_on_vsync_selected)
	layout.add_child(vsync_option)

	fullscreen_button = _make_button("РЕЖИМ ЭКРАНА", layout)
	fullscreen_button.pressed.connect(_toggle_fullscreen)
	_update_fullscreen_button()

	var resume_button := _make_button("ПРОДОЛЖИТЬ", layout)
	resume_button.pressed.connect(close_pause)

	var exit_button := _make_button("ВЫЙТИ ИЗ ИГРЫ", layout)
	exit_button.pressed.connect(_exit_game)

	var footer := Label.new()
	footer.text = "ESC — продолжить"
	footer.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	footer.add_theme_font_size_override("font_size", 10)
	footer.add_theme_color_override("font_color", Color(0.50, 0.48, 0.42))
	layout.add_child(footer)

func _add_label(parent: VBoxContainer, value: String) -> Label:
	var label := Label.new()
	label.text = value
	label.add_theme_font_size_override("font_size", 11)
	label.add_theme_color_override("font_color", Color(0.74, 0.68, 0.55))
	parent.add_child(label)
	return label

func _make_button(value: String, parent: Container) -> Button:
	var button := Button.new()
	button.text = value
	button.custom_minimum_size = Vector2(390, 38)
	var normal := StyleBoxFlat.new()
	normal.bg_color = Color(0.105, 0.105, 0.092, 1.0)
	normal.border_color = Color(0.37, 0.30, 0.20, 0.9)
	normal.set_border_width_all(1)
	normal.set_corner_radius_all(2)
	button.add_theme_stylebox_override("normal", normal)
	var hover := normal.duplicate() as StyleBoxFlat
	hover.bg_color = Color(0.17, 0.15, 0.12, 1.0)
	button.add_theme_stylebox_override("hover", hover)
	button.add_theme_color_override("font_color", Color(0.84, 0.77, 0.63))
	button.add_theme_color_override("font_hover_color", Color(0.96, 0.89, 0.75))
	parent.add_child(button)
	return button

func _make_volume_slider(parent: VBoxContainer, initial_value: float, callback: Callable) -> HSlider:
	var slider := HSlider.new()
	slider.min_value = 0.0
	slider.max_value = 1.0
	slider.step = 0.01
	slider.value = initial_value
	slider.custom_minimum_size = Vector2(490, 22)
	slider.value_changed.connect(callback)
	parent.add_child(slider)
	return slider


func _ensure_audio_buses() -> void:
	for bus_name in AUDIO_BUSES:
		if AudioServer.get_bus_index(bus_name) >= 0:
			continue
		var bus_index := AudioServer.bus_count
		AudioServer.add_bus(bus_index)
		AudioServer.set_bus_name(bus_index, bus_name)
		AudioServer.set_bus_send(bus_index, "Master")


func _apply_audio_settings() -> void:
	var master_index := AudioServer.get_bus_index("Master")
	if master_index >= 0:
		AudioServer.set_bus_volume_db(master_index, linear_to_db(maxf(master_volume, 0.0001)))
		AudioServer.set_bus_mute(master_index, master_volume <= 0.0001)
	var music_index := AudioServer.get_bus_index("Music")
	var sfx_index := AudioServer.get_bus_index("SFX")
	if music_index >= 0:
		AudioServer.set_bus_volume_db(music_index, linear_to_db(maxf(music_volume, 0.0001)))
		AudioServer.set_bus_mute(music_index, music_volume <= 0.0001)
	if sfx_index >= 0:
		AudioServer.set_bus_volume_db(sfx_index, linear_to_db(maxf(sfx_volume, 0.0001)))
		AudioServer.set_bus_mute(sfx_index, sfx_volume <= 0.0001)


func _update_volume_labels() -> void:
	if is_instance_valid(master_volume_label):
		master_volume_label.text = "ОБЩАЯ ГРОМКОСТЬ     " + str(roundi(master_volume * 100.0)) + "%"
	if is_instance_valid(music_volume_label):
		music_volume_label.text = "МУЗЫКА     " + str(roundi(music_volume * 100.0)) + "%"
	if is_instance_valid(sfx_volume_label):
		sfx_volume_label.text = "ЭФФЕКТЫ И ОКРУЖЕНИЕ     " + str(roundi(sfx_volume * 100.0)) + "%"


func _on_master_volume_changed(value: float) -> void:
	master_volume = value
	_apply_audio_settings()
	_update_volume_labels()


func _on_music_volume_changed(value: float) -> void:
	music_volume = value
	_apply_audio_settings()
	_update_volume_labels()


func _on_sfx_volume_changed(value: float) -> void:
	sfx_volume = value
	_apply_audio_settings()
	_update_volume_labels()


func _on_resolution_selected(index: int) -> void:
	resolution_index = clampi(index, 0, RESOLUTIONS.size() - 1)
	if DisplayServer.window_get_mode() != DisplayServer.WINDOW_MODE_FULLSCREEN:
		DisplayServer.window_set_size(RESOLUTIONS[resolution_index])
	_save_settings()


func _on_vsync_selected(index: int) -> void:
	vsync_enabled = index == 0
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_ENABLED if vsync_enabled else DisplayServer.VSYNC_DISABLED)
	_save_settings()


func _on_sensitivity_changed(value: float) -> void:
	player.set("mouse_sensitivity", value)
	_update_sensitivity_label(value)

func _on_fov_changed(value: float) -> void:
	camera.fov = value
	player.set("base_camera_fov", value)
	_update_fov_label(value)

func _graphics_quality_index() -> int:
	match graphics_quality:
		"low":
			return 0
		"high":
			return 2
	return 1

func _on_graphics_quality_selected(index: int) -> void:
	match index:
		0:
			graphics_quality = "low"
		1:
			graphics_quality = "medium"
		2:
			graphics_quality = "high"
	_apply_graphics_quality()
	_save_settings()

func _apply_graphics_quality() -> void:
	if not is_instance_valid(player):
		return
	var motel := player.get_parent()
	if not is_instance_valid(motel):
		return
	var overhaul := motel.get_node_or_null("HorrorVisualOverhaul")
	if is_instance_valid(overhaul) and overhaul.has_method("set_graphics_quality"):
		overhaul.call("set_graphics_quality", graphics_quality)

func _update_sensitivity_label(value: float) -> void:
	sensitivity_label.text = "ЧУВСТВИТЕЛЬНОСТЬ МЫШИ     " + str(snappedf(value, 0.0001))

func _update_fov_label(value: float) -> void:
	fov_label.text = "УГОЛ ОБЗОРА     " + str(roundi(value)) + "°"

func _toggle_fullscreen() -> void:
	var fullscreen := DisplayServer.window_get_mode() != DisplayServer.WINDOW_MODE_FULLSCREEN
	DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN if fullscreen else DisplayServer.WINDOW_MODE_WINDOWED)
	if not fullscreen:
		DisplayServer.window_set_size(RESOLUTIONS[resolution_index])
	_update_fullscreen_button()
	_save_settings()

func _update_fullscreen_button() -> void:
	if not is_instance_valid(fullscreen_button):
		return
	var fullscreen := DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN
	fullscreen_button.text = "РЕЖИМ ЭКРАНА: " + ("ПОЛНЫЙ ЭКРАН" if fullscreen else "ОКОННЫЙ")

func show_ledger(title: String, contents: String) -> void:
	if not is_instance_valid(player) or bool(player.get("is_dead")):
		return
	if ledger_panel == null:
		ledger_panel = PanelContainer.new()
		ledger_panel.name = "LedgerPanel"
		ledger_panel.anchor_left = 0.5
		ledger_panel.anchor_top = 0.5
		ledger_panel.anchor_right = 0.5
		ledger_panel.anchor_bottom = 0.5
		ledger_panel.offset_left = -310.0
		ledger_panel.offset_top = -350.0
		ledger_panel.offset_right = 310.0
		ledger_panel.offset_bottom = 350.0
		var ledger_style := StyleBoxFlat.new()
		ledger_style.bg_color = Color(0.035, 0.038, 0.035, 0.99)
		ledger_style.border_color = Color(0.42, 0.33, 0.21, 0.95)
		ledger_style.set_border_width_all(1)
		ledger_style.set_corner_radius_all(3)
		ledger_style.content_margin_left = 28.0
		ledger_style.content_margin_right = 28.0
		ledger_style.content_margin_top = 22.0
		ledger_style.content_margin_bottom = 22.0
		ledger_panel.add_theme_stylebox_override("panel", ledger_style)
		overlay.add_child(ledger_panel)

		var layout := VBoxContainer.new()
		layout.add_theme_constant_override("separation", 14)
		ledger_panel.add_child(layout)

		ledger_title = Label.new()
		ledger_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		ledger_title.add_theme_font_size_override("font_size", 22)
		ledger_title.add_theme_color_override("font_color", Color(0.82, 0.72, 0.54))
		layout.add_child(ledger_title)

		ledger_content = Label.new()
		ledger_content.custom_minimum_size = Vector2(560, 145)
		ledger_content.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		ledger_content.vertical_alignment = VERTICAL_ALIGNMENT_TOP
		ledger_content.add_theme_font_size_override("font_size", 15)
		ledger_content.add_theme_color_override("font_color", Color(0.78, 0.73, 0.63))
		layout.add_child(ledger_content)

		var occupied_heading := Label.new()
		occupied_heading.text = "УПРАВЛЕНИЕ ПРОЖИВАНИЕМ"
		occupied_heading.add_theme_font_size_override("font_size", 11)
		occupied_heading.add_theme_color_override("font_color", Color(0.74, 0.68, 0.55))
		layout.add_child(occupied_heading)
		ledger_actions = VBoxContainer.new()
		ledger_actions.add_theme_constant_override("separation", 5)
		layout.add_child(ledger_actions)

		ledger_status = Label.new()
		ledger_status.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		ledger_status.add_theme_font_size_override("font_size", 11)
		ledger_status.add_theme_color_override("font_color", Color(0.73, 0.63, 0.43))
		layout.add_child(ledger_status)

		var cameras_button := _make_button("ОТКРЫТЬ КАМЕРЫ МОТЕЛЯ", layout)
		cameras_button.pressed.connect(_open_camera_monitor)
		var buy_cleaning_button := _make_button("ДОКУПИТЬ СРЕДСТВА ×2  —  45 ₽", layout)
		buy_cleaning_button.pressed.connect(_purchase_supplies.bind("cleaning"))
		var buy_parts_button := _make_button("ДОКУПИТЬ ДЕТАЛИ ×2  —  60 ₽", layout)
		buy_parts_button.pressed.connect(_purchase_supplies.bind("parts"))

		next_shift_button = _make_button("НАЧАТЬ СЛЕДУЮЩУЮ СМЕНУ", layout)
		next_shift_button.pressed.connect(_start_next_shift)
		var close_button := _make_button("ЗАКРЫТЬ ЖУРНАЛ", layout)
		close_button.pressed.connect(close_pause)

	if is_instance_valid(camera_panel):
		camera_panel.visible = false
	ledger_title.text = title
	ledger_content.text = contents
	if is_instance_valid(next_shift_button):
		var manager := player.get_parent()
		next_shift_button.visible = is_instance_valid(manager) and str(manager.get("shift_phase")) == "morning"
	_refresh_ledger_actions()
	if is_instance_valid(ledger_status):
		ledger_status.text = ""
	panel.visible = false
	ledger_panel.visible = true
	overlay.visible = true
	is_open = true
	get_tree().paused = true
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE

func _open_camera_monitor() -> void:
	if not is_instance_valid(player) or bool(player.get("is_dead")):
		return
	if camera_panel == null:
		_build_camera_panel()
	ledger_panel.visible = false
	panel.visible = false
	camera_panel.visible = true
	overlay.visible = true
	is_open = true
	get_tree().paused = false
	player.set("camera_monitor_active", true)
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	_set_camera_feed(camera_feed_index)


func _build_camera_panel() -> void:
	camera_panel = PanelContainer.new()
	camera_panel.name = "CameraMonitorPanel"
	camera_panel.anchor_left = 0.5
	camera_panel.anchor_top = 0.5
	camera_panel.anchor_right = 0.5
	camera_panel.anchor_bottom = 0.5
	camera_panel.offset_left = -390.0
	camera_panel.offset_top = -285.0
	camera_panel.offset_right = 390.0
	camera_panel.offset_bottom = 285.0
	var camera_style := StyleBoxFlat.new()
	camera_style.bg_color = Color(0.025, 0.030, 0.029, 0.99)
	camera_style.border_color = Color(0.42, 0.33, 0.21, 0.95)
	camera_style.set_border_width_all(1)
	camera_style.set_corner_radius_all(3)
	camera_style.content_margin_left = 22.0
	camera_style.content_margin_right = 22.0
	camera_style.content_margin_top = 18.0
	camera_style.content_margin_bottom = 18.0
	camera_panel.add_theme_stylebox_override("panel", camera_style)
	overlay.add_child(camera_panel)

	var layout := VBoxContainer.new()
	layout.add_theme_constant_override("separation", 10)
	camera_panel.add_child(layout)

	var heading := Label.new()
	heading.text = "СИСТЕМА ВИДЕОНАБЛЮДЕНИЯ"
	heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	heading.add_theme_font_size_override("font_size", 20)
	heading.add_theme_color_override("font_color", Color(0.82, 0.72, 0.54))
	layout.add_child(heading)

	camera_label = Label.new()
	camera_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	camera_label.add_theme_font_size_override("font_size", 12)
	camera_label.add_theme_color_override("font_color", Color(0.70, 0.76, 0.68))
	layout.add_child(camera_label)

	var feed_container := SubViewportContainer.new()
	feed_container.name = "LiveCameraFeed"
	feed_container.stretch = true
	feed_container.custom_minimum_size = Vector2(640, 360)
	feed_container.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	feed_container.mouse_filter = Control.MOUSE_FILTER_IGNORE
	camera_viewport = SubViewport.new()
	camera_viewport.name = "SecurityCameraViewport"
	camera_viewport.size = Vector2i(640, 360)
	camera_viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	camera_viewport.msaa_3d = Viewport.MSAA_DISABLED
	camera_viewport.world_3d = player.get_viewport().world_3d
	camera_rig = Node3D.new()
	camera_rig.name = "SecurityCameraRig"
	camera_viewport.add_child(camera_rig)
	monitor_camera = Camera3D.new()
	monitor_camera.name = "SecurityCamera"
	monitor_camera.fov = 64.0
	monitor_camera.near = 0.05
	monitor_camera.far = 45.0
	camera_rig.add_child(monitor_camera)
	monitor_camera.make_current()
	feed_container.add_child(camera_viewport)
	layout.add_child(feed_container)

	var controls := HBoxContainer.new()
	controls.add_theme_constant_override("separation", 10)
	layout.add_child(controls)
	var previous_button := _make_button("◀ ПРЕДЫДУЩАЯ", controls)
	previous_button.custom_minimum_size = Vector2(190, 36)
	previous_button.pressed.connect(_change_camera.bind(-1))
	camera_counter = Label.new()
	camera_counter.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	camera_counter.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	camera_counter.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	camera_counter.add_theme_font_size_override("font_size", 11)
	camera_counter.add_theme_color_override("font_color", Color(0.68, 0.64, 0.54))
	controls.add_child(camera_counter)
	var next_button := _make_button("СЛЕДУЮЩАЯ ▶", controls)
	next_button.custom_minimum_size = Vector2(190, 36)
	next_button.pressed.connect(_change_camera.bind(1))

	var back_button := _make_button("НАЗАД В ЖУРНАЛ", layout)
	back_button.pressed.connect(return_to_ledger)
	var close_button := _make_button("ЗАКРЫТЬ МОНИТОР", layout)
	close_button.pressed.connect(close_pause)


func _set_camera_feed(index: int) -> void:
	if not is_instance_valid(monitor_camera) or CAMERA_FEEDS.is_empty():
		return
	camera_feed_index = posmod(index, CAMERA_FEEDS.size())
	var feed: Dictionary = CAMERA_FEEDS[camera_feed_index]
	var camera_position: Vector3 = feed["position"]
	var camera_target: Vector3 = feed["target"]
	monitor_camera.position = camera_position
	monitor_camera.look_at(camera_target, Vector3.UP)
	monitor_camera.make_current()
	camera_label.text = "LIVE  •  " + str(feed["title"])
	var channel_number := str(camera_feed_index + 1)
	var channel_total := str(CAMERA_FEEDS.size())
	if channel_number.length() < 2:
		channel_number = "0" + channel_number
	if channel_total.length() < 2:
		channel_total = "0" + channel_total
	camera_counter.text = "КАНАЛ  " + channel_number + " / " + channel_total


func _change_camera(direction: int) -> void:
	_set_camera_feed(camera_feed_index + direction)


func return_to_ledger() -> void:
	if not is_instance_valid(player) or ledger_panel == null:
		close_pause()
		return
	player.set("camera_monitor_active", false)
	if is_instance_valid(camera_panel):
		camera_panel.visible = false
	ledger_panel.visible = true
	panel.visible = false
	overlay.visible = true
	is_open = true
	get_tree().paused = true
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE


func _refresh_ledger_actions() -> void:
	if not is_instance_valid(ledger_actions):
		return
	for child in ledger_actions.get_children():
		child.queue_free()
	if not is_instance_valid(player):
		return
	var manager := player.get_parent()
	if not is_instance_valid(manager) or not manager.has_method("get_occupied_rooms"):
		return
	var occupied_rooms: Array = manager.call("get_occupied_rooms")
	if occupied_rooms.is_empty():
		var empty_label := Label.new()
		empty_label.text = "СЕЙЧАС НЕТ ЗАСЕЛЁННЫХ НОМЕРОВ"
		empty_label.add_theme_font_size_override("font_size", 11)
		empty_label.add_theme_color_override("font_color", Color(0.58, 0.62, 0.55))
		ledger_actions.add_child(empty_label)
		return
	for room_variant in occupied_rooms:
		var room_number := str(room_variant)
		var guest_name := str(manager.call("get_room_guest_name", room_number)) if manager.has_method("get_room_guest_name") else ""
		var caption := "ВЫСЕЛИТЬ ИЗ №" + room_number
		if not guest_name.is_empty():
			caption += "  •  " + guest_name
		var checkout_button := _make_button(caption, ledger_actions)
		checkout_button.custom_minimum_size = Vector2(390, 32)
		checkout_button.pressed.connect(_checkout_room.bind(room_number))


func _start_next_shift() -> void:
	if not is_instance_valid(player):
		return
	var manager := player.get_parent()
	if not is_instance_valid(manager) or not manager.has_method("start_next_shift"):
		return
	if bool(manager.call("start_next_shift")):
		close_pause()


func _checkout_room(room_number: String) -> void:
	if not is_instance_valid(player):
		return
	var manager := player.get_parent()
	if not is_instance_valid(manager) or not manager.has_method("checkout_room"):
		return
	var checked_out := bool(manager.call("checkout_room", room_number))
	if manager.has_method("get_guest_ledger"):
		ledger_content.text = str(manager.call("get_guest_ledger"))
	_refresh_ledger_actions()
	if is_instance_valid(ledger_status):
		ledger_status.text = "НОМЕР " + room_number + " ОСВОБОЖДЁН" if checked_out else "НЕ УДАЛОСЬ ВЫСЕЛИТЬ ГОСТЯ"


func _purchase_supplies(kind: String) -> void:
	if not is_instance_valid(player):
		return
	var manager := player.get_parent()
	if not is_instance_valid(manager):
		return
	var purchased := false
	if kind == "cleaning" and manager.has_method("purchase_cleaning_supplies"):
		purchased = bool(manager.call("purchase_cleaning_supplies"))
	elif kind == "parts" and manager.has_method("purchase_spare_parts"):
		purchased = bool(manager.call("purchase_spare_parts"))
	if manager.has_method("get_guest_ledger"):
		ledger_content.text = str(manager.call("get_guest_ledger"))
	_refresh_ledger_actions()
	if is_instance_valid(ledger_status):
		ledger_status.text = "ЗАПАСЫ ПОПОЛНЕНЫ" if purchased else "НЕДОСТАТОЧНО ДЕНЕГ ИЛИ НЕТ МЕСТА НА СКЛАДЕ"

func toggle_pause() -> void:
	if not is_instance_valid(player) or bool(player.get("is_dead")):
		return
	if is_open:
		close_pause()
	else:
		open_pause()

func open_pause() -> void:
	if is_open:
		return
	is_open = true
	overlay.visible = true
	get_tree().paused = true
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE

func close_pause() -> void:
	if not is_open:
		return
	_save_settings()
	if is_instance_valid(player):
		player.set("camera_monitor_active", false)
	if is_instance_valid(camera_panel):
		camera_panel.visible = false
	get_tree().paused = false
	is_open = false
	if is_instance_valid(ledger_panel):
		ledger_panel.visible = false
	panel.visible = true
	overlay.visible = false
	if is_instance_valid(player) and player.has_method("set_mouse_captured"):
		player.call("set_mouse_captured", true)

func _exit_game() -> void:
	_save_settings()
	get_tree().quit()
