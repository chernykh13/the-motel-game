extends Node

signal status_changed(summary: String)
signal room_state_changed(room_number: String, property_name: String, value: bool)
signal economy_changed
signal arrival_available(arrival_number: int)
signal shift_changed(phase: String, current_day: int)

var cash_balance: int = 500
var day_number: int = 1
var shift_phase: String = "day"
var shift_running: bool = false
var shift_elapsed_seconds: float = 0.0
var next_arrival_at: float = 14.0
var arrivals_handled: int = 0
var arrival_pending: bool = false
var day_income: int = 0
var day_expenses: int = 0
var total_checkins: int = 0
var total_revenue: int = 0
var total_operating_costs: int = 0
var reputation: int = 50
var last_day_number: int = 0
var last_day_income: int = 0
var last_day_expenses: int = 0
var last_day_balance: int = 500
var last_day_checkins: int = 0
var upgrades: Dictionary = {
	"battery_efficiency": false,
	"storage_rack": false
}
var supply_inventory: Dictionary = {
	"flashlight_battery": 1,
	"cleaning_kit": 1,
	"light_bulb": 1,
	"first_aid_kit": 0
}
var completed_supply_tasks: Dictionary = {
	"service_spill": false,
	"service_light": false,
	"room_clean_01": true,
	"room_clean_02": true,
	"room_clean_03": true,
	"room_clean_04": true,
	"room_clean_05": true,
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
const MAX_DAILY_ARRIVALS: int = 3
const BASE_ROOM_RATE: int = 90
const NIGHT_OPERATING_COST: int = 35
const BASE_SUPPLY_CAPACITY: int = 10
const ARRIVAL_INTERVAL_MIN: float = 24.0
const ARRIVAL_INTERVAL_MAX: float = 38.0

const UPGRADE_CATALOG: Array[Dictionary] = [
	{"id": "battery_efficiency", "name": "Экономичный аккумулятор", "description": "Снижает расход заряда фонаря на 22%.", "price": 240},
	{"id": "storage_rack", "name": "Дополнительный стеллаж", "description": "Увеличивает вместимость каждого расходника с 10 до 15.", "price": 180}
]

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
			completed_supply_tasks[task_id] = bool(loaded_tasks.get(task_id, completed_supply_tasks.get(task_id, true)))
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

	day_number = maxi(1, int(config.get_value("shift", "day_number", day_number)))
	shift_phase = str(config.get_value("shift", "phase", "day"))
	if not ["day", "night", "morning"].has(shift_phase):
		shift_phase = "day"
	shift_running = bool(config.get_value("shift", "running", false))
	shift_elapsed_seconds = maxf(0.0, float(config.get_value("shift", "elapsed_seconds", 0.0)))
	next_arrival_at = maxf(0.0, float(config.get_value("shift", "next_arrival_at", 14.0)))
	arrivals_handled = clampi(int(config.get_value("shift", "arrivals_handled", 0)), 0, MAX_DAILY_ARRIVALS)
	arrival_pending = bool(config.get_value("shift", "arrival_pending", false))
	day_income = maxi(0, int(config.get_value("shift", "day_income", 0)))
	day_expenses = maxi(0, int(config.get_value("shift", "day_expenses", 0)))
	total_checkins = maxi(0, int(config.get_value("shift", "total_checkins", 0)))
	total_revenue = maxi(0, int(config.get_value("shift", "total_revenue", 0)))
	total_operating_costs = maxi(0, int(config.get_value("shift", "total_operating_costs", 0)))
	reputation = clampi(int(config.get_value("shift", "reputation", 50)), 0, 100)
	last_day_number = maxi(0, int(config.get_value("shift", "last_day_number", 0)))
	last_day_income = maxi(0, int(config.get_value("shift", "last_day_income", 0)))
	last_day_expenses = maxi(0, int(config.get_value("shift", "last_day_expenses", 0)))
	last_day_balance = maxi(0, int(config.get_value("shift", "last_day_balance", cash_balance)))
	last_day_checkins = maxi(0, int(config.get_value("shift", "last_day_checkins", 0)))
	var saved_upgrades: Variant = config.get_value("progression", "upgrades", upgrades)
	if saved_upgrades is Dictionary:
		for upgrade_id in upgrades.keys():
			upgrades[upgrade_id] = bool(saved_upgrades.get(upgrade_id, false))
	if shift_phase != "day":
		shift_running = false
	if shift_phase == "night":
		arrival_pending = false

func save_game() -> void:
	var config := ConfigFile.new()
	config.set_value("economy", "cash_balance", cash_balance)
	config.set_value("economy", "supply_inventory", supply_inventory.duplicate(true))
	config.set_value("motel", "rooms", rooms.duplicate(true))
	config.set_value("maintenance", "completed_tasks", completed_supply_tasks.duplicate(true))
	config.set_value("patrol", "started", patrol_started)
	config.set_value("patrol", "finished", patrol_finished)
	config.set_value("patrol", "index", patrol_index)
	config.set_value("shift", "day_number", day_number)
	config.set_value("shift", "phase", shift_phase)
	config.set_value("shift", "running", shift_running)
	config.set_value("shift", "elapsed_seconds", shift_elapsed_seconds)
	config.set_value("shift", "next_arrival_at", next_arrival_at)
	config.set_value("shift", "arrivals_handled", arrivals_handled)
	config.set_value("shift", "arrival_pending", arrival_pending)
	config.set_value("shift", "day_income", day_income)
	config.set_value("shift", "day_expenses", day_expenses)
	config.set_value("shift", "total_checkins", total_checkins)
	config.set_value("shift", "total_revenue", total_revenue)
	config.set_value("shift", "total_operating_costs", total_operating_costs)
	config.set_value("shift", "reputation", reputation)
	config.set_value("shift", "last_day_number", last_day_number)
	config.set_value("shift", "last_day_income", last_day_income)
	config.set_value("shift", "last_day_expenses", last_day_expenses)
	config.set_value("shift", "last_day_balance", last_day_balance)
	config.set_value("shift", "last_day_checkins", last_day_checkins)
	config.set_value("progression", "upgrades", upgrades.duplicate(true))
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
			"inspected": false,
			"occupied": false,
			"clean": true
		}
		if saved_rooms.has(room_number) and saved_rooms[room_number] is Dictionary:
			var saved_room: Dictionary = saved_rooms[room_number]
			for key in room_state.keys():
				if saved_room.has(key):
					room_state[key] = saved_room[key]
			if not saved_room.has("clean"):
				# Older saves predate room turnover; preserve their original rooms as ready.
				room_state["clean"] = true
				completed_supply_tasks["room_clean_" + room_number] = true
			elif not bool(completed_supply_tasks.get("room_clean_" + room_number, true)):
				room_state["clean"] = false
		elif not bool(completed_supply_tasks.get("room_clean_" + room_number, true)):
			room_state["clean"] = false
		rooms[room_number] = room_state
	_emit_status()
	save_game()

func set_room_property(room_number: String, property_name: String, value: bool) -> void:
	if not rooms.has(room_number):
		rooms[room_number] = {
			"door_open": false,
			"drawer_open": false,
			"light_on": true,
			"inspected": false,
			"occupied": false,
			"clean": true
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
	var phase_label := "ДНЕВНАЯ СМЕНА" if shift_phase == "day" else ("НОЧНОЕ ДЕЖУРСТВО" if shift_phase == "night" else "РАССВЕТ")
	var available_rooms := get_available_rooms().size()
	return "ДЕНЬ %02d  •  %s  •  ЗАЯВКИ %d/%d  •  ГОТОВО %d/5  •  КАССА %d ₽" % [
		day_number,
		phase_label,
		arrivals_handled,
		MAX_DAILY_ARRIVALS,
		available_rooms,
		cash_balance
	]

func get_patrol_current_stop() -> Dictionary:
	if not patrol_started or patrol_finished or patrol_index >= PATROL_STOPS.size():
		return {}
	return PATROL_STOPS[patrol_index].duplicate(true)

func start_patrol() -> bool:
	if shift_phase != "night" or patrol_started or patrol_finished:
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
		shift_phase = "morning"
		shift_running = false
		arrival_pending = false
		shift_changed.emit("morning", day_number)
	save_game()
	_emit_status()
	return true

func get_patrol_summary() -> String:
	if shift_phase == "day":
		return "ДНЕВНАЯ СМЕНА  •  ЗАЯВКИ: %d/%d  •  ПОДОЙДИ К ЖУРНАЛУ РЕСЕПШЕНА" % [arrivals_handled, MAX_DAILY_ARRIVALS]
	if shift_phase == "morning":
		return "РАССВЕТ  •  ПОДГОТОВКА СЛЕДУЮЩЕЙ СМЕНЫ"
	if patrol_finished:
		return "НОЧНОЙ ОБХОД ЗАВЕРШЁН  •  %d/%d ТОЧЕК" % [PATROL_STOPS.size(), PATROL_STOPS.size()]
	if not patrol_started:
		return "НОЧЬ  •  ВОЗЬМИ ПЛАНШЕТ НА РЕСЕПШЕНЕ"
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
	elif not patrol_started and not patrol_finished:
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


func _process(delta: float) -> void:
	if not shift_running or shift_phase != "day" or arrival_pending:
		return
	if arrivals_handled >= MAX_DAILY_ARRIVALS:
		_begin_night_shift()
		return
	shift_elapsed_seconds += delta
	if shift_elapsed_seconds >= next_arrival_at:
		arrival_pending = true
		shift_running = false
		save_game()
		arrival_available.emit(arrivals_handled + 1)
		_emit_status()


func start_day_clock() -> void:
	if shift_phase == "morning":
		advance_to_next_day()
		return
	if shift_phase != "day" or shift_running:
		return
	shift_running = true
	if arrivals_handled >= MAX_DAILY_ARRIVALS:
		_begin_night_shift()
		return
	if next_arrival_at <= shift_elapsed_seconds:
		next_arrival_at = shift_elapsed_seconds + 1.0
	save_game()
	_emit_status()


func _begin_night_shift() -> void:
	if shift_phase != "day":
		return
	shift_phase = "night"
	shift_running = false
	arrival_pending = false
	patrol_started = false
	patrol_finished = false
	patrol_index = 0
	save_game()
	shift_changed.emit("night", day_number)
	_emit_status()


func resolve_arrival(accept: bool, room_number: String = "") -> bool:
	if shift_phase != "day" or not arrival_pending:
		return false
	if accept:
		if not rooms.has(room_number):
			return false
		var room: Dictionary = rooms[room_number]
		if bool(room.get("occupied", false)) or not bool(room.get("clean", true)):
			return false
		room["occupied"] = true
		rooms[room_number] = room
		cash_balance += BASE_ROOM_RATE
		day_income += BASE_ROOM_RATE
		total_checkins += 1
		total_revenue += BASE_ROOM_RATE
		reputation = mini(100, reputation + 1)
	arrivals_handled += 1
	arrival_pending = false
	if arrivals_handled >= MAX_DAILY_ARRIVALS:
		_begin_night_shift()
	else:
		next_arrival_at = shift_elapsed_seconds + randf_range(ARRIVAL_INTERVAL_MIN, ARRIVAL_INTERVAL_MAX)
		shift_running = true
	save_game()
	economy_changed.emit()
	_emit_status()
	return true


func get_available_rooms() -> Array[String]:
	var result: Array[String] = []
	var room_numbers: Array = rooms.keys()
	room_numbers.sort()
	for room_number_variant in room_numbers:
		var room_number := str(room_number_variant)
		var room: Dictionary = rooms[room_number]
		if not bool(room.get("occupied", false)) and bool(room.get("clean", true)):
			result.append(room_number)
	return result


func get_registration_summary() -> String:
	var lines: Array[String] = [
		"ДЕНЬ %02d  •  ЗАЯВКА %d ИЗ %d" % [day_number, arrivals_handled + 1, MAX_DAILY_ARRIVALS],
		"ТАРИФ ЗА НОЧЬ: %d ₽" % BASE_ROOM_RATE,
		""
	]
	var available := get_available_rooms()
	if available.is_empty():
		lines.append("СВОБОДНЫХ ГОТОВЫХ НОМЕРОВ НЕТ.")
	else:
		lines.append("ГОТОВЫЕ НОМЕРА: " + ", ".join(available))
		lines.append("Выбери номер для заселения или отклони заявку.")
	return "\n".join(lines)


func get_room_occupancy_report() -> String:
	var lines: Array[String] = ["СОСТОЯНИЕ НОМЕРОВ"]
	for room_number_variant in ["01", "02", "03", "04", "05"]:
		var room_number := str(room_number_variant)
		var room: Dictionary = rooms.get(room_number, {})
		var status := "ЗАНЯТ" if bool(room.get("occupied", false)) else ("ГОТОВ" if bool(room.get("clean", true)) else "НУЖНА УБОРКА")
		lines.append("НОМЕР %s  •  %s" % [room_number, status])
	return "\n".join(lines)


func advance_to_next_day() -> bool:
	if shift_phase != "morning" or not patrol_finished:
		return false
	var checked_out := 0
	for room_number_variant in rooms.keys():
		var room_number := str(room_number_variant)
		var room: Dictionary = rooms[room_number]
		if bool(room.get("occupied", false)):
			room["occupied"] = false
			room["clean"] = false
			room["inspected"] = false
			completed_supply_tasks["room_clean_" + room_number] = false
			checked_out += 1
		rooms[room_number] = room
	if checked_out > 0:
		for room_number_variant in rooms.keys():
			var room_number := str(room_number_variant)
			if not bool(rooms[room_number].get("clean", true)):
				completed_supply_tasks["room_clean_" + room_number] = false
				if is_inside_tree():
					for task_node in get_tree().get_nodes_in_group("supply_maintenance"):
						if str(task_node.get("task_id")) == "room_clean_" + room_number and task_node.has_method("reset_for_next_shift"):
							task_node.call("reset_for_next_shift")
	day_expenses = NIGHT_OPERATING_COST
	cash_balance = maxi(0, cash_balance - NIGHT_OPERATING_COST)
	total_operating_costs += NIGHT_OPERATING_COST
	last_day_number = day_number
	last_day_income = day_income
	last_day_expenses = day_expenses
	last_day_balance = cash_balance
	last_day_checkins = int(day_income / BASE_ROOM_RATE)
	day_number += 1
	shift_phase = "day"
	shift_running = true
	shift_elapsed_seconds = 0.0
	next_arrival_at = 14.0
	arrivals_handled = 0
	arrival_pending = false
	day_income = 0
	patrol_started = false
	patrol_finished = false
	patrol_index = 0
	for room_number_variant in rooms.keys():
		var room_number := str(room_number_variant)
		var room: Dictionary = rooms[room_number]
		room["door_open"] = false
		room["drawer_open"] = false
		room["inspected"] = false
		rooms[room_number] = room
	save_game()
	shift_changed.emit("day", day_number)
	_emit_status()
	return true


func can_purchase_supply(item_id: String) -> bool:
	if cash_balance <= 0 or get_supply_count(item_id) >= get_supply_capacity():
		return false
	for item in SUPPLY_CATALOG:
		if str(item["id"]) == item_id:
			return cash_balance >= int(item["price"])
	return false


func get_supply_capacity() -> int:
	return 15 if bool(upgrades.get("storage_rack", false)) else BASE_SUPPLY_CAPACITY


func get_battery_drain_multiplier() -> float:
	return 0.78 if bool(upgrades.get("battery_efficiency", false)) else 1.0


func get_upgrade_catalog() -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	for item in UPGRADE_CATALOG:
		var entry := item.duplicate(true)
		entry["owned"] = bool(upgrades.get(str(item["id"]), false))
		result.append(entry)
	return result


func purchase_upgrade(upgrade_id: String) -> bool:
	for item in UPGRADE_CATALOG:
		if str(item["id"]) != upgrade_id:
			continue
		if bool(upgrades.get(upgrade_id, false)) or cash_balance < int(item["price"]):
			return false
		cash_balance -= int(item["price"])
		upgrades[upgrade_id] = true
		save_game()
		economy_changed.emit()
		_emit_status()
		return true
	return false


func get_day_report() -> String:
	var report_day := last_day_number if last_day_number > 0 else day_number
	var report_income := last_day_income if last_day_number > 0 else day_income
	var report_expenses := last_day_expenses if last_day_number > 0 else day_expenses
	var report_balance := last_day_balance if last_day_number > 0 else cash_balance
	var report_checkins := last_day_checkins if last_day_number > 0 else int(day_income / BASE_ROOM_RATE)
	var lines: Array[String] = [
		"ИТОГИ ДНЯ %02d" % report_day,
		"Выручка за заселения: +%d ₽" % report_income,
		"Расходы на содержание: -%d ₽" % report_expenses,
		"Баланс после расчёта: %d ₽" % report_balance,
		"Репутация мотеля: %d/100" % reputation,
		"Заселено номеров: %d" % report_checkins,
		"Всего заселений за историю: %d" % total_checkins
	]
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
		if not can_purchase_supply(item_id):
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
	if task_id.begins_with("room_clean_"):
		var room_number := task_id.trim_prefix("room_clean_")
		if not rooms.has(room_number) or bool(rooms[room_number].get("occupied", false)):
			return false
		if bool(rooms[room_number].get("clean", true)):
			return false
		rooms[room_number]["clean"] = true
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
	var lines: Array[String] = ["СКЛАД МОТЕЛЯ  •  ЛИМИТ %d НА КАЖДЫЙ РАСХОДНИК" % get_supply_capacity()]
	for item in SUPPLY_CATALOG:
		var item_id := str(item["id"])
		lines.append("%s — %d/%d" % [str(item["name"]), get_supply_count(item_id), get_supply_capacity()])
	lines.append("")
	lines.append("УЛУЧШЕНИЯ")
	for upgrade in get_upgrade_catalog():
		var status := "УСТАНОВЛЕНО" if bool(upgrade["owned"]) else "%d ₽" % int(upgrade["price"])
		lines.append("%s — %s" % [str(upgrade["name"]), status])
	return "\n".join(lines)
