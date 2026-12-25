extends StaticBody3D


func get_interaction_prompt() -> String:
	if MotelState.shift_phase != "day":
		return "Журнал регистрации  •  доступен только днём"
	if MotelState.arrival_pending:
		return "E — обработать заявку на заселение"
	return "Журнал регистрации  •  ожидание новой заявки"


func get_inspection_text() -> String:
	return "ЖУРНАЛ РЕГИСТРАЦИИ\nЗдесь принимаются заявки на проживание и выбираются свободные подготовленные номера."


func interact() -> void:
	var players := get_tree().get_nodes_in_group("player")
	if players.is_empty():
		return
	var player: Node = players[0]
	if player.has_method("open_registration_desk"):
		player.call("open_registration_desk")
