extends StaticBody3D

func get_interaction_prompt() -> String:
	return "E — открыть компьютер снабжения"

func get_inspection_text() -> String:
	return "Рабочий компьютер администратора. Через него можно заказать расходные материалы и проверить складские запасы."

func interact() -> void:
	var players := get_tree().get_nodes_in_group("player")
	if players.is_empty():
		return
	var player := players[0]
	if player.has_method("open_supply_shop"):
		player.call("open_supply_shop")
