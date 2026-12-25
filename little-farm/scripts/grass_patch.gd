extends StaticBody3D
var cut := false
func _ready() -> void:
    var mesh := BoxMesh.new()
    mesh.size=Vector3(0.78,0.18,0.78)
    var node := MeshInstance3D.new()
    node.mesh=mesh
    node.position.y=0.09
    node.material_override=_mat(Color(0.38,0.58,0.28))
    add_child(node)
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
    for child in get_children():
        if child is MeshInstance3D:
            child.scale.y=0.08
            child.material_override=_mat(Color(0.55,0.67,0.36))
    game.add_crop("grass")
    return "Трава подстрижена: +1"
func _mat(color: Color) -> StandardMaterial3D:
    var mat := StandardMaterial3D.new()
    mat.albedo_color=color
    return mat
