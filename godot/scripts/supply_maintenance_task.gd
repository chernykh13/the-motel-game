extends StaticBody3D

@export var task_id: String = ""
@export var supply_id: String = ""
@export var task_title: String = ""
@export var task_description: String = ""

var target_light: OmniLight3D
var is_animating: bool = false

func _ready() -> void:
	add_to_group("interactable")
	add_to_group("supply_maintenance")
	call_deferred("_apply_saved_state")

func _apply_saved_state() -> void:
	if not is_inside_tree():
		return
	if MotelState.is_supply_task_completed(task_id):
		if is_instance_valid(target_light):
			target_light.visible = true
			target_light.light_energy = 0.42
		_finish_visual_state()

func get_interaction_prompt() -> String:
	if MotelState.is_supply_task_completed(task_id):
		return "Работа уже выполнена"
	if task_id.begins_with("room_clean_"):
		var room_number := task_id.trim_prefix("room_clean_")
		if bool(MotelState.get_room_state(room_number).get("occupied", false)):
			return "Номер занят — уборка после выезда"
	if is_animating:
		return "Выполняется обслуживание..."
	var stock := MotelState.get_supply_count(supply_id)
	if stock <= 0:
		return "Нужен материал: " + _supply_name()
	return "E — " + task_title + "  •  запас: " + str(stock)

func get_inspection_text() -> String:
	if MotelState.is_supply_task_completed(task_id):
		return task_description + "\nСостояние: работа выполнена."
	return task_description + "\nДля работы нужен материал: " + _supply_name() + "."

func interact() -> void:
	if is_animating or MotelState.is_supply_task_completed(task_id):
		return
	if task_id.begins_with("room_clean_"):
		var room_number := task_id.trim_prefix("room_clean_")
		if bool(MotelState.get_room_state(room_number).get("occupied", false)):
			_show_feedback("НОМЕР ЗАНЯТ", "Уборка будет доступна после выезда")
			return
	if not MotelState.complete_supply_task(task_id, supply_id):
		_show_feedback("НЕТ РАСХОДНИКОВ", "Закажи " + _supply_name() + " на компьютере ресепшена")
		return
	is_animating = true
	if is_instance_valid(target_light):
		target_light.visible = true
		target_light.light_energy = 0.0
		var tween := create_tween()
		tween.set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
		tween.tween_property(target_light, "light_energy", 0.42, 0.8)
		tween.finished.connect(_finish_visual_state)
	else:
		var tween := create_tween()
		tween.set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
		tween.tween_property(self, "scale", Vector3.ONE * 0.92, 0.12)
		tween.tween_property(self, "scale", Vector3.ZERO, 0.22)
		tween.tween_callback(_finish_visual_state)
	_show_feedback("ОБСЛУЖИВАНИЕ ВЫПОЛНЕНО", task_title)

func _finish_visual_state() -> void:
	visible = false
	set_collision_layer(0)
	set_collision_mask(0)
	remove_from_group("interactable")
	is_animating = false


func reset_for_next_shift() -> void:
	is_animating = false
	visible = true
	scale = Vector3.ONE
	set_collision_layer(1)
	set_collision_mask(1)
	if not is_in_group("interactable"):
		add_to_group("interactable")
	if is_instance_valid(target_light):
		target_light.visible = false
		target_light.light_energy = 0.0

func _supply_name() -> String:
	match supply_id:
		"cleaning_kit":
			return "набор уборки"
		"light_bulb":
			return "лампочку"
		_:
			return "расходник"

func _show_feedback(title: String, message: String) -> void:
	var players := get_tree().get_nodes_in_group("player")
	if players.is_empty():
		return
	var player: Node = players[0]
	if player.has_method("_show_patrol_feedback"):
		player.call("_show_patrol_feedback", title, message)
