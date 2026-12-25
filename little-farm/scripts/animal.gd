extends Node3D
var phase := 0.0
var origin := Vector3.ZERO
var body: MeshInstance3D
func _ready() -> void:
    origin=position
    phase=randf()*TAU
    var mesh := SphereMesh.new()
    mesh.radius=0.28
    mesh.height=0.42
    body=MeshInstance3D.new()
    body.mesh=mesh
    body.scale=Vector3(1.25,0.82,0.9)
    body.position.y=0.34
    body.material_override=_mat(Color(0.93,0.91,0.82))
    add_child(body)
    var head_mesh := SphereMesh.new()
    head_mesh.radius=0.13
    head_mesh.height=0.24
    var head := MeshInstance3D.new()
    head.mesh=head_mesh
    head.position=Vector3(0,0.47,-0.27)
    head.material_override=_mat(Color(0.95,0.91,0.79))
    add_child(head)
func _process(delta: float) -> void:
    phase+=delta*0.28
    position.x=origin.x+sin(phase)*0.8
    position.z=origin.z+cos(phase*0.7)*0.55
    rotation.y=atan2(cos(phase)*0.8,-sin(phase*0.7)*0.4)
    body.position.y=0.34+absf(sin(phase*4))*0.025
func _mat(color: Color) -> StandardMaterial3D:
    var mat := StandardMaterial3D.new()
    mat.albedo_color=color
    return mat
