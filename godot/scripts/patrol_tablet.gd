extends StaticBody3D

func get_interaction_prompt() -> String:
	if MotelState.patrol_finished:
		return "Обход завершён"
	return "E — взять планшет ночного обхода"

func interact() -> void:
	if MotelState.patrol_finished:
		return
	var player := get_tree().get_first_node_in_group("player")
	if player != null and player.has_method("open_patrol_tablet"):
		player.call("open_patrol_tablet")
		queue_free()
