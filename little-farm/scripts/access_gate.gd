extends Node

const API_BASE_URL := "https://playdeck-access-api.onrender.com"
const EXPECTED_GAME_ID := "little-farm"

func _ready() -> void:
    if OS.has_feature("editor"):
        return

    get_tree().paused = true
    var ticket := OS.get_environment("PLAYDECK_LAUNCH_TICKET")
    var game_id := OS.get_environment("PLAYDECK_GAME_ID")
    var api_url := OS.get_environment("PLAYDECK_ACCESS_API_URL")
    if api_url.is_empty():
        api_url = API_BASE_URL

    if ticket.is_empty() or game_id != EXPECTED_GAME_ID:
        _deny("Запуск возможен только через PLAYDECK с выданным разрешением.")
        return

    var request := HTTPRequest.new()
    request.timeout = 20.0
    request.process_mode = Node.PROCESS_MODE_ALWAYS
    add_child(request)

    var headers := PackedStringArray(["Content-Type: application/json"])
    var payload := JSON.stringify({"ticket": ticket, "gameId": EXPECTED_GAME_ID})
    var request_error := request.request(
        api_url.trim_suffix("/") + "/v1/launch-tickets/consume",
        headers,
        HTTPClient.METHOD_POST,
        payload
    )
    if request_error != OK:
        request.queue_free()
        _deny("Не удалось проверить разрешение на запуск. Проверь подключение к интернету.")
        return

    var response: Array = await request.request_completed
    request.queue_free()
    var result_code: int = response[0]
    var http_code: int = response[1]
    if result_code != HTTPRequest.RESULT_SUCCESS or http_code != 200:
        _deny("Нет действующего разрешения на запуск этой игры.")
        return

    get_tree().paused = false

func _deny(message: String) -> void:
    push_warning(message)
    get_tree().call_deferred("quit", 1)
