extends Node

signal status_changed(summary: String)
signal room_state_changed(room_number: String, property_name: String, value: bool)

var rooms: Dictionary = {}

func initialize_rooms(room_numbers: Array[String]) -> void:
	rooms.clear()
	for room_number in room_numbers:
		rooms[room_number] = {
			"door_open": false,
			"drawer_open": false,
			"light_on": true
		}
	_emit_status()

func set_room_property(room_number: String, property_name: String, value: bool) -> void:
	if not rooms.has(room_number):
		rooms[room_number] = {
			"door_open": false,
			"drawer_open": false,
			"light_on": true
		}
	if not rooms[room_number].has(property_name):
		return
	if bool(rooms[room_number][property_name]) == value:
		return
	rooms[room_number][property_name] = value
	room_state_changed.emit(room_number, property_name, value)
	_emit_status()

func get_room_state(room_number: String) -> Dictionary:
	if not rooms.has(room_number):
		return {}
	return rooms[room_number].duplicate(true)

func get_status_summary() -> String:
	var open_doors := 0
	var open_drawers := 0
	var lights_on := 0
	for room_state in rooms.values():
		if bool(room_state.get("door_open", false)):
			open_doors += 1
		if bool(room_state.get("drawer_open", false)):
			open_drawers += 1
		if bool(room_state.get("light_on", false)):
			lights_on += 1
	return "ОБСТАНОВКА МОТЕЛЯ   •   ДВЕРИ: %d   •   ЯЩИКИ: %d   •   СВЕТ: %d/%d" % [
		open_doors,
		open_drawers,
		lights_on,
		rooms.size()
	]

func _emit_status() -> void:
	status_changed.emit(get_status_summary())
