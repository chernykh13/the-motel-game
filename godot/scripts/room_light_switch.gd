extends StaticBody3D

@export var room_number: String = "01"
var room_light: OmniLight3D

func get_interaction_prompt() -> String:
	if room_light == null:
		return "Выключатель"
	return "Номер " + room_number + " — нажми E, чтобы " + ("выключить свет" if room_light.visible else "включить свет")

func interact() -> void:
	if room_light == null:
		return
	room_light.visible = not room_light.visible
