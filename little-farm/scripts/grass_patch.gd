extends StaticBody3D

var cut := false
var regrow_timer := 0.0
var grass_model: Node3D
var regrow_duration := 90.0

func _ready() -> void:
    add_to_group("grass_patch")
    var shape := BoxShape3D.new()
    shape.size = Vector3(0.78,0.22,0.78)
    var collision := CollisionShape3D.new()
    collision.shape = shape
    collision.position.y = 0.1
    add_child(collision)
    var file_name := "Grass.glb" if randi() % 2 == 0 else "Grass_2.glb"
    var grass_path := "res://assets/nature/" + file_name
    if ResourceLoader.exists(grass_path):
        var packed := load(grass_path) as PackedScene
        if packed:
            grass_model = packed.instantiate() as Node3D
            if grass_model:
                grass_model.scale = Vector3.ONE * 0.72
                add_child(grass_model)
                return
    for i in range(9):
        var blade := MeshInstance3D.new()
        var mesh := BoxMesh.new()
        mesh.size = Vector3(0.045,0.42,0.045)
        blade.mesh = mesh
        blade.position = Vector3(randf_range(-0.3,0.3),0.21,randf_range(-0.3,0.3))
        blade.rotation.z = randf_range(-0.35,0.35)
        blade.material_override = _mat(Color(0.31+randf()*0.1,0.52+randf()*0.1,0.23))
        add_child(blade)

func _process(delta: float) -> void:
    if not cut:
        return
    regrow_timer += delta
    if regrow_timer >= regrow_duration:
        cut = false
        regrow_timer = 0.0
        if grass_model:
            grass_model.scale = Vector3.ONE * 0.72
        else:
            for child in get_children():
                if child is MeshInstance3D:
                    child.scale = Vector3.ONE

func use_tool(tool: String,game: Node) -> String:
    if tool != "mower":
        return "Для травы нужна газонокосилка"
    if cut:
        return "Здесь трава отрастает"
    cut = true
    regrow_timer = 0.0
    var tween := create_tween()
    if grass_model:
        tween.tween_property(grass_model,"scale:y",0.15,0.22)
    else:
        for child in get_children():
            if child is MeshInstance3D:
                tween.parallel().tween_property(child,"scale:y",0.12,0.22)
    var amount := int(game.tool_levels.mower)
    game.add_crop("grass",amount)
    game.play_sound("mower")
    return "Трава подстрижена: +%d · снова вырастет" % amount

func get_save_data() -> Dictionary:
    return {"cut":cut,"regrow_timer":regrow_timer}

func apply_save_data(data: Dictionary) -> void:
    cut = bool(data.get("cut",false))
    regrow_timer = clampf(float(data.get("regrow_timer",0.0)),0.0,regrow_duration)
    if cut:
        if grass_model:
            grass_model.scale = Vector3(1.0,0.15,1.0) * 0.72
        else:
            for child in get_children():
                if child is MeshInstance3D:
                    child.scale = Vector3.ONE * Vector3(1.0,0.12,1.0)

func _mat(color: Color) -> StandardMaterial3D:
    var mat := StandardMaterial3D.new()
    mat.albedo_color = color
    return mat
