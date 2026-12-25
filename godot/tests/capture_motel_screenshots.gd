extends SceneTree

const MAIN_SCENE := preload("res://scenes/motel_corridor.tscn")
const OUTPUT_DIR := "/tmp/motel-visual"

var failures: Array[String] = []


func _initialize() -> void:
	call_deferred("_capture_sequence")


func _capture_sequence() -> void:
	DirAccess.make_dir_recursive_absolute(OUTPUT_DIR)
	DisplayServer.window_set_size(Vector2i(1280, 720))
	root.size = Vector2i(1280, 720)

	var scene := MAIN_SCENE.instantiate()
	root.add_child(scene)
	await process_frame
	await process_frame
	await create_timer(0.65).timeout

	var player_nodes := scene.find_children("*", "CharacterBody3D", true, false)
	if player_nodes.is_empty():
		_fail("Player CharacterBody3D was not created.")
		_finish()
		return
	var player: Node = player_nodes[0]

	await _capture("00-main-menu.png")

	player.call("_start_game")
	await create_timer(0.55).timeout
	await _capture("01-live-motel.png")

	player.call("_open_pause_menu")
	await create_timer(0.25).timeout
	player.call("_show_pause_settings", true)
	await create_timer(0.35).timeout
	await _capture("02-settings.png")
	player.call("_show_pause_settings", false)
	player.call("_resume_game")
	await create_timer(0.25).timeout

	MotelState.set("shift_phase", "day")
	MotelState.set("shift_running", false)
	MotelState.set("arrival_pending", true)
	MotelState.set("arrivals_handled", 0)
	player.call("open_registration_desk")
	await create_timer(0.35).timeout
	await _capture("03-registration.png")
	player.call("_close_registration_desk")
	await create_timer(0.2).timeout

	player.call("open_supply_shop")
	await create_timer(0.35).timeout
	await _capture("04-supplies.png")
	player.call("_close_supply_shop")
	await create_timer(0.2).timeout

	MotelState.set("shift_phase", "night")
	MotelState.set("shift_running", false)
	MotelState.set("arrival_pending", false)
	MotelState.set("patrol_started", false)
	MotelState.set("patrol_finished", false)
	MotelState.set("patrol_index", 0)
	player.call("open_patrol_tablet")
	await create_timer(0.4).timeout
	await _capture("05-night-patrol-tablet.png")

	if failures.is_empty():
		print("Visual capture passed: 6 desktop UI and scene screenshots saved to " + OUTPUT_DIR)
		_finish(0)
	else:
		for failure in failures:
			push_error(failure)
		_finish(1)


func _capture(file_name: String) -> void:
	await RenderingServer.frame_post_draw
	var viewport_image: Image = root.get_texture().get_image()
	if viewport_image.is_empty():
		_fail("Captured image is empty: " + file_name)
		return
	if viewport_image.get_width() < 1200 or viewport_image.get_height() < 650:
		_fail("Captured image is below the expected desktop resolution: " + file_name)
		return
	var output_path := OUTPUT_DIR.path_join(file_name)
	var error := viewport_image.save_png(output_path)
	if error != OK:
		_fail("Could not save screenshot " + file_name + ": " + error_string(error))
		return
	print("SCREENSHOT " + output_path + " " + str(viewport_image.get_width()) + "x" + str(viewport_image.get_height()))


func _fail(message: String) -> void:
	failures.append(message)


func _finish(exit_code: int = 0) -> void:
	quit(exit_code)
