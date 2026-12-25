extends Node3D

const WorldBuilder = preload("res://scripts/world.gd")
const Player = preload("res://scripts/player.gd")
const HUD = preload("res://scripts/hud.gd")
const AudioManager = preload("res://scripts/audio.gd")
const SAVE_PATH = "user://little_farm_save.json"

var is_paused := false
var has_started := false
var tutorial_enabled := true
var player: CharacterBody3D
var world_root: Node3D
var audio_manager: Node
var land_expanded := false
var greenhouse_unlocked := false
var hud: CanvasLayer
var money := 35
var inventory := {"carrot":0,"tomato":0,"pumpkin":0,"strawberry":0,"corn":0,"wheat":0,"eggs":0,"milk":0,"wool":0,"seeds":8,"grass":0}
var tool_levels := {"hoe":1,"seed":1,"water":1,"harvest":1,"mower":1}
var crop_plots: Array[Node] = []
var selected_tool := "hoe"
var day_number := 1
var clock := 0.0
var autosave_timer := 0.0
var quality_level := 1
var weather_timer := 0.0
var rain_water_timer := 0.0
var is_raining := false
var rain_particles: CPUParticles3D

func _ready() -> void:
    process_mode = Node.PROCESS_MODE_ALWAYS
    _environment()
    _setup_weather()
    audio_manager = AudioManager.new()
    add_child(audio_manager)
    world_root = Node3D.new()
    world_root.process_mode = Node.PROCESS_MODE_PAUSABLE
    add_child(world_root)
    WorldBuilder.build(world_root,self)
    player = Player.new()
    player.process_mode = Node.PROCESS_MODE_PAUSABLE
    add_child(player)
    player.position = Vector3(0,0.1,7)
    player.game = self
    hud = HUD.new()
    add_child(hud)
    hud.game = self
    _load_game()
    set_quality(quality_level)
    hud.refresh()
    hud.set_tutorial(_tutorial_text())
    hud.show_main_menu()
    has_started = false
    get_tree().paused = true
    Input.mouse_mode = Input.MOUSE_MODE_VISIBLE

func _process(delta: float) -> void:
    if is_paused or not has_started:
        return
    clock += delta
    autosave_timer += delta
    if autosave_timer >= 60.0:
        autosave_timer = 0.0
        save_game()
        if hud:
            hud.toast("Автосохранение")
    if clock > 150.0:
        clock = 0.0
        day_number += 1
        if hud:
            hud.toast("Начался новый день")
    var sun := get_node_or_null("Sun") as DirectionalLight3D
    if sun:
        var t := fposmod(clock / 150.0,1.0)
        sun.rotation_degrees.x = lerpf(-18.0,-165.0,t)
        sun.light_energy = 0.35 + 0.8 * maxf(0.0,sin(t * TAU))
    if rain_particles and player:
        rain_particles.global_position = player.global_position + Vector3(0,9,0)
    weather_timer += delta
    if weather_timer >= 55.0:
        weather_timer = 0.0
        is_raining = randf() < 0.42
        if rain_particles:
            rain_particles.emitting = is_raining
        if hud:
            hud.toast("Пошёл дождь" if is_raining else "Дождь закончился")
    if is_raining:
        rain_water_timer += delta
        if rain_water_timer >= 5.0:
            rain_water_timer = 0.0
            for plot in crop_plots:
                plot.water_from_rain()
    if hud and Engine.get_process_frames() % 20 == 0:
        hud.refresh()
        if tutorial_enabled:
            hud.set_tutorial(_tutorial_text())

func _unhandled_input(event: InputEvent) -> void:
    if not has_started:
        return
    if event is InputEventKey and event.pressed and not event.echo:
        if event.keycode == KEY_F5:
            save_game()
            hud.toast("Сохранение записано")
        elif event.keycode == KEY_E:
            interact()
        elif event.keycode == KEY_ESCAPE:
            if hud and hud.is_market_open():
                hud.show_market(false)
            else:
                set_paused(not is_paused)
        elif event.keycode == KEY_TAB and not is_paused:
            if hud:
                hud.toggle_inventory()

func begin_play(show_tutorial: bool) -> void:
    get_tree().paused = false
    has_started = true
    tutorial_enabled = show_tutorial
    if hud:
        hud.hide_main_menu()
        hud.set_tutorial(_tutorial_text())
        hud.tutorial_panel.visible = show_tutorial
    Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
    if show_tutorial:
        hud.toast("Добро пожаловать! Начнём с первой грядки.")

func set_paused(value: bool) -> void:
    is_paused = value
    get_tree().paused = value
    if hud:
        hud.show_pause(value)
    Input.mouse_mode = Input.MOUSE_MODE_VISIBLE if value else Input.MOUSE_MODE_CAPTURED

func exit_game() -> void:
    save_game()
    get_tree().quit()

func play_sound(effect: String) -> void:
    if audio_manager:
        audio_manager.play(effect)

func set_quality(level: int) -> void:
    quality_level = clampi(level,0,2)
    var sun := get_node_or_null("Sun") as DirectionalLight3D
    if sun:
        sun.shadow_enabled = quality_level > 0
        sun.directional_shadow_max_distance = [18.0,36.0,55.0][quality_level]
    if rain_particles:
        rain_particles.amount = [70,140,220][quality_level]
    var env_node := get_node_or_null("WorldEnvironment") as WorldEnvironment
    if env_node and env_node.environment:
        env_node.environment.ambient_light_energy = [0.58,0.7,0.82][quality_level]

func _tutorial_text() -> String:
    if not tutorial_enabled:
        return ""
    var tilled := false
    var planted := false
    var watered := false
    var grown := false
    for plot in crop_plots:
        if plot.state != "empty":
            tilled = true
        if plot.state in ["seeded","watered","growing","grown"]:
            planted = true
        if plot.state in ["watered","growing","grown"]:
            watered = true
        if plot.state == "grown":
            grown = true
    if not tilled:
        return "НАЧАЛО ФЕРМЫ\n1. Выбери мотыгу (1) и обработай грядку ЛКМ."
    if not planted:
        return "ПОСАДКА\n2. Выбери семена (2) и посади их на подготовленную грядку."
    if not watered:
        return "УХОД\n3. Выбери лейку (3) и полей посевы. Дождь тоже помогает."
    var harvest := int(inventory.carrot)+int(inventory.tomato)+int(inventory.pumpkin)+int(inventory.strawberry)+int(inventory.corn)+int(inventory.wheat)
    if harvest == 0 and not grown:
        return "РОСТ\n4. Дай растениям время созреть. Пока можешь подстричь траву."
    if harvest == 0:
        return "СБОР\n5. Выбери инструмент сбора (4) и собери зрелый урожай."
    if money <= 35:
        return "ПРОДАЖА\n6. Подойди к рыночному прилавку и нажми E, чтобы продать урожай."
    var animal_goods := int(inventory.eggs)+int(inventory.milk)+int(inventory.wool)
    if animal_goods == 0:
        return "ЖИВОТНЫЕ\n7. Подстриги траву (5), затем покорми животных клавишей E."
    if not land_expanded:
        return "РАЗВИТИЕ\n8. Накопи $100 и открой расширение земли у торговца."
    if not greenhouse_unlocked:
        return "ТЕПЛИЦА\n9. Накопи $180 и построй теплицу через рынок."
    return "ФЕРМА РАСТЁТ\nРазвивай хозяйство, улучшай инструменты и ухаживай за животными."

func _environment() -> void:
    var node := WorldEnvironment.new()
    node.name = "WorldEnvironment"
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
    rain_particles.process_mode = Node.PROCESS_MODE_PAUSABLE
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
        var result: String = hit.collider.use_tool(selected_tool,self)
        hud.toast(result)
        _spawn_action_feedback(hit.position,selected_tool,result)
    else:
        hud.toast("Здесь инструмент не пригодится")

func _spawn_action_feedback(at: Vector3, tool: String, message: String) -> void:
    var burst := CPUParticles3D.new()
    burst.one_shot = true
    burst.explosiveness = 0.92
    burst.amount = 10 if quality_level == 0 else 18
    burst.lifetime = 0.42
    burst.direction = Vector3.UP
    burst.spread = 48.0
    burst.initial_velocity_min = 0.6
    burst.initial_velocity_max = 2.0
    burst.gravity = Vector3(0,-3.8,0)
    var particle_mesh := SphereMesh.new()
    particle_mesh.radius = 0.035
    particle_mesh.height = 0.07
    burst.mesh = particle_mesh
    var particle_mat := StandardMaterial3D.new()
    particle_mat.albedo_color = Color(0.66,0.82,0.47) if tool == "seed" else (Color(0.54,0.78,0.91) if tool == "water" else Color(0.82,0.67,0.43))
    particle_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
    burst.material_override = particle_mat
    world_root.add_child(burst)
    burst.global_position = at + Vector3(0,0.12,0)
    burst.emitting = true
    var cleanup := get_tree().create_timer(0.9)
    cleanup.timeout.connect(func(): if is_instance_valid(burst): burst.queue_free())
    var marker := Label3D.new()
    marker.text = "+" if message.contains("+%d") else "✦"
    marker.font_size = 30
    marker.modulate = particle_mat.albedo_color
    marker.billboard = BaseMaterial3D.BILLBOARD_ENABLED
    marker.no_depth_test = true
    world_root.add_child(marker)
    marker.global_position = at + Vector3(0,0.65,0)
    var tween := create_tween()
    tween.set_parallel(true)
    tween.tween_property(marker,"position:y",marker.position.y+0.65,0.65)
    tween.tween_property(marker,"modulate:a",0.0,0.65)
    tween.chain().tween_callback(marker.queue_free)

func interact() -> void:
    var hit = _ray()
    if hit.is_empty():
        return
    if hit.collider.is_in_group("market"):
        play_sound("market")
        hud.show_market(true)
    elif hit.collider.has_method("interact"):
        hit.collider.interact(self)

func sell_all_products() -> void:
    var earned := int(inventory.carrot)*8 + int(inventory.tomato)*12 + int(inventory.pumpkin)*20 + int(inventory.strawberry)*14 + int(inventory.corn)*10 + int(inventory.wheat)*6 + int(inventory.eggs)*5 + int(inventory.milk)*15 + int(inventory.wool)*12
    if earned <= 0:
        hud.toast("Пока нечего продавать")
        return
    money += earned
    for key in ["carrot","tomato","pumpkin","strawberry","corn","wheat","eggs","milk","wool"]:
        inventory[key] = 0
    play_sound("market")
    hud.toast("Продано на рынке: +$%d" % earned)
    hud.refresh()

func buy_seed_pack() -> void:
    if money < 6:
        hud.toast("Не хватает денег на семена")
        return
    money -= 6
    inventory.seeds += 5
    play_sound("market")
    hud.toast("Куплено 5 семян за $6")
    hud.refresh()

func upgrade_selected_tool() -> void:
    var current := int(tool_levels[selected_tool])
    if current >= 5:
        hud.toast("Этот инструмент уже улучшен до максимума")
        return
    if money < 30:
        hud.toast("Для улучшения нужно $30")
        return
    money -= 30
    tool_levels[selected_tool] = current + 1
    play_sound("market")
    hud.toast("Инструмент улучшен: уровень %d" % tool_levels[selected_tool])
    hud.refresh()

func unlock_expansion() -> void:
    if land_expanded:
        hud.toast("Эта территория уже открыта")
        return
    if money < 100:
        hud.toast("Для расширения нужно $100")
        return
    money -= 100
    land_expanded = true
    WorldBuilder.add_expansion(world_root,self)
    play_sound("market")
    hud.toast("Открыта новая территория и дополнительные грядки")
    hud.refresh()

func unlock_greenhouse() -> void:
    if not land_expanded:
        hud.toast("Сначала открой расширение земли")
        return
    if greenhouse_unlocked:
        hud.toast("Теплица уже построена")
        return
    if money < 180:
        hud.toast("Для теплицы нужно $180")
        return
    money -= 180
    greenhouse_unlocked = true
    WorldBuilder.add_greenhouse(world_root,self)
    play_sound("market")
    hud.toast("Теплица построена: доступны новые грядки")
    hud.refresh()

func _save_world_data() -> Dictionary:
    var grass_data: Array[Dictionary] = []
    var animal_data: Array[Dictionary] = []
    if world_root:
        for node in world_root.get_children():
            if node.is_in_group("grass_patch"):
                grass_data.append(node.get_save_data())
            elif node.is_in_group("livestock"):
                animal_data.append(node.get_save_data())
    return {"grass":grass_data,"animals":animal_data}

func save_game() -> void:
    var file := FileAccess.open(SAVE_PATH,FileAccess.WRITE)
    if not file:
        push_warning("Unable to save LITTLE FARM data")
        return
    var crop_data: Array[Dictionary] = []
    for plot in crop_plots:
        crop_data.append(plot.get_save_data())
    var world_data := _save_world_data()
    var data := {
        "version":2,
        "money":money,
        "inventory":inventory,
        "day":day_number,
        "clock":clock,
        "weather_timer":weather_timer,
        "is_raining":is_raining,
        "tool_levels":tool_levels,
        "crops":crop_data,
        "grass":world_data.grass,
        "animals":world_data.animals,
        "land_expanded":land_expanded,
        "greenhouse_unlocked":greenhouse_unlocked,
        "quality":quality_level
    }
    file.store_string(JSON.stringify(data))
    file.close()

func _notification(what: int) -> void:
    if what == NOTIFICATION_WM_CLOSE_REQUEST:
        save_game()

func _load_game() -> void:
    if not FileAccess.file_exists(SAVE_PATH):
        return
    var file := FileAccess.open(SAVE_PATH,FileAccess.READ)
    if not file:
        return
    var data = JSON.parse_string(file.get_as_text())
    file.close()
    if typeof(data) != TYPE_DICTIONARY:
        return
    money = maxi(0,int(data.get("money",money)))
    day_number = maxi(1,int(data.get("day",day_number)))
    clock = maxf(0.0,float(data.get("clock",clock)))
    weather_timer = maxf(0.0,float(data.get("weather_timer",weather_timer)))
    is_raining = bool(data.get("is_raining",false))
    if rain_particles:
        rain_particles.emitting = is_raining
    var saved_inventory = data.get("inventory",{})
    for key in inventory.keys():
        inventory[key] = maxi(0,int(saved_inventory.get(key,inventory[key])))
    quality_level = clampi(int(data.get("quality",quality_level)),0,2)
    land_expanded = bool(data.get("land_expanded",false))
    greenhouse_unlocked = bool(data.get("greenhouse_unlocked",false))
    if land_expanded:
        WorldBuilder.add_expansion(world_root,self)
    if greenhouse_unlocked:
        WorldBuilder.add_greenhouse(world_root,self)
    var saved_levels = data.get("tool_levels",{})
    for key in tool_levels.keys():
        tool_levels[key] = clampi(int(saved_levels.get(key,tool_levels[key])),1,5)
    var saved_crops = data.get("crops",[])
    for i in range(mini(saved_crops.size(),crop_plots.size())):
        crop_plots[i].apply_save_data(saved_crops[i])
    var saved_grass = data.get("grass",[])
    var grass_index := 0
    var saved_animals = data.get("animals",[])
    var animal_index := 0
    for node in world_root.get_children():
        if node.is_in_group("grass_patch"):
            if grass_index < saved_grass.size():
                node.apply_save_data(saved_grass[grass_index])
            grass_index += 1
        elif node.is_in_group("livestock"):
            if animal_index < saved_animals.size():
                node.apply_save_data(saved_animals[animal_index])
            animal_index += 1
