extends Node

class MockHUD extends RefCounted:
    var messages: Array[String] = []
    func toast(message: String) -> void:
        messages.append(message)
    func refresh() -> void:
        pass

class MockGame extends Node:
    var inventory := {"carrot":0,"tomato":0,"pumpkin":0,"strawberry":0,"corn":0,"wheat":0,"eggs":0,"milk":0,"wool":0,"seeds":8,"grass":0}
    var tool_levels := {"hoe":1,"seed":1,"water":1,"harvest":1,"mower":1}
    var crop_plots: Array[Node] = []
    var hud := MockHUD.new()
    func add_crop(kind: String, amount: int = 1) -> void:
        inventory[kind] = int(inventory.get(kind,0)) + amount

func _ready() -> void:
    print("LITTLE FARM gameplay tests started")
    _run()

func _expect(condition: bool, message: String) -> bool:
    if condition:
        return true
    push_error("Gameplay test failed: " + message)
    get_tree().quit(1)
    return false

func _run() -> void:
    var world := Node3D.new()
    add_child(world)
    var game := MockGame.new()

    var crop_script = load("res://scripts/crop_plot.gd")
    var plot = crop_script.new()
    world.add_child(plot)
    game.crop_plots.append(plot)

    if not _expect(plot.use_tool("hoe",game) == "Почва подготовлена","hoe prepares soil"): return
    if not _expect(plot.state == "tilled","soil state"): return
    if not _expect(plot.use_tool("seed",game) == "Семена посажены","planting"): return
    if not _expect(game.inventory.seeds == 7,"seed inventory"): return
    if not _expect(plot.use_tool("water",game) == "Растение полито","watering"): return
    plot.growth = 22.0
    plot._process(0.01)
    if not _expect(plot.state == "grown","crop growth"): return
    plot.use_tool("harvest",game)
    if not _expect(plot.state == "tilled","harvest resets plot"): return
    var harvested := int(game.inventory.carrot)+int(game.inventory.tomato)+int(game.inventory.pumpkin)+int(game.inventory.strawberry)+int(game.inventory.corn)+int(game.inventory.wheat)
    if not _expect(harvested == 1,"harvest yield"): return

    var saved: Dictionary = plot.get_save_data()
    plot.state = "empty"
    plot.apply_save_data(saved)
    if not _expect(plot.state == "tilled","crop save state"): return

    var grass_script = load("res://scripts/grass_patch.gd")
    var grass = grass_script.new()
    world.add_child(grass)
    grass.use_tool("mower",game)
    if not _expect(game.inventory.grass == 1,"mowing yields grass"): return

    var animal_script = load("res://scripts/animal.gd")
    var cow = animal_script.new()
    cow.animal_type = "cow"
    world.add_child(cow)
    cow.interact(game)
    if not _expect(game.inventory.grass == 0,"livestock consumes feed"): return
    if not _expect(game.inventory.milk == 1,"cow produces milk"): return

    var world_builder = load("res://scripts/world.gd")
    world_builder.add_expansion(world,game)
    if not _expect(game.crop_plots.size() == 9,"land expansion adds plots"): return
    world_builder.add_greenhouse(world,game)
    if not _expect(game.crop_plots.size() == 15,"greenhouse adds plots"): return

    print("LITTLE FARM gameplay tests passed")
    get_tree().quit(0)
