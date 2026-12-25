extends AnimatableBody3D

@export var room_number: String = "01"
@export var open_angle: float = 82.0
@export var open_direction: float = 1.0

var is_open: bool = false
var is_animating: bool = false
var handle_visual: Node3D

func get_interaction_prompt() -> String:
	if is_animating:
		return "Дверь движется..."
	return "Номер " + room_number + " — нажми E, чтобы " + ("закрыть" if is_open else "открыть")

func interact() -> void:
	if is_animating:
		return

	is_open = not is_open
	is_animating = true
	MotelState.set_room_property(room_number, "door_open", is_open)

	var target_angle := deg_to_rad(open_angle * open_direction) if is_open else 0.0
	var tween := create_tween()
	if is_instance_valid(handle_visual):
		var handle_angle := deg_to_rad(-12.0 if is_open else 0.0)
		tween.tween_property(handle_visual, "rotation:x", handle_angle, 0.09)
		tween.tween_property(handle_visual, "rotation:x", 0.0, 0.10)
	tween.set_trans(Tween.TRANS_CUBIC)
	tween.set_ease(Tween.EASE_IN_OUT)
	tween.tween_property(self, "rotation:y", target_angle, 0.42)
	if is_open:
		tween.tween_property(self, "rotation:y", target_angle + deg_to_rad(2.0 * open_direction), 0.07)
		tween.tween_property(self, "rotation:y", target_angle, 0.10)
	tween.finished.connect(_on_tween_finished)

func _on_tween_finished() -> void:
	is_animating = false

func get_inspection_text() -> String:
	var state := "открыта" if is_open else "закрыта"
	return "ДВЕРЬ НОМЕРА " + room_number + "\nСостояние: " + state + ". Механизм двери и ручка доступны для взаимодействия."
