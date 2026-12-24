extends SceneTree


func _initialize() -> void:
    _run_tests()


func _check(condition: bool, message: String) -> bool:
    if condition:
        return true
    push_error(message)
    quit(1)
    return false


func _run_tests() -> void:
    var state: Node = load("res://scripts/motel_state.gd").new()
    state.call("load_game")
    state.set("patrol_started", false)
    state.set("patrol_finished", false)
    state.set("patrol_index", 0)
    state.call("save_game")

    if not _check(bool(state.call("start_patrol")), "Patrol should start from the reception tablet."):
        return
    if not _check(not bool(state.call("complete_patrol_stop", "parking")), "Out-of-order checkpoint must be rejected."):
        return
    if not _check(int(state.get("patrol_index")) == 0, "Rejected checkpoint must not change progress."):
        return

    var stop_ids: Array[String] = [
        "room_01",
        "room_02",
        "room_03",
        "room_04",
        "room_05",
        "service",
        "parking",
        "lobby_return"
    ]
    for index in range(stop_ids.size()):
        if not _check(bool(state.call("complete_patrol_stop", stop_ids[index])), "Expected checkpoint was not accepted: " + stop_ids[index]):
            return
        if index < stop_ids.size() - 1:
            if not _check(bool(state.get("patrol_started")), "Patrol stopped before the final checkpoint."):
                return
            if not _check(not bool(state.get("patrol_finished")), "Patrol was marked complete too early."):
                return

    if not _check(bool(state.get("patrol_finished")), "Patrol must finish after returning to reception."):
        return
    if not _check(not bool(state.get("patrol_started")), "Finished patrol must no longer be active."):
        return
    if not _check(int(state.get("patrol_index")) == stop_ids.size(), "Final patrol progress is incorrect."):
        return

    var reloaded_state: Node = load("res://scripts/motel_state.gd").new()
    reloaded_state.call("load_game")
    if not _check(bool(reloaded_state.get("patrol_finished")), "Finished patrol state was not saved to disk."):
        return
    if not _check(int(reloaded_state.get("patrol_index")) == stop_ids.size(), "Saved patrol checkpoint count did not survive reload."):
        return

    print("MotelState tests passed: route ordering, all checkpoints, completion and save persistence.")
    reloaded_state.free()
    state.free()
    quit(0)
