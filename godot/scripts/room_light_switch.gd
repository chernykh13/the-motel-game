extends StaticBody3D

@export var room_number: String = "01"
var room_light: OmniLight3D
var button_visual: MeshInstance3D
var base_energy: float = 0.56
var is_animating: bool = false

func get_interaction_prompt() -> String:
	if room_light == null:
		return "Выключатель"
	return "Номер " + room_number + " — нажми E, чтобы " + ("выключить свет" if room_light.visible else "включить свет")

func interact() -> void:
	if room_light == null or is_animating:
		return
	is_animating = true
	var turning_on := not room_light.visible
	MotelState.set_room_property(room_number, "light_on", turning_on)
	if turning_on:
		room_light.visible = true
		room_light.light_energy = 0.0
	var tween := create_tween()
	tween.set_trans(Tween.TRANS_SINE)
	tween.set_ease(Tween.EASE_OUT if turning_on else Tween.EASE_IN)
	tween.tween_property(room_light, "light_energy", base_energy if turning_on else 0.0, 0.22)
	if is_instance_valid(button_visual):
		var pressed_x: float = button_visual.position.x + (0.025 if turning_on else -0.025)
		tween.parallel().tween_property(button_visual, "position:x", pressed_x, 0.07)
		tween.tween_property(button_visual, "position:x", button_visual.position.x, 0.08)
	if not turning_on:
		tween.tween_callback(func() -> void: room_light.visible = false)
	tween.finished.connect(func() -> void: is_animating = false)

func get_inspection_text() -> String:
	var state := "включён" if room_light != null and room_light.visible else "выключен"
	return "ВЫКЛЮЧАТЕЛЬ — НОМЕР " + room_number + "\nСвет сейчас " + state + ". Переключатель управляет освещением комнаты."
