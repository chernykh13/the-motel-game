extends StaticBody3D

var incident_title: String = "Стук из номера"
var incident_detail: String = ""
var room_number: String = "01"
var manager: Node
var resolved: bool = false

func setup(data: Dictionary, motel_manager: Node) -> void:
	incident_title = str(data.get("title", "Странный звук"))
	incident_detail = str(data.get("detail", "Осмотри это место."))
	room_number = str(data.get("room", "01"))
	manager = motel_manager

func _ready() -> void:
	add_to_group("interactable")
	collision_layer = 1
	collision_mask = 0
	_build_marker()

func get_interaction_prompt() -> String:
	if resolved:
		return "Здесь больше ничего нет"
	return "Осмотреть: " + incident_title + " (E)"

func interact() -> void:
	if resolved:
		return
	resolved = true
	if manager and manager.has_method("on_night_incident_inspected"):
		manager.call("on_night_incident_inspected", self, incident_detail, room_number)
	queue_free()

func _build_marker() -> void:
	var material := StandardMaterial3D.new()
	material.albedo_color = Color(0.13, 0.018, 0.014)
	material.emission_enabled = true
	material.emission = Color(0.32, 0.025, 0.012)
	material.emission_energy_multiplier = 0.7
	material.roughness = 0.8

	var mesh := SphereMesh.new()
	mesh.radius = 0.13
	mesh.height = 0.26
	var orb := MeshInstance3D.new()
	orb.mesh = mesh
	orb.material_override = material
	orb.position.y = 0.95
	add_child(orb)

	var glow := OmniLight3D.new()
	glow.position.y = 0.95
	glow.light_color = Color(0.9, 0.08, 0.025)
	glow.light_energy = 0.32
	glow.omni_range = 1.8
	glow.shadow_enabled = false
	add_child(glow)

	var label := Label3D.new()
	label.text = "НОМЕР " + room_number
	label.position.y = 1.35
	label.font_size = 24
	label.pixel_size = 0.005
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	label.modulate = Color(0.86, 0.72, 0.62)
	add_child(label)

	var shape := CollisionShape3D.new()
	var sphere := SphereShape3D.new()
	sphere.radius = 0.48
	shape.shape = sphere
	shape.position.y = 0.95
	add_child(shape)
