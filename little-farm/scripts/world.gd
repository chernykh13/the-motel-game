extends RefCounted
const CropPlot=preload("res://scripts/crop_plot.gd")
const GrassPatch=preload("res://scripts/grass_patch.gd")
const Animal=preload("res://scripts/animal.gd")
static func build(root: Node3D, game: Node) -> void:
    var ground := StaticBody3D.new()
    ground.position.y=-0.12
    root.add_child(ground)
    var plane := MeshInstance3D.new()
    var pm := PlaneMesh.new()
    pm.size=Vector2(90,90)
    plane.mesh=pm
    plane.material_override=_mat(Color(0.39,0.54,0.3))
    ground.add_child(plane)
    var gs := BoxShape3D.new()
    gs.size=Vector3(90,0.2,90)
    var gc := CollisionShape3D.new()
    gc.shape=gs
    ground.add_child(gc)
    _box(root,Vector3(3.2,0.08,18),Vector3(0,-0.02,0),Color(0.66,0.56,0.39))
    _house(root)
    _fences(root)
    _trees(root)
    for row in range(3):
        for col in range(4):
            var plot=CropPlot.new()
            plot.position=Vector3(-2.2+col*1.55,0,-5.8+row*1.55)
            root.add_child(plot)
            game.crop_plots.append(plot)
    for i in range(24):
        var grass=GrassPatch.new()
        grass.position=Vector3(-7+(i%6),0,-4+int(i/6)*1.2)
        root.add_child(grass)
    _market(root)
    _decor(root)
    for i in range(3):
        var chicken=Animal.new()
        chicken.animal_type="chicken"
        chicken.position=Vector3(4+i*0.8,0,-4+i*0.7)
        root.add_child(chicken)
    var cow=Animal.new()
    cow.animal_type="cow"
    cow.position=Vector3(10,0,-5)
    root.add_child(cow)
    var sheep=Animal.new()
    sheep.animal_type="sheep"
    sheep.position=Vector3(8,0,-6.5)
    root.add_child(sheep)
static func _house(root: Node3D) -> void:
    if _add_asset(root,"buildings/house1.glb",Vector3(-7,0,1),Vector3.ONE,Vector3.ZERO):
        _add_box_collision(root,Vector3(5.2,3.0,4.4),Vector3(-7,1.5,1))
        return
    var h=Node3D.new()
    h.position=Vector3(-7,0,1)
    root.add_child(h)
    _box(h,Vector3(5.4,3.2,4.4),Vector3(0,1.6,0),Color(0.79,0.69,0.52))
    _box(h,Vector3(5.8,0.24,4.8),Vector3(0,3.1,0),Color(0.35,0.22,0.16))
    _box(h,Vector3(5.9,0.22,2.65),Vector3(0,3.72,0),Color(0.55,0.25,0.18),Vector3(0,0,0.42))
    _box(h,Vector3(5.9,0.22,2.65),Vector3(0,3.72,0),Color(0.55,0.25,0.18),Vector3(0,0,-0.42))
    _box(h,Vector3(1,2.1,0.12),Vector3(0,1.05,-2.22),Color(0.35,0.22,0.13))
    _box(h,Vector3(0.95,1.05,0.08),Vector3(-1.65,1.85,-2.25),Color(0.48,0.72,0.78))
    _box(h,Vector3(0.95,1.05,0.08),Vector3(1.65,1.85,-2.25),Color(0.48,0.72,0.78))
    _box(h,Vector3(6.2,0.18,1.6),Vector3(0,0.65,-3),Color(0.56,0.39,0.23))
static func _fences(root: Node3D) -> void:
    if ResourceLoader.exists("res://assets/fence.glb"):
        for i in range(7):
            var x=-7.0+i*2.1
            _add_asset(root,"fence.glb",Vector3(x,0,-8),Vector3.ONE,Vector3.ZERO)
            if i!=3: _add_asset(root,"fence.glb",Vector3(x,0,4.5),Vector3.ONE,Vector3.ZERO)
        for j in range(6):
            var z=-7.0+j*2.1
            _add_asset(root,"fence.glb",Vector3(-8,0,z),Vector3.ONE,Vector3(0,PI/2,0))
            _add_asset(root,"fence.glb",Vector3(7.6,0,z),Vector3.ONE,Vector3(0,PI/2,0))
        return
    for i in range(13):
        var x=-8.0+i*1.3
        _box(root,Vector3(0.12,0.8,0.12),Vector3(x,0.4,-8),Color(0.55,0.37,0.22))
        _box(root,Vector3(0.12,0.8,0.12),Vector3(x,0.4,4.5),Color(0.55,0.37,0.22))
    for z in range(-8,5):
        _box(root,Vector3(0.12,0.8,0.12),Vector3(-8,0.4,z),Color(0.55,0.37,0.22))
        _box(root,Vector3(0.12,0.8,0.12),Vector3(7.6,0.4,z),Color(0.55,0.37,0.22))
static func _trees(root: Node3D) -> void:
    var positions=[
        Vector3(-13,0,-8),Vector3(-15,0,0),Vector3(12,0,-8),Vector3(14,0,1),
        Vector3(10,0,9),Vector3(-12,0,10),Vector3(4,0,-15),Vector3(-16,0,-13),
        Vector3(-17,0,5),Vector3(16,0,-13),Vector3(17,0,5),Vector3(16,0,14),
        Vector3(-15,0,15),Vector3(4,0,-18),Vector3(-4,0,-18),Vector3(0,0,17),
        Vector3(7,0,16),Vector3(-7,0,16),Vector3(18,0,-6)
    ]
    var tree_files=[
        "nature/CommonTree_1.glb","nature/BirchTree_1.glb","nature/CommonTree_2.glb",
        "nature/BirchTree_2.glb","nature/CommonTree_3.glb","nature/BirchTree_3.glb"
    ]
    for i in range(positions.size()):
        var p: Vector3 = positions[i]
        var file_name: String = tree_files[i%tree_files.size()]
        var tree_scale := Vector3.ONE*(0.9 if i%2==0 else 1.05)
        if _add_asset(root,file_name,p,tree_scale,Vector3.ZERO):
            _add_box_collision(root,Vector3(0.45,2.1,0.45),p+Vector3(0,1.05,0))
        else:
            var tree=Node3D.new()
            tree.position=p
            root.add_child(tree)
            _cylinder(tree,0.22,0.3,2.4,Vector3(0,1.2,0),Color(0.36,0.22,0.12))
            _sphere(tree,1.25,Vector3(0,3,0),Color(0.27,0.46,0.24))
            _sphere(tree,0.85,Vector3(-0.55,3.35,0.18),Color(0.35,0.55,0.28))
            _sphere(tree,0.92,Vector3(0.55,3.28,-0.15),Color(0.31,0.51,0.25))
    _add_asset(root,"nature/Bush_1.glb",Vector3(-4,0,4),Vector3.ONE*0.85)
    _add_asset(root,"nature/Bush_2.glb",Vector3(3,0,4),Vector3.ONE*0.8)
    _add_asset(root,"nature/Flowers.glb",Vector3(-2,0,3),Vector3.ONE*0.65)
static func _market(root: Node3D) -> void:
    var stall=StaticBody3D.new()
    stall.position=Vector3(5.5,0,1)
    stall.add_to_group("market")
    root.add_child(stall)
    var shape=BoxShape3D.new()
    shape.size=Vector3(2.5,2,1)
    var col=CollisionShape3D.new()
    col.shape=shape
    col.position.y=1
    stall.add_child(col)
    _box(stall,Vector3(2.6,0.22,1.2),Vector3(0,1.5,0),Color(0.66,0.36,0.2))
    _box(stall,Vector3(2.8,0.18,1.5),Vector3(0,2.35,0),Color(0.77,0.45,0.25))
    var sign=Label3D.new()
    sign.text="FARM MARKET · E"
    sign.position=Vector3(0,2.8,-0.62)
    sign.font_size=42
    sign.modulate=Color(1,0.88,0.62)
    stall.add_child(sign)
static func _box(parent: Node3D,size: Vector3,pos: Vector3,color: Color,rot: Vector3=Vector3.ZERO) -> void:
    var mesh=BoxMesh.new()
    mesh.size=size
    var node=MeshInstance3D.new()
    node.mesh=mesh
    node.position=pos
    node.rotation=rot
    node.material_override=_mat(color)
    parent.add_child(node)
static func _sphere(parent: Node3D,radius: float,pos: Vector3,color: Color) -> void:
    var mesh=SphereMesh.new()
    mesh.radius=radius
    mesh.height=radius*2
    var node=MeshInstance3D.new()
    node.mesh=mesh
    node.position=pos
    node.material_override=_mat(color)
    parent.add_child(node)
static func _cylinder(parent: Node3D,top: float,bottom: float,height: float,pos: Vector3,color: Color) -> void:
    var mesh=CylinderMesh.new()
    mesh.top_radius=top
    mesh.bottom_radius=bottom
    mesh.height=height
    var node=MeshInstance3D.new()
    node.mesh=mesh
    node.position=pos
    node.material_override=_mat(color)
    parent.add_child(node)
static func _mat(color: Color) -> StandardMaterial3D:
    var mat=StandardMaterial3D.new()
    mat.albedo_color=color
    mat.roughness=0.92
    return mat

static func _decor(root: Node3D) -> void:
    # A small pond and stepping stones make the yard feel lived in.
    var water := MeshInstance3D.new()
    var water_mesh := CylinderMesh.new()
    water_mesh.top_radius=2.3
    water_mesh.bottom_radius=2.3
    water_mesh.height=0.08
    water.mesh=water_mesh
    water.position=Vector3(12,-0.01,10)
    water.material_override=_mat(Color(0.34,0.62,0.67,0.82))
    root.add_child(water)
    for i in range(8):
        var stone := MeshInstance3D.new()
        var sm := CylinderMesh.new()
        sm.top_radius=0.35
        sm.bottom_radius=0.4
        sm.height=0.16
        stone.mesh=sm
        stone.position=Vector3(-1.7+i*0.55,-0.01,7.5+sin(i*0.7)*0.25)
        stone.material_override=_mat(Color(0.58,0.57,0.49))
        root.add_child(stone)
    # Flower beds beside the porch.
    for i in range(7):
        _sphere(root,0.13,Vector3(-10.2+i*0.42,0.18,-2.5),Color(0.86,0.56+0.04*(i%2),0.62))
        _sphere(root,0.08,Vector3(-10.2+i*0.42,0.28,-2.5),Color(0.95,0.78,0.38))
    # Detailed low-poly farm buildings from the CC0 asset pack.
    if _add_asset(root,"buildings/farm.glb",Vector3(10,0,-8),Vector3.ONE,Vector3(0,PI,0)):
        _add_box_collision(root,Vector3(3.2,2.4,2.8),Vector3(10,1.2,-8))
    else:
        _box(root,Vector3(3.2,2.4,2.8),Vector3(10,1.2,-8),Color(0.63,0.48,0.32))
        _box(root,Vector3(3.5,0.2,3.0),Vector3(10,2.45,-8),Color(0.43,0.24,0.17))
    if _add_asset(root,"buildings/building1_small.glb",Vector3(4.5,0,-7),Vector3.ONE,Vector3.ZERO):
        _add_box_collision(root,Vector3(2.0,1.6,2.0),Vector3(4.5,0.8,-7))
    if _add_asset(root,"buildings/building2_small.glb",Vector3(13,0,-6),Vector3.ONE,Vector3.ZERO):
        _add_box_collision(root,Vector3(1.4,3.0,1.4),Vector3(13,1.5,-6))
    if _add_asset(root,"buildings/windmill.glb",Vector3(-14,0,-9),Vector3.ONE,Vector3(0,PI/2,0)):
        _add_box_collision(root,Vector3(1.5,4.0,1.5),Vector3(-14,2.0,-9))
    _add_asset(root,"nature/Flowers.glb",Vector3(11,0,7),Vector3(0.35,0.35,0.35),Vector3(0,PI/2,0))
    _box(root,Vector3(0.9,0.65,0.75),Vector3(7.6,0.32,-1.2),Color(0.55,0.34,0.19))
    _box(root,Vector3(0.9,0.65,0.75),Vector3(8.5,0.32,-1.2),Color(0.66,0.43,0.24))
    _cylinder(root,0.35,0.38,0.9,Vector3(6.8,0.45,-2.0),Color(0.48,0.31,0.2))

    # A quiet seating corner and warm lanterns give the farm a lived-in scale.
    _box(root,Vector3(1.7,0.12,0.48),Vector3(9.1,0.55,5.6),Color(0.48,0.29,0.17))
    _box(root,Vector3(1.7,0.12,0.18),Vector3(9.1,0.92,5.78),Color(0.55,0.35,0.21))
    for x in [8.4,9.8]:
        _box(root,Vector3(0.12,0.5,0.12),Vector3(x,0.25,5.6),Color(0.36,0.23,0.14))
    for pos in [Vector3(2.6,0,5.5),Vector3(7.5,0,4.0),Vector3(-11,0,5.2)]:
        _cylinder(root,0.055,0.075,2.05,pos+Vector3(0,1.02,0),Color(0.33,0.25,0.17))
        var lantern := MeshInstance3D.new()
        var lantern_mesh := SphereMesh.new()
        lantern_mesh.radius = 0.16
        lantern_mesh.height = 0.24
        lantern.mesh = lantern_mesh
        lantern.position = pos+Vector3(0,2.08,0)
        var glow := StandardMaterial3D.new()
        glow.albedo_color = Color(1.0,0.78,0.43)
        glow.emission_enabled = true
        glow.emission = Color(1.0,0.62,0.27)
        glow.emission_energy_multiplier = 0.55
        lantern.material_override = glow
        root.add_child(lantern)
    # Crates, barrels and scattered flowers break up empty ground without heavy geometry.
    for i in range(4):
        _box(root,Vector3(0.65,0.52,0.62),Vector3(7.6+float(i%2)*0.7,0.26,-0.1-float(i/2)*0.66),Color(0.55+float(i%2)*0.06,0.36,0.2))
    _cylinder(root,0.28,0.31,0.8,Vector3(4.0,0.4,-1.9),Color(0.48,0.3,0.18))
    _cylinder(root,0.28,0.31,0.8,Vector3(4.65,0.4,-1.9),Color(0.56,0.36,0.2))
    for i in range(8):
        var flower_pos := Vector3(-11.0+float(i%4)*0.5,0,6.2+float(i/4)*0.55)
        _add_asset(root,"nature/Flowers.glb",flower_pos,Vector3.ONE*0.42,Vector3(0,float(i)*0.55,0))
static func add_expansion(root: Node3D, game: Node) -> void:
    for row in range(2):
        for col in range(4):
            var plot=CropPlot.new()
            plot.position=Vector3(11.0+col*1.55,0,-2.2+row*1.55)
            root.add_child(plot)
            game.crop_plots.append(plot)
    for i in range(5):
        _box(root,Vector3(0.12,0.72,0.12),Vector3(10.3+i*1.55,0.36,-3.1),Color(0.55,0.37,0.22))
static func add_greenhouse(root: Node3D, game: Node) -> void:
    var house=Node3D.new()
    house.position=Vector3(18,0,-10)
    root.add_child(house)
    var glass=StandardMaterial3D.new()
    glass.albedo_color=Color(0.55,0.77,0.75,0.48)
    glass.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
    glass.roughness=0.25
    var walls=MeshInstance3D.new()
    var wall_mesh=BoxMesh.new()
    wall_mesh.size=Vector3(8,3.0,6)
    walls.mesh=wall_mesh
    walls.position.y=1.5
    walls.material_override=glass
    house.add_child(walls)
    _box(house,Vector3(8.4,0.18,6.4),Vector3(0,3.15,0),Color(0.48,0.59,0.52))
    for row in range(2):
        for col in range(3):
            var plot=CropPlot.new()
            plot.position=Vector3(-2.2+col*1.55,0,-1.2+row*1.55)
            house.add_child(plot)
            game.crop_plots.append(plot)
    for x in [-3.8,3.8]:
        _box(house,Vector3(0.16,3.2,0.16),Vector3(x,1.6,-2.8),Color(0.48,0.39,0.26))
        _box(house,Vector3(0.16,3.2,0.16),Vector3(x,1.6,2.8),Color(0.48,0.39,0.26))

static func _add_asset(parent: Node3D,file_name: String,pos: Vector3,asset_scale: Vector3=Vector3.ONE,rot: Vector3=Vector3.ZERO) -> bool:
    var path="res://assets/"+file_name
    if not ResourceLoader.exists(path): return false
    var packed=load(path) as PackedScene
    if packed==null: return false
    var model=packed.instantiate() as Node3D
    if model==null: return false
    model.position=pos
    model.scale=asset_scale
    model.rotation=rot
    parent.add_child(model)
    return true

static func _add_box_collision(root: Node3D,size: Vector3,pos: Vector3) -> void:
    var body=StaticBody3D.new()
    body.position=pos
    var shape=BoxShape3D.new()
    shape.size=size
    var collision=CollisionShape3D.new()
    collision.shape=shape
    body.add_child(collision)
    root.add_child(body)
