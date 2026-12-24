extends Node

signal status_changed(summary: String)
signal room_state_changed(room_number: String, property_name: String, value: bool)

var rooms: Dictionary = {}

const PATROL_STOPS: Array[Dictionary] = [
	{"id": "room_01", "name": "Номер 01"},
	{"id": "room_02", "name": "Номер 02"},
	{"id": "room_03", "name": "Номер 03"},
	{"id": "room_04", "name": "Номер 04"},
	{"id": "room_05", "name": "Номер 05"},
	{"id": "service", "name": "Служебное помещение"},
	{"id": "parking", "name": "Парковка"},
	{"id": "lobby_return", "name": "Ресепшен — завершение обхода"}
]

var patrol_started: bool = false
var patrol_finished: bool = false
var patrol_index: int = 0

func initialize_rooms(room_numbers: Array[String]) -> void:
	patrol_started = false
	patrol_finished = false
	patrol_index = 0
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

func get_patrol_current_stop() -> Dictionary:
	if not patrol_started or patrol_finished or patrol_index >= PATROL_STOPS.size():
		return {}
	return PATROL_STOPS[patrol_index].duplicate(true)

func start_patrol() -> bool:
	if patrol_started or patrol_finished:
		return false
	patrol_started = true
	patrol_index = 0
	return true

func complete_patrol_stop(stop_id: String) -> bool:
	if not patrol_started or patrol_finished or patrol_index >= PATROL_STOPS.size():
		return false
	if str(PATROL_STOPS[patrol_index]["id"]) != stop_id:
		return false
	patrol_index += 1
	if patrol_index >= PATROL_STOPS.size():
		patrol_finished = true
	patrol_started = false
	return true

func get_patrol_summary() -> String:
	if patrol_finished:
		return "НОЧНОЙ ОБХОД ЗАВЕРШЁН  •  %d/%d ТОЧЕК" % [PATROL_STOPS.size(), PATROL_STOPS.size()]
	if not patrol_started:
		return "ОБХОД НЕ НАЧАТ  •  ПОДОЙДИ К РЕСЕПШЕНУ И НАЖМИ P"
	var current_stop := get_patrol_current_stop()
	var stop_name := str(current_stop.get("name", ""))
	return "НОЧНОЙ ОБХОД  •  %d/%d  •  СЛЕДУЮЩАЯ ТОЧКА: %s" % [patrol_index, PATROL_STOPS.size(), stop_name]

func _emit_status() -> void:
	status_changed.emit(get_status_summary())


func get_patrol_tablet_report() -> String:
	var lines: Array[String] = []
	lines.append("СОСТОЯНИЕ МАРШРУТА")
	lines.append("")
	var next_name := "ОБХОД ЗАВЕРШЁН"
	if not patrol_finished and patrol_started:
		next_name = str(PATROL_STOPS[patrol_index].get("name", ""))
	elif not patrol_started:
		next_name = "ВОЗЬМИТЕ ПЛАНШЕТ И НАЧНИТЕ ОБХОД"
	lines.append("СЛЕДУЮЩАЯ ТОЧКА: " + next_name)
	lines.append("")
	for i in range(PATROL_STOPS.size()):
		var stop_name := str(PATROL_STOPS[i].get("name", ""))
		var marker := "✓"
		if not patrol_finished and i >= patrol_index:
			marker = "▶" if patrol_started and i == patrol_index else "○"
		lines.append(marker + "   " + stop_name)
	lines.append("")
	lines.append("ПРОГРЕСС: %d / %d" % [PATROL_STOPS.size() if patrol_finished else patrol_index, PATROL_STOPS.size()])
	return "\n".join(lines)
