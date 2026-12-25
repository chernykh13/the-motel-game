extends StaticBody3D

var animal_type := "chicken"
var phase := 0.0
var origin := Vector3.ZERO
var body: MeshInstance3D
var model_root: Node3D
var product_cooldown := 0.0
var product_regen_time := 45.0

func _ready() -> void:
    add_to_group("livestock")
    origin = position
    phase = randf() * TAU
    var collider := CollisionShape3D.new()
    var shape := BoxShape3D.new()
    shape.size = Vector3(1.0,1.0,0.9) if animal_type != "chicken" else Vector3(0.7,0.7,0.7)
    collider.shape = shape
    collider.position.y = 0.45
    add_child(collider)
    if _load_model():
        return
    _build_fallback_animal()

func _build_fallback_animal() -> void:
    var body_mesh := SphereMesh.new()
    body_mesh.radius = 0.32 if animal_type == "chicken" else 0.48
    body_mesh.height = body_mesh.radius * 2.0
    body = MeshInstance3D.new()
    body.mesh = body_mesh
    body.scale = Vector3(1.2,0.85,0.95) if animal_type == "chicken" else Vector3(1.65,1.15,1.0)
    body.position.y = 0.42 if animal_type == "chicken" else 0.62
    var body_color := Color(0.93,0.91,0.82)
    if animal_type == "cow":
        body_color = Color(0.88,0.86,0.78)
    elif animal_type == "sheep":
        body_color = Color(0.9,0.87,0.75)
    body.material_override = _mat(body_color)
    add_child(body)

    var head_size := 0.14 if animal_type == "chicken" else 0.23
    var head := _orb(head_size,body_color,Vector3(0,0.52,-0.32) if animal_type == "chicken" else Vector3(0,0.85,-0.52))
    if animal_type == "sheep":
        head.material_override = _mat(Color(0.43,0.34,0.28))
    add_child(head)

    for side in [-1.0,1.0]:
        var eye := _orb(0.035 if animal_type == "chicken" else 0.045,Color(0.08,0.07,0.06),
            Vector3(side*0.095,0.56,-0.445) if animal_type == "chicken" else Vector3(side*0.15,0.91,-0.69))
        add_child(eye)

    if animal_type == "chicken":
        var beak := MeshInstance3D.new()
        var bm := BoxMesh.new()
        bm.size = Vector3(0.09,0.06,0.12)
        beak.mesh = bm
        beak.position = Vector3(0,0.49,-0.44)
        beak.material_override = _mat(Color(0.95,0.55,0.16))
        add_child(beak)
        var comb := _orb(0.07,Color(0.78,0.18,0.16),Vector3(0,0.7,-0.29))
        add_child(comb)
        for side in [-1.0,1.0]:
            var wing := _orb(0.17,Color(0.83,0.8,0.7),Vector3(side*0.22,0.44,-0.02))
            wing.scale = Vector3(0.55,0.7,1.0)
            add_child(wing)
            _leg(Vector3(side*0.11,0.08,-0.01),Color(0.83,0.48,0.16))
    elif animal_type == "sheep":
        for i in range(8):
            var angle := float(i) * TAU / 8.0
            var puff := _orb(0.22,Color(0.95,0.92,0.83),Vector3(cos(angle)*0.34,0.72,sin(angle)*0.3))
            puff.scale = Vector3(1.0,1.0,0.9)
            add_child(puff)
        for x in [-0.24,0.24]:
            for z in [-0.24,0.24]:
                _leg(Vector3(x,0.12,z),Color(0.39,0.31,0.25))
    else:
        for x in [-0.16,0.16]:
            var horn := MeshInstance3D.new()
            var hm := CylinderMesh.new()
            hm.top_radius = 0.0
            hm.bottom_radius = 0.055
            hm.height = 0.24
            horn.mesh = hm
            horn.position = Vector3(x,1.08,-0.5)
            horn.material_override = _mat(Color(0.85,0.78,0.58))
            add_child(horn)
        for x in [-0.45,0.45]:
            for z in [-0.28,0.28]:
                _leg(Vector3(x,0.16,z),Color(0.68,0.64,0.55))

func _orb(radius: float,color: Color,pos: Vector3) -> MeshInstance3D:
    var node := MeshInstance3D.new()
    var mesh := SphereMesh.new()
    mesh.radius = radius
    mesh.height = radius * 2.0
    node.mesh = mesh
    node.position = pos
    node.material_override = _mat(color)
    return node

func _leg(pos: Vector3,color: Color) -> void:
    var node := MeshInstance3D.new()
    var mesh := CylinderMesh.new()
    mesh.top_radius = 0.035
    mesh.bottom_radius = 0.045
    mesh.height = 0.28
    node.mesh = mesh
    node.position = pos
    node.material_override = _mat(color)
    add_child(node)

func _process(delta: float) -> void:
    phase += delta * (0.2 if animal_type == "cow" else 0.28)
    if product_cooldown > 0.0:
        product_cooldown = maxf(0.0,product_cooldown-delta)
    position.x = origin.x + sin(phase) * 0.55
    position.z = origin.z + cos(phase*0.7) * 0.4
    rotation.y = atan2(cos(phase)*0.6,-sin(phase*0.7)*0.4)
    if body:
        body.position.y = (0.42 if animal_type == "chicken" else 0.62) + absf(sin(phase*4.0))*0.025
    if model_root:
        model_root.position.y = absf(sin(phase*3.0))*0.018

func interact(game: Node) -> void:
    if product_cooldown > 0.0:
        game.hud.toast("Животное отдыхает. Подойди чуть позже.")
        return
    if int(game.inventory.grass) <= 0:
        game.hud.toast("Животное голодное. Накоси травы.")
        return
    game.inventory.grass -= 1
    var product := "eggs"
    var label := "яйцо"
    if animal_type == "cow":
        product = "milk"
        label = "молоко"
    elif animal_type == "sheep":
        product = "wool"
        label = "шерсть"
    game.inventory[product] = int(game.inventory.get(product,0)) + 1
    product_cooldown = product_regen_time
    game.play_sound("animal")
    game.hud.toast("Животное накормлено: получено %s" % label)
    game.hud.refresh()

func get_save_data() -> Dictionary:
    return {"product_cooldown":product_cooldown}

func apply_save_data(data: Dictionary) -> void:
    product_cooldown = clampf(float(data.get("product_cooldown",0.0)),0.0,product_regen_time)

func _mat(color: Color) -> StandardMaterial3D:
    var mat := StandardMaterial3D.new()
    mat.albedo_color = color
    mat.roughness = 0.94
    return mat

func _load_model() -> bool:
    if animal_type != "cow":
        return false
    var path := "res://assets/animals/cow.glb"
    if not ResourceLoader.exists(path):
        return false
    var packed := load(path) as PackedScene
    if packed == null:
        return false
    model_root = packed.instantiate() as Node3D
    if model_root == null:
        return false
    model_root.scale = Vector3.ONE * 0.78
    add_child(model_root)
    var animation_player := model_root.find_child("AnimationPlayer",true,false) as AnimationPlayer
    if animation_player:
        var animations := animation_player.get_animation_list()
        var played_idle := false
        for animation_name in animations:
            if animation_name.to_lower().contains("idle"):
                animation_player.play(animation_name)
                played_idle = true
                break
        if not played_idle and animations.size() > 0:
            animation_player.play(animations[0])
    return true
