extends Node

var player: AudioStreamPlayer
var cache: Dictionary = {}

func _ready() -> void:
    player = AudioStreamPlayer.new()
    player.volume_db = -10.0
    add_child(player)

func play(effect: String) -> void:
    if player == null:
        return
    if not cache.has(effect):
        cache[effect] = _make_stream(effect)
    player.stream = cache[effect]
    player.play()

func _make_stream(effect: String) -> AudioStreamWAV:
    var start_hz := 180.0
    var end_hz := 120.0
    var duration := 0.13
    var amplitude := 0.18
    match effect:
        "plant":
            start_hz = 420.0
            end_hz = 620.0
            duration = 0.09
        "water":
            start_hz = 920.0
            end_hz = 610.0
            duration = 0.18
            amplitude = 0.12
        "harvest":
            start_hz = 570.0
            end_hz = 880.0
            duration = 0.2
        "mower":
            start_hz = 145.0
            end_hz = 95.0
            duration = 0.24
            amplitude = 0.13
        "market":
            start_hz = 520.0
            end_hz = 760.0
            duration = 0.16
        "animal":
            start_hz = 330.0
            end_hz = 490.0
            duration = 0.16
        "hoe":
            start_hz = 185.0
            end_hz = 145.0
            duration = 0.14
        "footstep":
            start_hz = 105.0
            end_hz = 72.0
            duration = 0.07
            amplitude = 0.07
    var sample_rate := 22050
    var sample_count := int(sample_rate * duration)
    var bytes := PackedByteArray()
    bytes.resize(sample_count * 2)
    for i in range(sample_count):
        var t := float(i) / float(sample_rate)
        var progress := t / duration
        var frequency := lerpf(start_hz,end_hz,progress)
        var envelope := pow(1.0-progress,1.65)
        var fundamental := sin(TAU*frequency*t)
        var overtone := sin(TAU*frequency*2.01*t)*0.18
        var sample := clampf((fundamental+overtone)*envelope*amplitude,-1.0,1.0)
        bytes.encode_s16(i*2,int(sample*32767.0))
    var stream := AudioStreamWAV.new()
    stream.format = AudioStreamWAV.FORMAT_16_BITS
    stream.mix_rate = sample_rate
    stream.stereo = false
    stream.data = bytes
    return stream
