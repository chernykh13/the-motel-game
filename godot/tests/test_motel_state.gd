extends SceneTree


func _initialize() -> void:
	_run_tests()


func _check(condition: bool, message: String) -> bool:
	if condition:
		return true
	push_error(message)
	quit(1)
	return false


func _run_tests() -> void:
	var state: Node = load("res://scripts/motel_state.gd").new()
	state.call("load_game")

	# Start from a deterministic clean save state.
	state.set("cash_balance", 500)
	state.set("day_number", 1)
	state.set("shift_phase", "day")
	state.set("shift_running", false)
	state.set("shift_elapsed_seconds", 0.0)
	state.set("next_arrival_at", 14.0)
	state.set("arrivals_handled", 0)
	state.set("arrival_pending", false)
	state.set("day_income", 0)
	state.set("day_expenses", 0)
	state.set("total_checkins", 0)
	state.set("total_revenue", 0)
	state.set("total_operating_costs", 0)
	state.set("reputation", 50)
	state.set("patrol_started", false)
	state.set("patrol_finished", false)
	state.set("patrol_index", 0)
	state.set("last_day_number", 0)
	state.set("upgrades", {"battery_efficiency": false, "storage_rack": false})
	state.set("supply_inventory", {
		"flashlight_battery": 1,
		"cleaning_kit": 1,
		"light_bulb": 1,
		"first_aid_kit": 0
	})
	state.set("completed_supply_tasks", {
		"service_spill": false,
		"service_light": false,
		"room_clean_01": true,
		"room_clean_02": true,
		"room_clean_03": true,
		"room_clean_04": true,
		"room_clean_05": true,
		"parking_cleanup": false
	})
	state.set("rooms", {})
	var room_numbers: Array[String] = ["01", "02", "03", "04", "05"]
	state.call("initialize_rooms", room_numbers)
	if not _check(not bool(state.call("start_patrol")), "Patrol must not start during the day."):
		return

	# Arrival handling: accept one guest, reject reuse of an occupied room, then accept another.
	state.set("arrival_pending", true)
	if not _check(bool(state.call("resolve_arrival", true, "01")), "A ready room should accept a booking."):
		return
	if not _check(bool(state.get("rooms")["01"]["occupied"]), "Accepted room should become occupied."):
		return
	if not _check(int(state.get("cash_balance")) == 590, "A successful booking should add the room rate to cash."):
		return

	state.set("arrival_pending", true)
	if not _check(not bool(state.call("resolve_arrival", true, "01")), "An occupied room must not accept another booking."):
		return
	if not _check(bool(state.get("arrival_pending")), "An invalid booking must leave the request pending."):
		return
	if not _check(bool(state.call("resolve_arrival", false, "")), "A request should be rejectable without a room assignment."):
		return

	state.set("arrival_pending", true)
	if not _check(bool(state.call("resolve_arrival", true, "02")), "A second ready room should accept a booking."):
		return
	if not _check(str(state.get("shift_phase")) == "night", "The final daily decision should begin the night shift."):
		return
	if not _check(int(state.get("arrivals_handled")) == 3, "All daily arrival decisions should be counted."):
		return

	# Permanent motel upgrades affect real gameplay values and cannot be purchased twice.
	if not _check(bool(state.call("purchase_upgrade", "battery_efficiency")), "Battery efficiency upgrade should be purchasable."):
		return
	if not _check(absf(float(state.call("get_battery_drain_multiplier")) - 0.78) < 0.001, "Battery upgrade should reduce drain to 78%."):
		return
	if not _check(not bool(state.call("purchase_upgrade", "battery_efficiency")), "The same upgrade must not be purchased twice."):
		return
	if not _check(bool(state.call("purchase_upgrade", "storage_rack")), "Storage upgrade should be purchasable."):
		return
	if not _check(int(state.call("get_supply_capacity")) == 15, "Storage upgrade should raise the supply capacity to 15."):
		return

	# Ordered night patrol must reject skipped stops and persist its completed route.
	if not _check(bool(state.call("start_patrol")), "Patrol should start from the reception tablet at night."):
		return
	if not _check(not bool(state.call("complete_patrol_stop", "parking")), "Out-of-order checkpoint must be rejected."):
		return
	if not _check(int(state.get("patrol_index")) == 0, "Rejected checkpoint must not change progress."):
		return

	var stop_ids: Array[String] = [
		"room_01",
		"room_02",
		"room_03",
		"room_04",
		"room_05",
		"service",
		"parking",
		"lobby_return"
	]
	for index in range(stop_ids.size()):
		if not _check(bool(state.call("complete_patrol_stop", stop_ids[index])), "Expected checkpoint was not accepted: " + stop_ids[index]):
			return
		if index < stop_ids.size() - 1:
			if not _check(bool(state.get("patrol_started")), "Patrol stopped before the final checkpoint."):
				return
			if not _check(not bool(state.get("patrol_finished")), "Patrol was marked complete too early."):
				return

	if not _check(bool(state.get("patrol_finished")), "Patrol must finish after returning to reception."):
		return
	if not _check(not bool(state.get("patrol_started")), "Finished patrol must no longer be active."):
		return
	if not _check(int(state.get("patrol_index")) == stop_ids.size(), "Final patrol progress is incorrect."):
		return
	if not _check(str(state.get("shift_phase")) == "morning", "Finishing the route should move the shift to morning."):
		return

	var after_patrol: Node = load("res://scripts/motel_state.gd").new()
	after_patrol.call("load_game")
	if not _check(bool(after_patrol.get("patrol_finished")), "Finished patrol state was not saved to disk."):
		return
	if not _check(str(after_patrol.get("shift_phase")) == "morning", "Morning transition was not saved."):
		return
	if not _check(int(after_patrol.get("patrol_index")) == stop_ids.size(), "Saved patrol checkpoint count did not survive reload."):
		return

	# The next day checks guests out, marks their rooms dirty, charges costs and resets the patrol.
	if not _check(bool(state.call("advance_to_next_day")), "A completed night shift should advance to the next day."):
		return
	if not _check(int(state.get("day_number")) == 2, "Day counter did not advance."):
		return
	if not _check(str(state.get("shift_phase")) == "day", "The next day should begin in the day phase."):
		return
	if not _check(not bool(state.get("rooms")["01"]["occupied"]), "Checked-out room must become unoccupied."):
		return
	if not _check(not bool(state.get("rooms")["01"]["clean"]), "Checked-out room must require housekeeping."):
		return
	if not _check(bool(state.call("complete_supply_task", "room_clean_01", "cleaning_kit")), "Housekeeping should consume a kit and restore a room."):
		return
	if not _check(bool(state.call("get_available_rooms").has("01")), "A cleaned room should become bookable again."):
		return

	var reloaded_state: Node = load("res://scripts/motel_state.gd").new()
	reloaded_state.call("load_game")
	if not _check(int(reloaded_state.get("day_number")) == 2, "Day progression was not saved."):
		return
	if not _check(bool(reloaded_state.get("upgrades")["battery_efficiency"]), "Purchased upgrade did not survive reload."):
		return
	if not _check(bool(reloaded_state.get("rooms")["01"]["clean"]), "Room cleaning state did not survive reload."):
		return
	if not _check(int(reloaded_state.get("last_day_income")) == 180, "Daily income report was not persisted."):
		return
	if not _check(int(reloaded_state.get("last_day_expenses")) == 35, "Daily operating costs were not persisted."):
		return

	print("MotelState tests passed: bookings, occupancy, housekeeping, upgrades, ordered patrol, day progression and save persistence.")
	reloaded_state.free()
	after_patrol.free()
	state.free()
	quit(0)
