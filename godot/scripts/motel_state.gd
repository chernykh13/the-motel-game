extends Node

signal status_changed(summary: String)
signal room_state_changed(room_number: String, property_name: String, value: bool)
signal economy_changed

var cash_balance: int = 500
var supply_inventory: Dictionary = {
	"flashlight_battery": 1,
	"cleaning_kit": 1,
	"light_bulb": 1,
	"first_aid_kit": 0
}
var completed_supply_tasks: Dictionary = {
	"service_spill": false,
	"service_light": false,
	"room_clean_01": false,
	"room_clean_02": false,
	"room_clean_03": false,
	"room_clean_04": false,
	"room_clean_05": false,
	"parking_cleanup": false
}

const SUPPLY_CATALOG: Array[Dictionary] = [
	{"id": "flashlight_battery", "name": "Аккумулятор фонаря", "description": "Запасной заряд для ручного фонаря.", "price": 45, "unit": "шт."},
	{"id": "cleaning_kit", "name": "Набор уборки", "description": "Моющие средства и расходники для номеров.", "price": 35, "unit": "набор"},
	{"id": "light_bulb", "name": "Лампочка", "description": "Запасная лампа для освещения мотеля.", "price": 25, "unit": "шт."},
	{"id": "first_aid_kit", "name": "Аптечка", "description": "Медицинские расходники для экстренных случаев.", "price": 80, "unit": "шт."}
]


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

const SAVE_PATH := "user://motel_save.cfg"

func _ready() -> void:
	load_game()

func load_game() -> void:
	var config := ConfigFile.new()
	if config.load(SAVE_PATH) != OK:
		return
	cash_balance = maxi(0, int(config.get_value("economy", "cash_balance", cash_balance)))
	var loaded_inventory: Variant = config.get_value("economy", "supply_inventory", supply_inventory)
	if loaded_inventory is Dictionary:
		for item in SUPPLY_CATALOG:
			var item_id := str(item["id"])
			supply_inventory[item_id] = maxi(0, int(loaded_inventory.get(item_id, supply_inventory.get(item_id, 0))))
	var loaded_tasks: Variant = config.get_value("maintenance", "completed_tasks", completed_supply_tasks)
	if loaded_tasks is Dictionary:
		for task_id in completed_supply_tasks.keys():
			completed_supply_tasks[task_id] = bool(loaded_tasks.get(task_id, false))
	var loaded_rooms: Variant = config.get_value("motel", "rooms", {})
	if loaded_rooms is Dictionary:
		rooms = loaded_rooms.duplicate(true)
	patrol_started = bool(config.get_value("patrol", "started", false))
	patrol_finished = bool(config.get_value("patrol", "finished", false))
	patrol_index = clampi(int(config.get_value("patrol", "index", 0)), 0, PATROL_STOPS.size())
	if patrol_finished:
		patrol_started = false
		patrol_index = PATROL_STOPS.size()
	elif patrol_started and patrol_index >= PATROL_STOPS.size():
		patrol_started = false
		patrol_finished = true

func save_game() -> void:
	var config := ConfigFile.new()
	config.set_value("economy", "cash_balance", cash_balance)
	config.set_value("economy", "supply_inventory", supply_inventory.duplicate(true))
	config.set_value("motel", "rooms", rooms.duplicate(true))
	config.set_value("maintenance", "completed_tasks", completed_supply_tasks.duplicate(true))
	config.set_value("patrol", "started", patrol_started)
	config.set_value("patrol", "finished", patrol_finished)
	config.set_value("patrol", "index", patrol_index)
	var error := config.save(SAVE_PATH)
	if error != OK:
		push_warning("Не удалось сохранить состояние мотеля: %s" % error)

func initialize_rooms(room_numbers: Array[String]) -> void:
	var saved_rooms: Dictionary = rooms.duplicate(true)
	rooms.clear()
	for room_number in room_numbers:
		var room_state: Dictionary = {
			"door_open": false,
			"drawer_open": false,
			"light_on": true,
			"inspected": false
		}
		if saved_rooms.has(room_number) and saved_rooms[room_number] is Dictionary:
			for key in room_state.keys():
				if saved_rooms[room_number].has(key):
					room_state[key] = saved_rooms[room_number][key]
		rooms[room_number] = room_state
	_emit_status()
	save_game()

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
	save_game()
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
	save_game()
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
	save_game()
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
	save_game()
	return true

func get_patrol_summary() -> String:
	if patrol_finished:
		return "НОЧНОЙ ОБХОД ЗАВЕРШЁН  •  %d/%d ТОЧЕК" % [PATROL_STOPS.size(), PATROL_STOPS.size()]
	if not patrol_started:
		return "ОБХОД НЕ НАЧАТ  •  ВОЗЬМИ ПЛАНШЕТ НА РЕСЕПШЕНЕ"
	var current_stop := get_patrol_current_stop()
	var stop_name := str(current_stop.get("name", ""))
	return "НОЧНОЙ ОБХОД  •  %d/%d  •  СЛЕДУЮЩАЯ ТОЧКА: %s" % [patrol_index, PATROL_STOPS.size(), stop_name]

func _emit_status() -> void:
	status_changed.emit(get_status_summary())


func get_patrol_tablet_report() -> String:
	var lines: Array[String] = []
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

func get_supply_catalog() -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	for item in SUPPLY_CATALOG:
		var entry := item.duplicate(true)
		entry["owned"] = int(supply_inventory.get(str(item["id"]), 0))
		result.append(entry)
	return result

func get_supply_count(item_id: String) -> int:
	return int(supply_inventory.get(item_id, 0))

func purchase_supply(item_id: String) -> bool:
	for item in SUPPLY_CATALOG:
		if str(item["id"]) != item_id:
			continue
		var price := int(item["price"])
		if cash_balance < price:
			return false
		cash_balance -= price
		supply_inventory[item_id] = get_supply_count(item_id) + 1
		save_game()
		economy_changed.emit()
		return true
	return false

func consume_flashlight_battery() -> bool:
	if get_supply_count("flashlight_battery") <= 0:
		return false
	supply_inventory["flashlight_battery"] = get_supply_count("flashlight_battery") - 1
	save_game()
	economy_changed.emit()
	return true


func is_supply_task_completed(task_id: String) -> bool:
	return bool(completed_supply_tasks.get(task_id, false))

func complete_supply_task(task_id: String, item_id: String) -> bool:
	if is_supply_task_completed(task_id) or get_supply_count(item_id) <= 0:
		return false
	if not supply_inventory.has(item_id):
		return false
	supply_inventory[item_id] = get_supply_count(item_id) - 1
	completed_supply_tasks[task_id] = true
	save_game()
	economy_changed.emit()
	return true

func get_maintenance_report() -> String:
	var lines: Array[String] = ["ЗАДАНИЯ СМЕНЫ"]
	var completed := 0
	var total := 8
	var service_status := "ГОТОВО" if is_supply_task_completed("service_spill") else "НУЖНА УБОРКА"
	var light_status := "ГОТОВО" if is_supply_task_completed("service_light") else "НУЖНА ЛАМПА"
	lines.append("Служебная зона: " + service_status)
	lines.append("Освещение: " + light_status)
	if is_supply_task_completed("service_spill"):
		completed += 1
	if is_supply_task_completed("service_light"):
		completed += 1
	for room_number_variant in ["01", "02", "03", "04", "05"]:
		var room_number := str(room_number_variant)
		var task_id: String = "room_clean_" + room_number
		var is_done := is_supply_task_completed(task_id)
		lines.append("Номер " + room_number + ": " + ("ГОТОВО" if is_done else "НУЖНА УБОРКА"))
		if is_done:
			completed += 1
	var parking_done := is_supply_task_completed("parking_cleanup")
	lines.append("Парковка: " + ("ГОТОВО" if parking_done else "НУЖНА УБОРКА"))
	if parking_done:
		completed += 1
	lines.append("ВЫПОЛНЕНО: %d / %d" % [completed, total])
	lines.append("НОЧНОЙ ОБХОД: " + ("ЗАВЕРШЁН" if patrol_finished else ("В ПРОЦЕССЕ" if patrol_started else "НЕ НАЧАТ")))
	return "\n".join(lines)

func get_supply_inventory_report() -> String:
	var lines: Array[String] = ["СКЛАД МОТЕЛЯ"]
	for item in SUPPLY_CATALOG:
		var item_id := str(item["id"])
		lines.append("%s — %d" % [str(item["name"]), get_supply_count(item_id)])
	return "\n".join(lines)
