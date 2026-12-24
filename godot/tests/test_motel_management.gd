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

	var desk := motel.get_node_or_null("Ресепшен")
	var player := motel.get_node_or_null("Player")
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
			if pause_menu.has_method("close_pause"):
				pause_menu.call("close_pause")
				_expect(not bool(pause_menu.get("is_open")), "Ledger should close and resume the game.")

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
