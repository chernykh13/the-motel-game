extends AnimatableBody3D

@export var room_number: String = "01"
@export var open_angle: float = 82.0
@export var open_direction: float = 1.0

var is_open: bool = false
var is_animating: bool = false

func get_interaction_prompt() -> String:
	if is_animating:
		return "Дверь движется..."
	return "Номер " + room_number + " — нажми E, чтобы " + ("закрыть" if is_open else "открыть")

func interact() -> void:
	if is_animating:
		return

	is_open = not is_open
	is_animating = true

	var target_angle := deg_to_rad(open_angle * open_direction) if is_open else 0.0
	var tween := create_tween()
	tween.set_trans(Tween.TRANS_SINE)
	tween.set_ease(Tween.EASE_IN_OUT)
	tween.tween_property(self, "rotation:y", target_angle, 0.32)
	tween.finished.connect(_on_tween_finished)

func _on_tween_finished() -> void:
	is_animating = false
