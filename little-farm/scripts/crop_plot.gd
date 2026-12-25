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
    if state=="watered" or state=="growing":
        state = "growing"
        growth += delta
        var duration := maxf(0.1,float(get_meta("growth_duration",22.0)))
        var stage := clampi(int((growth/duration)*4.0)+1,1,4)
        if stage != last_visual_stage: _refresh()
        if growth>=float(get_meta("growth_duration",22.0)):
            state = "grown"
            _refresh()
func use_tool(tool: String,game: Node) -> String:
    match tool:
        "hoe":
            if state=="empty":
                state="tilled"
                soil.material_override=_mat(Color(0.23,0.16,0.1))
                var tilled := 0
                var radius := 1.55 + maxf(0,int(game.tool_levels.hoe)-1)*0.45
                for other in game.crop_plots:
                    if other != self and other.state=="empty" and global_position.distance_to(other.global_position)<=radius:
                        other.state="tilled"
                        other.soil.material_override=other._mat(Color(0.23,0.16,0.1))
                        tilled += 1
                return "Почва подготовлена" if tilled==0 else "Подготовлено грядок: %d" % (tilled+1)
            return "Грядка уже обработана"
        "seed":
            if state=="tilled" and int(game.inventory.seeds)>0:
                game.inventory.seeds-=1
                var seed_bonus_chance := mini(45,(int(game.tool_levels.seed)-1)*12)
                if randi_range(1,100)<=seed_bonus_chance:
                    game.inventory.seeds+=1
                crop_type=["carrot","tomato","pumpkin","strawberry","corn","wheat"][randi()%6]
                state="seeded"
                set_meta("growth_duration",maxf(8.0,22.0-(int(game.tool_levels.water)-1)*3))
                growth=0
                _refresh()
                game.hud.refresh()
                return "Семена посажены"
            return "Вскопай грядку и проверь запас семян"
        "water":
            if state=="seeded" or state=="growing":
                state="watered"
                return "Растение полито"
            return "Поливать пока нечего"
        "harvest":
            if state=="grown":
                game.add_crop(crop_type,1+int((int(game.tool_levels.harvest)-1)/2))
                state="tilled"
                growth=0
                _refresh()
                return "Урожай собран: +1"
            return "Урожай ещё не созрел"
        _:
            return "Нужен другой инструмент"
func _refresh() -> void:
    for child in visual.get_children(): child.queue_free()
    last_visual_stage = -1
    var prefix := "Carrot"
    if crop_type=="tomato": prefix="Tomato"
    elif crop_type=="pumpkin": prefix="Pumpkin"
    elif crop_type=="strawberry": prefix="BushBerries"
    elif crop_type=="corn": prefix="Corn"
    elif crop_type=="wheat": prefix="Wheat"
    if state=="seeded" or state=="watered" or state=="growing":
        var duration := maxf(0.1,float(get_meta("growth_duration",22.0)))
        var stage := clampi(int((growth/duration)*4.0)+1,1,4)
        if _add_crop_model("%s_%d.glb" % [prefix,stage],0.7):
            last_visual_stage=stage
            return
        last_visual_stage=stage
        _stem()
    elif state=="grown":
        if _add_crop_model("%s_Crop.glb" % prefix,0.7):
            last_visual_stage=4
            return
        for i in range(5):
            var leaf := MeshInstance3D.new()
            var mesh := SphereMesh.new()
            mesh.radius=0.16
            mesh.height=0.25
            leaf.mesh=mesh
            leaf.position=Vector3(cos(i*TAU/5)*0.22,0.3,sin(i*TAU/5)*0.22)
            leaf.scale=Vector3(0.75,1.35,0.75)
            leaf.material_override=_mat(Color(0.3,0.53,0.23))
            visual.add_child(leaf)
        var fruit := MeshInstance3D.new()
        var fm := SphereMesh.new()
        fm.radius=0.14
        fm.height=0.2
        fruit.mesh=fm
        fruit.position.y=0.18
        var fruit_color := Color(0.91,0.58,0.19)
        if crop_type=="tomato": fruit_color=Color(0.93,0.25,0.18)
        elif crop_type=="pumpkin": fruit_color=Color(0.95,0.42,0.12)
        elif crop_type=="strawberry": fruit_color=Color(0.85,0.13,0.24)
        fruit.material_override=_mat(fruit_color)
        visual.add_child(fruit)
        last_visual_stage=4

func _add_crop_model(file_name: String,model_scale: float) -> bool:
    var path="res://assets/crops/"+file_name
    if not ResourceLoader.exists(path): return false
    var packed=load(path) as PackedScene
    if packed==null: return false
    var model=packed.instantiate() as Node3D
    if model==null: return false
    model.scale=Vector3.ONE*model_scale
    visual.add_child(model)
    return true
func _stem() -> void:
    var stem := MeshInstance3D.new()
    var mesh := CylinderMesh.new()
    mesh.top_radius=0.025
    mesh.bottom_radius=0.04
    mesh.height=0.16
    stem.mesh=mesh
    stem.position.y=0.08
    stem.material_override=_mat(Color(0.37,0.57,0.25))
    visual.add_child(stem)
func _mat(color: Color) -> StandardMaterial3D:
    var mat := StandardMaterial3D.new()
    mat.albedo_color=color
    mat.roughness=0.95
    return mat

func get_save_data() -> Dictionary:
    return {"state":state,"crop_type":crop_type,"growth":growth,"growth_duration":float(get_meta("growth_duration",22.0))}
func apply_save_data(data: Dictionary) -> void:
    state = str(data.get("state","empty"))
    crop_type = str(data.get("crop_type","carrot"))
    growth = float(data.get("growth",0.0))
    set_meta("growth_duration",float(data.get("growth_duration",22.0)))
    soil.material_override = _mat(Color(0.23,0.16,0.1) if state!="empty" else Color(0.34,0.25,0.16))
    _refresh()
func water_from_rain() -> void:
    if state=="seeded" or state=="growing":
        state="watered"
