extends StaticBody3D
var state := "empty"
var crop_type := "carrot"
var growth := 0.0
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
        if growth>=maxf(8.0,22.0-(int(get_meta("water_level",1))-1)*3):
            state = "grown"
            _refresh()
func use_tool(tool: String,game: Node) -> String:
    match tool:
        "hoe":
            if state=="empty":
                state="tilled"
                soil.material_override=_mat(Color(0.23,0.16,0.1))
                return "Почва подготовлена"
            return "Грядка уже обработана"
        "seed":
            if state=="tilled" and int(game.inventory.seeds)>0:
                game.inventory.seeds-=1
                crop_type=["carrot","tomato","pumpkin","strawberry"][randi()%4]
                state="seeded"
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
                game.add_crop(crop_type)
                state="tilled"
                growth=0
                _refresh()
                return "Урожай собран: +1"
            return "Урожай ещё не созрел"
        _:
            return "Нужен другой инструмент"
func _refresh() -> void:
    for child in visual.get_children(): child.queue_free()
    if state=="seeded" or state=="watered" or state=="growing":
        _stem()
    elif state=="grown":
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
    return {"state":state,"crop_type":crop_type,"growth":growth}
func apply_save_data(data: Dictionary) -> void:
    state = str(data.get("state","empty"))
    crop_type = str(data.get("crop_type","carrot"))
    growth = float(data.get("growth",0.0))
    soil.material_override = _mat(Color(0.23,0.16,0.1) if state!="empty" else Color(0.34,0.25,0.16))
    _refresh()
