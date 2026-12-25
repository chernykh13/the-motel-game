extends SceneTree

class MockHUD extends RefCounted:
    var messages: Array[String] = []
    func toast(message: String) -> void:
        messages.append(message)
    func refresh() -> void:
        pass

class MockGame extends RefCounted:
    var inventory := {"carrot":0,"tomato":0,"pumpkin":0,"strawberry":0,"eggs":0,"milk":0,"wool":0,"seeds":8,"grass":0}
    var tool_levels := {"hoe":1,"seed":1,"water":1,"harvest":1,"mower":1}
    var crop_plots: Array[Node] = []
    var hud := MockHUD.new()
    func add_crop(kind: String, amount: int = 1) -> void:
        inventory[kind] = int(inventory.get(kind,0)) + amount

func _initialize() -> void:
    call_deferred("_run")

func _run() -> void:
    var world := Node3D.new()
    root.add_child(world)
    var game := MockGame.new()

    var crop_script = load("res://scripts/crop_plot.gd")
    var plot = crop_script.new()
    world.add_child(plot)
    game.crop_plots.append(plot)
    await process_frame

    assert(plot.use_tool("hoe",game) == "Почва подготовлена")
    assert(plot.state == "tilled")
    assert(plot.use_tool("seed",game) == "Семена посажены")
    assert(game.inventory.seeds == 7)
    assert(plot.use_tool("water",game) == "Растение полито")
    plot.growth = 22.0
    plot._process(0.01)
    assert(plot.state == "grown")
    plot.use_tool("harvest",game)
    assert(plot.state == "tilled")
    assert(game.inventory.carrot + game.inventory.tomato + game.inventory.pumpkin + game.inventory.strawberry == 1)

    var saved: Dictionary = plot.get_save_data()
    plot.state = "empty"
    plot.apply_save_data(saved)
    assert(plot.state == "tilled")

    var grass_script = load("res://scripts/grass_patch.gd")
    var grass = grass_script.new()
    world.add_child(grass)
    await process_frame
    grass.use_tool("mower",game)
    assert(game.inventory.grass == 1)

    var animal_script = load("res://scripts/animal.gd")
    var cow = animal_script.new()
    cow.animal_type = "cow"
    world.add_child(cow)
    await process_frame
    cow.interact(game)
    assert(game.inventory.grass == 0)
    assert(game.inventory.milk == 1)

    var world_builder = load("res://scripts/world.gd")
    world_builder.add_expansion(world,game)
    assert(game.crop_plots.size() == 9)
    world_builder.add_greenhouse(world,game)
    assert(game.crop_plots.size() == 15)

    print("LITTLE FARM gameplay tests passed")
    quit()
