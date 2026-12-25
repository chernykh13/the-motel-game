extends StaticBody3D
var animal_type := "chicken"
var phase := 0.0
var origin := Vector3.ZERO
var body: MeshInstance3D
var model_root: Node3D
func _ready() -> void:
    origin=position
    phase=randf()*TAU
    var collider := CollisionShape3D.new()
    var shape := BoxShape3D.new()
    shape.size=Vector3(1.0,1.0,0.9) if animal_type!="chicken" else Vector3(0.7,0.7,0.7)
    collider.shape=shape
    collider.position.y=0.45
    add_child(collider)
    if _load_model():
        return
    var mesh := SphereMesh.new()
    mesh.radius=0.32 if animal_type=="chicken" else 0.48
    mesh.height=mesh.radius*2.0
    body=MeshInstance3D.new()
    body.mesh=mesh
    body.scale=Vector3(1.2,0.85,0.95) if animal_type=="chicken" else Vector3(1.65,1.15,1.0)
    body.position.y=0.42 if animal_type=="chicken" else 0.62
    var body_color := Color(0.93,0.91,0.82)
    if animal_type=="cow": body_color=Color(0.88,0.86,0.78)
    elif animal_type=="sheep": body_color=Color(0.9,0.87,0.75)
    body.material_override=_mat(body_color)
    add_child(body)
    var head_mesh := SphereMesh.new()
    head_mesh.radius=0.14 if animal_type=="chicken" else 0.23
    head_mesh.height=head_mesh.radius*2.0
    var head := MeshInstance3D.new()
    head.mesh=head_mesh
    head.position=Vector3(0,0.52,-0.32) if animal_type=="chicken" else Vector3(0,0.85,-0.52)
    head.material_override=_mat(body_color)
    add_child(head)
    if animal_type=="chicken":
        var beak := MeshInstance3D.new()
        var bm := BoxMesh.new()
        bm.size=Vector3(0.09,0.06,0.12)
        beak.mesh=bm
        beak.position=Vector3(0,0.49,-0.44)
        beak.material_override=_mat(Color(0.95,0.55,0.16))
        add_child(beak)
    elif animal_type=="cow":
        for x in [-0.16,0.16]:
            var horn := MeshInstance3D.new()
            var hm := CylinderMesh.new()
            hm.top_radius=0.0
            hm.bottom_radius=0.055
            hm.height=0.24
            horn.mesh=hm
            horn.position=Vector3(x,1.08,-0.5)
            horn.material_override=_mat(Color(0.85,0.78,0.58))
            add_child(horn)
func _process(delta: float) -> void:
    phase+=delta*(0.2 if animal_type=="cow" else 0.28)
    position.x=origin.x+sin(phase)*0.55
    position.z=origin.z+cos(phase*0.7)*0.4
    rotation.y=atan2(cos(phase)*0.6,-sin(phase*0.7)*0.4)
    if body: body.position.y=(0.42 if animal_type=="chicken" else 0.62)+absf(sin(phase*4))*0.025
    if model_root: model_root.position.y=absf(sin(phase*3))*0.018
func interact(game: Node) -> void:
    if int(game.inventory.grass)<=0:
        game.hud.toast("Животное голодное. Накоси травы.")
        return
    game.inventory.grass-=1
    var product := "eggs"
    var label := "яйцо"
    if animal_type=="cow":
        product="milk"
        label="молоко"
    elif animal_type=="sheep":
        product="wool"
        label="шерсть"
    game.inventory[product]=int(game.inventory.get(product,0))+1
    game.hud.toast("Животное накормлено: получено %s" % label)
    game.hud.refresh()
func _mat(color: Color) -> StandardMaterial3D:
    var mat := StandardMaterial3D.new()
    mat.albedo_color=color
    mat.roughness=0.94
    return mat

func _load_model() -> bool:
    var file_name := "chicken.glb"
    var model_scale := 0.72
    if animal_type=="cow":
        file_name="cow.glb"
        model_scale=0.78
    elif animal_type=="sheep":
        file_name="sheep.glb"
        model_scale=0.78
    var path="res://assets/"+file_name
    if not ResourceLoader.exists(path): return false
    var packed=load(path) as PackedScene
    if packed==null: return false
    model_root=packed.instantiate() as Node3D
    if model_root==null: return false
    model_root.scale=Vector3.ONE*model_scale
    add_child(model_root)
    var animation_player=model_root.find_child("AnimationPlayer",true,false) as AnimationPlayer
    if animation_player:
        var animations=animation_player.get_animation_list()
        var played_idle := false
        for animation_name in animations:
            if animation_name.to_lower().contains("idle"):
                animation_player.play(animation_name)
                played_idle = true
                break
        if not played_idle and animal_type=="chicken" and animations.size()>0:
            animation_player.play(animations[0])
    return true
