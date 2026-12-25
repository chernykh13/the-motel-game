extends StaticBody3D

var state := "empty"
var crop_type := "carrot"
var growth := 0.0
var last_visual_stage := -1
var visual: Node3D
var soil: MeshInstance3D

func _ready() -> void:
    var ground := BoxMesh.new()
    ground.size = Vector3(1.35,0.14,1.35)
    soil = MeshInstance3D.new()
    soil.mesh = ground
    soil.position.y = 0.06
    soil.material_override = _mat(Color(0.34,0.25,0.16))
    add_child(soil)
    var shape := BoxShape3D.new()
    shape.size = Vector3(1.35,0.25,1.35)
    var collision := CollisionShape3D.new()
    collision.shape = shape
    collision.position.y = 0.07
    add_child(collision)
    visual = Node3D.new()
    visual.position.y = 0.14
    add_child(visual)

func _process(delta: float) -> void:
    if state == "watered" or state == "growing":
        state = "growing"
        growth += delta
        var duration := maxf(0.1,float(get_meta("growth_duration",22.0)))
        var stage := clampi(int((growth / duration) * 4.0) + 1,1,4)
        if stage != last_visual_stage:
            _refresh()
        if growth >= duration:
            state = "grown"
            _refresh()

func use_tool(tool: String,game: Node) -> String:
    match tool:
        "hoe":
            if state == "empty":
                state = "tilled"
                soil.material_override = _mat(Color(0.23,0.16,0.1))
                var tilled := 0
                var radius := 1.55 + maxf(0,int(game.tool_levels.hoe)-1) * 0.45
                for other in game.crop_plots:
                    if other != self and other.state == "empty" and global_position.distance_to(other.global_position) <= radius:
                        other.state = "tilled"
                        other.soil.material_override = other._mat(Color(0.23,0.16,0.1))
                        tilled += 1
                game.play_sound("hoe")
                return "Почва подготовлена" if tilled == 0 else "Подготовлено грядок: %d" % (tilled + 1)
            return "Грядка уже обработана"
        "seed":
            if state == "tilled" and int(game.inventory.seeds) > 0:
                game.inventory.seeds -= 1
                var seed_bonus_chance := mini(45,(int(game.tool_levels.seed)-1) * 12)
                if randi_range(1,100) <= seed_bonus_chance:
                    game.inventory.seeds += 1
                crop_type = ["carrot","tomato","pumpkin","strawberry","corn","wheat"][randi() % 6]
                state = "seeded"
                set_meta("growth_duration",maxf(8.0,22.0 - (int(game.tool_levels.water)-1) * 3.0))
                growth = 0.0
                _refresh()
                game.play_sound("plant")
                game.hud.refresh()
                return "Посажено: %s" % _crop_name(crop_type)
            return "Вскопай грядку и проверь запас семян"
        "water":
            if state == "seeded" or state == "growing":
                state = "watered"
                soil.material_override = _mat(Color(0.19,0.16,0.13))
                game.play_sound("water")
                return "Растение полито"
            return "Поливать пока нечего"
        "harvest":
            if state == "grown":
                var yield_amount := 1 + int((int(game.tool_levels.harvest)-1) / 2)
                game.add_crop(crop_type,yield_amount)
                game.play_sound("harvest")
                state = "tilled"
                growth = 0.0
                soil.material_override = _mat(Color(0.23,0.16,0.1))
                _refresh()
                return "Урожай собран: +%d · %s" % [yield_amount,_crop_name(crop_type)]
            return "Урожай ещё не созрел"
        _:
            return "Нужен другой инструмент"

func _refresh() -> void:
    for child in visual.get_children():
        child.queue_free()
    last_visual_stage = -1
    var prefix := "Carrot"
    if crop_type == "tomato":
        prefix = "Tomato"
    elif crop_type == "pumpkin":
        prefix = "Pumpkin"
    elif crop_type == "strawberry":
        prefix = "BushBerries"
    elif crop_type == "corn":
        prefix = "Corn"
    elif crop_type == "wheat":
        prefix = "Wheat"
    if state == "seeded" or state == "watered" or state == "growing":
        var duration := maxf(0.1,float(get_meta("growth_duration",22.0)))
        var stage := clampi(int((growth / duration) * 4.0) + 1,1,4)
        if _add_crop_model("%s_%d.glb" % [prefix,stage],0.7):
            last_visual_stage = stage
            return
        _make_growing_visual(stage)
        last_visual_stage = stage
    elif state == "grown":
        if _add_crop_model("%s_Crop.glb" % prefix,0.7):
            last_visual_stage = 4
            return
        _make_harvest_visual()
        last_visual_stage = 4
    if visual.get_child_count() > 0:
        visual.scale = Vector3(0.82,0.82,0.82)
        var pop := create_tween()
        pop.tween_property(visual,"scale",Vector3.ONE,0.24).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

func _make_growing_visual(stage: int) -> void:
    var height := 0.16 + float(stage) * 0.12
    var stem := MeshInstance3D.new()
    var stem_mesh := CylinderMesh.new()
    stem_mesh.top_radius = 0.018
    stem_mesh.bottom_radius = 0.035
    stem_mesh.height = height
    stem.mesh = stem_mesh
    stem.position.y = height * 0.5
    stem.material_override = _mat(Color(0.32,0.53,0.23))
    visual.add_child(stem)
    var leaf_count := 2 + stage * 2
    for i in range(leaf_count):
        var angle := TAU * float(i) / float(leaf_count)
        var leaf := MeshInstance3D.new()
        var leaf_mesh := SphereMesh.new()
        leaf_mesh.radius = 0.12 + float(stage) * 0.012
        leaf_mesh.height = 0.12
        leaf.mesh = leaf_mesh
        leaf.position = Vector3(cos(angle) * 0.13,height * (0.45 + float(i % 2) * 0.22),sin(angle) * 0.13)
        leaf.scale = Vector3(1.35,0.34,0.75)
        leaf.rotation.y = -angle
        leaf.material_override = _mat(Color(0.31 + float(i % 3) * 0.025,0.51 + float(i % 2) * 0.035,0.22))
        visual.add_child(leaf)

func _make_harvest_visual() -> void:
    if crop_type == "wheat":
        for i in range(5):
            var x := cos(float(i) * TAU / 5.0) * 0.23
            var z := sin(float(i) * TAU / 5.0) * 0.23
            _make_stalk(Vector3(x,0.28,z),Color(0.73,0.59,0.25),0.62)
            var grain := _fruit(Color(0.88,0.72,0.36),Vector3(x+0.035,0.64,z),Vector3(0.65,1.8,0.65))
            visual.add_child(grain)
        return
    if crop_type == "corn":
        for i in range(3):
            var x := (float(i)-1.0)*0.18
            _make_stalk(Vector3(x,0.28,0.0),Color(0.25,0.5,0.23),0.62)
            var leaf := _fruit(Color(0.28,0.58,0.26),Vector3(x+0.15,0.38,0.02),Vector3(1.8,0.28,0.55))
            visual.add_child(leaf)
            var cob := _fruit(Color(0.95,0.73,0.24),Vector3(x-0.09,0.38,-0.05),Vector3(0.55,1.7,0.55))
            visual.add_child(cob)
        return
    for i in range(5):
        var angle := float(i) * TAU / 5.0
        var leaf := _fruit(Color(0.3,0.53,0.23),Vector3(cos(angle)*0.2,0.26,sin(angle)*0.2),Vector3(0.8,1.35,0.8))
        visual.add_child(leaf)
    var fruit_color := Color(0.91,0.58,0.19)
    if crop_type == "tomato":
        fruit_color = Color(0.93,0.25,0.18)
    elif crop_type == "pumpkin":
        fruit_color = Color(0.95,0.42,0.12)
    elif crop_type == "strawberry":
        fruit_color = Color(0.85,0.13,0.24)
    if crop_type == "strawberry":
        for i in range(4):
            var angle := float(i) * TAU / 4.0
            var berry := _fruit(fruit_color,Vector3(cos(angle)*0.17,0.22,sin(angle)*0.17),Vector3(0.72,0.9,0.72))
            visual.add_child(berry)
    else:
        var fruit_scale := Vector3(1.0,1.0,1.0)
        if crop_type == "carrot":
            fruit_scale = Vector3(0.65,1.7,0.65)
        elif crop_type == "pumpkin":
            fruit_scale = Vector3(1.5,0.95,1.5)
        var fruit := _fruit(fruit_color,Vector3(0,0.25,0),fruit_scale)
        visual.add_child(fruit)

func _make_stalk(pos: Vector3,color: Color,height: float) -> void:
    var stalk := MeshInstance3D.new()
    var mesh := CylinderMesh.new()
    mesh.top_radius = 0.018
    mesh.bottom_radius = 0.035
    mesh.height = height
    stalk.mesh = mesh
    stalk.position = pos + Vector3(0,height*0.5,0)
    stalk.material_override = _mat(color)
    visual.add_child(stalk)

func _fruit(color: Color,pos: Vector3,scale_value: Vector3) -> MeshInstance3D:
    var fruit := MeshInstance3D.new()
    var mesh := SphereMesh.new()
    mesh.radius = 0.14
    mesh.height = 0.2
    fruit.mesh = mesh
    fruit.position = pos
    fruit.scale = scale_value
    fruit.material_override = _mat(color)
    return fruit

func _crop_name(kind: String) -> String:
    var names := {"carrot":"морковь","tomato":"томаты","pumpkin":"тыква","strawberry":"клубника","corn":"кукуруза","wheat":"пшеница"}
    return str(names.get(kind,kind))

func _add_crop_model(file_name: String,model_scale: float) -> bool:
    var path := "res://assets/crops/" + file_name
    if not ResourceLoader.exists(path):
        return false
    var packed := load(path) as PackedScene
    if packed == null:
        return false
    var model := packed.instantiate() as Node3D
    if model == null:
        return false
    model.scale = Vector3.ONE * model_scale
    visual.add_child(model)
    return true

func _mat(color: Color) -> StandardMaterial3D:
    var mat := StandardMaterial3D.new()
    mat.albedo_color = color
    mat.roughness = 0.95
    return mat

func get_save_data() -> Dictionary:
    return {"state":state,"crop_type":crop_type,"growth":growth,"growth_duration":float(get_meta("growth_duration",22.0))}

func apply_save_data(data: Dictionary) -> void:
    state = str(data.get("state","empty"))
    crop_type = str(data.get("crop_type","carrot"))
    growth = clampf(float(data.get("growth",0.0)),0.0,100000.0)
    set_meta("growth_duration",maxf(8.0,float(data.get("growth_duration",22.0))))
    soil.material_override = _mat(Color(0.23,0.16,0.1) if state != "empty" else Color(0.34,0.25,0.16))
    _refresh()

func water_from_rain() -> void:
    if state == "seeded" or state == "growing":
        state = "watered"
        soil.material_override = _mat(Color(0.19,0.16,0.13))
