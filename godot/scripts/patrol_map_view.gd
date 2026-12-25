extends Control

var route_index: int = 0
var route_started: bool = false
var route_finished: bool = false

const LOCATIONS: Array[Dictionary] = [
	{"id":"room_01","label":"01","pos":Vector2(0.22,0.34)},
	{"id":"room_02","label":"02","pos":Vector2(0.78,0.34)},
	{"id":"room_03","label":"03","pos":Vector2(0.22,0.51)},
	{"id":"room_04","label":"04","pos":Vector2(0.78,0.51)},
	{"id":"room_05","label":"05","pos":Vector2(0.22,0.68)},
	{"id":"service","label":"СЛУЖЕБНОЕ","pos":Vector2(0.78,0.72)},
	{"id":"parking","label":"ПАРКОВКА","pos":Vector2(0.50,0.91)},
	{"id":"lobby_return","label":"РЕСЕПШЕН","pos":Vector2(0.50,0.12)}
]

func set_route_progress(index: int, started: bool, finished: bool) -> void:
	route_index = index
	route_started = started
	route_finished = finished
	queue_redraw()

func _draw() -> void:
	var area := Rect2(Vector2(8, 8), size - Vector2(16, 16))
	draw_rect(area, Color(0.055, 0.075, 0.078), true)
	draw_rect(area, Color(0.25, 0.37, 0.34), false, 1.4)
	var center_x := size.x * 0.5
	var corridor_top := size.y * 0.22
	var corridor_bottom := size.y * 0.72
	draw_rect(Rect2(center_x - size.x * 0.075, corridor_top, size.x * 0.15, corridor_bottom - corridor_top), Color(0.17, 0.21, 0.20), true)
	draw_rect(Rect2(center_x - size.x * 0.075, corridor_top, size.x * 0.15, corridor_bottom - corridor_top), Color(0.31, 0.40, 0.36), false, 1.0)
	for y in [0.34, 0.51, 0.68]:
		for side in [-1.0, 1.0]:
			var x: float = center_x + float(side) * size.x * 0.18
			draw_line(Vector2(center_x + side * size.x * 0.075, size.y * y), Vector2(x, size.y * y), Color(0.34, 0.43, 0.39), 2.0)
	draw_rect(Rect2(center_x - size.x * 0.20, size.y * 0.045, size.x * 0.40, size.y * 0.13), Color(0.20, 0.25, 0.23), true)
	draw_rect(Rect2(center_x - size.x * 0.20, size.y * 0.045, size.x * 0.40, size.y * 0.13), Color(0.50, 0.61, 0.53), false, 1.2)
	draw_string(ThemeDB.fallback_font, Vector2(center_x - 35, size.y * 0.115), "МОТЕЛЬ", HORIZONTAL_ALIGNMENT_CENTER, 70, 11, Color(0.85, 0.88, 0.78))
	draw_rect(Rect2(center_x - size.x * 0.30, size.y * 0.82, size.x * 0.60, size.y * 0.14), Color(0.11, 0.14, 0.15), true)
	draw_rect(Rect2(center_x - size.x * 0.30, size.y * 0.82, size.x * 0.60, size.y * 0.14), Color(0.36, 0.43, 0.40), false, 1.0)
	for lane in range(1, 5):
		var lx := center_x - size.x * 0.25 + float(lane) * size.x * 0.10
		draw_line(Vector2(lx, size.y * 0.84), Vector2(lx, size.y * 0.94), Color(0.42, 0.46, 0.40), 1.0)
	for i in range(LOCATIONS.size() - 1):
		var from_point: Vector2 = LOCATIONS[i]["pos"] * size
		var to_point: Vector2 = LOCATIONS[i + 1]["pos"] * size
		draw_line(from_point, to_point, Color(0.40, 0.57, 0.48, 0.70), 1.2)
	for i in range(LOCATIONS.size()):
		var item: Dictionary = LOCATIONS[i]
		var point: Vector2 = item["pos"] * size
		var complete := route_finished or (route_started and i < route_index)
		var current := route_started and i == route_index
		var fill := Color(0.27, 0.66, 0.48) if complete else Color(0.78, 0.61, 0.31) if current else Color(0.20, 0.27, 0.27)
		var border := Color(0.63, 0.88, 0.69) if complete or current else Color(0.43, 0.53, 0.50)
		var box_size := Vector2(76, 30) if i < 7 else Vector2(104, 30)
		var box := Rect2(point - box_size * 0.5, box_size)
		draw_rect(box, fill, true)
		draw_rect(box, border, false, 1.3)
		var label := str(item["label"])
		draw_string(ThemeDB.fallback_font, point + Vector2(-box_size.x * 0.5 + 5, 4), label, HORIZONTAL_ALIGNMENT_CENTER, box_size.x - 10, 10, Color(0.93, 0.95, 0.89))
		if current:
			draw_circle(point + Vector2(box_size.x * 0.5 - 4, -box_size.y * 0.5 + 4), 4.0, Color(1.0, 0.84, 0.46))
