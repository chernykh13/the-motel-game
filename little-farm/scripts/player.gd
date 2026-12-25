extends CharacterBody3D

var game: Node
var pitch := 0.0
var bob := 0.0
var swing_time := 0.0
var step_timer := 0.0
var hands: Node3D
var camera: Camera3D

func _ready() -> void:
    var shape := CapsuleShape3D.new()
    shape.radius = 0.34
    shape.height = 1.75
    var collider := CollisionShape3D.new()
    collider.shape = shape
    collider.position.y = 0.88
    add_child(collider)
    var head := Node3D.new()
    head.name = "Head"
    head.position.y = 1.58
    add_child(head)
    camera = Camera3D.new()
    camera.name = "Camera3D"
    camera.current = true
    camera.fov = 78.0
    camera.near = 0.08
    head.add_child(camera)
    hands = Node3D.new()
    hands.position = Vector3(0.34,-0.31,-0.48)
    camera.add_child(hands)
    _make_hands()
    _make_tool("hoe")

func _make_hands() -> void:
    var left_sleeve := _box(Vector3(0.16,0.19,0.38),Color(0.72,0.68,0.54))
    left_sleeve.position = Vector3(-0.31,-0.1,0.12)
    left_sleeve.rotation.z = -0.25
    hands.add_child(left_sleeve)
    var left_hand := _sphere(0.09,Color(0.83,0.61,0.43))
    left_hand.position = Vector3(-0.31,-0.22,-0.14)
    hands.add_child(left_hand)
    var sleeve := _box(Vector3(0.18,0.22,0.42),Color(0.82,0.78,0.61))
    sleeve.position = Vector3(0.03,-0.06,0.08)
    sleeve.rotation.z = -0.12
    hands.add_child(sleeve)
    var hand := _sphere(0.105,Color(0.83,0.61,0.43))
    hand.position = Vector3(-0.02,-0.14,-0.12)
    hands.add_child(hand)

func _make_tool(tool: String) -> void:
    for child in hands.get_children():
        if child.name.begins_with("Tool"):
            child.queue_free()
    var shaft_node := MeshInstance3D.new()
    shaft_node.name = "ToolShaft"
    var shaft_mesh := CylinderMesh.new()
    shaft_mesh.top_radius = 0.023
    shaft_mesh.bottom_radius = 0.035
    shaft_mesh.height = 0.68
    shaft_node.mesh = shaft_mesh
    shaft_node.rotation.x = PI * 0.5
    shaft_node.position = Vector3(-0.02,-0.04,-0.46)
    shaft_node.material_override = _mat(Color(0.46,0.28,0.14))
    hands.add_child(shaft_node)
    match tool:
        "water":
            var can := _box(Vector3(0.28,0.19,0.24),Color(0.55,0.72,0.76))
            can.name = "ToolCan"
            can.position = Vector3(-0.02,-0.02,-0.78)
            hands.add_child(can)
            var spout := _box(Vector3(0.1,0.08,0.3),Color(0.59,0.75,0.79))
            spout.name = "ToolSpout"
            spout.position = Vector3(0.12,0.02,-0.9)
            spout.rotation.x = -0.18
            hands.add_child(spout)
        "mower":
            var housing := _box(Vector3(0.36,0.15,0.27),Color(0.78,0.27,0.18))
            housing.name = "ToolMower"
            housing.position = Vector3(-0.02,-0.08,-0.79)
            hands.add_child(housing)
            for x in [-0.16,0.16]:
                var wheel := _sphere(0.075,Color(0.12,0.14,0.12))
                wheel.name = "ToolWheel"
                wheel.position = Vector3(x,-0.16,-0.78)
                hands.add_child(wheel)
        "seed":
            var pouch := _box(Vector3(0.25,0.25,0.12),Color(0.7,0.53,0.25))
            pouch.name = "ToolSeedBag"
            pouch.position = Vector3(-0.02,-0.03,-0.78)
            hands.add_child(pouch)
        "harvest":
            var blade := _box(Vector3(0.28,0.035,0.13),Color(0.75,0.79,0.79))
            blade.name = "ToolBlade"
            blade.position = Vector3(0.0,-0.02,-0.82)
            blade.rotation.y = -0.28
            hands.add_child(blade)
        _:
            var blade := _box(Vector3(0.36,0.045,0.13),Color(0.63,0.66,0.68))
            blade.name = "ToolHead"
            blade.position = Vector3(-0.02,-0.02,-0.78)
            hands.add_child(blade)

func _physics_process(delta: float) -> void:
    if game and (not game.has_started or game.is_paused or (game.hud and game.hud.is_market_open())):
        velocity = Vector3.ZERO
        return
    if not is_on_floor():
        velocity.y -= 19.0 * delta
    else:
        velocity.y = -0.2
    var x := float(Input.is_key_pressed(KEY_D)) - float(Input.is_key_pressed(KEY_A))
    var z := float(Input.is_key_pressed(KEY_S)) - float(Input.is_key_pressed(KEY_W))
    var input_dir := Vector2(x,z).normalized()
    var direction := (global_transform.basis * Vector3(input_dir.x,0,input_dir.y)).normalized()
    var sprinting := Input.is_key_pressed(KEY_SHIFT)
    var speed := 6.0 if sprinting else 4.2
    velocity.x = move_toward(velocity.x,direction.x*speed,18.0*delta)
    velocity.z = move_toward(velocity.z,direction.z*speed,18.0*delta)
    move_and_slide()
    var walking := input_dir.length() > 0.1 and is_on_floor()
    bob += delta * (12.0 if walking else 3.0)
    hands.position.y = -0.31 + sin(bob) * (0.012 if walking else 0.003)
    if walking:
        step_timer -= delta
        if step_timer <= 0.0:
            if game:
                game.play_sound("footstep")
            step_timer = 0.48 if sprinting else 0.62
    else:
        step_timer = 0.0
    if swing_time > 0.0:
        swing_time -= delta
        hands.rotation.x = sin((0.25-swing_time)/0.25*PI) * 0.48
    else:
        hands.rotation.x = 0.0

func _unhandled_input(event: InputEvent) -> void:
    if game and (not game.has_started or game.is_paused or (game.hud and game.hud.is_market_open())):
        return
    if event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
        rotate_y(-event.relative.x * 0.0022)
        pitch = clampf(pitch-event.relative.y*0.0022,-1.35,1.35)
        $Head.rotation.x = pitch
    if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
        if game and not game.is_paused:
            swing_time = 0.25
            game.perform_tool_action()
    if event is InputEventKey and event.pressed and not event.echo and event.keycode >= KEY_1 and event.keycode <= KEY_5 and game:
        var tools := ["hoe","seed","water","harvest","mower"]
        game.selected_tool = tools[event.keycode-KEY_1]
        _make_tool(game.selected_tool)
        if game.hud:
            game.hud.refresh()

func _box(size: Vector3,color: Color) -> MeshInstance3D:
    var mesh := BoxMesh.new()
    mesh.size = size
    var node := MeshInstance3D.new()
    node.mesh = mesh
    node.material_override = _mat(color)
    return node

func _sphere(radius: float,color: Color) -> MeshInstance3D:
    var mesh := SphereMesh.new()
    mesh.radius = radius
    mesh.height = radius * 2.0
    var node := MeshInstance3D.new()
    node.mesh = mesh
    node.material_override = _mat(color)
    return node

func _mat(color: Color) -> StandardMaterial3D:
    var mat := StandardMaterial3D.new()
    mat.albedo_color = color
    mat.roughness = 0.88
    return mat
