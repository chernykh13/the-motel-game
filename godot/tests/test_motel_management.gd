extends SceneTree

var failures: Array[String] = []

func _initialize() -> void:
	call_deferred("_run_tests")

func _run_tests() -> void:
	var packed_scene := load("res://scenes/motel_corridor.tscn") as PackedScene
	_expect(packed_scene != null, "Motel scene should load.")
	if packed_scene == null:
		_finish()
		return

	var motel := packed_scene.instantiate() as Node3D
	root.add_child(motel)
	await process_frame
	await process_frame
	motel.set("shift_phase", "test")

	_expect(motel.get_available_rooms().size() == 3, "Initial room availability should be 3/5.")

	var cash_before := int(motel.get("cash_balance"))
	var cleaning_before := int(motel.get("cleaning_supplies"))
	var bought_cleaning := bool(motel.call("purchase_cleaning_supplies"))
	_expect(bought_cleaning, "Cleaning supply purchase should succeed with enough cash.")
	_expect(int(motel.get("cleaning_supplies")) == cleaning_before + 2, "Cleaning stock should increase by two.")
	_expect(int(motel.get("cash_balance")) == cash_before - 45, "Cleaning bundle should cost 45.")

	var parts_before := int(motel.get("spare_parts"))
	var cash_after_cleaning := int(motel.get("cash_balance"))
	var bought_parts := bool(motel.call("purchase_spare_parts"))
	_expect(bought_parts, "Spare parts purchase should succeed with enough cash.")
	_expect(int(motel.get("spare_parts")) == parts_before + 2, "Spare part stock should increase by two.")
	_expect(int(motel.get("cash_balance")) == cash_after_cleaning - 60, "Parts bundle should cost 60.")

	motel.set("cash_balance", 0)
	_expect(not bool(motel.call("purchase_spare_parts")), "Purchase should fail when cash is insufficient.")
	motel.set("cash_balance", cash_before)
	motel.set("cleaning_supplies", 10)
	_expect(not bool(motel.call("purchase_cleaning_supplies")), "Purchase should fail when stock is full.")

	# Check-in must reserve the selected room exactly once and record the stay revenue.
	var booking_guest := StaticBody3D.new()
	booking_guest.set_script(load("res://scripts/guest_visitor.gd"))
	booking_guest.call("setup", {"name": "Тестовый гость", "detail": "", "clue": "", "suspicious": false}, motel)
	motel.add_child(booking_guest)
	await process_frame
	var booking_cash_before := int(motel.get("cash_balance"))
	motel.call("on_guest_decision", booking_guest, true, "01")
	var booked_rooms: Dictionary = motel.get("room_states")
	_expect(bool(booked_rooms["01"]["occupied"]), "Accepted guest should occupy the selected room.")
	_expect(str(booked_rooms["01"]["guest"]) == "Тестовый гость", "Selected room should store the guest name.")
	_expect(int(motel.get("cash_balance")) == booking_cash_before + 80, "Check-in should add one room-rate payment.")
	_expect(int(motel.get("total_checkins")) == 1, "Check-in should increase the persistent check-in counter.")
	_expect(not motel.get_available_rooms().has("01"), "An occupied room must not be offered to another visitor.")
	_expect(not bool(motel.call("checkout_room", "05")), "An empty room must not be checked out.")

	# Checkout releases the room, reduces cleanliness and creates one cleaning task.
	_expect(bool(motel.call("checkout_room", "01")), "Occupied room should be checked out successfully.")
	var checked_out_rooms: Dictionary = motel.get("room_states")
	_expect(not bool(checked_out_rooms["01"]["occupied"]), "Checkout should release room occupancy.")
	_expect(str(checked_out_rooms["01"]["guest"]).is_empty(), "Checkout should clear the guest assignment.")
	_expect(int(checked_out_rooms["01"]["cleanliness"]) == 65, "Checkout should lower cleanliness and require turnover cleaning.")
	_expect(str(motel.call("get_room_status", "01")) == "НУЖНА УБОРКА", "Checked-out room should not become bookable before cleaning.")
	_expect(int(motel.get("total_checkouts")) == 1, "Checkout should increase the persistent checkout counter.")
	_expect(int(motel.get("cash_balance")) == booking_cash_before + 80, "Checkout should not pay the room rate twice.")
	booking_guest.queue_free()
	motel.call("_ensure_room_service_tasks", "01")
	var room_one_clean_tasks := 0
	for task_node in get_nodes_in_group("room_service_task"):
		if str(task_node.get("room_number")) == "01" and str(task_node.get("task_type")) == "clean":
			room_one_clean_tasks += 1
	_expect(room_one_clean_tasks == 1, "Checkout should create exactly one cleaning task for the room.")

	var room_states: Dictionary = motel.get("room_states")
	var room_three: Dictionary = room_states["03"]
	room_three["cleanliness"] = 45
	room_three["condition"] = 45
	room_states["03"] = room_three
	motel.set("room_states", room_states)
	motel.call("_build_room_service_tasks")
	await process_frame

	var room_three_tasks: Array[String] = []
	for task_node in get_nodes_in_group("room_service_task"):
		if str(task_node.get("room_number")) == "03":
			room_three_tasks.append(str(task_node.get("task_type")))
	_expect(room_three_tasks.has("clean") and room_three_tasks.has("repair"), "A room needing cleaning and repair should receive both tasks.")
	var duplicate_room_three_clean_tasks := 0
	motel.call("_ensure_room_service_tasks", "03")
	for task_node in get_nodes_in_group("room_service_task"):
		if str(task_node.get("room_number")) == "03" and str(task_node.get("task_type")) == "clean":
			duplicate_room_three_clean_tasks += 1
	_expect(duplicate_room_three_clean_tasks == 1, "Room service refresh must not create duplicate cleaning tasks.")

	var desk := motel.get_node_or_null("Ресепшен")
	var player := motel.get_node_or_null("Player")
	# Timed cleaning locks the player, shows progress and spends one supply only on completion.
	var room_two_clean_task: Node = null
	var room_four_repair_task: Node = null
	for task_node in get_nodes_in_group("room_service_task"):
		if str(task_node.get("room_number")) == "02" and str(task_node.get("task_type")) == "clean":
			room_two_clean_task = task_node
		if str(task_node.get("room_number")) == "04" and str(task_node.get("task_type")) == "repair":
			room_four_repair_task = task_node
	_expect(room_two_clean_task != null, "Room 02 should have a cleaning task.")
	_expect(room_four_repair_task != null, "Room 04 should have a repair task.")

	if player != null and room_two_clean_task != null:
		motel.set("cleaning_supplies", 4)
		var cleaning_stock_before_service := int(motel.get("cleaning_supplies"))
		room_two_clean_task.call("interact")
		await process_frame
		var service_panel := player.get_node_or_null("HUD/ServiceProgressPanel") as Control
		_expect(bool(player.get("is_servicing")), "Starting cleaning should lock player movement.")
		_expect(service_panel != null and service_panel.visible, "Cleaning should show the progress panel.")
		await create_timer(2.7).timeout
		var cleaned_rooms: Dictionary = motel.get("room_states")
		var cleaned_room: Dictionary = cleaned_rooms["02"]
		_expect(int(cleaned_room["cleanliness"]) == 100, "Cleaning should restore room cleanliness.")
		_expect(int(motel.get("cleaning_supplies")) == cleaning_stock_before_service - 1, "Cleaning should consume one supply after completion.")
		_expect(not bool(player.get("is_servicing")), "Player should be released after cleaning.")
		_expect(service_panel == null or not service_panel.visible, "Cleaning progress panel should hide after completion.")

	if player != null and room_four_repair_task != null:
		motel.set("spare_parts", 3)
		var parts_stock_before_repair := int(motel.get("spare_parts"))
		room_four_repair_task.call("interact")
		await process_frame
		var repair_panel := player.get_node_or_null("HUD/ServiceProgressPanel") as Control
		_expect(bool(player.get("is_servicing")), "Starting repair should lock player movement.")
		_expect(repair_panel != null and repair_panel.visible, "Repair should show the progress panel.")
		await create_timer(3.9).timeout
		var repaired_rooms: Dictionary = motel.get("room_states")
		var repaired_room: Dictionary = repaired_rooms["04"]
		_expect(int(repaired_room["condition"]) == 100, "Repair should restore room condition.")
		_expect(int(motel.get("spare_parts")) == parts_stock_before_repair - 1, "Repair should consume one spare part after completion.")
		_expect(not bool(player.get("is_servicing")), "Player should be released after repair.")
		_expect(repair_panel == null or not repair_panel.visible, "Repair progress panel should hide after completion.")

	_expect(desk != null, "Reception desk should exist.")
	_expect(player != null, "Player should exist.")
	if desk != null and player != null:
		desk.call("interact")
		await process_frame
		var pause_menu := player.get_node_or_null("PauseMenu")
		_expect(pause_menu != null and bool(pause_menu.get("is_open")), "Reception should open the motel ledger.")
		if pause_menu != null:
			var ledger_label := pause_menu.get("ledger_content") as Label
			_expect(ledger_label != null and ledger_label.text.contains("КАССА"), "Motel ledger should show the cash balance.")
			pause_menu.call("_open_camera_monitor")
			await process_frame
			var camera_panel := pause_menu.get("camera_panel") as Control
			var camera_viewport := pause_menu.get("camera_viewport") as SubViewport
			_expect(camera_panel != null and camera_panel.visible, "Opening cameras should show the monitor panel.")
			_expect(camera_viewport != null and camera_viewport.world_3d != null, "Security cameras should share the live motel world.")
			_expect(not paused, "The game should continue while the live camera monitor is open.")
			_expect(bool(player.get("camera_monitor_active")), "The player should be locked while using the camera monitor.")
			var camera_label := pause_menu.get("camera_label") as Label
			var initial_camera_label := camera_label.text if camera_label != null else ""
			_expect(camera_label != null and initial_camera_label.contains("LIVE"), "Camera monitor should identify the live feed.")
			pause_menu.call("_change_camera", 1)
			_expect(camera_label != null and camera_label.text != initial_camera_label, "Switching channels should change the active camera feed.")
			pause_menu.call("_change_camera", -1)
			_expect(camera_label != null and camera_label.text == initial_camera_label, "Previous channel should restore the first camera feed.")
			pause_menu.call("return_to_ledger")
			await process_frame
			_expect(paused, "Returning to the ledger should pause the game again.")
			_expect(not bool(player.get("camera_monitor_active")), "Returning to the ledger should release the camera lock.")
			if pause_menu.has_method("close_pause"):
				pause_menu.call("close_pause")
				_expect(not bool(pause_menu.get("is_open")), "Ledger should close and resume the game.")

	# Multi-day progress and night patrol resume data must survive a save/load round trip.
	motel.set("day_number", 4)
	motel.set("guest_index", 3)
	motel.set("shift_phase", "night")
	motel.set("danger_level", 2)
	motel.set("night_incidents_inspected", 1)
	motel.call("_save_motel_state")
	motel.set("day_number", 99)
	motel.set("guest_index", 0)
	motel.set("shift_phase", "day")
	motel.set("danger_level", 0)
	motel.set("night_incidents_inspected", 0)
	motel.call("_load_motel_state")
	_expect(int(motel.get("day_number")) == 4, "Save/load should preserve the current day number.")
	_expect(int(motel.get("guest_index")) == 3, "Save/load should preserve completed visitor decisions.")
	_expect(str(motel.get("shift_phase")) == "night", "Save/load should restore the active night phase.")
	_expect(bool(motel.get("resume_night")), "Save/load should request resuming the night patrol.")
	_expect(int(motel.get("night_incident_index")) == 1, "Night resume should continue from the last inspected incident.")
	var saved_state_file := FileAccess.open("user://motel_save.json", FileAccess.READ)
	if saved_state_file != null:
		var saved_state_json := JSON.new()
		_expect(saved_state_json.parse(saved_state_file.get_as_text()) == OK, "Progress save should remain valid JSON.")
		if typeof(saved_state_json.data) == TYPE_DICTIONARY:
			_expect(int(saved_state_json.data.get("version", 0)) == 3, "Multi-day progress should use save schema version 3.")
			saved_state_file.close()

	# A dawn transition checks out all remaining guests and starts the next numbered day.
	var rooms_before_dawn: Dictionary = motel.get("room_states")
	var room_five: Dictionary = rooms_before_dawn["05"]
	room_five["occupied"] = true
	room_five["guest"] = "ГОСТЬ НА НОЧЬ"
	rooms_before_dawn["05"] = room_five
	motel.set("room_states", rooms_before_dawn)
	motel.set("shift_phase", "morning")
	motel.set("day_number", 4)
	var checkouts_before_dawn := int(motel.get("total_checkouts"))
	motel.call("_advance_to_next_day")
	_expect(int(motel.get("day_number")) == 5, "Dawn should increment the day counter.")
	_expect(str(motel.get("shift_phase")) == "day", "Dawn should enter the next daytime shift.")
	_expect(int(motel.get("guest_index")) == 0, "A new day should reset the visitor sequence.")
	var rooms_after_dawn: Dictionary = motel.get("room_states")
	_expect(not bool(rooms_after_dawn["05"]["occupied"]), "Dawn should automatically check out overnight guests.")
	_expect(int(motel.get("total_checkouts")) == checkouts_before_dawn + 1, "Automatic checkout should update motel statistics.")
	_expect(int(rooms_after_dawn["05"]["cleanliness"]) == 65, "Automatic checkout should create room turnover work.")

	# Restore a deterministic baseline so a local test run does not leave a modified motel save.
	var reset_rooms: Dictionary = {
		"01": {"occupied": false, "cleanliness": 100, "condition": 100, "guest": ""},
		"02": {"occupied": false, "cleanliness": 35, "condition": 100, "guest": ""},
		"03": {"occupied": false, "cleanliness": 100, "condition": 100, "guest": ""},
		"04": {"occupied": false, "cleanliness": 100, "condition": 45, "guest": ""},
		"05": {"occupied": false, "cleanliness": 100, "condition": 100, "guest": ""}
	}
	motel.set("room_states", reset_rooms)
	motel.set("cash_balance", cash_before)
	motel.set("cleaning_supplies", cleaning_before)
	motel.set("spare_parts", parts_before)
	motel.set("total_checkins", 0)
	motel.set("total_checkouts", 0)
	motel.set("total_revenue", 0)
	motel.set("day_number", 1)
	motel.set("guest_index", 0)
	motel.set("accepted_guests", 0)
	motel.set("refused_guests", 0)
	motel.set("danger_level", 0)
	motel.set("shift_phase", "day")
	motel.set("night_incident_index", 0)
	motel.set("night_incidents_inspected", 0)
	motel.set("resume_night", false)
	motel.set("resume_next_day", false)
	motel.call("_save_motel_state")
	motel.queue_free()
	await process_frame
	_finish()

func _expect(condition: bool, message: String) -> void:
	if not condition:
		failures.append(message)
		push_error(message)

func _finish() -> void:
	if failures.is_empty():
		print("MOTEL MANAGEMENT TESTS PASSED")
		quit(0)
	else:
		push_error("MOTEL MANAGEMENT TESTS FAILED: " + str(failures.size()))
		quit(1)
