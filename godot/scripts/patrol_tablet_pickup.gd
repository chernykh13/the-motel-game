extends StaticBody3D


func get_interaction_prompt() -> String:
	if MotelState.shift_phase == "night":
		return "E — взять планшет ночного обхода"
	if MotelState.shift_phase == "morning":
		return "Планшет будет доступен после начала следующей смены"
	return "Планшет ночного обхода  •  доступен после приёма заявок"


func get_inspection_text() -> String:
	return "ПЛАНШЕТ MOTEL SECURITY\nСхема территории и контрольные точки ночного обхода."


func interact() -> void:
	if MotelState.shift_phase != "night":
		var players := get_tree().get_nodes_in_group("player")
		if not players.is_empty() and players[0].has_method("_show_patrol_feedback"):
			players[0].call("_show_patrol_feedback", "ПЛАНШЕТ ПОКА НЕДОСТУПЕН", "Сначала заверши дневную смену")
		return
	var players := get_tree().get_nodes_in_group("player")
	if players.is_empty():
		return
	var player: Node = players[0]
	if player.has_method("open_patrol_tablet"):
		player.call("open_patrol_tablet")
