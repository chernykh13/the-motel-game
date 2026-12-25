extends CanvasLayer
var game: Node
var info: Label
var toast_label: Label
var toast_time:=0.0
func _ready() -> void:
    var panel=PanelContainer.new()
    panel.position=Vector2(22,20)
    panel.custom_minimum_size=Vector2(340,122)
    var style=StyleBoxFlat.new()
    style.bg_color=Color(0.1,0.14,0.11,0.86)
    style.border_color=Color(0.73,0.66,0.45,0.7)
    style.set_border_width_all(1)
    style.set_corner_radius_all(12)
    style.content_margin_left=16
    style.content_margin_right=16
    style.content_margin_top=10
    style.content_margin_bottom=10
    panel.add_theme_stylebox_override("panel",style)
    add_child(panel)
    info=Label.new()
    info.add_theme_font_size_override("font_size",17)
    info.add_theme_color_override("font_color",Color(0.96,0.91,0.76))
    panel.add_child(info)
    var help=Label.new()
    help.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
    help.position=Vector2(22,-42)
    help.text="WASD — идти   Shift — бег   Мышь — осмотр   ЛКМ — действие   E — рынок   1–5 — инструменты   F5 — сохранить"
    help.add_theme_font_size_override("font_size",14)
    help.add_theme_color_override("font_color",Color(1,1,1,0.9))
    add_child(help)
    var cross=Label.new()
    cross.text="·"
    cross.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
    cross.position=Vector2(-5,-18)
    cross.add_theme_font_size_override("font_size",36)
    add_child(cross)
    toast_label=Label.new()
    toast_label.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
    toast_label.position=Vector2(-180,-86)
    toast_label.custom_minimum_size=Vector2(360,42)
    toast_label.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
    toast_label.add_theme_font_size_override("font_size",18)
    toast_label.add_theme_color_override("font_color",Color(1,0.92,0.72))
    add_child(toast_label)
func _process(delta: float) -> void:
    if toast_time>0:
        toast_time-=delta
        if toast_time<=0: toast_label.text=""
func refresh() -> void:
    if not info or not game: return
    var names={"hoe":"Мотыга","seed":"Семена","water":"Лейка","harvest":"Сбор","mower":"Косилка"}
    info.text="LITTLE FARM    ДЕНЬ %d\n" % game.day_number
    info.text+="$%d    Семена: %d\n" % [game.money,game.inventory.seeds]
    info.text+="Морковь: %d   Томаты: %d   Тыквы: %d\n" % [game.inventory.carrot,game.inventory.tomato,game.inventory.pumpkin]
    info.text+="Клубника: %d   Яйца: %d\n" % [game.inventory.strawberry,game.inventory.eggs]
    info.text+="Молоко: %d   Шерсть: %d\n" % [game.inventory.milk,game.inventory.wool]
    info.text+="Инструмент: %s · ур. %d   %s" % [names.get(game.selected_tool,game.selected_tool),game.tool_levels.get(game.selected_tool,1),("ДОЖДЬ" if game.is_raining else "ЯСНО")]
    info.text+="Участок: %s   Теплица: %s" % [("расширен" if game.land_expanded else "стартовый"),("есть" if game.greenhouse_unlocked else "нет")]
func toast(message: String) -> void:
    toast_label.text=message
    toast_time=2.4
