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
			"light_on": true,
			"inspected": false
		}
	_emit_status()

func set_room_property(room_number: String, property_name: String, value: bool) -> void:
	if not rooms.has(room_number):
		rooms[room_number] = {
			"door_open": false,
			"drawer_open": false,
			"light_on": true,
			"inspected": false
		}
	if not rooms[room_number].has(property_name):
		return
	if bool(rooms[room_number][property_name]) == value:
		return
	rooms[room_number][property_name] = value
	rooms[room_number]["inspected"] = false
	room_state_changed.emit(room_number, property_name, value)
	_emit_status()

func get_room_state(room_number: String) -> Dictionary:
	if not rooms.has(room_number):
		return {}
	return rooms[room_number].duplicate(true)

func mark_room_inspected(room_number: String) -> void:
	if not rooms.has(room_number) or bool(rooms[room_number].get("inspected", false)):
		return
	rooms[room_number]["inspected"] = true
	room_state_changed.emit(room_number, "inspected", true)

func get_all_rooms_report() -> String:
	var room_numbers: Array = rooms.keys()
	room_numbers.sort()
	var lines: Array[String] = ["ЖУРНАЛ ОСМОТРА МОТЕЛЯ", ""]
	for room_number_variant in room_numbers:
		var room_number := str(room_number_variant)
		var room_state: Dictionary = rooms[room_number]
		if not bool(room_state.get("inspected", false)):
			lines.append("НОМЕР " + room_number + "  •  ТРЕБУЕТ ОСМОТРА")
			continue
		var door_text := "открыта" if bool(room_state.get("door_open", false)) else "закрыта"
		var drawer_text := "выдвинут" if bool(room_state.get("drawer_open", false)) else "закрыт"
		var light_text := "включён" if bool(room_state.get("light_on", false)) else "выключен"
		lines.append("НОМЕР " + room_number + "  •  ОСМОТРЕН")
		lines.append("Дверь: " + door_text + "  |  Ящик: " + drawer_text + "  |  Свет: " + light_text)
		lines.append("")
	lines.append("J — закрыть журнал")
	return "\n".join(lines)

func get_room_report(room_number: String) -> String:
	var room_state := get_room_state(room_number)
	if room_state.is_empty():
		return "Номер " + room_number + "\nНет данных о состоянии помещения."
	var door_text := "открыта" if bool(room_state.get("door_open", false)) else "закрыта"
	var drawer_text := "выдвинут" if bool(room_state.get("drawer_open", false)) else "закрыт"
	var light_text := "включён" if bool(room_state.get("light_on", false)) else "выключен"
	var inspection_status := "выполнен" if bool(room_state.get("inspected", false)) else "не выполнен"
	return "ОСМОТР НОМЕРА " + room_number + "\nПроверка: " + inspection_status + "\n\nДверь: " + door_text + "\nЯщик тумбы: " + drawer_text + "\nОсвещение: " + light_text + "\n\nR — закрыть отчёт"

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
