extends Node3D
const WorldBuilder = preload("res://scripts/world.gd")
const Player = preload("res://scripts/player.gd")
const HUD = preload("res://scripts/hud.gd")
const SAVE_PATH = "user://little_farm_save.json"
var player: CharacterBody3D
var hud: CanvasLayer
var money := 35
var inventory := {"carrot":0,"tomato":0,"pumpkin":0,"eggs":0,"seeds":8,"grass":0}
var tool_levels := {"hoe":1,"seed":1,"water":1,"harvest":1,"mower":1}
var crop_plots: Array[Node] = []
var selected_tool := "hoe"
var day_number := 1
var clock := 0.0
func _ready() -> void:
    _environment()
    var world := Node3D.new()
    add_child(world)
    WorldBuilder.build(world,self)
    player = Player.new()
    add_child(player)
    player.position = Vector3(0,0.1,7)
    player.game = self
    hud = HUD.new()
    add_child(hud)
    hud.game = self
    _load_game()
    hud.refresh()
    Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
func _process(delta: float) -> void:
    clock += delta
    if clock > 150:
        clock = 0
        day_number += 1
        hud.toast("Начался новый день")
    var sun := get_node_or_null("Sun") as DirectionalLight3D
    if sun:
        var t := fposmod(clock / 150.0, 1.0)
        sun.rotation_degrees.x = lerp(-18.0,-165.0,t)
        sun.light_energy = 0.35 + 0.8 * maxf(0.0,sin(t * TAU))
    if hud and Engine.get_process_frames() % 20 == 0: hud.refresh()
func _unhandled_input(event: InputEvent) -> void:
    if event is InputEventKey and event.pressed and not event.echo:
        if event.keycode == KEY_F5:
            save_game()
            hud.toast("Сохранение записано")
        elif event.keycode == KEY_E:
            interact()
        elif event.keycode == KEY_ESCAPE:
            Input.mouse_mode = Input.MOUSE_MODE_VISIBLE if Input.mouse_mode == Input.MOUSE_MODE_CAPTURED else Input.MOUSE_MODE_CAPTURED
func _environment() -> void:
    var node := WorldEnvironment.new()
    var env := Environment.new()
    env.background_mode = Environment.BG_SKY
    var sky := Sky.new()
    var sky_mat := ProceduralSkyMaterial.new()
    sky_mat.sky_top_color = Color(0.22,0.43,0.62)
    sky_mat.sky_horizon_color = Color(0.78,0.82,0.73)
    sky.sky_material = sky_mat
    env.sky = sky
    env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
    env.ambient_light_color = Color(0.72,0.79,0.72)
    env.ambient_light_energy = 0.7
    env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
    node.environment = env
    add_child(node)
    var sun := DirectionalLight3D.new()
    sun.name = "Sun"
    sun.rotation_degrees = Vector3(-48,-32,0)
    sun.light_color = Color(1.0,0.88,0.68)
    sun.shadow_enabled = true
    sun.directional_shadow_max_distance = 42
    add_child(sun)
func _ray():
    var camera := player.get_node("Head/Camera3D") as Camera3D
    var query := PhysicsRayQueryParameters3D.create(camera.global_position,camera.global_position-camera.global_basis.z*4.2)
    query.exclude = [player.get_rid()]
    return get_world_3d().direct_space_state.intersect_ray(query)
func perform_tool_action() -> void:
    var hit = _ray()
    if hit.is_empty():
        hud.toast("Подойди ближе к грядке или траве")
        return
    if hit.collider.has_method("use_tool"):
        hud.toast(hit.collider.use_tool(selected_tool,self))
    else:
        hud.toast("Здесь инструмент не пригодится")
func interact() -> void:
    var hit = _ray()
    if hit.is_empty(): return
    if hit.collider.is_in_group("market"):
        _market_action()
    elif hit.collider.has_method("interact"):
        hit.collider.interact(self)
func _market_action() -> void:
    var earned := int(inventory.carrot)*8 + int(inventory.tomato)*12 + int(inventory.pumpkin)*20 + int(inventory.eggs)*5
    if earned > 0:
        money += earned
        inventory.carrot = 0
        inventory.tomato = 0
        inventory.pumpkin = 0
        inventory.eggs = 0
        hud.toast("Продано на рынке: +$%d" % earned)
    elif int(inventory.seeds) < 8 and money >= 6:
        money -= 6
        inventory.seeds += 5
        hud.toast("Куплено 5 семян за $6")
    elif money >= 30:
        money -= 30
        if selected_tool == "seed":
            inventory.seeds += 15
            hud.toast("Куплен запас семян: +15")
        else:
            tool_levels[selected_tool] = int(tool_levels.get(selected_tool,1)) + 1
            hud.toast("Инструмент улучшен: уровень %d" % tool_levels[selected_tool])
    else:
        hud.toast("Продай урожай, купи семена или накопи $30 на улучшение")
    hud.refresh()
func add_crop(kind: String, amount: int = 1) -> void:
    inventory[kind] = int(inventory.get(kind,0))+amount
    hud.refresh()
func save_game() -> void:
    var file := FileAccess.open(SAVE_PATH,FileAccess.WRITE)
    if file:
        var crop_data: Array[Dictionary] = []
        for plot in crop_plots:
            crop_data.append(plot.get_save_data())
        file.store_string(JSON.stringify({"money":money,"inventory":inventory,"day":day_number,"tool_levels":tool_levels,"crops":crop_data}))
        file.close()
func _notification(what: int) -> void:
    if what == NOTIFICATION_WM_CLOSE_REQUEST: save_game()
func _load_game() -> void:
    if not FileAccess.file_exists(SAVE_PATH): return
    var file := FileAccess.open(SAVE_PATH,FileAccess.READ)
    if not file: return
    var data = JSON.parse_string(file.get_as_text())
    file.close()
    if typeof(data) != TYPE_DICTIONARY: return
    money = int(data.get("money",money))
    day_number = int(data.get("day",day_number))
    for key in inventory.keys(): inventory[key] = int(data.get("inventory",{}).get(key,inventory[key]))
    var saved_levels = data.get("tool_levels",{})
    for key in tool_levels.keys(): tool_levels[key] = int(saved_levels.get(key,tool_levels[key]))
    var saved_crops = data.get("crops",[])
    for i in range(mini(saved_crops.size(),crop_plots.size())):
        crop_plots[i].apply_save_data(saved_crops[i])
