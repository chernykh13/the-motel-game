extends StaticBody3D

@export var room_number: String = "01"
@export var slide_direction: float = 1.0

var drawer_visual: Node3D
var is_open: bool = false
var is_animating: bool = false

func get_interaction_prompt() -> String:
	if is_animating:
		return "Ящик движется..."
	return "Номер " + room_number + " — нажми E, чтобы " + ("закрыть ящик" if is_open else "открыть ящик")

func interact() -> void:
	if is_animating or drawer_visual == null:
		return
	is_open = not is_open
	is_animating = true
	MotelState.set_room_property(room_number, "drawer_open", is_open)
	var target_x := slide_direction * 0.24 if is_open else 0.0
	var tween := create_tween()
	tween.set_trans(Tween.TRANS_CUBIC)
	tween.set_ease(Tween.EASE_OUT if is_open else Tween.EASE_IN_OUT)
	tween.tween_property(drawer_visual, "position:x", target_x + (0.025 * slide_direction if is_open else 0.0), 0.24)
	if is_open:
		tween.tween_property(drawer_visual, "position:x", target_x, 0.09)
	tween.finished.connect(_on_tween_finished)

func _on_tween_finished() -> void:
	is_animating = false

func get_inspection_text() -> String:
	var state := "выдвинут" if is_open else "закрыт"
	return "ЯЩИК ТУМБЫ — НОМЕР " + room_number + "\nЯщик " + state + ". Его можно открыть или закрыть."
