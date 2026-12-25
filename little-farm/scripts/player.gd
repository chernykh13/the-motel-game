extends CharacterBody3D
var game: Node
var pitch := 0.0
var bob := 0.0
var swing_time := 0.0
var hands: Node3D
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
    var camera := Camera3D.new()
    camera.name = "Camera3D"
    camera.current = true
    camera.fov = 78
    head.add_child(camera)
    hands = Node3D.new()
    hands.position = Vector3(0.34,-0.31,-0.48)
    camera.add_child(hands)
    _make_hands()
func _make_hands() -> void:
    var sleeve := _box(Vector3(0.18,0.22,0.42),Color(0.82,0.78,0.61))
    sleeve.position = Vector3(0.03,-0.06,0.08)
    hands.add_child(sleeve)
    var hand := _sphere(0.105,Color(0.83,0.61,0.43))
    hand.position = Vector3(-0.02,-0.14,-0.12)
    hands.add_child(hand)
    _make_tool("hoe")
func _make_tool(tool: String) -> void:
    for child in hands.get_children():
        if child.name.begins_with("Tool"): child.queue_free()
    var shaft := _box(Vector3(0.045,0.055,0.68),Color(0.46,0.28,0.14))
    shaft.name = "ToolShaft"
    shaft.position = Vector3(-0.02,-0.04,-0.46)
    hands.add_child(shaft)
    var head: MeshInstance3D
    match tool:
        "water": head = _sphere(0.17,Color(0.64,0.77,0.82))
        "mower": head = _box(Vector3(0.35,0.14,0.24),Color(0.86,0.48,0.22))
        "seed": head = _sphere(0.1,Color(0.72,0.56,0.27))
        "harvest": head = _box(Vector3(0.28,0.025,0.12),Color(0.77,0.79,0.72))
        _: head = _box(Vector3(0.36,0.045,0.13),Color(0.63,0.66,0.68))
    head.name = "ToolHead"
    head.position = Vector3(-0.02,-0.02,-0.78)
    hands.add_child(head)
func _physics_process(delta: float) -> void:
    if not is_on_floor(): velocity.y -= 19*delta
    else: velocity.y = -0.2
    var x := float(Input.is_key_pressed(KEY_D))-float(Input.is_key_pressed(KEY_A))
    var z := float(Input.is_key_pressed(KEY_S))-float(Input.is_key_pressed(KEY_W))
    var input_dir := Vector2(x,z).normalized()
    var direction := (global_transform.basis*Vector3(input_dir.x,0,input_dir.y)).normalized()
    var speed := 6.0 if Input.is_key_pressed(KEY_SHIFT) else 4.2
    velocity.x = move_toward(velocity.x,direction.x*speed,18*delta)
    velocity.z = move_toward(velocity.z,direction.z*speed,18*delta)
    move_and_slide()
    bob += delta*(12 if input_dir.length()>0.1 else 3)
    hands.position.y = -0.31+sin(bob)*(0.012 if input_dir.length()>0.1 else 0.003)
    if swing_time > 0:
        swing_time -= delta
        hands.rotation.x = sin((0.25-swing_time)/0.25*PI)*0.48
    else:
        hands.rotation.x = 0
func _unhandled_input(event: InputEvent) -> void:
    if event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
        rotate_y(-event.relative.x*0.0022)
        pitch = clampf(pitch-event.relative.y*0.0022,-1.35,1.35)
        $Head.rotation.x = pitch
    if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
        if game:
            swing_time = 0.25
            game.perform_tool_action()
    if event is InputEventKey and event.pressed and not event.echo and event.keycode>=KEY_1 and event.keycode<=KEY_5:
        var tools := ["hoe","seed","water","harvest","mower"]
        game.selected_tool = tools[event.keycode-KEY_1]
        _make_tool(game.selected_tool)
        if game.hud: game.hud.refresh()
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
    mesh.height = radius*2
    var node := MeshInstance3D.new()
    node.mesh = mesh
    node.material_override = _mat(color)
    return node
func _mat(color: Color) -> StandardMaterial3D:
    var mat := StandardMaterial3D.new()
    mat.albedo_color = color
    mat.roughness = 0.88
    return mat
