extends StaticBody3D
var cut := false
var grass_model: Node3D
func _ready() -> void:
    for i in range(9):
        var blade := MeshInstance3D.new()
        var mesh := BoxMesh.new()
        mesh.size=Vector3(0.045,0.42,0.045)
        blade.mesh=mesh
        blade.position=Vector3(randf_range(-0.3,0.3),0.21,randf_range(-0.3,0.3))
        blade.rotation.z=randf_range(-0.35,0.35)
        blade.material_override=_mat(Color(0.31+randf()*0.1,0.52+randf()*0.1,0.23))
        add_child(blade)
    var shape := BoxShape3D.new()
    shape.size=Vector3(0.78,0.22,0.78)
    var collision := CollisionShape3D.new()
    collision.shape=shape
    collision.position.y=0.1
    add_child(collision)
func use_tool(tool: String,game: Node) -> String:
    if tool!="mower": return "Для травы нужна газонокосилка"
    if cut: return "Здесь трава уже подстрижена"
    cut=true
    var tween=create_tween()
    for child in get_children():
        if child is MeshInstance3D:
            tween.parallel().tween_property(child,"scale:y",0.12,0.22)
    game.add_crop("grass",int(game.tool_levels.mower))
    return "Трава подстрижена: +1"
func _mat(color: Color) -> StandardMaterial3D:
    var mat := StandardMaterial3D.new()
    mat.albedo_color=color
    return mat
