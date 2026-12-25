extends Node3D
const WorldBuilder = preload("res://scripts/world.gd")
const Player = preload("res://scripts/player.gd")
const HUD = preload("res://scripts/hud.gd")
const SAVE_PATH = "user://little_farm_save.json"
var is_paused := false
var player: CharacterBody3D
var world_root: Node3D
var land_expanded := false
var greenhouse_unlocked := false
var hud: CanvasLayer
var money := 35
var inventory := {"carrot":0,"tomato":0,"pumpkin":0,"strawberry":0,"eggs":0,"milk":0,"wool":0,"seeds":8,"grass":0}
var tool_levels := {"hoe":1,"seed":1,"water":1,"harvest":1,"mower":1}
var crop_plots: Array[Node] = []
var selected_tool := "hoe"
var day_number := 1
var clock := 0.0
var weather_timer := 0.0
var rain_water_timer := 0.0
var is_raining := false
var rain_particles: CPUParticles3D
func _ready() -> void:
    process_mode = Node.PROCESS_MODE_ALWAYS
    _environment()
    _setup_weather()
    world_root = Node3D.new()
    add_child(world_root)
    WorldBuilder.build(world_root,self)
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
    if is_paused: return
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
    if rain_particles and player:
        rain_particles.global_position = player.global_position + Vector3(0,9,0)
    weather_timer += delta
    if weather_timer >= 55.0:
        weather_timer = 0.0
        is_raining = randf() < 0.42
        if rain_particles: rain_particles.emitting = is_raining
        if hud: hud.toast("Пошёл дождь" if is_raining else "Дождь закончился")
    if is_raining:
        rain_water_timer += delta
        if rain_water_timer >= 5.0:
            rain_water_timer = 0.0
            for plot in crop_plots: plot.water_from_rain()
    if hud and Engine.get_process_frames() % 20 == 0: hud.refresh()
func _unhandled_input(event: InputEvent) -> void:
    if event is InputEventKey and event.pressed and not event.echo:
        if event.keycode == KEY_F5:
            save_game()
            hud.toast("Сохранение записано")
        elif event.keycode == KEY_E:
            interact()
        elif event.keycode == KEY_ESCAPE:
            set_paused(not is_paused)
        elif event.keycode == KEY_TAB and not is_paused:
            if hud: hud.toggle_inventory()
func set_paused(value: bool) -> void:
    is_paused = value
    get_tree().paused = value
    if hud: hud.show_pause(value)
    Input.mouse_mode = Input.MOUSE_MODE_VISIBLE if value else Input.MOUSE_MODE_CAPTURED

func exit_game() -> void:
    save_game()
    get_tree().quit()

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
func _setup_weather() -> void:
    rain_particles = CPUParticles3D.new()
    rain_particles.amount = 180
    rain_particles.lifetime = 0.8
    rain_particles.emitting = false
    rain_particles.direction = Vector3(0,-1,0)
    rain_particles.spread = 4.0
    rain_particles.initial_velocity_min = 10.0
    rain_particles.initial_velocity_max = 15.0
    rain_particles.gravity = Vector3(0,-1.0,0)
    rain_particles.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
    rain_particles.emission_box_extents = Vector3(15,0,15)
    var drop := BoxMesh.new()
    drop.size = Vector3(0.018,0.22,0.018)
    rain_particles.mesh = drop
    var material := StandardMaterial3D.new()
    material.albedo_color = Color(0.68,0.82,0.91,0.7)
    material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
    rain_particles.material_override = material
    add_child(rain_particles)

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
    var earned := int(inventory.carrot)*8 + int(inventory.tomato)*12 + int(inventory.pumpkin)*20 + int(inventory.strawberry)*14 + int(inventory.eggs)*5 + int(inventory.milk)*15 + int(inventory.wool)*12
    if earned > 0:
        money += earned
        inventory.carrot = 0
        inventory.tomato = 0
        inventory.pumpkin = 0
        inventory.strawberry = 0
        inventory.eggs = 0
        inventory.milk = 0
        inventory.wool = 0
        hud.toast("Продано на рынке: +$%d" % earned)
    elif int(inventory.seeds) < 8 and money >= 6:
        money -= 6
        inventory.seeds += 5
        hud.toast("Куплено 5 семян за $6")
    elif not land_expanded and money >= 100:
        money -= 100
        land_expanded = true
        WorldBuilder.add_expansion(world_root,self)
        hud.toast("Земля расширена! Открыты новые грядки.")
    elif land_expanded and not greenhouse_unlocked and money >= 180:
        money -= 180
        greenhouse_unlocked = true
        WorldBuilder.add_greenhouse(world_root,self)
        hud.toast("Теплица построена! Теперь можно выращивать больше культур.")
    elif money >= 30:
        money -= 30
        if selected_tool == "seed":
            tool_levels.seed = int(tool_levels.seed) + 1
            inventory.seeds += 5
            hud.toast("Семенной набор улучшен до уровня %d · +5 семян" % tool_levels.seed)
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
        file.store_string(JSON.stringify({"money":money,"inventory":inventory,"day":day_number,"tool_levels":tool_levels,"crops":crop_data,"land_expanded":land_expanded,"greenhouse_unlocked":greenhouse_unlocked}))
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
    land_expanded = bool(data.get("land_expanded",false))
    greenhouse_unlocked = bool(data.get("greenhouse_unlocked",false))
    if land_expanded: WorldBuilder.add_expansion(world_root,self)
    if greenhouse_unlocked: WorldBuilder.add_greenhouse(world_root,self)
    var saved_levels = data.get("tool_levels",{})
    for key in tool_levels.keys(): tool_levels[key] = int(saved_levels.get(key,tool_levels[key]))
    var saved_crops = data.get("crops",[])
    for i in range(mini(saved_crops.size(),crop_plots.size())):
        crop_plots[i].apply_save_data(saved_crops[i])
