extends Node

const SAMPLE_RATE := 22050
const LOOP_SECONDS := 6.0
const FADE_SECONDS := 0.10

var listener: Node3D
var shift_phase: String = "night"
var interior_player: AudioStreamPlayer
var rain_player: AudioStreamPlayer
var wind_player: AudioStreamPlayer
var footstep_player: AudioStreamPlayer


func _ready() -> void:
    add_to_group("motel_audio")
    _create_players()


func set_shift_phase(phase: String, _day_number: int = 1) -> void:
    if ["day", "night", "morning"].has(phase):
        shift_phase = phase


func _process(_delta: float) -> void:
    if not is_instance_valid(listener):
        return
    var z := listener.global_position.z
    var outside := 1.0 if z >= 19.0 and z <= 45.0 else 0.0
    var interior_target := -25.0
    var rain_target := -19.0
    var wind_target := -27.0
    match shift_phase:
        "day":
            interior_target = -29.0
            rain_target = -23.0
            wind_target = -32.0
        "morning":
            interior_target = -27.0
            rain_target = -21.0
            wind_target = -29.0
    var blend := 1.0 - exp(-get_process_delta_time() * 2.8)
    interior_player.volume_db = lerpf(interior_player.volume_db, interior_target, blend)
    rain_player.volume_db = lerpf(rain_player.volume_db, lerpf(-39.0, rain_target, outside), blend)
    wind_player.volume_db = lerpf(wind_player.volume_db, lerpf(-38.0, wind_target, outside), blend)


func _create_players() -> void:
    interior_player = AudioStreamPlayer.new()
    interior_player.name = "Тихий_Гул_Мотеля"
    interior_player.stream = _make_loop("hum")
    interior_player.volume_db = -25.0
    interior_player.bus = "Master"
    add_child(interior_player)
    interior_player.play()

    rain_player = AudioStreamPlayer.new()
    rain_player.name = "Дождь_За_Окном"
    rain_player.stream = _make_loop("rain")
    rain_player.volume_db = -39.0
    rain_player.bus = "Master"
    add_child(rain_player)
    rain_player.play()

    wind_player = AudioStreamPlayer.new()
    wind_player.name = "Ночной_Ветер"
    wind_player.stream = _make_loop("wind")
    wind_player.volume_db = -38.0
    wind_player.bus = "Master"
    add_child(wind_player)
    wind_player.play()

    footstep_player = AudioStreamPlayer.new()
    footstep_player.name = "Шаги_Игрока"
    footstep_player.stream = _make_footstep()
    footstep_player.volume_db = -18.0
    footstep_player.bus = "Master"
    add_child(footstep_player)


func play_footstep(sprinting: bool) -> void:
    if not is_instance_valid(footstep_player) or footstep_player.playing:
        return
    footstep_player.pitch_scale = randf_range(0.94, 1.06) if not sprinting else randf_range(1.02, 1.12)
    footstep_player.volume_db = -18.0 if not sprinting else -14.5
    footstep_player.play()


func _make_footstep() -> AudioStreamWAV:
    var sample_count := int(SAMPLE_RATE * 0.18)
    var bytes := PackedByteArray()
    bytes.resize(sample_count * 2)
    var rng := RandomNumberGenerator.new()
    rng.seed = 48127
    for index in range(sample_count):
        var time := float(index) / float(SAMPLE_RATE)
        var noise := rng.randf_range(-1.0, 1.0)
        var transient := exp(-time * 42.0)
        var body := exp(-time * 19.0)
        var sample := noise * 0.16 * transient
        sample += sin(TAU * 68.0 * time) * 0.19 * body
        sample += sin(TAU * 112.0 * time) * 0.045 * transient
        var fade := minf(1.0, float(sample_count - 1 - index) / float(SAMPLE_RATE * 0.025))
        sample *= fade
        bytes.encode_s16(index * 2, int(clampf(sample, -0.95, 0.95) * 32767.0))
    var stream := AudioStreamWAV.new()
    stream.format = AudioStreamWAV.FORMAT_16_BITS
    stream.mix_rate = SAMPLE_RATE
    stream.stereo = false
    stream.data = bytes
    return stream


func _make_loop(kind: String) -> AudioStreamWAV:
    var sample_count := int(SAMPLE_RATE * LOOP_SECONDS)
    var fade_count := int(SAMPLE_RATE * FADE_SECONDS)
    var bytes := PackedByteArray()
    bytes.resize(sample_count * 2)
    var rng := RandomNumberGenerator.new()
    rng.seed = 73421 if kind == "hum" else (92837 if kind == "rain" else 51673)
    var low_noise := 0.0

    for index in range(sample_count):
        var time := float(index) / float(SAMPLE_RATE)
        var white := rng.randf_range(-1.0, 1.0)
        low_noise = lerpf(low_noise, white, 0.018)
        var sample := 0.0

        match kind:
            "hum":
                sample = sin(TAU * 50.0 * time) * 0.042
                sample += sin(TAU * 100.0 * time) * 0.012
                sample += low_noise * 0.012
            "rain":
                sample = white * 0.075
                sample += low_noise * 0.13
                sample += sin(TAU * 73.0 * time) * 0.008
            "wind":
                sample = low_noise * 0.17
                sample += sin(TAU * 37.0 * time) * 0.025
                sample += sin(TAU * 43.0 * time) * 0.012

        var edge := minf(1.0, minf(float(index) / float(fade_count), float(sample_count - 1 - index) / float(fade_count)))
        sample *= edge
        bytes.encode_s16(index * 2, int(clampf(sample, -0.95, 0.95) * 32767.0))

    var stream := AudioStreamWAV.new()
    stream.format = AudioStreamWAV.FORMAT_16_BITS
    stream.mix_rate = SAMPLE_RATE
    stream.stereo = false
    stream.loop_mode = AudioStreamWAV.LOOP_FORWARD
    stream.loop_begin = 0
    stream.loop_end = sample_count
    stream.data = bytes
    return stream
